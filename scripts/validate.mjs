#!/usr/bin/env node
/**
 * Structural checks for every Actor in the repository. Run with `npm run validate`.
 * Catches the mistakes that would otherwise only surface as a failed build on Apify.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ACTOR_NAME, actorsDir, listActors, TEMPLATE } from './lib.mjs';

const FIELD_TYPES = new Set(['string', 'array', 'object', 'boolean', 'integer']);

function readJson(path, problems, label) {
    if (!existsSync(path)) {
        problems.push(`${label} is missing`);
        return null;
    }
    try {
        return JSON.parse(readFileSync(path, 'utf8'));
    } catch (error) {
        problems.push(`${label} is not valid JSON: ${error.message}`);
        return null;
    }
}

export function validateActor(name, dir = actorsDir) {
    const problems = [];
    const root = join(dir, name);
    const isTemplate = name === TEMPLATE;

    const actor = readJson(join(root, '.actor', 'actor.json'), problems, '.actor/actor.json');
    if (actor) {
        if (actor.actorSpecification !== 1) problems.push('actor.json: actorSpecification must be 1');
        if (typeof actor.name !== 'string' || !ACTOR_NAME.test(actor.name)) {
            problems.push('actor.json: name must be lowercase words joined by hyphens');
        } else if (!isTemplate && actor.name !== name) {
            problems.push(`actor.json: name "${actor.name}" must match the directory name "${name}"`);
        }
        if (typeof actor.version !== 'string' || !/^\d+\.\d+$/.test(actor.version)) {
            problems.push('actor.json: version must look like "0.1"');
        }
        for (const key of ['title', 'description']) {
            if (typeof actor[key] !== 'string' || actor[key].trim() === '') problems.push(`actor.json: ${key} is required`);
        }
        if (!isTemplate && typeof actor.description === 'string' && actor.description.length > 300) {
            problems.push('actor.json: description is longer than 300 characters');
        }
        // An explicit memory ceiling keeps platform costs, and so the margin, predictable.
        if (!Number.isInteger(actor.maxMemoryMbytes)) problems.push('actor.json: maxMemoryMbytes is required');
        if (
            Number.isInteger(actor.minMemoryMbytes) &&
            Number.isInteger(actor.maxMemoryMbytes) &&
            actor.minMemoryMbytes > actor.maxMemoryMbytes
        ) {
            problems.push('actor.json: minMemoryMbytes is larger than maxMemoryMbytes');
        }
        if (!isTemplate && actor.name === 'template-actor') problems.push('actor.json: still uses the template name');
    }

    const inputPath = actor?.inputSchema ?? actor?.input ?? './input_schema.json';
    const input =
        typeof inputPath === 'string'
            ? readJson(join(root, '.actor', inputPath), problems, `.actor/${inputPath}`)
            : inputPath;
    if (input) {
        if (input.type !== 'object') problems.push('input schema: type must be "object"');
        if (input.schemaVersion !== 1) problems.push('input schema: schemaVersion must be 1');
        if (typeof input.title !== 'string' || input.title.trim() === '') problems.push('input schema: title is required');
        const properties = input.properties ?? {};
        for (const [key, field] of Object.entries(properties)) {
            if (!FIELD_TYPES.has(field.type)) problems.push(`input schema: ${key} has an unsupported type`);
            if (!field.title) problems.push(`input schema: ${key} needs a title`);
            if (!field.description) problems.push(`input schema: ${key} needs a description`);
            if (['string', 'array', 'object'].includes(field.type) && !field.editor) {
                problems.push(`input schema: ${key} needs an editor`);
            }
        }
        for (const key of input.required ?? []) {
            if (!(key in properties)) problems.push(`input schema: required field ${key} is not defined`);
            else if ('default' in properties[key]) problems.push(`input schema: ${key} is required and has a default`);
        }
    }

    if (!existsSync(join(root, 'Dockerfile')) && !existsSync(join(root, '.actor', 'Dockerfile'))) {
        problems.push('Dockerfile is missing');
    }

    // Without it `apify push` uploads tests and fixtures, and the Actor object grows past
    // what a session can read back through the API.
    const ignorePath = join(root, '.actorignore');
    if (!existsSync(ignorePath)) {
        problems.push('.actorignore is missing (it keeps tests and fixtures out of the upload)');
    } else {
        const ignored = new Set(
            readFileSync(ignorePath, 'utf8')
                .split('\n')
                .map((line) => line.trim().replace(/\/$/, '')),
        );
        for (const entry of ['test', 'smoke']) {
            if (!ignored.has(entry)) problems.push(`.actorignore must list "${entry}"`);
        }
    }

    const readmePath = join(root, 'README.md');
    if (!existsSync(readmePath)) {
        problems.push('README.md is missing');
    } else if (!isTemplate) {
        const readme = readFileSync(readmePath, 'utf8');
        if (/TEMPLATE-README|Template Actor/.test(readme)) {
            problems.push('README.md is still the template placeholder (it is the Store listing)');
        } else if (readme.split(/\s+/).length < 300) {
            problems.push('README.md is shorter than 300 words (it is the Store listing)');
        }
    }

    const pkg = readJson(join(root, 'package.json'), problems, 'package.json');
    if (pkg) {
        if (!pkg.scripts?.start) problems.push('package.json: "start" script is required');
        if (!pkg.scripts?.test) problems.push('package.json: "test" script is required');
        if (!existsSync(join(root, 'package-lock.json'))) problems.push('package-lock.json is missing (run npm install)');
    }

    return problems;
}

if (import.meta.url === `file://${process.argv[1]}`) {
    const names = listActors({ includeTemplate: true });
    let failed = 0;
    for (const name of names) {
        const problems = validateActor(name);
        if (problems.length === 0) {
            console.log(`ok    ${name}`);
        } else {
            failed += 1;
            console.log(`FAIL  ${name}`);
            for (const problem of problems) console.log(`      - ${problem}`);
        }
    }
    if (names.length === 0) console.log('No Actors found.');
    process.exit(failed === 0 ? 0 : 1);
}
