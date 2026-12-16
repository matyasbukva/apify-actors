import { clean, htmlToText, job, toIso } from '../normalize.js';

const PAGE = 20; // Workday rejects larger pages.
const MAX_JOBS = 5000;

/** "tenant.wd5/Site" -> parts, or null. */
function parts(slug) {
    const match = /^([a-z0-9][a-z0-9-]*)\.(wd\d{1,3})\/([A-Za-z0-9_-]+)$/i.exec(slug);
    return match ? { tenant: match[1].toLowerCase(), cluster: match[2].toLowerCase(), site: match[3] } : null;
}

/** "Posted 3 Days Ago" -> an approximate ISO date, relative to now. */
export function approximatePosted(text, now = Date.now()) {
    const value = clean(text)?.toLowerCase();
    if (!value) return null;
    const day = 24 * 60 * 60 * 1000;
    if (value.includes('today')) return new Date(now).toISOString();
    if (value.includes('yesterday')) return new Date(now - day).toISOString();
    const days = /(\d+)\+?\s*days?/.exec(value);
    return days ? new Date(now - Number(days[1]) * day).toISOString() : null;
}

/**
 * Workday career sites. Every site on myworkdayjobs.com is served by the same public JSON
 * endpoints that its own search page calls (no login):
 * POST /wday/cxs/{tenant}/{site}/jobs                 list, 20 per page
 * GET  /wday/cxs/{tenant}/{site}{externalPath}        one job with its description
 */
export const workday = {
    id: 'workday',
    label: 'Workday',
    defaultBase: null,
    hasDetails: true,
    // A Workday site cannot be guessed from a company name: it needs the career site URL.
    detectable: false,
    slugPattern: /^[a-z0-9][a-z0-9-]*\.wd\d{1,3}\/[A-Za-z0-9_-]+$/i,

    /** "tenant.wd5/Site" from https://tenant.wd5.myworkdayjobs.com/en-US/Site/..., or null. */
    slugFromUrl(url) {
        const host = /^([a-z0-9][a-z0-9-]*)\.(wd\d{1,3})\.myworkdayjobs\.com$/i.exec(url.hostname);
        if (!host) return null;
        const segments = url.pathname.split('/').filter(Boolean);
        // Skip a locale such as "en-US" and the "wday/cxs/tenant" prefix of an API URL.
        let rest = segments;
        if (rest[0] === 'wday' && rest[1] === 'cxs') rest = rest.slice(3);
        else if (/^[a-z]{2}(?:-[A-Za-z]{2})?$/.test(rest[0] ?? '')) rest = rest.slice(1);
        const site = rest[0];
        if (!site || !/^[A-Za-z0-9_-]+$/.test(site)) return null;
        return `${host[1].toLowerCase()}.${host[2].toLowerCase()}/${site}`;
    },

    host(slug, base) {
        const p = parts(slug);
        const origin = `${p.tenant}.${p.cluster}.myworkdayjobs.com`;
        return base ? `${base}/${origin}` : `https://${origin}`;
    },

    apiRoot(slug, base) {
        const p = parts(slug);
        return `${this.host(slug, base)}/wday/cxs/${p.tenant}/${p.site}`;
    },

    /** All pages of the list. Returns null when the site does not exist. */
    async load(slug, http, base, { limit = Infinity } = {}) {
        if (!parts(slug)) return null;
        const url = `${this.apiRoot(slug, base)}/jobs`;
        // An unknown tenant or site answers 422, not 404.
        const page = (offset) =>
            http.postJson(url, { appliedFacets: {}, limit: PAGE, offset, searchText: '' }, { notFound: [422] });
        const first = await page(0);
        if (first === null) return null;
        const postings = Array.isArray(first?.jobPostings) ? [...first.jobPostings] : [];
        // Workday reports the total on the first page only.
        // Without filters only as many jobs as can be saved are read.
        const total = Math.min(Number(first?.total) || 0, MAX_JOBS, limit);
        const offsets = [];
        for (let offset = PAGE; offset < total; offset += PAGE) offsets.push(offset);
        // Two pages at a time: Workday answers 429 to faster clients.
        for (let i = 0; i < offsets.length; i += 2) {
            const pages = await Promise.all(offsets.slice(i, i + 2).map(page));
            for (const body of pages) postings.push(...(Array.isArray(body?.jobPostings) ? body.jobPostings : []));
        }
        return { total: first?.total ?? postings.length, jobPostings: postings };
    },

    parse(body, slug, now = Date.now()) {
        const p = parts(slug);
        const postings = Array.isArray(body?.jobPostings) ? body.jobPostings : [];
        const seen = new Set();
        const out = [];
        for (const item of postings) {
            const path = clean(item?.externalPath);
            if (!path || seen.has(path)) continue;
            seen.add(path);
            const reqId = Array.isArray(item.bulletFields) ? clean(item.bulletFields[0]) : null;
            const location = clean(item.locationsText);
            const parsed = job({
                id: `workday:${slug}:${reqId ?? path.split('/').pop()}`,
                source: 'workday',
                company: p?.tenant ?? slug,
                title: item.title,
                // "2 Locations" says how many, not where; the detail call has the names.
                location: location && /^\d+ locations?$/i.test(location) ? null : location,
                workplaceType: item.remoteType,
                postedAt: approximatePosted(item.postedOn, now),
                url: `${this.host(slug).replace(/\/$/, '')}/${p?.site}${path}`,
            });
            out.push({ ...parsed, __ref: path });
        }
        return out;
    },

    detailUrl(ref, slug, base) {
        return `${this.apiRoot(slug, base)}${ref}`;
    },

    /** Merge the detail answer of one job into its job. */
    applyDetail(item, body) {
        const info = body?.jobPostingInfo ?? {};
        const html = clean(info.jobDescription) ? info.jobDescription : null;
        const fresh = job({
            ...item,
            companyName: body?.hiringOrganization?.name,
            location: info.location ?? item.location,
            locations: [info.location, ...(Array.isArray(info.additionalLocations) ? info.additionalLocations : [])],
            country: info.country?.descriptor,
            workplaceType: info.remoteType ?? item.workplaceType,
            employmentType: info.timeType,
            postedAt: toIso(info.startDate) ?? item.postedAt,
            url: info.externalUrl ?? item.url,
            applyUrl: info.externalUrl ? `${info.externalUrl.replace(/\/$/, '')}/apply` : item.applyUrl,
            descriptionText: htmlToText(html),
            descriptionHtml: html,
        });
        return { ...fresh, __ref: item.__ref };
    },
};
