#!/usr/bin/env node
/**
 * Create a new Actor from the template: `npm run new-actor -- <name> ["Title"]`.
 */
import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

import { ACTOR_NAME, actorsDir, TEMPLATE } from './lib.mjs';

const SKIP = new Set(['node_modules', 'storage', 'apify_storage', 'crawlee_storage']);

export function createActor(name, title, dir = actorsDir) {
    if (!ACTOR_NAME.test(name ?? '')) {
        throw new Error('Name must be lowercase words joined by hyphens, for example "ad-library-scraper".');
    }
    const target = join(dir, name);
    if (existsSync(target)) throw new Error(`actors/${name} already exists.`);

    cpSync(join(dir, TEMPLATE), target, {
        recursive: true,
        filter: (source) => !SKIP.has(basename(source)),
    });

    const displayTitle =
        title ??
        name
            .split('-')
            .map((word) => word[0].toUpperCase() + word.slice(1))
            .join(' ');

    const edit = (file, change) => {
        const path = join(target, file);
        if (!existsSync(path)) return;
        const json = JSON.parse(readFileSync(path, 'utf8'));
        change(json);
        writeFileSync(path, `${JSON.stringify(json, null, 4)}\n`);
    };

    edit('.actor/actor.json', (json) => {
        json.name = name;
        json.title = displayTitle;
        json.version = '0.1';
    });
    edit('.actor/input_schema.json', (json) => {
        json.title = `${displayTitle} input`;
    });
    edit('package.json', (json) => {
        json.name = name;
        json.description = displayTitle;
    });
    edit('package-lock.json', (json) => {
        json.name = name;
        if (json.packages?.['']) json.packages[''].name = name;
    });

    const readmePath = join(target, 'README.md');
    writeFileSync(readmePath, readFileSync(readmePath, 'utf8').replaceAll('Template Actor', displayTitle));

    return target;
}

if (import.meta.url === `file://${process.argv[1]}`) {
    const [name, title] = process.argv.slice(2);
    try {
        createActor(name, title);
        console.log(`Created actors/${name}. Next: write src/parse.js, the fixtures, the schemas and the README.`);
    } catch (error) {
        console.error(error.message);
        process.exit(1);
    }
}
