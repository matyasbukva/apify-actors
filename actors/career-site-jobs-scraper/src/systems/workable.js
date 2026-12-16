import { clean, htmlToText, job } from '../normalize.js';

/**
 * Workable public jobs widget API (documented for embedding jobs, no authentication):
 * GET /api/v1/widget/accounts/{account}?details=true
 */
export const workable = {
    id: 'workable',
    label: 'Workable',
    defaultBase: 'https://apply.workable.com',

    /** Account name from apply.workable.com/{account} or {account}.workable.com, or null. */
    slugFromUrl(url) {
        if (url.hostname === 'apply.workable.com') {
            const first = url.pathname.split('/').filter(Boolean)[0];
            return first && !['api', 'j'].includes(first) ? first : null;
        }
        const sub = /^([a-z0-9][a-z0-9-]*)\.workable\.com$/i.exec(url.hostname);
        return sub && !['www', 'apply', 'jobs'].includes(sub[1].toLowerCase()) ? sub[1] : null;
    },

    listUrl(slug, base = this.defaultBase) {
        return `${base}/api/v1/widget/accounts/${encodeURIComponent(slug)}?details=true`;
    },

    parse(body, slug) {
        const jobs = Array.isArray(body?.jobs) ? body.jobs : [];
        return jobs.map((item) => {
            const places = (Array.isArray(item.locations) ? item.locations : [])
                .filter((place) => place && place.hidden !== true)
                .map((place) => [place.city, place.region, place.country].map(clean).filter(Boolean).join(', '));
            const main = [item.city, item.state, item.country].map(clean).filter(Boolean).join(', ');
            const html = [item.description, item.requirements, item.benefits].filter((part) => clean(part)).join('\n') || null;
            return job({
                id: `workable:${slug}:${item.shortcode ?? item.code ?? item.id}`,
                source: 'workable',
                company: slug,
                companyName: body?.name,
                title: item.title,
                department: item.department,
                location: main || places[0],
                locations: places,
                country: item.country,
                remote: typeof item.telecommuting === 'boolean' ? item.telecommuting : undefined,
                workplaceType: item.workplace_type ?? item.workplace,
                employmentType: item.employment_type,
                postedAt: item.published_on ?? item.created_at,
                url: item.url ?? item.shortlink,
                applyUrl: item.application_url,
                descriptionText: htmlToText(html),
                descriptionHtml: html,
            });
        });
    },
};
