#!/usr/bin/env node
/**
 * Used by CI. Prints two GitHub Actions outputs, each a JSON array of Actor directory names:
 *   test=[...]    Actors whose tests should run
 *   deploy=[...]  Actors to push to Apify
 *
 * Environment: EVENT, BEFORE (push), BASE_SHA (pull request), AFTER, REQUESTED (manual run).
 */
import { execFileSync } from 'node:child_process';

import { listActors, plan, repoRoot } from './lib.mjs';

const { EVENT = 'push', BEFORE = '', BASE_SHA = '', AFTER = 'HEAD', REQUESTED = '' } = process.env;

function changedFiles(base, head) {
    if (!base || /^0+$/.test(base)) return null;
    try {
        const out = execFileSync('git', ['diff', '--name-only', base, head], { cwd: repoRoot, encoding: 'utf8' });
        return out.split('\n').filter(Boolean);
    } catch {
        // The base commit is not available (force push, shallow clone): assume everything changed.
        return null;
    }
}

const files = EVENT === 'workflow_dispatch' ? [] : changedFiles(EVENT === 'pull_request' ? BASE_SHA : BEFORE, AFTER);

const result = plan({
    event: EVENT,
    files,
    requested: REQUESTED,
    deployable: listActors(),
    testable: listActors({ includeTemplate: true }),
});

console.log(`test=${JSON.stringify(result.test)}`);
console.log(`deploy=${JSON.stringify(result.deploy)}`);
