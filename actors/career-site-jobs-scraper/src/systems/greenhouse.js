import { decodeEntities, htmlToText, job, payInterval } from '../normalize.js';

/**
 * Greenhouse Job Board API (public, documented, no authentication):
 * GET /v1/boards/{board}/jobs?content=true&pay_transparency=true
 */
export const greenhouse = {
    id: 'greenhouse',
    label: 'Greenhouse',
    defaultBase: 'https://boards-api.greenhouse.io',

    /** Board token from a public Greenhouse URL, or null. */
    slugFromUrl(url) {
        if (!/^(?:job-boards|boards)(?:\.eu)?\.greenhouse\.io$/.test(url.hostname)) return null;
        const parts = url.pathname.split('/').filter(Boolean);
        if (parts[0] === 'embed') return url.searchParams.get('for');
        return parts[0] ?? null;
    },

    listUrl(slug, base = this.defaultBase) {
        return `${base}/v1/boards/${encodeURIComponent(slug)}/jobs?content=true&pay_transparency=true`;
    },

    parse(body, slug) {
        const jobs = Array.isArray(body?.jobs) ? body.jobs : [];
        return jobs.map((item) => {
            // "content" arrives entity-escaped: decode once to get the real HTML.
            const html = decodeEntities(item.content);
            const pay = Array.isArray(item.pay_input_ranges) ? item.pay_input_ranges[0] : null;
            return job({
                id: `greenhouse:${slug}:${item.id}`,
                source: 'greenhouse',
                company: slug,
                companyName: item.company_name,
                title: item.title,
                department: item.departments?.[0]?.name,
                location: item.location?.name,
                salaryMin: pay?.min_cents != null ? Number(pay.min_cents) / 100 : null,
                salaryMax: pay?.max_cents != null ? Number(pay.max_cents) / 100 : null,
                salaryCurrency: pay?.currency_type,
                // The range has no unit field; its title usually says ("Annual Base Pay", "Hourly Rate").
                salaryInterval: pay ? (payInterval(pay.title) ?? 'year') : null,
                postedAt: item.first_published ?? item.updated_at,
                updatedAt: item.updated_at,
                url: item.absolute_url,
                descriptionText: htmlToText(html),
                descriptionHtml: html,
            });
        });
    },
};
