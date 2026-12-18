/**
 * Runs the real entry point as a child process against a local HTTP server
 * that imitates the three job board APIs. No external network, no Apify account.
 */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const actorDir = fileURLToPath(new URL('..', import.meta.url));
const fixture = (name) => readFile(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8');

let server;
let baseUrl;
let flakyHits = 0;
const WORKDAY = '/workday/acme.wd5.myworkdayjobs.com/wday/cxs/acme/AcmeCareers';
const workdayBodies = [];

before(async () => {
    const routes = new Map([
        ['/greenhouse/v1/boards/acme/jobs', await fixture('greenhouse')],
        ['/lever/v0/postings/acme', await fixture('lever')],
        ['/ashby/posting-api/job-board/acme', await fixture('ashby')],
        // "solo" exists only on Ashby, to exercise system detection for a bare name.
        ['/ashby/posting-api/job-board/solo', await fixture('ashby')],
        ['/greenhouse/v1/boards/empty/jobs', JSON.stringify({ jobs: [] })],
        ['/workable/api/v1/widget/accounts/acme', await fixture('workable')],
        ['/recruitee/acme/api/offers/', await fixture('recruitee')],
        ['/smartrecruiters/v1/companies/acme/postings', await fixture('smartrecruiters')],
        ['/smartrecruiters/v1/companies/acme/postings/744000100000001', await fixture('smartrecruiters-detail')],
        [`${WORKDAY}/job/US-CA-Santa-Clara/Senior-Mechanical-Engineer_JR100`, await fixture('workday-detail')],
    ]);
    routes.set('workday-list', await fixture('workday'));
    const xml = await readFile(new URL('./fixtures/personio.xml', import.meta.url), 'utf8');
    server = createServer((req, res) => {
        const { pathname } = new URL(req.url, 'http://localhost');
        if (pathname === '/lever/v0/postings/flaky') {
            // Fails twice with a server error, then answers.
            flakyHits += 1;
            if (flakyHits < 3) return res.writeHead(503).end('busy');
            return res.writeHead(200, { 'content-type': 'application/json' }).end(routes.get('/lever/v0/postings/acme'));
        }
        if (pathname === '/lever/v0/postings/broken') return res.writeHead(500).end('error');
        if (pathname === '/personio/acme/xml') return res.writeHead(200, { 'content-type': 'text/xml' }).end(xml);
        // An unknown Personio name answers with an ordinary web page, not a 404.
        if (pathname.startsWith('/personio/')) return res.writeHead(200, { 'content-type': 'text/html' }).end('<html>Not found</html>');
        if (req.method === 'POST' && pathname === `${WORKDAY}/jobs`) {
            let raw = '';
            req.on('data', (chunk) => {
                raw += chunk;
            });
            req.on('end', () => {
                workdayBodies.push(JSON.parse(raw));
                res.writeHead(200, { 'content-type': 'application/json' }).end(routes.get('workday-list'));
            });
            return undefined;
        }
        // Workday answers an unknown tenant or site with 422.
        if (req.method === 'POST' && pathname.startsWith('/workday/')) return res.writeHead(422).end('{}');
        const body = routes.get(pathname);
        if (!body) return res.writeHead(404, { 'content-type': 'application/json' }).end('{"ok":false}');
        return res.writeHead(200, { 'content-type': 'application/json' }).end(body);
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(() => new Promise((resolve) => server.close(resolve)));

/** Run the Actor with the given input in a fresh local storage directory. */
async function runActor(input, env = {}, sharedDir = null) {
    const storageDir = sharedDir ?? (await mkdtemp(join(tmpdir(), 'actor-e2e-')));
    // A shared directory keeps named stores between runs; the default storages start empty.
    if (sharedDir) {
        await rm(join(storageDir, 'datasets', 'default'), { recursive: true, force: true });
        await rm(join(storageDir, 'key_value_stores', 'default'), { recursive: true, force: true });
    }
    const inputDir = join(storageDir, 'key_value_stores', 'default');
    await mkdir(inputDir, { recursive: true });
    await writeFile(join(inputDir, 'INPUT.json'), JSON.stringify(input));

    try {
        const { stdout, stderr } = await run('node', ['src/main.js'], {
            cwd: actorDir,
            timeout: 120_000,
            env: {
                ...process.env,
                CRAWLEE_STORAGE_DIR: storageDir,
                CRAWLEE_PURGE_ON_START: 'false',
                CAREER_JOBS_TEST_BASE: baseUrl,
                NO_PROXY: '127.0.0.1,localhost',
                no_proxy: '127.0.0.1,localhost',
                ...env,
            },
        });
        const datasetDir = join(storageDir, 'datasets', 'default');
        const files = (await readdir(datasetDir).catch(() => []))
            .filter((name) => /^\d+\.json$/.test(name))
            .sort();
        const items = await Promise.all(files.map(async (name) => JSON.parse(await readFile(join(datasetDir, name), 'utf8'))));
        const kvDir = join(storageDir, 'key_value_stores', 'default');
        const records = (await readdir(kvDir).catch(() => [])).filter((name) => name.startsWith('RAW-') && !name.includes('__metadata__')).sort();
        const raw = {};
        for (const name of records) {
            const content = await readFile(join(kvDir, name), 'utf8');
            raw[name.replace(/\.(json|xml)$/, '')] = content.trimStart().startsWith('<') ? content : JSON.parse(content);
        }
        return { items, log: stdout + stderr, raw };
    } finally {
        if (!sharedDir) await rm(storageDir, { recursive: true, force: true });
    }
}

test('collects jobs from all three systems in one format', async () => {
    const { items, log } = await runActor({ companies: ['greenhouse:acme', 'lever:acme', 'ashby:acme'] });
    assert.equal(items.length, 6);
    assert.deepEqual([...new Set(items.map((item) => item.source))].sort(), ['ashby', 'greenhouse', 'lever']);
    for (const item of items) {
        assert.equal(item.company, 'acme');
        assert.ok(item.title && item.url);
        assert.ok(item.descriptionText, 'description text is included by default');
        assert.equal(item.descriptionHtml, null, 'HTML is off by default');
        assert.ok(!Number.isNaN(Date.parse(item.scrapedAt)));
    }
    assert.match(log, /Saved 6 jobs from 3 of 3 companies\./);
});

test('detects the system for a bare company name', async () => {
    const { items, log } = await runActor({ companies: ['solo'] });
    assert.equal(items.length, 2);
    assert.ok(items.every((item) => item.source === 'ashby' && item.company === 'solo'));
    assert.match(log, /solo \(Ashby\)/);
});

test('stores trimmed raw samples only when asked', async () => {
    const plain = await runActor({ companies: ['lever:acme'] });
    assert.deepEqual(Object.keys(plain.raw), []);

    const debug = await runActor({ companies: ['lever:acme', 'ashby:acme'], debugRawSamples: true });
    assert.deepEqual(Object.keys(debug.raw), ['RAW-ashby-acme', 'RAW-lever-acme']);
    assert.equal(debug.raw['RAW-lever-acme'].length, 2);
    assert.equal(debug.raw['RAW-ashby-acme'].jobs.length, 2);
    assert.equal(debug.items.length, 4);
});

test('applies filters and output options before saving', async () => {
    const { items } = await runActor({
        companies: ['greenhouse:acme', 'lever:acme', 'ashby:acme'],
        keywords: ['engineer'],
        remoteOnly: true,
        includeDescription: false,
    });
    assert.deepEqual(
        items.map((item) => item.title),
        ['Backend Engineer'],
    );
    assert.equal(items[0].descriptionText, null);
});

test('stops at maxItems and honours maxItemsPerCompany', async () => {
    const capped = await runActor({ companies: ['greenhouse:acme', 'lever:acme', 'ashby:acme'], maxItems: 3, maxConcurrency: 1 });
    assert.equal(capped.items.length, 3);
    assert.match(capped.log, /limit of 3 jobs was reached/);

    const perCompany = await runActor({ companies: ['greenhouse:acme', 'lever:acme'], maxItemsPerCompany: 1 });
    assert.equal(perCompany.items.length, 2);
});

test('reports missing, empty, broken and invalid companies without failing the run', async () => {
    const { items, log } = await runActor({
        companies: ['lever:acme', 'greenhouse:nobody', 'greenhouse:empty', 'lever:broken', 'https://example.com/jobs'],
        maxConcurrency: 1,
    });
    assert.equal(items.length, 2);
    assert.match(log, /No job board found for "greenhouse:nobody"/);
    assert.match(log, /Could not load "lever:broken": the job board answered with HTTP 500/);
    assert.match(log, /Skipping "https:\/\/example\.com\/jobs"/);
    assert.match(log, /Saved 2 jobs from 1 of 4 companies, 1 not found, 1 failed, 1 invalid input skipped\./);
});

test('retries a temporary server error', async () => {
    flakyHits = 0;
    const { items } = await runActor({ companies: ['lever:flaky'] });
    assert.equal(items.length, 2);
    assert.equal(flakyHits, 3);
});

test('respects the user spending limit under pay-per-event', async () => {
    // In local pay-per-event test mode every event costs $1, so a $4 limit pays for exactly four jobs.
    const { items, log } = await runActor(
        { companies: ['greenhouse:acme', 'lever:acme', 'ashby:acme'], maxConcurrency: 3 },
        { ACTOR_TEST_PAY_PER_EVENT: 'true', ACTOR_MAX_TOTAL_CHARGE_USD: '4' },
    );
    assert.equal(items.length, 4);
    assert.match(log, /maximum charge set for this run was reached/);
});

test('fails with a clear message when no usable company is given', async () => {
    await assert.rejects(runActor({ companies: ['https://example.com'] }), (error) => {
        assert.match(`${error.stdout}${error.stderr}`, /"companies" must contain at least one company name or job board URL/);
        return true;
    });
});

test('collects jobs from the five newer systems, with per-job details where needed', async () => {
    const { items, log } = await runActor({
        companies: [
            'https://apply.workable.com/acme/',
            'https://acme.recruitee.com/',
            'smartrecruiters:acme',
            'https://acme.jobs.personio.de/',
            'https://acme.wd5.myworkdayjobs.com/en-US/AcmeCareers',
        ],
    });
    const bySource = (source) => items.filter((item) => item.source === source);
    assert.equal(bySource('workable').length, 2);
    assert.equal(bySource('recruitee').length, 2);
    assert.equal(bySource('smartrecruiters').length, 2);
    assert.equal(bySource('personio').length, 2);
    assert.equal(bySource('workday').length, 3);
    for (const item of items) {
        assert.ok(!('__ref' in item), 'internal fields are not saved');
        assert.ok(item.title && item.url);
    }

    const [account] = bySource('smartrecruiters');
    assert.match(account.descriptionText, /Close deals/);
    assert.equal(bySource('smartrecruiters')[1].descriptionText, null, 'a missing detail keeps the job');

    const engineer = bySource('workday').find((item) => item.title === 'Senior Mechanical Engineer');
    assert.equal(engineer.descriptionText, 'Design cooling systems.\nCAD');
    assert.equal(engineer.companyName, 'Acme Corporation');
    assert.ok(workdayBodies.every((body) => body.limit === 20 && body.searchText === ''));
    assert.match(log, /2 job descriptions could not be loaded/);
    assert.match(log, /Saved 11 jobs from 5 of 5 companies\./);
    assert.ok(!JSON.stringify(items).includes('Recruiter'));
});

test('does not fetch descriptions when they are switched off, and reports an unknown Personio name', async () => {
    workdayBodies.length = 0;
    const { items, log } = await runActor({
        companies: ['https://acme.wd5.myworkdayjobs.com/AcmeCareers', 'personio:nobody', 'https://nobody.wd1.myworkdayjobs.com/Jobs'],
        includeDescription: false,
    });
    assert.equal(items.length, 3);
    assert.ok(items.every((item) => item.descriptionText === null));
    assert.doesNotMatch(log, /could not be loaded/);
    assert.match(log, /No job board found for "personio:nobody"/);
    assert.match(log, /No job board found for "https:\/\/nobody\.wd1/);
});

test('fetches details only for jobs that will be saved', async () => {
    const { items } = await runActor({ companies: ['https://acme.wd5.myworkdayjobs.com/AcmeCareers'], maxItems: 1 });
    assert.equal(items.length, 1);
    assert.equal(items[0].descriptionText, 'Design cooling systems.\nCAD');
});

test('stores samples of list and detail answers without named people', async () => {
    const { raw } = await runActor({ companies: ['smartrecruiters:acme', 'personio:acme'], debugRawSamples: true });
    assert.deepEqual(Object.keys(raw).sort(), ['RAW-personio-acme', 'RAW-smartrecruiters-acme', 'RAW-smartrecruiters-acme-detail']);
    assert.ok(!JSON.stringify(raw).includes('Recruiter'));
});

test('only new jobs: the second run skips jobs the first run delivered', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'actor-e2e-seen-'));
    try {
        const input = { companies: ['greenhouse:acme', 'lever:acme'], onlyNewJobs: true, memoryName: 'daily test' };
        const first = await runActor(input, {}, dir);
        assert.equal(first.items.length, 4);

        const second = await runActor(input, {}, dir);
        assert.equal(second.items.length, 0);
        assert.match(second.log, /4 already delivered in earlier runs skipped/);

        // Another memory name starts from scratch.
        const other = await runActor({ ...input, memoryName: 'weekly' }, {}, dir);
        assert.equal(other.items.length, 4);

        // Without the option nothing is skipped and nothing changes.
        const plain = await runActor({ companies: ['greenhouse:acme'] }, {}, dir);
        assert.equal(plain.items.length, 2);
    } finally {
        await rm(dir, { recursive: true, force: true });
    }
});

test('only new jobs: jobs cut by the run limit stay new for the next run', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'actor-e2e-seen-'));
    try {
        const input = { companies: ['greenhouse:acme'], onlyNewJobs: true, maxItems: 1 };
        const first = await runActor(input, {}, dir);
        assert.equal(first.items.length, 1);
        const second = await runActor(input, {}, dir);
        assert.equal(second.items.length, 1);
        assert.notEqual(second.items[0].id, first.items[0].id);
        const third = await runActor(input, {}, dir);
        assert.equal(third.items.length, 0);
    } finally {
        await rm(dir, { recursive: true, force: true });
    }
});
