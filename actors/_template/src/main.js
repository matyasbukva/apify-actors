import { CheerioCrawler } from '@crawlee/cheerio';
import { Actor, log } from 'apify';

import { extractPage } from './parse.js';

// Synthetic pay-per-event event that Apify charges for every item pushed to the
// default dataset. If an Actor is monetized with a custom per-result event
// instead, pass that name to Actor.pushData() and use it here.
const ITEM_EVENT = 'apify-default-dataset-item';

await Actor.init();

const input = (await Actor.getInput()) ?? {};
const { startUrls = [], maxItems = 100, maxConcurrency = 10, proxyConfiguration: proxyInput } = input;

if (!Array.isArray(startUrls) || startUrls.length === 0) {
    await Actor.fail('Input "startUrls" must contain at least one URL.');
}

// A proxy costs money and comes out of the Actor's margin, so it is opt-in.
const wantsProxy = Boolean(proxyInput?.useApifyProxy || proxyInput?.proxyUrls?.length);
const proxyConfiguration = wantsProxy ? await Actor.createProxyConfiguration(proxyInput) : undefined;

// How many more results the user's spending limit still pays for.
// Infinity when the run is not pay-per-event or has no limit.
const charging = Actor.getChargingManager();
const affordableItems = () => charging.calculateMaxEventChargeCountWithinLimit(ITEM_EVENT);

// Own tallies: dataset info lags on the platform, so never count from it.
let saved = 0;
let reserved = 0;
let failed = 0;
let stopReason = null;

const BUDGET_REACHED = 'the maximum charge set for this run was reached';

const crawler = new CheerioCrawler({
    proxyConfiguration,
    maxConcurrency,
    maxRequestRetries: 3,
    requestHandlerTimeoutSecs: 60,
    async requestHandler({ request, $ }) {
        if (stopReason) return;

        // Reserve a slot before any await, so parallel handlers can overshoot
        // neither maxItems nor the budget. Never deliver a result the user did not pay for.
        const inFlight = reserved - saved;
        if (reserved >= maxItems) stopReason = `the limit of ${maxItems} results was reached`;
        else if (inFlight >= affordableItems()) stopReason = BUDGET_REACHED;
        if (stopReason) {
            crawler.stop(`Stopping: ${stopReason}.`);
            return;
        }
        reserved += 1;

        const item = {
            ...extractPage($, request.loadedUrl ?? request.url),
            scrapedAt: new Date().toISOString(),
        };

        // The charge happens together with the save, never before it.
        const charge = await Actor.pushData(item);
        saved += 1;

        if (charge?.eventChargeLimitReached || affordableItems() <= 0) stopReason = BUDGET_REACHED;
        else if (saved >= maxItems) stopReason = `the limit of ${maxItems} results was reached`;
        if (stopReason) crawler.stop(`Stopping: ${stopReason}.`);
    },
    failedRequestHandler({ request }, error) {
        failed += 1;
        log.warning(`Request failed and will not be retried: ${request.url}`, { error: error?.message });
    },
});

// Finish quickly and cheaply when the user aborts the run.
Actor.on('aborting', () => {
    stopReason ??= 'the run was aborted';
    crawler.stop('Stopping: the run was aborted.');
});

await crawler.run(startUrls);

const summary = [`Saved ${saved} result${saved === 1 ? '' : 's'}`];
if (failed > 0) summary.push(`${failed} request${failed === 1 ? '' : 's'} failed`);
if (stopReason) summary.push(`stopped because ${stopReason}`);

await Actor.exit(`${summary.join(', ')}.`);
