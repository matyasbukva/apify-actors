/**
 * Parses responses captured from live boards during a smoke run on Apify
 * (trimmed to two jobs each, email addresses removed). Values change over time,
 * so these tests check what must always hold instead of exact content.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { SYSTEMS } from '../src/resolve.js';

const dir = new URL('./fixtures/captured/', import.meta.url);
const files = readdirSync(dir).filter((name) => name.endsWith('.json')).sort();
const systems = new Map(SYSTEMS.map((system) => [system.id, system]));

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}/;
const EMPTY_BOARDS = new Set(['ashby-deel.json', 'lever-spotify.json']);

test('there is a captured sample for every system', () => {
    for (const id of systems.keys()) assert.ok(files.some((name) => name.startsWith(`${id}-`)), `no sample for ${id}`);
});

for (const name of files) {
    test(`captured ${name} parses into complete records`, () => {
        const [systemId, ...rest] = name.replace(/\.json$/, '').split('-');
        const slug = rest.join('-');
        const jobs = systems.get(systemId).parse(JSON.parse(readFileSync(new URL(name, dir), 'utf8')), slug);

        if (EMPTY_BOARDS.has(name)) {
            assert.deepEqual(jobs, []);
            return;
        }
        assert.ok(jobs.length >= 1 && jobs.length <= 2);
        for (const item of jobs) {
            assert.ok(item.id.startsWith(`${systemId}:${slug}:`));
            assert.equal(item.source, systemId);
            assert.ok(item.title, 'title');
            assert.match(item.url, /^https:\/\//);
            assert.match(item.applyUrl, /^https:\/\//);
            assert.ok(item.location, 'location');
            assert.ok(item.locations.includes(item.location));
            assert.match(item.postedAt, ISO);
            assert.ok(item.descriptionText.length > 200, 'description text');
            assert.ok(!/<\/?(p|div|li|ul|span|strong)\b/i.test(item.descriptionText), 'no HTML tags in plain text');
            assert.ok(!EMAIL.test(item.descriptionText) && !EMAIL.test(item.descriptionHtml ?? ''), 'no email addresses');
            assert.ok([true, false, null].includes(item.remote));
            assert.ok([null, 'remote', 'hybrid', 'onsite'].includes(item.workplaceType));
            if (item.workplaceType) assert.equal(item.remote, item.workplaceType === 'remote');
            if (item.salaryMin !== null) {
                assert.ok(item.salaryMin > 0 && item.salaryMax >= item.salaryMin, 'salary range');
                assert.match(item.salaryCurrency, /^[A-Z]{3}$/);
                assert.ok(['year', 'month', 'week', 'day', 'hour'].includes(item.salaryInterval));
            }
        }
    });
}

test('known facts in the captured samples survive parsing', () => {
    const parse = (name) => {
        const [systemId, ...rest] = name.split('-');
        return systems.get(systemId).parse(JSON.parse(readFileSync(new URL(`${name}.json`, dir), 'utf8')), rest.join('-'));
    };
    // Airbnb publishes pay ranges on Greenhouse.
    assert.ok(parse('greenhouse-airbnb').every((item) => item.salaryMin > 1000 && item.salaryInterval === 'year'));
    // Greenhouse's own board writes remote roles as "Anywhere in ...".
    assert.ok(parse('greenhouse-greenhouse').every((item) => item.remote === true));
    // Lever states the workplace type and the country.
    assert.ok(parse('lever-palantir').every((item) => item.workplaceType && /^[A-Z]{2}$/.test(item.country)));
    // Ashby marks hybrid jobs as isRemote=true; the workplace type must win.
    assert.ok(parse('ashby-notion').every((item) => item.workplaceType === 'hybrid' && item.remote === false));
    assert.ok(parse('ashby-linear').every((item) => item.remote === true));
});
