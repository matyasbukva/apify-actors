import { htmlToText, job } from '../normalize.js';

/**
 * Lever Postings API (public, documented, no authentication):
 * GET /v0/postings/{company}?mode=json
 */
export const lever = {
    id: 'lever',
    label: 'Lever',
    defaultBase: 'https://api.lever.co',

    /** Company slug from a public Lever URL, or null. */
    slugFromUrl(url) {
        if (!/^jobs(?:\.eu)?\.lever\.co$/.test(url.hostname)) return null;
        return url.pathname.split('/').filter(Boolean)[0] ?? null;
    },

    listUrl(slug, base = this.defaultBase) {
        return `${base}/v0/postings/${encodeURIComponent(slug)}?mode=json`;
    },

    parse(body, slug) {
        const postings = Array.isArray(body) ? body : [];
        return postings.map((item) => {
            const lists = Array.isArray(item.lists) ? item.lists : [];
            const listsHtml = lists.map((list) => `<h3>${list.text ?? ''}</h3><ul>${list.content ?? ''}</ul>`).join('');
            const html = [item.description, listsHtml, item.additional].filter(Boolean).join('\n') || null;
            const categories = item.categories ?? {};
            const salary = item.salaryRange ?? {};
            return job({
                id: `lever:${slug}:${item.id}`,
                source: 'lever',
                company: slug,
                title: item.text,
                department: categories.department,
                team: categories.team,
                location: categories.location,
                locations: categories.allLocations,
                country: item.country,
                workplaceType: item.workplaceType,
                employmentType: categories.commitment,
                salaryMin: salary.min,
                salaryMax: salary.max,
                salaryCurrency: salary.currency,
                salaryInterval: salary.interval,
                postedAt: item.createdAt,
                url: item.hostedUrl,
                applyUrl: item.applyUrl,
                descriptionText: htmlToText(html),
                descriptionHtml: html,
            });
        });
    },
};
