import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { actorsDir, listActors, plan, TEMPLATE } from '../lib.mjs';
import { createActor } from '../new-actor.mjs';
import { validateActor } from '../validate.mjs';

const deployable = ['alpha', 'beta'];
const testable = [TEMPLATE, 'alpha', 'beta'];
const base = { deployable, testable };

test('push: only Actors with changed files are tested and deployed', () => {
    const result = plan({ ...base, event: 'push', files: ['actors/alpha/src/main.js', 'README.md'] });
    assert.deepEqual(result, { test: ['alpha'], deploy: ['alpha'] });
});

test('push: the template is tested but never deployed', () => {
    const result = plan({ ...base, event: 'push', files: ['actors/_template/src/main.js'] });
    assert.deepEqual(result, { test: [TEMPLATE], deploy: [] });
});

test('push: shared tooling changes test everything and deploy nothing', () => {
    const result = plan({ ...base, event: 'push', files: ['scripts/lib.mjs'] });
    assert.deepEqual(result, { test: testable, deploy: [] });
});

test('push: documentation-only changes do nothing', () => {
    const result = plan({ ...base, event: 'push', files: ['docs/operations.md', 'PORTFOLIO.md'] });
    assert.deepEqual(result, { test: [], deploy: [] });
});

test('push: an unknown diff tests and deploys everything', () => {
    const result = plan({ ...base, event: 'push', files: null });
    assert.deepEqual(result, { test: testable, deploy: deployable });
});

test('pull request: changed Actors are tested and nothing is deployed', () => {
    const result = plan({ ...base, event: 'pull_request', files: ['actors/beta/README.md'] });
    assert.deepEqual(result, { test: ['beta'], deploy: [] });
});

test('manual run: one named Actor, all, and unknown names', () => {
    assert.deepEqual(plan({ ...base, event: 'workflow_dispatch', files: [], requested: 'beta' }), {
        test: ['beta'],
        deploy: ['beta'],
    });
    assert.deepEqual(plan({ ...base, event: 'workflow_dispatch', files: [], requested: 'all' }), {
        test: testable,
        deploy: deployable,
    });
    assert.deepEqual(plan({ ...base, event: 'workflow_dispatch', files: [], requested: TEMPLATE }), {
        test: [TEMPLATE],
        deploy: [],
    });
    assert.throws(() => plan({ ...base, event: 'workflow_dispatch', files: [], requested: 'nope' }), /Unknown Actor/);
});

test('the template passes validation', () => {
    assert.deepEqual(validateActor(TEMPLATE), []);
});

test('listActors leaves the template out unless asked', () => {
    assert.ok(!listActors().includes(TEMPLATE));
    assert.ok(listActors({ includeTemplate: true }).includes(TEMPLATE));
});

test('new-actor creates a renamed copy that only lacks its own README', () => {
    const dir = mkdtempSync(join(tmpdir(), 'actors-'));
    try {
        cpSync(join(actorsDir, TEMPLATE), join(dir, TEMPLATE), {
            recursive: true,
            filter: (source) => !source.includes('node_modules'),
        });
        createActor('price-watch', undefined, dir);

        assert.deepEqual(listActors({ dir }), ['price-watch']);
        assert.throws(() => createActor('price-watch', undefined, dir), /already exists/);
        assert.throws(() => createActor('Bad Name', undefined, dir), /lowercase/);

        // Everything structural is valid; the README still has to be written for the listing.
        const problems = validateActor('price-watch', dir);
        assert.deepEqual(problems, ['README.md is still the template placeholder (it is the Store listing)']);

        // Tests and fixtures must stay out of the upload to Apify.
        rmSync(join(dir, 'price-watch', '.actorignore'));
        assert.ok(validateActor('price-watch', dir).some((problem) => problem.includes('.actorignore is missing')));
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
});
