#!/usr/bin/env node
/**
 * Reads the dataset of a smoke run from a JSON file and prints a compact report.
 * Exits with an error when the run returned nothing. Used by CI after a deploy:
 *   node scripts/smoke-report.mjs <dataset.json>
 */
import { readFileSync } from 'node:fs';

const raw = readFileSync(process.argv[2], 'utf8');
// The CLI may print other lines around the JSON: fall back to the first line that opens an array.
function parseItems(text) {
    try {
        return JSON.parse(text.trim());
    } catch {
        const match = /^\[/m.exec(text);
        const end = text.lastIndexOf(']');
        return match && end > match.index ? JSON.parse(text.slice(match.index, end + 1)) : [];
    }
}
const parsed = parseItems(raw);
const items = Array.isArray(parsed) ? parsed : [];

const short = (value, length) => (value === null || value === undefined ? '-' : String(value).slice(0, length));

const bySource = {};
for (const item of items) bySource[item.source ?? '?'] = (bySource[item.source ?? '?'] ?? 0) + 1;
console.log(`items: ${items.length} | by source: ${JSON.stringify(bySource)}`);

const nullCounts = {};
for (const item of items) {
    for (const [key, value] of Object.entries(item)) {
        if (value === null || (Array.isArray(value) && value.length === 0)) nullCounts[key] = (nullCounts[key] ?? 0) + 1;
    }
}
console.log(`empty fields (count of ${items.length}): ${JSON.stringify(nullCounts)}`);

for (const item of items) {
    const pay = item.salaryMin === null ? '-' : `${item.salaryMin}-${item.salaryMax} ${item.salaryCurrency}/${item.salaryInterval}`;
    console.log(
        [
            short(item.source, 10),
            short(item.company, 14),
            short(item.title, 38),
            short(item.location, 24),
            `remote=${item.remote}`,
            short(item.employmentType, 10),
            pay,
            short(item.postedAt, 10),
            `desc=${item.descriptionText?.length ?? 0}`,
            item.url ? 'url' : 'NO-URL',
        ].join(' | '),
    );
}

if (items.length === 0) {
    console.error('Smoke run returned no items.');
    process.exit(1);
}
