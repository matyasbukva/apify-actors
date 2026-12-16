import { ashby } from './systems/ashby.js';
import { greenhouse } from './systems/greenhouse.js';
import { lever } from './systems/lever.js';

/** Supported career systems, in the order they are tried for a bare company name. */
export const SYSTEMS = [greenhouse, lever, ashby];
const BY_ID = new Map(SYSTEMS.map((system) => [system.id, system]));

const SLUG = /^[A-Za-z0-9][A-Za-z0-9._ -]{0,99}$/;

/**
 * Turn one line of user input into a target.
 * Accepts a career page URL, "system:company", or a bare company name.
 *
 * @returns {{ input: string, slug: string, system: object | null } | { input: string, error: string }}
 */
export function resolveCompany(raw) {
    const input = typeof raw === 'string' ? raw.trim() : typeof raw?.url === 'string' ? raw.url.trim() : '';
    if (input === '') return { input: String(raw ?? ''), error: 'empty value' };

    if (/^https?:\/\//i.test(input)) {
        let url;
        try {
            url = new URL(input);
        } catch {
            return { input, error: 'not a valid URL' };
        }
        for (const system of SYSTEMS) {
            const slug = system.slugFromUrl(url);
            if (slug && SLUG.test(slug)) return { input, slug, system };
        }
        return { input, error: 'URL is not a Greenhouse, Lever or Ashby job board' };
    }

    const prefixed = /^([a-z]+):(.+)$/i.exec(input);
    if (prefixed) {
        const system = BY_ID.get(prefixed[1].toLowerCase());
        const slug = prefixed[2].trim();
        if (!system) return { input, error: `unknown system "${prefixed[1]}"` };
        if (!SLUG.test(slug)) return { input, error: 'company name has unsupported characters' };
        return { input, slug, system };
    }

    if (!SLUG.test(input)) return { input, error: 'company name has unsupported characters' };
    // A bare name: the system is detected at run time by trying each one.
    return { input, slug: input, system: null };
}

/** Resolve a list of inputs, dropping exact duplicates. */
export function resolveCompanies(list) {
    const targets = [];
    const errors = [];
    const seen = new Set();
    for (const raw of Array.isArray(list) ? list : []) {
        const target = resolveCompany(raw);
        if (target.error) {
            errors.push(target);
            continue;
        }
        const key = `${target.system?.id ?? '*'}:${target.slug.toLowerCase()}`;
        if (!seen.has(key)) {
            seen.add(key);
            targets.push(target);
        }
    }
    return { targets, errors };
}
