import { clean, htmlToText, job } from '../normalize.js';

/** "FullTime" -> "Full time" */
function humanize(value) {
    const text = clean(value);
    if (!text) return null;
    const spaced = text.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
    return spaced[0].toUpperCase() + spaced.slice(1);
}

/**
 * Ashby public job postings API (documented, no authentication):
 * GET /posting-api/job-board/{board}?includeCompensation=true
 */
export const ashby = {
    id: 'ashby',
    label: 'Ashby',
    defaultBase: 'https://api.ashbyhq.com',

    /** Job board name from a public Ashby URL, or null. */
    slugFromUrl(url) {
        if (url.hostname !== 'jobs.ashbyhq.com') return null;
        const first = url.pathname.split('/').filter(Boolean)[0];
        return first ? decodeURIComponent(first) : null;
    },

    listUrl(slug, base = this.defaultBase) {
        return `${base}/posting-api/job-board/${encodeURIComponent(slug)}?includeCompensation=true`;
    },

    parse(body, slug) {
        const jobs = Array.isArray(body?.jobs) ? body.jobs : [];
        return jobs
            .filter((item) => item.isListed !== false)
            .map((item) => {
                const components = item.compensation?.summaryComponents ?? [];
                const salary = components.find((part) => part?.compensationType === 'Salary') ?? null;
                const html = clean(item.descriptionHtml) ? item.descriptionHtml : null;
                return job({
                    id: `ashby:${slug}:${item.id}`,
                    source: 'ashby',
                    company: slug,
                    title: item.title,
                    department: item.department,
                    team: item.team,
                    location: item.location,
                    locations: (item.secondaryLocations ?? []).map((place) => place?.location),
                    country: item.address?.postalAddress?.addressCountry,
                    remote: typeof item.isRemote === 'boolean' ? item.isRemote : undefined,
                    workplaceType: item.workplaceType,
                    employmentType: humanize(item.employmentType),
                    salaryMin: salary?.minValue,
                    salaryMax: salary?.maxValue,
                    salaryCurrency: salary?.currencyCode,
                    salaryInterval: salary?.interval,
                    postedAt: item.publishedAt,
                    url: item.jobUrl,
                    applyUrl: item.applyUrl,
                    descriptionText: clean(item.descriptionPlain) ? item.descriptionPlain.trim() : htmlToText(html),
                    descriptionHtml: html,
                });
            });
    },
};
