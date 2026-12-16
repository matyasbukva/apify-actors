/**
 * Parsers of the systems added in version 0.2, tested on hand-written fixtures.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

import { createFilter } from '../src/filter.js';
import { resolveCompany } from '../src/resolve.js';
import { personio } from '../src/systems/personio.js';
import { recruitee } from '../src/systems/recruitee.js';
import { smartrecruiters } from '../src/systems/smartrecruiters.js';
import { workable } from '../src/systems/workable.js';
import { approximatePosted, workday } from '../src/systems/workday.js';

const text = (name) => readFile(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');
const json = async (name) => JSON.parse(await text(`${name}.json`));

const KEYS = [
    'id', 'source', 'company', 'companyName', 'title', 'department', 'team', 'location', 'locations',
    'country', 'remote', 'workplaceType', 'employmentType', 'salaryMin', 'salaryMax', 'salaryCurrency',
    'salaryInterval', 'postedAt', 'updatedAt', 'url', 'applyUrl', 'descriptionText', 'descriptionHtml',
].sort();
const keysOf = ({ __ref, ...item }) => Object.keys(item).sort();
const pick = (target) => [target.system?.id ?? null, target.slug];

test('new career site URLs are recognised', () => {
    assert.deepEqual(pick(resolveCompany('https://nvidia.wd5.myworkdayjobs.com/en-US/NVIDIAExternalCareerSite/job/x')), [
        'workday',
        'nvidia.wd5/NVIDIAExternalCareerSite',
    ]);
    assert.deepEqual(pick(resolveCompany('https://Acme.WD1.myworkdayjobs.com/Careers')), ['workday', 'acme.wd1/Careers']);
    assert.deepEqual(pick(resolveCompany('https://acme.wd3.myworkdayjobs.com/wday/cxs/acme/Ext/jobs')), ['workday', 'acme.wd3/Ext']);
    assert.deepEqual(pick(resolveCompany('workday:acme.wd5/Careers')), ['workday', 'acme.wd5/Careers']);
    assert.deepEqual(pick(resolveCompany('https://jobs.smartrecruiters.com/Visa/744000099')), ['smartrecruiters', 'Visa']);
    assert.deepEqual(pick(resolveCompany('https://careers.smartrecruiters.com/Bosch')), ['smartrecruiters', 'Bosch']);
    assert.deepEqual(pick(resolveCompany('https://apply.workable.com/huggingface/j/123/')), ['workable', 'huggingface']);
    assert.deepEqual(pick(resolveCompany('https://acme.workable.com/')), ['workable', 'acme']);
    assert.deepEqual(pick(resolveCompany('https://bunq.recruitee.com/o/backend')), ['recruitee', 'bunq']);
    assert.deepEqual(pick(resolveCompany('https://acme.jobs.personio.de/job/123')), ['personio', 'acme']);
    assert.deepEqual(pick(resolveCompany('https://acme.jobs.personio.com/')), ['personio', 'acme']);
    assert.deepEqual(pick(resolveCompany('Personio:acme')), ['personio', 'acme']);
    assert.ok(resolveCompany('https://www.myworkdayjobs.com/').error);
    assert.ok(resolveCompany('https://apply.workable.com/api/v1/x').error);
});

test('Workable jobs are parsed with all locations and the remote flag', async () => {
    const [first, second] = workable.parse(await json('workable'), 'acme');
    assert.equal(first.id, 'workable:acme:A1B2C3D4E5');
    assert.equal(first.companyName, 'Acme Robotics');
    assert.equal(first.location, 'Munich, Bavaria, Germany');
    assert.deepEqual(first.locations, ['Munich, Bavaria, Germany', 'Vienna, Vienna, Austria']);
    assert.equal(first.remote, false);
    assert.equal(first.employmentType, 'Full-time');
    assert.equal(first.postedAt, '2026-12-08T00:00:00.000Z');
    assert.equal(first.applyUrl, 'https://apply.workable.com/j/A1B2C3D4E5/apply');
    assert.equal(first.descriptionText, 'Install and service our robots.\nContact [email removed] for questions.\n\nMechatronics degree\n\nCompany car');
    assert.equal(second.remote, true);
    assert.equal(second.workplaceType, 'remote');
    assert.equal(second.location, 'Spain');
    for (const item of [first, second]) assert.deepEqual(Object.keys(item).sort(), KEYS);
});

test('Recruitee offers are parsed, drafts left out, salary and work model kept', async () => {
    const jobs = recruitee.parse(await json('recruitee'), 'acme');
    assert.deepEqual(jobs.map((item) => item.title), ['Data Analyst', 'Sales Representative']);
    const [first, second] = jobs;
    assert.equal(first.workplaceType, 'hybrid');
    assert.equal(first.remote, false);
    assert.deepEqual([first.salaryMin, first.salaryMax, first.salaryCurrency, first.salaryInterval], [4000, 5200, 'EUR', 'month']);
    assert.equal(first.postedAt, '2026-12-10T09:30:00.000Z');
    assert.equal(first.employmentType, 'Full-time, permanent');
    assert.equal(first.descriptionText, 'Analyse our numbers.\n\nSQL');
    assert.equal(second.remote, true);
    assert.equal(second.workplaceType, 'remote');
    for (const item of jobs) assert.deepEqual(Object.keys(item).sort(), KEYS);
});

test('Personio XML is parsed and non-feed answers are rejected', async () => {
    const jobs = personio.parse(await text('personio.xml'), 'acme');
    assert.equal(jobs.length, 2);
    const [first, second] = jobs;
    assert.equal(first.id, 'personio:acme:1500100');
    assert.equal(first.title, 'Frontend Developer (m/w/d)');
    assert.equal(first.companyName, 'Acme GmbH');
    assert.deepEqual(first.locations, ['Berlin', 'Hamburg']);
    assert.equal(first.employmentType, 'permanent, full time');
    assert.equal(first.url, 'https://acme.jobs.personio.de/job/1500100');
    assert.equal(first.applyUrl, 'https://acme.jobs.personio.de/job/1500100');
    assert.deepEqual([first.salaryMin, first.salaryMax, first.salaryCurrency, first.salaryInterval], [55000, 70000, 'EUR', 'year']);
    assert.equal(first.descriptionText, 'Your tasks\nBuild the web app\n\nYour profile\nTypeScript & React. Questions: [email removed]');
    assert.equal(second.remote, true);
    assert.equal(second.postedAt, '2026-09-01T08:00:00.000Z');
    assert.equal(personio.parse('<!doctype html><html><body>Not found</body></html>', 'acme'), null);
    assert.deepEqual(personio.parse('<?xml version="1.0"?><workzag-jobs></workzag-jobs>', 'acme'), []);
    for (const item of jobs) assert.deepEqual(Object.keys(item).sort(), KEYS);
});

test('SmartRecruiters postings are parsed and the job ad is merged from the detail call', async () => {
    const jobs = smartrecruiters.parse(await json('smartrecruiters'), 'Acme');
    assert.equal(jobs.length, 2);
    const [first, second] = jobs;
    assert.equal(first.companyName, 'Acme Inc.');
    assert.equal(first.location, 'Chicago, IL, United States');
    assert.equal(first.country, 'US');
    assert.equal(first.workplaceType, 'hybrid');
    assert.equal(first.department, 'Sales');
    assert.equal(first.descriptionText, null);
    assert.equal(first.__ref, '744000100000001');
    assert.equal(second.remote, true);
    assert.equal(second.location, 'PL');
    assert.ok(!JSON.stringify(jobs).includes('Recruiter'), 'recruiter names never reach the output');

    const full = smartrecruiters.applyDetail(first, await json('smartrecruiters-detail'));
    assert.equal(full.url, 'https://jobs.smartrecruiters.com/Acme/744000100000001-account-executive');
    assert.match(full.applyUrl, /oga=true$/);
    assert.equal(full.descriptionText, 'Company Description\nWe make anvils.\n\nJob Description\nClose deals.\n\nQualifications\n3 years in sales');
    assert.equal(full.title, 'Account Executive');
    assert.deepEqual(keysOf(full), KEYS);
    assert.equal(
        smartrecruiters.detailUrl('744000100000001', 'Acme'),
        'https://api.smartrecruiters.com/v1/companies/Acme/postings/744000100000001',
    );
});

test('SmartRecruiters lists are read page by page', async () => {
    const calls = [];
    const page = (n, count) => ({ totalFound: 230, content: Array.from({ length: count }, (_, i) => ({ id: `${n}-${i}`, name: 'X' })) });
    const http = {
        getJson: async (url) => {
            calls.push(url);
            const offset = Number(new URL(url).searchParams.get('offset'));
            return page(offset, offset < 200 ? 100 : 30);
        },
    };
    const body = await smartrecruiters.load('Acme', http, 'http://test');
    assert.equal(body.content.length, 230);
    assert.equal(calls.length, 3);
});

test('Workday lists are parsed, then merged with the detail call', async () => {
    const now = Date.parse('2026-12-16T12:00:00Z');
    const jobs = workday.parse(await json('workday'), 'acme.wd5/AcmeCareers', now);
    assert.equal(jobs.length, 3);
    const [first, second, third] = jobs;
    assert.equal(first.id, 'workday:acme.wd5/AcmeCareers:JR100');
    assert.equal(first.company, 'acme');
    assert.equal(first.url, 'https://acme.wd5.myworkdayjobs.com/AcmeCareers/job/US-CA-Santa-Clara/Senior-Mechanical-Engineer_JR100');
    assert.equal(first.postedAt, '2026-12-13T12:00:00.000Z');
    assert.equal(second.location, null, '"2 Locations" is not a place');
    assert.equal(second.workplaceType, 'hybrid');
    assert.equal(third.remote, true);
    assert.equal(third.postedAt, '2026-12-16T12:00:00.000Z');

    const full = workday.applyDetail(first, await json('workday-detail'));
    assert.equal(full.companyName, 'Acme Corporation');
    assert.deepEqual(full.locations, ['US, CA, Santa Clara', 'US, TX, Austin']);
    assert.equal(full.country, 'United States of America');
    assert.equal(full.employmentType, 'Full time');
    assert.equal(full.postedAt, '2026-12-13T00:00:00.000Z');
    assert.equal(full.descriptionText, 'Design cooling systems.\nCAD');
    assert.match(full.applyUrl, /_JR100\/apply$/);
    assert.deepEqual(keysOf(full), KEYS);
    assert.equal(
        workday.detailUrl(first.__ref, 'acme.wd5/AcmeCareers'),
        'https://acme.wd5.myworkdayjobs.com/wday/cxs/acme/AcmeCareers/job/US-CA-Santa-Clara/Senior-Mechanical-Engineer_JR100',
    );
});

test('Workday lists are read 20 at a time using the first page total', async () => {
    const bodies = [];
    const http = {
        postJson: async (url, body) => {
            bodies.push(body);
            const postings = Array.from({ length: body.offset < 40 ? 20 : 5 }, (_, i) => ({
                title: 'T',
                externalPath: `/job/x/T_${body.offset + i}`,
            }));
            return { total: body.offset === 0 ? 45 : 0, jobPostings: postings };
        },
    };
    const body = await workday.load('acme.wd5/Careers', http, 'http://test');
    assert.equal(body.jobPostings.length, 45);
    assert.deepEqual(bodies.map((b) => b.offset), [0, 20, 40]);
    assert.ok(bodies.every((b) => b.limit === 20));
    assert.equal(await workday.load('not-a-slug', http), null);
});

test('approximate Workday dates work with the posting-date filter', () => {
    const now = Date.parse('2026-12-16T00:00:00Z');
    assert.equal(approximatePosted('Posted Yesterday', now), '2026-12-15T00:00:00.000Z');
    assert.equal(approximatePosted('Posted 30+ Days Ago', now), '2026-11-16T00:00:00.000Z');
    assert.equal(approximatePosted('', now), null);
    const keep = createFilter({ postedWithinDays: 7 }, now);
    assert.equal(keep({ postedAt: approximatePosted('Posted 30+ Days Ago', now) }), false);
    assert.equal(keep({ postedAt: approximatePosted('Posted 2 Days Ago', now) }), true);
});

test('Personio falls back to the company language when the English feed has no texts', async () => {
    const native = await text('personio.xml');
    const english = native.replace(/<jobDescriptions>[\s\S]*?<\/jobDescriptions>/g, '<jobDescriptions></jobDescriptions>');
    const asked = [];
    const http = (answers) => ({
        getText: async (url) => {
            asked.push(url);
            return url.includes('language=en') ? answers.en : answers.native;
        },
    });
    assert.equal(await personio.load('acme', http({ en: english, native }), 'http://test'), native);
    assert.deepEqual(asked, ['http://test/acme/xml?language=en', 'http://test/acme/xml']);

    asked.length = 0;
    assert.equal(await personio.load('acme', http({ en: native, native: 'unused' }), 'http://test'), native);
    assert.equal(asked.length, 1, 'no second request when English texts exist');
    assert.equal(await personio.load('acme', http({ en: null }), 'http://test'), null);
});

test('without filters, long lists stop once enough jobs are read', async () => {
    let calls = 0;
    const http = {
        getJson: async (url) => {
            calls += 1;
            const offset = Number(new URL(url).searchParams.get('offset'));
            return { totalFound: 5000, content: Array.from({ length: 100 }, (_, i) => ({ id: `${offset + i}` })) };
        },
        postJson: async (url, body) => {
            calls += 1;
            return { total: body.offset === 0 ? 1400 : 0, jobPostings: Array.from({ length: 20 }, (_, i) => ({ externalPath: `/job/${body.offset + i}` })) };
        },
    };
    const sr = await smartrecruiters.load('Acme', http, 'http://test', { limit: 150 });
    assert.equal(sr.content.length, 200);
    assert.equal(calls, 2);
    calls = 0;
    const wd = await workday.load('acme.wd5/Careers', http, 'http://test', { limit: 30 });
    assert.equal(wd.jobPostings.length, 40);
    assert.equal(wd.total, 1400, 'the reported total is the real one');
    assert.equal(calls, 2);
    assert.equal(createFilter({}).keepsAll, true);
    assert.equal(createFilter({ keywords: ['x'] }).keepsAll, false);
});
