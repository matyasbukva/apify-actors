import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const repoRoot = fileURLToPath(new URL('..', import.meta.url));
export const actorsDir = join(repoRoot, 'actors');
export const TEMPLATE = '_template';

/** Actor names are lowercase words joined by single hyphens, as Apify requires in URLs. */
export const ACTOR_NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * Directories under actors/ that contain an Actor definition.
 * Names starting with "_" (the template) are never deployed and are left out by default.
 */
export function listActors({ includeTemplate = false, dir = actorsDir } = {}) {
    if (!existsSync(dir)) return [];
    return readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .filter((name) => existsSync(join(dir, name, '.actor', 'actor.json')))
        .filter((name) => includeTemplate || !name.startsWith('_'))
        .sort();
}

/** Paths that affect every Actor's tests when they change. */
const SHARED = [/^scripts\//, /^\.github\//, /^package\.json$/];

/**
 * Decide which Actors to test and which to deploy.
 *
 * @param {object} options
 * @param {'push' | 'pull_request' | 'workflow_dispatch' | string} options.event
 * @param {string[] | null} options.files Changed paths, or null when the diff is unknown (first push).
 * @param {string} [options.requested] Actor named in a manual run; empty or "all" means every Actor.
 * @param {string[]} options.deployable Actors that may be deployed.
 * @param {string[]} options.testable Actors that can be tested (deployable plus the template).
 * @returns {{ test: string[], deploy: string[] }}
 */
export function plan({ event, files, requested = '', deployable, testable }) {
    if (event === 'workflow_dispatch') {
        const name = requested.trim();
        if (name === '' || name === 'all') return { test: [...testable], deploy: [...deployable] };
        if (!testable.includes(name)) throw new Error(`Unknown Actor "${name}". Known: ${testable.join(', ') || '(none)'}`);
        return { test: [name], deploy: deployable.includes(name) ? [name] : [] };
    }

    const canDeploy = event === 'push';
    if (files === null) return { test: [...testable], deploy: canDeploy ? [...deployable] : [] };

    const touched = new Set();
    for (const file of files) {
        const match = /^actors\/([^/]+)\//.exec(file);
        if (match) touched.add(match[1]);
    }
    const sharedChanged = files.some((file) => SHARED.some((pattern) => pattern.test(file)));

    return {
        test: sharedChanged ? [...testable] : testable.filter((name) => touched.has(name)),
        // Shared tooling does not change what an Actor ships, so only its own files trigger a deploy.
        deploy: canDeploy ? deployable.filter((name) => touched.has(name)) : [],
    };
}
