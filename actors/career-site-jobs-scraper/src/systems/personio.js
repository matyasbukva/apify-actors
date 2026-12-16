import { load } from 'cheerio';

import { clean, htmlToText, job } from '../normalize.js';

/**
 * Personio careers XML feed (public, documented, no authentication):
 * GET https://{company}.jobs.personio.de/xml?language=en
 */
export const personio = {
    id: 'personio',
    label: 'Personio',
    defaultBase: null,
    format: 'xml',

    /** Company name from {company}.jobs.personio.de or .com, or null. */
    slugFromUrl(url) {
        const sub = /^([a-z0-9][a-z0-9-]*)\.jobs\.personio\.(?:de|com)$/i.exec(url.hostname);
        return sub ? sub[1] : null;
    },

    host(slug, base) {
        return base ? `${base}/${encodeURIComponent(slug)}` : `https://${encodeURIComponent(slug)}.jobs.personio.de`;
    },

    listUrl(slug, base, language = 'en') {
        return `${this.host(slug, base)}/xml${language ? `?language=${language}` : ''}`;
    },

    /**
     * English first. Some companies publish their texts only in their own language: then the
     * English feed lists the jobs without descriptions, and the default feed is used instead.
     */
    async load(slug, http, base) {
        const english = await http.getText(this.listUrl(slug, base));
        if (english === null) return null;
        const jobs = this.parse(english, slug);
        if (!jobs || jobs.length === 0 || jobs.some((item) => item.descriptionText)) return english;
        const native = await http.getText(this.listUrl(slug, base, null));
        const nativeJobs = native === null ? null : this.parse(native, slug);
        return nativeJobs && nativeJobs.some((item) => item.descriptionText) ? native : english;
    },

    /** Parse the XML text. Returns null when the answer is not a Personio feed. */
    parse(xml, slug) {
        if (typeof xml !== 'string' || !/<workzag-jobs[\s>]/.test(xml)) return null;
        const $ = load(xml, { xml: true });
        const text = (el, tag) => clean($(el).children(tag).first().text());
        return $('workzag-jobs > position')
            .toArray()
            .map((el) => {
                const id = text(el, 'id');
                const sections = $(el)
                    .find('jobDescriptions > jobDescription')
                    .toArray()
                    .map((part) => {
                        const name = clean($(part).children('name').text());
                        const value = $(part).children('value').text();
                        return clean(value) ? `${name ? `<h3>${name}</h3>` : ''}${value}` : null;
                    })
                    .filter(Boolean);
                const html = sections.join('\n') || null;
                const extra = $(el)
                    .find('additionalOffices > office')
                    .toArray()
                    .map((office) => $(office).text());
                const office = text(el, 'office');
                const url = `https://${slug}.jobs.personio.de/job/${id}`;
                const salary = $(el).children('salaryInformation').first();
                const pay = (tag) => clean(salary.children(tag).first().text());
                return job({
                    id: `personio:${slug}:${id}`,
                    source: 'personio',
                    company: slug,
                    companyName: text(el, 'subcompany'),
                    title: text(el, 'name'),
                    department: text(el, 'department'),
                    team: text(el, 'recruitingCategory'),
                    location: office,
                    locations: extra,
                    employmentType: [text(el, 'employmentType'), text(el, 'schedule')]
                        .filter(Boolean)
                        .join(', ')
                        .replace(/-/g, ' '),
                    salaryMin: pay('min'),
                    salaryMax: pay('max'),
                    salaryCurrency: pay('currencyCode'),
                    salaryInterval: pay('type'),
                    postedAt: text(el, 'createdAt'),
                    url,
                    applyUrl: text(el, 'applyUrl') ?? url,
                    descriptionText: htmlToText(html),
                    descriptionHtml: html,
                });
            });
    },
};
