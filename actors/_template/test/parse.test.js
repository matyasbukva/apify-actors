import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

import { load } from 'cheerio';

import { clean, extractPage } from '../src/parse.js';

const fixture = (name) => readFile(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');

test('clean collapses whitespace and maps empty values to null', () => {
    assert.equal(clean('  a \n  b  '), 'a b');
    assert.equal(clean('   '), null);
    assert.equal(clean(undefined), null);
});

test('extractPage reads title, description and the first heading', async () => {
    const $ = load(await fixture('page.html'));
    assert.deepEqual(extractPage($, 'https://example.com/a'), {
        url: 'https://example.com/a',
        title: 'Fixture page',
        description: 'A saved page used by the tests.',
        h1: 'First heading',
    });
});

test('extractPage returns nulls for a page without the expected elements', () => {
    const $ = load('<html><body><p>nothing here</p></body></html>');
    assert.deepEqual(extractPage($, 'https://example.com/b'), {
        url: 'https://example.com/b',
        title: null,
        description: null,
        h1: null,
    });
});
