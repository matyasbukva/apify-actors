import { setTimeout as sleep } from 'node:timers/promises';

import { Actor, log } from 'apify';

import { createFilter } from './filter.js';
import { redactEmails } from './normalize.js';
import { DETECTABLE, resolveCompanies } from './resolve.js';
import { SEEN_STORE, nextIds, onlyUnseen, readIds, seenKey } from './seen.js';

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
    onlyNewJobs = false,
    memoryName = '',
    // Undocumented, for maintenance: stores a trimmed raw response per board in the key-value store.
    debugRawSamples = false,
} = input;

const { targets, errors } = resolveCompanies(companies);
for (const error of errors) log.warning(`Skipping "${error.input}": ${error.error}.`);
if (targets.length === 0) {
    await Actor.fail('Input "companies" must contain at least one company name or job board URL.');
}

const keep = createFilter(input);

// "Only new jobs": a named store keeps, per company, the IDs already delivered.
const seenStore = onlyNewJobs ? await Actor.openKeyValueStore(SEEN_STORE) : null;
let skippedSeen = 0;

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

/**
 * One HTTP request with retries. Returns null for 404 (the board does not exist),
 * retries on network errors, 429 and 5xx.
 */
async function request(url, { method = 'GET', body, accept = 'application/json', as = 'json', notFound = [] } = {}, attempts = 5) {
    for (let attempt = 1; ; attempt += 1) {
        let wait = RETRY_BASE_MS * 2 ** (attempt - 1);
        let response;
        try {
            response = await fetch(url, {
                method,
                headers: {
                    accept,
                    'user-agent': USER_AGENT,
                    ...(body === undefined ? {} : { 'content-type': 'application/json' }),
                },
                body: body === undefined ? undefined : JSON.stringify(body),
                signal: AbortSignal.timeout(30_000),
            });
        } catch (error) {
            if (attempt >= attempts) throw new Error(`network error (${error.message})`);
            await sleep(wait);
            continue;
        }
        if (response.status === 404 || response.status === 410 || notFound.includes(response.status)) return null;
        if (response.ok) {
            try {
                return as === 'text' ? await response.text() : await response.json();
            } catch {
                throw new Error('the job board returned an unreadable response');
            }
        }
        // Rate limits get more patience than errors: Workday in particular slows down shared
        // cloud addresses for a minute or so.
        const limit = response.status === 429 ? attempts + 2 : attempts;
        if ((response.status === 429 || response.status >= 500) && attempt < limit) {
            // Rate limits: wait at least what the server asks for, and longer than for errors.
            const asked = Number(response.headers.get('retry-after'));
            if (response.status === 429) {
                wait = Math.min(Math.max(wait * 2, Number.isFinite(asked) ? asked * 1000 : 0), TEST_BASE ? 50 : 30_000);
            }
            await response.body?.cancel().catch(() => {});
            await sleep(wait);
            continue;
        }
        throw new Error(`the job board answered with HTTP ${response.status}`);
    }
}

const http = {
    getJson: (url) => request(url),
    getText: (url) => request(url, { accept: 'application/xml, text/xml, */*', as: 'text' }),
    postJson: (url, body, options = {}) => request(url, { method: 'POST', body, ...options }),
};

// Fields that can name a person (a recruiter, a hiring manager). Never stored, not even in samples.
const PERSONAL_KEYS = new Set(['creator', 'recruiter', 'hiringManager', 'hiring_manager', 'contact', 'contactPerson']);

/** Keep the first two jobs of a raw response, with email addresses and named people removed. */
function trimSample(body) {
    if (typeof body === 'string') {
        // XML: keep the first two positions.
        const positions = body.match(/<position>[\s\S]*?<\/position>/g) ?? [];
        const head = body.slice(0, body.indexOf('<position>') === -1 ? body.length : body.indexOf('<position>'));
        return redactEmails(positions.length > 0 ? `${head}${positions.slice(0, 2).join('\n')}\n</workzag-jobs>\n` : body);
    }
    let sample = body;
    if (Array.isArray(body)) sample = body.slice(0, 2);
    else {
        for (const key of ['jobs', 'content', 'offers', 'jobPostings']) {
            if (Array.isArray(body?.[key])) sample = { ...sample, [key]: body[key].slice(0, 2) };
        }
    }
    const json = JSON.stringify(sample, (key, value) => (PERSONAL_KEYS.has(key) ? undefined : value));
    return JSON.parse(redactEmails(json));
}

async function storeSample(name, body) {
    if (!debugRawSamples) return;
    const key = `RAW-${name}`.replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 200);
    const sample = trimSample(body);
    await Actor.setValue(key, sample, typeof sample === 'string' ? { contentType: 'text/xml; charset=utf-8' } : undefined);
}

