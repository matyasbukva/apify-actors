/**
 * Pure extraction logic. Everything that turns a fetched page into result
 * items lives here, so it can be unit-tested against saved fixtures without
 * touching the network or the Apify platform.
 */

/** Collapse whitespace and return null for empty values. */
export function clean(value) {
    if (typeof value !== 'string') return null;
    const text = value.replace(/\s+/g, ' ').trim();
    return text === '' ? null : text;
}

/**
 * @param {import('cheerio').CheerioAPI} $ Parsed page.
 * @param {string} url Final URL of the page.
 * @returns {{ url: string, title: string | null, description: string | null, h1: string | null }}
 */
export function extractPage($, url) {
    return {
        url,
        title: clean($('title').first().text()),
        description: clean($('meta[name="description"]').attr('content')),
        h1: clean($('h1').first().text()),
    };
}
