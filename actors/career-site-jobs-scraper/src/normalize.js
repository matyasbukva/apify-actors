/**
 * Shared helpers that turn each career system's fields into one common shape.
 * Pure functions only: everything here is unit-tested without the network.
 */
import { load } from 'cheerio';

/** Collapse whitespace and return null for empty or non-string values. */
export function clean(value) {
    if (typeof value !== 'string') return null;
    const text = value.replace(/\s+/g, ' ').trim();
    return text === '' ? null : text;
}

/** Plain text of an HTML fragment, with block elements kept on separate lines. */
export function htmlToText(html) {
    if (typeof html !== 'string' || html.trim() === '') return null;
    const $ = load(`<div id="root">${html}</div>`);
    $('script, style').remove();
    $('br').replaceWith('\n');
    $('p, div, li, h1, h2, h3, h4, h5, h6, tr').each((_, el) => {
        $(el).append('\n');
    });
    const text = $('#root')
        .text()
        .replace(/[ \t ]+/g, ' ')
        .replace(/ ?\n ?/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    return text === '' ? null : text;
}

/** Decode HTML entities once (Greenhouse returns its HTML entity-escaped). */
export function decodeEntities(value) {
    if (typeof value !== 'string' || value === '') return null;
    return load(`<textarea>${value}</textarea>`)('textarea').text();
}

/** ISO 8601 string from an ISO string or a millisecond timestamp; null when invalid. */
export function toIso(value) {
    if (value === null || value === undefined || value === '') return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** A finite number or null. Accepts numeric strings. */
export function toNumber(value) {
    if (value === null || value === undefined || value === '') return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
}

/** Unique non-empty strings, in first-seen order. */
export function uniqueStrings(values) {
    const seen = new Set();
    const out = [];
    for (const value of values ?? []) {
        const text = clean(value);
        if (text && !seen.has(text.toLowerCase())) {
            seen.add(text.toLowerCase());
            out.push(text);
        }
    }
    return out;
}

/** One of "remote", "hybrid", "onsite", or null when the source does not say. */
export function workplaceType(value) {
    const text = clean(value)?.toLowerCase().replace(/[\s_-]/g, '');
    if (!text) return null;
    if (text.includes('remote')) return 'remote';
    if (text.includes('hybrid')) return 'hybrid';
    if (text.includes('onsite') || text.includes('office')) return 'onsite';
    return null;
}

/** "year", "month", "week", "day", "hour", or null. */
export function payInterval(value) {
    const text = clean(value)?.toLowerCase() ?? '';
    for (const [needle, unit] of [
        ['year', 'year'],
        ['annual', 'year'],
        ['month', 'month'],
        ['week', 'week'],
        ['day', 'day'],
        ['dai', 'day'],
        ['hour', 'hour'],
    ]) {
        if (text.includes(needle)) return unit;
    }
    return null;
}

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g;

/**
 * Remove email addresses from free text. Descriptions sometimes name a contact
 * person's address, and this Actor does not pass personal contact details on.
 */
export function redactEmails(text) {
    return typeof text === 'string' ? text.replace(EMAIL, '[email removed]') : null;
}

/**
 * Fill every field of the common job shape, so each record has the same keys
 * whatever the source provided.
 */
export function job(fields) {
    const locations = uniqueStrings([fields.location, ...(fields.locations ?? [])]);
    const type = workplaceType(fields.workplaceType);
    // "Anywhere in Ireland" is how some boards write a remote role.
    const remoteByText = locations.some((place) => /\b(remote|anywhere)\b/i.test(place));
    // An explicit workplace type wins: live Ashby data marks hybrid jobs as isRemote=true.
    let remote = null;
    if (type) remote = type === 'remote';
    else if (typeof fields.remote === 'boolean') remote = fields.remote;
    else if (remoteByText) remote = true;

    return {
        id: fields.id,
        source: fields.source,
        company: fields.company,
        companyName: clean(fields.companyName),
        title: clean(fields.title),
        department: clean(fields.department),
        team: clean(fields.team),
        location: locations[0] ?? null,
        locations,
        country: clean(fields.country),
        remote,
        workplaceType: type ?? (remote === true ? 'remote' : null),
        employmentType: clean(fields.employmentType),
        salaryMin: toNumber(fields.salaryMin),
        salaryMax: toNumber(fields.salaryMax),
        salaryCurrency: clean(fields.salaryCurrency)?.toUpperCase() ?? null,
        salaryInterval: payInterval(fields.salaryInterval),
        postedAt: toIso(fields.postedAt),
        updatedAt: toIso(fields.updatedAt),
        url: clean(fields.url),
        applyUrl: clean(fields.applyUrl) ?? clean(fields.url),
        descriptionText: redactEmails(fields.descriptionText),
        descriptionHtml: redactEmails(fields.descriptionHtml),
    };
}
