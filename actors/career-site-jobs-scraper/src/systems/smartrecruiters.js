import { clean, htmlToText, job } from '../normalize.js';

const PAGE = 100;
const MAX_PAGES = 100;

/**
 * SmartRecruiters public Posting API (documented, no authentication):
 * GET /v1/companies/{company}/postings?limit=100&offset=N   list, paginated
 * GET /v1/companies/{company}/postings/{id}                 one posting with its job ad
 */
export const smartrecruiters = {
    id: 'smartrecruiters',
    label: 'SmartRecruiters',
    defaultBase: 'https://api.smartrecruiters.com',
    hasDetails: true,

    /** Company identifier from jobs.smartrecruiters.com/{company} or careers.smartrecruiters.com/{company}. */
    slugFromUrl(url) {
        if (!/^(?:jobs|careers)\.smartrecruiters\.com$/.test(url.hostname)) return null;
        const first = url.pathname.split('/').filter(Boolean)[0];
        return first && first.toLowerCase() !== 'oneclick-ui' ? first : null;
    },

    listUrl(slug, base = this.defaultBase, offset = 0) {
        return `${base}/v1/companies/${encodeURIComponent(slug)}/postings?limit=${PAGE}&offset=${offset}`;
    },

    /** All pages of the list. Returns null when the company does not exist. */
    async load(slug, http, base = this.defaultBase, { limit = Infinity } = {}) {
        const first = await http.getJson(this.listUrl(slug, base, 0));
        if (first === null) return null;
        const content = Array.isArray(first?.content) ? [...first.content] : [];
        // Without filters only as many jobs as can be saved are read.
        const total = Math.min(Number(first?.totalFound) || 0, PAGE * MAX_PAGES, limit);
        for (let offset = PAGE; offset < total; offset += PAGE) {
            const page = await http.getJson(this.listUrl(slug, base, offset));
            const items = Array.isArray(page?.content) ? page.content : [];
            content.push(...items);
            if (items.length < PAGE) break;
        }
        return { ...first, content };
    },

    parse(body, slug) {
        const postings = Array.isArray(body?.content) ? body.content : [];
        return postings.map((item) => {
            const place = item.location ?? {};
            const city = [place.city, place.region].map(clean).filter(Boolean).join(', ');
            let workplace = null;
            if (place.remote === true) workplace = 'remote';
            else if (place.hybrid === true) workplace = 'hybrid';
            const out = job({
                id: `smartrecruiters:${slug}:${item.id}`,
                source: 'smartrecruiters',
                company: slug,
                companyName: item.company?.name,
                title: item.name,
                department: item.department?.label,
                team: item.function?.label,
                location: clean(place.fullLocation) ?? ([city, place.country?.toUpperCase()].filter(Boolean).join(', ') || null),
                country: place.country?.toUpperCase(),
                remote: typeof place.remote === 'boolean' ? place.remote : undefined,
                workplaceType: workplace,
                employmentType: item.typeOfEmployment?.label,
                postedAt: item.releasedDate,
                url: `https://jobs.smartrecruiters.com/${encodeURIComponent(item.company?.identifier ?? slug)}/${item.id}`,
            });
            return { ...out, __ref: String(item.id) };
        });
    },

    detailUrl(ref, slug, base = this.defaultBase) {
        return `${base}/v1/companies/${encodeURIComponent(slug)}/postings/${encodeURIComponent(ref)}`;
    },

    /** Merge the job ad of one posting into its job. */
    applyDetail(item, body) {
        const sections = body?.jobAd?.sections ?? {};
        const html =
            ['companyDescription', 'jobDescription', 'qualifications', 'additionalInformation']
                .map((key) => sections[key])
                .filter((part) => clean(part?.text))
                .map((part) => `${part.title ? `<h3>${part.title}</h3>` : ''}${part.text}`)
                .join('\n') || null;
        const fresh = job({
            ...item,
            url: body?.postingUrl ?? item.url,
            applyUrl: body?.applyUrl ?? item.applyUrl,
            descriptionText: htmlToText(html),
            descriptionHtml: html,
        });
        return { ...item, url: fresh.url, applyUrl: fresh.applyUrl, descriptionText: fresh.descriptionText, descriptionHtml: fresh.descriptionHtml };
    },
};
