import { clean, htmlToText, job } from '../normalize.js';

/** "fulltime_permanent" -> "Full-time, permanent" */
function employment(code) {
    const text = clean(code);
    if (!text) return null;
    return text
        .split('_')
        .map((part) => ({ fulltime: 'full-time', parttime: 'part-time' })[part] ?? part)
        .join(', ')
        .replace(/^./, (first) => first.toUpperCase());
}

/**
 * Recruitee Careers Site API (public, documented, no authentication):
 * GET https://{company}.recruitee.com/api/offers/
 */
export const recruitee = {
    id: 'recruitee',
    label: 'Recruitee',
    defaultBase: null,

    /** Company name from {company}.recruitee.com, or null. */
    slugFromUrl(url) {
        const sub = /^([a-z0-9][a-z0-9-]*)\.recruitee\.com$/i.exec(url.hostname);
        return sub && !['www', 'app', 'api', 'docs', 'support'].includes(sub[1].toLowerCase()) ? sub[1] : null;
    },

    listUrl(slug, base) {
        const root = base ? `${base}/${encodeURIComponent(slug)}` : `https://${encodeURIComponent(slug)}.recruitee.com`;
        return `${root}/api/offers/`;
    },

    parse(body, slug) {
        const offers = Array.isArray(body?.offers) ? body.offers : [];
        return offers
            .filter((item) => !item.status || item.status === 'published')
            .map((item) => {
                const html = [item.description, item.requirements].filter((part) => clean(part)).join('\n') || null;
                const places = (Array.isArray(item.locations) ? item.locations : []).map((place) =>
                    [place?.city, place?.state, place?.country].map(clean).filter(Boolean).join(', '),
                );
                let workplace = null;
                if (item.remote === true && !item.hybrid && !item.on_site) workplace = 'remote';
                else if (item.hybrid === true) workplace = 'hybrid';
                else if (item.on_site === true) workplace = 'onsite';
                const salary = item.salary ?? {};
                return job({
                    id: `recruitee:${slug}:${item.id}`,
                    source: 'recruitee',
                    company: slug,
                    companyName: item.company_name,
                    title: item.title,
                    department: item.department,
                    location: item.location,
                    locations: places,
                    country: item.country,
                    remote: typeof item.remote === 'boolean' ? item.remote : undefined,
                    workplaceType: workplace,
                    employmentType: employment(item.employment_type_code),
                    salaryMin: salary.min,
                    salaryMax: salary.max,
                    salaryCurrency: salary.currency,
                    salaryInterval: salary.period,
                    postedAt: item.published_at ?? item.created_at,
                    updatedAt: item.updated_at,
                    url: item.careers_url,
                    applyUrl: item.careers_apply_url,
                    descriptionText: htmlToText(html),
                    descriptionHtml: html,
                });
            });
    },
};
