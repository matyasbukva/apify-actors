import { setTimeout as sleep } from 'node:timers/promises';

import { Actor, log } from 'apify';

import { createFilter } from './filter.js';
import { redactEmails } from './normalize.js';
import { resolveCompanies, SYSTEMS } from './resolve.js';

// Synthetic pay-per-event event that Apify charges for every item pushed to the
// default dataset. If monetization uses a custom per-job event instead, pass that
// name to Actor.pushData() and use it here.
const ITEM_EVENT = 'apify-default-dataset-item';
const USER_AGENT = 'career-site-jobs-scraper (Apify Actor; reads public job board APIs)';
const BUDGET_REACHED = 'the maximum charge set for this run was reached';

// Tests point the Actor at a local server instead of the real job board APIs.
const TEST_BASE = process.env.CAREER_JOBS_TEST_BASE;
const RETRY_BASE_MS = TEST_BASE ? 10 : 500;
const baseFor = (system) => (TEST_BASE ? `${TEST_BASE}/${system.id}` : undefined);

await Actor.init();

const input = (await Actor.getInput()) ?? {};
const {
    companies = [],
    includeDescription = true,
    includeDescriptionHtml = false,
    maxItems = 1000,
    maxItemsPerCompany = 0,
    maxConcurrency = 5,
    // Undocumented, for maintenance: stores a trimmed raw response per board in the key-value store.
    debugRawSamples = false,
} = input;

const { targets, errors } = resolveCompanies(companies);
for (const error of errors) log.warning(`Skipping "${error.input}": ${error.error}.`);
if (targets.length === 0) {
    await Actor.fail('Input "companies" must contain at least one company name or job board URL.');
}

const keep = createFilter(input);

// How many more jobs the user's spending limit still pays for.
// Infinity when the run is not pay-per-event or has no limit.
const charging = Actor.getChargingManager();
const affordableItems = () => charging.calculateMaxEventChargeCountWithinLimit(ITEM_EVENT);

// Own tallies: dataset info lags on the platform, so never count from it.
let saved = 0;
let companiesWithJobs = 0;
let notFound = 0;
let failed = 0;
let stopReason = null;

/** GET a JSON document. Returns null for 404, retries on 429 and 5xx. */
async function fetchJson(url, attempts = 3) {
    for (let attempt = 1; ; attempt += 1) {
        const wait = RETRY_BASE_MS * 2 ** (attempt - 1);
        let response;
        try {
            response = await fetch(url, {
                headers: { accept: 'application/json', 'user-agent': USER_AGENT },
                signal: AbortSignal.timeout(30_000),
            });
        } catch (error) {
            if (attempt >= attempts) throw new Error(`network error (${error.message})`);
            await sleep(wait);
            continue;
        }
        if (response.status === 404) return null;
        if (response.ok) {
            try {
                return await response.json();
            } catch {
                throw new Error('the job board returned an unreadable response');
            }
        }
        if ((response.status === 429 || response.status >= 500) && attempt < attempts) {
            await sleep(wait);
            continue;
        }
        throw new Error(`the job board answered with HTTP ${response.status}`);
    }
}

/** Keep the first two jobs of a raw response, with email addresses removed. */
function trimSample(body) {
    let sample = body;
    if (Array.isArray(body)) sample = body.slice(0, 2);
    else if (Array.isArray(body?.jobs)) sample = { ...body, jobs: body.jobs.slice(0, 2) };
    return JSON.parse(redactEmails(JSON.stringify(sample)));
}

async function loadFrom(system, slug) {
    const body = await fetchJson(system.listUrl(slug, baseFor(system)));
    if (body === null) return null;
    if (debugRawSamples) {
        const key = `RAW-${system.id}-${slug}`.replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 200);
        await Actor.setValue(key, trimSample(body));
    }
    return { system, jobs: system.parse(body, slug) };
}

/**
 * Load every open job of one company. A bare company name is looked up on all
 * systems at once; the first one, in order, that has jobs wins.
 */
async function loadCompany(target) {
    if (target.system) return loadFrom(target.system, target.slug);

    const settled = await Promise.allSettled(SYSTEMS.map((system) => loadFrom(system, target.slug)));
    const found = settled.filter((entry) => entry.status === 'fulfilled' && entry.value).map((entry) => entry.value);
    const withJobs = found.find((result) => result.jobs.length > 0);
    if (withJobs) return withJobs;

    // Nothing with jobs: if a system could not be reached, "not found" would be a guess.
    const failure = settled.find((entry) => entry.status === 'rejected');
    if (failure) throw failure.reason;
    return found[0] ?? null;
}

// Saving is serialized so that parallel companies can overshoot neither
// maxItems nor the budget. Never deliver a job the user did not pay for.
let lock = Promise.resolve();
function withLock(task) {
    const run = lock.then(task);
    lock = run.catch(() => {});
    return run;
}

async function save(jobs) {
    if (stopReason || jobs.length === 0) return 0;
    const room = maxItems - saved;
    const allowed = Math.min(room, affordableItems());
    if (allowed <= 0) {
        stopReason = room <= 0 ? `the limit of ${maxItems} jobs was reached` : BUDGET_REACHED;
        return 0;
    }
    const batch = jobs.length > allowed ? jobs.slice(0, allowed) : jobs;

    // The charge happens together with the save, never before it.
    const charge = await Actor.pushData(batch);
    saved += batch.length;

    if (saved >= maxItems) stopReason = `the limit of ${maxItems} jobs was reached`;
    else if (charge?.eventChargeLimitReached || affordableItems() <= 0) stopReason = BUDGET_REACHED;
    return batch.length;
}

async function handle(target) {
    let result;
    try {
        result = await loadCompany(target);
    } catch (error) {
        failed += 1;
        log.warning(`Could not load "${target.input}": ${error.message}.`);
        return;
    }
    if (!result) {
        notFound += 1;
        log.warning(`No job board found for "${target.input}". Check the name or paste the career page URL.`);
        return;
    }

    const scrapedAt = new Date().toISOString();
    let jobs = result.jobs.filter(keep);
    if (maxItemsPerCompany > 0) jobs = jobs.slice(0, maxItemsPerCompany);
    jobs = jobs.map((item) => ({
        ...item,
        descriptionText: includeDescription ? item.descriptionText : null,
        descriptionHtml: includeDescription && includeDescriptionHtml ? item.descriptionHtml : null,
        scrapedAt,
    }));

    const count = await withLock(() => save(jobs));
    if (count > 0) companiesWithJobs += 1;
    log.info(
        `${target.input} (${result.system.label}): ${result.jobs.length} open jobs, ${jobs.length} matched, ${count} saved.`,
    );
}

// Finish quickly and cheaply when the user aborts the run.
Actor.on('aborting', () => {
    stopReason ??= 'the run was aborted';
});

const queue = [...targets];
async function worker() {
    while (queue.length > 0 && !stopReason) {
        await handle(queue.shift());
    }
}
const workers = Math.max(1, Math.min(Number(maxConcurrency) || 1, targets.length));
await Promise.all(Array.from({ length: workers }, worker));

const summary = [
    `Saved ${saved} job${saved === 1 ? '' : 's'} from ${companiesWithJobs} of ${targets.length} compan${targets.length === 1 ? 'y' : 'ies'}`,
];
if (notFound > 0) summary.push(`${notFound} not found`);
if (failed > 0) summary.push(`${failed} failed`);
if (errors.length > 0) summary.push(`${errors.length} invalid input${errors.length === 1 ? '' : 's'} skipped`);
if (stopReason) summary.push(`stopped because ${stopReason}`);

await Actor.exit(`${summary.join(', ')}.`);