// Without filters there is no point reading more jobs of a company than can be saved.
// With "only new jobs" the full list is needed to know which jobs are still open.
const perCompanyLimit = keep.keepsAll && !onlyNewJobs ? Math.min(maxItemsPerCompany > 0 ? maxItemsPerCompany : Infinity, maxItems) : Infinity;

async function loadFrom(system, slug) {
    const base = baseFor(system);
    let body;
    if (system.load) body = await system.load(slug, http, base, { limit: perCompanyLimit });
    else if (system.format === 'xml') body = await http.getText(system.listUrl(slug, base));
    else body = await http.getJson(system.listUrl(slug, base));
    if (body === null) return null;
    const jobs = system.parse(body, slug);
    // A parser returns null when the answer is not a job board at all (for example an HTML page).
    if (jobs === null) return null;
    await storeSample(`${system.id}-${slug}`, body);
    const total = typeof body === 'string' ? jobs.length : Number(body?.total ?? body?.totalFound) || jobs.length;
    return { system, slug, jobs, total: Math.max(total, jobs.length) };
}

/**
 * Load every open job of one company. A bare company name is looked up on all
 * systems at once; the first one, in order, that has jobs wins.
 */
async function loadCompany(target) {
    if (target.system) return loadFrom(target.system, target.slug);

    const settled = await Promise.allSettled(DETECTABLE.map((system) => loadFrom(system, target.slug)));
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

/**
 * Some systems list jobs without their descriptions and need one more request per job.
 * Only jobs that can still be saved are fetched, a few at a time. A job whose detail
 * cannot be loaded is kept without a description.
 */
async function withDetails(system, slug, jobs) {
    const room = Math.max(0, Math.min(maxItems - saved, affordableItems()));
    const wanted = jobs.slice(0, room);
    let sampled = false;
    let missing = 0;
    const out = new Array(wanted.length);
    let next = 0;
    async function detailWorker() {
        while (next < wanted.length && !stopReason) {
            const index = next++;
            const item = wanted[index];
            try {
                const body = await http.getJson(system.detailUrl(item.__ref, slug, baseFor(system)));
                if (body === null) throw new Error('not found');
                // Sample the first job's detail, so it matches the first job of the list sample.
                if (index === 0 && !sampled) {
                    sampled = true;
                    await storeSample(`${system.id}-${slug}-detail`, body);
                }
                out[index] = system.applyDetail(item, body);
            } catch {
                missing += 1;
                out[index] = item;
            }
        }
    }
    await Promise.all(Array.from({ length: Math.min(4, wanted.length) }, detailWorker));
    if (missing > 0) log.warning(`${slug} (${system.label}): ${missing} job description${missing === 1 ? '' : 's'} could not be loaded.`);
    return out.filter(Boolean);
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

    let jobs = result.jobs.filter(keep);
    let key = null;
    let seen = null;
    if (seenStore) {
        key = seenKey(memoryName, result.system.id, result.slug);
        seen = readIds(await seenStore.getValue(key));
        const fresh = onlyUnseen(jobs, seen);
        skippedSeen += jobs.length - fresh.length;
        jobs = fresh;
    }
    if (maxItemsPerCompany > 0) jobs = jobs.slice(0, maxItemsPerCompany);
    if (result.system.hasDetails && includeDescription && jobs.length > 0) {
        jobs = await withDetails(result.system, result.slug, jobs);
    }

    const scrapedAt = new Date().toISOString();
    jobs = jobs.map(({ __ref, ...item }) => ({
        ...item,
        descriptionText: includeDescription ? item.descriptionText : null,
        descriptionHtml: includeDescription && includeDescriptionHtml ? item.descriptionHtml : null,
        scrapedAt,
    }));

    const count = await withLock(() => save(jobs));
    if (count > 0) companiesWithJobs += 1;
    if (seenStore) {
        const ids = nextIds(seen, result.jobs.map((job) => job.id), jobs.slice(0, count).map((job) => job.id));
        await seenStore.setValue(key, { updatedAt: new Date().toISOString(), ids });
    }
    log.info(
        `${target.input} (${result.system.label}): ${result.total} open jobs, ${jobs.length} ${seenStore ? 'new and ' : ''}matched, ${count} saved.`,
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
if (seenStore) summary.push(`${skippedSeen} already delivered in earlier runs skipped`);
if (notFound > 0) summary.push(`${notFound} not found`);
if (failed > 0) summary.push(`${failed} failed`);
if (errors.length > 0) summary.push(`${errors.length} invalid input${errors.length === 1 ? '' : 's'} skipped`);
if (stopReason) summary.push(`stopped because ${stopReason}`);

await Actor.exit(`${summary.join(', ')}.`);
