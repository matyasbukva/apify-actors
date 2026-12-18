import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

import { createFilter } from '../src/filter.js';
import { decodeEntities, htmlToText, job, payInterval, toIso, workplaceType } from '../src/normalize.js';
import { resolveCompanies, resolveCompany } from '../src/resolve.js';
import { ashby } from '../src/systems/ashby.js';
import { greenhouse } from '../src/systems/greenhouse.js';
import { lever } from '../src/systems/lever.js';

const fixture = async (name) => JSON.parse(await readFile(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8'));

const KEYS = [
    'id', 'source', 'company', 'companyName', 'title', 'department', 'team', 'location', 'locations',
    'country', 'remote', 'workplaceType', 'employmentType', 'salaryMin', 'salaryMax', 'salaryCurrency',
    'salaryInterval', 'postedAt', 'updatedAt', 'url', 'applyUrl', 'descriptionText', 'descriptionHtml',
].sort();

test('helpers normalize text, dates and labels', () => {
    assert.equal(htmlToText('<p>One&nbsp;line</p><ul><li>A</li><li>B</li></ul>'), 'One line\nA\nB');
    assert.equal(htmlToText('  '), null);
    assert.equal(decodeEntities('&lt;p&gt;a &amp;amp; b&lt;/p&gt;'), '<p>a &amp; b</p>');
    assert.equal(toIso(1796083200000), '2026-12-01T00:00:00.000Z');
    assert.equal(toIso('not a date'), null);
    assert.equal(workplaceType('On-site'), 'onsite');
    assert.equal(workplaceType('unspecified'), null);
    assert.equal(payInterval('per-year-salary'), 'year');
    assert.equal(payInterval('1 MONTH'), 'month');
});

test('job() always returns the same keys and infers remote from the location', () => {
    const item = job({ id: 'x:y:1', source: 'x', company: 'y', title: ' T ', location: 'Remote - EU' });
    assert.deepEqual(Object.keys(item).sort(), KEYS);
    assert.equal(item.title, 'T');
    assert.equal(item.remote, true);
    assert.equal(item.workplaceType, 'remote');
    assert.equal(item.applyUrl, null);
    assert.equal(job({ id: 'a', source: 'x', company: 'y', location: 'Paris' }).remote, null);    assert.equal(job({ id: 'a', source: 'x', company: 'y', location: 'Anywhere in Ireland' }).remote, true);
    // Seen on live Ashby boards: isRemote is true while the workplace type is hybrid.
    const hybrid = job({ id: 'a', source: 'x', company: 'y', location: 'San Francisco', remote: true, workplaceType: 'Hybrid' });
    assert.deepEqual([hybrid.remote, hybrid.workplaceType], [false, 'hybrid']);
});

test('email addresses are removed from descriptions', () => {
    const item = job({
        id: 'a',
        source: 'x',
        company: 'y',
        descriptionText: 'Questions? Write to jane.doe@acme-corp.example or apply online.',
        descriptionHtml: '<a href="mailto:jane.doe@acme-corp.example">jane.doe@acme-corp.example</a>',
    });
    assert.equal(item.descriptionText, 'Questions? Write to [email removed] or apply online.');
    assert.equal(item.descriptionHtml, '<a href="mailto:[email removed]">[email removed]</a>');
});

test('Greenhouse jobs are parsed, including escaped HTML and pay ranges', async () => {
    const [first, second] = greenhouse.parse(await fixture('greenhouse'), 'acme');
    assert.equal(first.id, 'greenhouse:acme:4011');
    assert.equal(first.title, 'Senior Data Engineer');
    assert.equal(first.companyName, 'Acme Robotics');
    assert.equal(first.department, 'Engineering');
    assert.equal(first.location, 'Berlin, Germany');
    assert.equal(first.remote, null);
    assert.deepEqual([first.salaryMin, first.salaryMax, first.salaryCurrency, first.salaryInterval], [90000, 120000, 'EUR', 'year']);
    assert.equal(first.postedAt, '2026-11-28T13:00:00.000Z');
    assert.equal(first.updatedAt, '2026-12-10T14:15:00.000Z');
    assert.equal(first.descriptionText, 'Build & run our data platform.\nPython\nSQL');
    assert.equal(first.applyUrl, first.url);

    assert.equal(second.remote, true);
    assert.equal(second.department, null);
    assert.equal(second.salaryMin, null);
    assert.equal(second.postedAt, '2026-10-01T14:00:00.000Z');
    assert.deepEqual(greenhouse.parse({}, 'acme'), []);
});

test('Lever postings are parsed, including lists and salary', async () => {
    const [first, second] = lever.parse(await fixture('lever'), 'acme');
    assert.equal(first.id, 'lever:acme:0a1b2c3d-0000-4000-8000-000000000001');
    assert.deepEqual(first.locations, ['London', 'Amsterdam']);
    assert.equal(first.workplaceType, 'hybrid');
    assert.equal(first.remote, false);
    assert.equal(first.employmentType, 'Full-time');
    assert.deepEqual([first.salaryMin, first.salaryMax, first.salaryCurrency, first.salaryInterval], [60000, 80000, 'GBP', 'year']);
    assert.equal(first.postedAt, '2026-12-01T00:00:00.000Z');
    // The intro, each list and the closing note stay separated by a blank line.
    assert.equal(
        first.descriptionText,
        'Design our apps.\n\nYou will\nRun research\nShip designs\n\nWe are an equal opportunity employer.',
    );
    assert.match(first.applyUrl, /\/apply$/);

    assert.equal(second.remote, true);
    assert.equal(second.department, null);
    assert.equal(second.team, 'Platform');
    assert.deepEqual(lever.parse({ ok: false }, 'acme'), []);
});

test('Ashby jobs are parsed and unlisted jobs are left out', async () => {
    const jobs = ashby.parse(await fixture('ashby'), 'acme');
    assert.equal(jobs.length, 2);
    const [first, second] = jobs;
    assert.deepEqual(first.locations, ['New York', 'Toronto']);
    assert.equal(first.country, 'United States');
    assert.equal(first.remote, false);
    assert.equal(first.workplaceType, 'onsite');
    assert.equal(first.employmentType, 'Full time');
    assert.deepEqual([first.salaryMin, first.salaryMax, first.salaryCurrency, first.salaryInterval], [180000, 220000, 'USD', 'year']);
    assert.equal(first.postedAt, '2026-12-01T12:00:00.000Z');

    assert.equal(second.remote, true);
    assert.equal(second.employmentType, 'Part time');
    assert.equal(second.descriptionText, 'Look after customers.\nSecond paragraph.');
    for (const item of jobs) assert.deepEqual(Object.keys(item).sort(), KEYS);
});

test('company inputs are resolved from URLs, prefixes and bare names', () => {
    assert.deepEqual(pick(resolveCompany('https://boards.greenhouse.io/acme/jobs/1')), ['greenhouse', 'acme']);
    assert.deepEqual(pick(resolveCompany('https://job-boards.greenhouse.io/acme')), ['greenhouse', 'acme']);
    assert.deepEqual(pick(resolveCompany('https://boards.greenhouse.io/embed/job_board?for=acme')), ['greenhouse', 'acme']);
    assert.deepEqual(pick(resolveCompany('https://jobs.lever.co/acme/123')), ['lever', 'acme']);
    assert.deepEqual(pick(resolveCompany('https://jobs.ashbyhq.com/Acme%20Inc')), ['ashby', 'Acme Inc']);
    assert.deepEqual(pick(resolveCompany(' Lever:acme ')), ['lever', 'acme']);
    assert.deepEqual(pick(resolveCompany('acme')), [null, 'acme']);
    assert.deepEqual(pick(resolveCompany({ url: 'https://jobs.lever.co/acme' })), ['lever', 'acme']);

    assert.match(resolveCompany('https://example.com/careers').error, /not a Greenhouse, Lever, Ashby, Workday/);
    assert.match(resolveCompany('taleo:acme').error, /unknown system/);
    assert.match(resolveCompany('workday:acme').error, /paste the career site URL/);
    assert.match(resolveCompany('acme/../x').error, /unsupported characters/);
    assert.match(resolveCompany('').error, /empty/);

    const { targets, errors } = resolveCompanies(['acme', 'ACME', 'lever:acme', 'https://example.com', 5]);
    assert.equal(targets.length, 2);
    assert.equal(errors.length, 2);
});

test('filters match title, location, remote flag and posting date', async () => {
    const jobs = [
        ...greenhouse.parse(await fixture('greenhouse'), 'acme'),
        ...lever.parse(await fixture('lever'), 'acme'),
        ...ashby.parse(await fixture('ashby'), 'acme'),
    ];
    const now = Date.parse('2026-12-16T00:00:00Z');
    const titles = (options) => jobs.filter(createFilter(options, now)).map((item) => item.title);

    assert.equal(titles({}).length, 6);
    assert.deepEqual(titles({ keywords: ['ENGINEER'] }), ['Senior Data Engineer', 'Backend Engineer', 'Machine Learning Engineer']);
    assert.deepEqual(titles({ keywords: ['engineer'], excludeKeywords: ['senior'] }), ['Backend Engineer', 'Machine Learning Engineer']);
    assert.deepEqual(titles({ locations: ['germany', 'amsterdam'] }), ['Senior Data Engineer', 'Product Designer']);
    assert.deepEqual(titles({ locations: ['united states'] }), ['Machine Learning Engineer']);
    assert.deepEqual(titles({ remoteOnly: true }), ['Support Specialist', 'Backend Engineer', 'Customer Success Manager']);
    assert.deepEqual(titles({ postedWithinDays: 30 }), ['Senior Data Engineer', 'Product Designer', 'Machine Learning Engineer']);
});

function pick(target) {
    return [target.system?.id ?? null, target.slug];
}

import { memoryName, nextIds, onlyUnseen, readIds, seenKey } from '../src/seen.js';

test('seen: keys are valid and separate per memory, system and board', () => {
    assert.equal(memoryName(''), 'default');
    assert.equal(memoryName('  engineering daily '), 'engineering_daily');
    assert.equal(seenKey('', 'workday', 'acme.wd5/Careers'), 'default--workday--acme.wd5_Careers');
    assert.notEqual(seenKey('a', 'lever', 'x'), seenKey('b', 'lever', 'x'));
    assert.match(seenKey('x'.repeat(500), 'greenhouse', 'y'.repeat(500)), /^[A-Za-z0-9!\-_.'()]{1,256}$/);
});

test('seen: damaged records read as empty, unseen jobs pass', () => {
    assert.equal(readIds(null).size, 0);
    assert.equal(readIds({ ids: 'nope' }).size, 0);
    const seen = readIds({ ids: ['a', 'b', 3] });
    assert.deepEqual([...seen], ['a', 'b']);
    assert.deepEqual(onlyUnseen([{ id: 'a' }, { id: 'c' }], seen), [{ id: 'c' }]);
});

test('seen: closed jobs are forgotten, saved jobs are added', () => {
    assert.deepEqual(nextIds(new Set(['a', 'b', 'gone']), ['a', 'b', 'c', 'd'], ['c']), ['a', 'b', 'c']);
});
