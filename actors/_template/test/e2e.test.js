/**
 * Runs the real entry point as a child process against a local HTTP server
 * that serves the fixtures. No external network and no Apify account needed.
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

let server;
let baseUrl;

before(async () => {
    const html = await readFile(new URL('./fixtures/page.html', import.meta.url));
    server = createServer((req, res) => {
        if (req.url.startsWith('/missing')) {
            res.writeHead(404).end('not found');
            return;
        }
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(html);
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(() => new Promise((resolve) => server.close(resolve)));

/** Run the Actor with the given input in a fresh local storage directory. */
async function runActor(input, env = {}) {
    const storageDir = await mkdtemp(join(tmpdir(), 'actor-e2e-'));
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
                // Keep the test hermetic: never route the local server through a proxy.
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
        return { items, log: stdout + stderr };
    } finally {
        await rm(storageDir, { recursive: true, force: true });
    }
}

const pages = (count) => Array.from({ length: count }, (_, i) => ({ url: `${baseUrl}/page-${i + 1}` }));

test('saves one result per start URL', async () => {
    const { items } = await runActor({ startUrls: pages(3) });
    assert.equal(items.length, 3);
    for (const item of items) {
        assert.equal(item.title, 'Fixture page');
        assert.equal(item.description, 'A saved page used by the tests.');
        assert.equal(item.h1, 'First heading');
        assert.match(item.url, /^http:\/\/127\.0\.0\.1:\d+\/page-\d$/);
        assert.ok(!Number.isNaN(Date.parse(item.scrapedAt)));
    }
});

test('stops at maxItems', async () => {
    const { items, log } = await runActor({ startUrls: pages(8), maxItems: 2, maxConcurrency: 1 });
    assert.equal(items.length, 2);
    assert.match(log, /limit of 2 results was reached/);
});

test('keeps going when a page fails and reports it', async () => {
    const { items, log } = await runActor({
        startUrls: [{ url: `${baseUrl}/missing` }, ...pages(2)],
    });
    assert.equal(items.length, 2);
    assert.match(log, /1 request failed/);
});

test('respects the user spending limit under pay-per-event', async () => {
    // In local pay-per-event test mode every event costs $1, so a $2 limit pays for exactly two results.
    const env = { ACTOR_TEST_PAY_PER_EVENT: 'true', ACTOR_MAX_TOTAL_CHARGE_USD: '2' };

    const sequential = await runActor({ startUrls: pages(6), maxConcurrency: 1 }, env);
    assert.equal(sequential.items.length, 2);
    assert.match(sequential.log, /maximum charge set for this run was reached/);

    // Parallel handlers must not deliver more than the budget covers either.
    const parallel = await runActor({ startUrls: pages(12), maxConcurrency: 6 }, env);
    assert.equal(parallel.items.length, 2);
    assert.match(parallel.log, /maximum charge set for this run was reached/);
});

test('fails with a clear message when no start URL is given', async () => {
    await assert.rejects(runActor({ startUrls: [] }), (error) => {
        assert.match(`${error.stdout}${error.stderr}`, /"startUrls" must contain at least one URL/);
        return true;
    });
});
