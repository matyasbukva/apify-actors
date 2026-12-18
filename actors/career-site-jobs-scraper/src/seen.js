/**
 * "Only new jobs" memory. For each company the Actor remembers the IDs of the jobs it
 * has already delivered, in a named key-value store that outlives single runs. Pure
 * helpers live here so they can be tested without the platform.
 */

/** Name of the key-value store that holds the memory. Named stores are kept between runs. */
export const SEEN_STORE = 'career-site-jobs-seen';

/** Key-value store keys allow only a-z, A-Z, 0-9 and !-_.'() up to 256 characters. */
const clean = (value) => String(value).replace(/[^A-Za-z0-9!\-_.'()]/g, '_');

/** Normalize the memory name the user chose. Empty means "default". */
export function memoryName(value) {
    const name = typeof value === 'string' ? value.trim() : '';
    return clean(name === '' ? 'default' : name).slice(0, 60);
}

/** Record key for one company board inside one memory. */
export function seenKey(memory, systemId, slug) {
    return `${memoryName(memory)}--${clean(systemId)}--${clean(slug)}`.slice(0, 256);
}

/** IDs stored in a record, tolerant of a missing or damaged record. */
export function readIds(record) {
    return new Set(Array.isArray(record?.ids) ? record.ids.filter((id) => typeof id === 'string') : []);
}

/** Jobs whose IDs are not in the memory. */
export function onlyUnseen(jobs, seen) {
    return jobs.filter((job) => !seen.has(job.id));
}

/**
 * The memory after a run: jobs remembered before that are still open, plus the jobs saved
 * now. Closed jobs are forgotten, so the record does not grow forever. Jobs that matched
 * but were not saved (run limit, spending limit) stay new for the next run.
 */
export function nextIds(seen, openIds, savedIds) {
    const open = new Set(openIds);
    const next = new Set([...seen].filter((id) => open.has(id)));
    for (const id of savedIds) next.add(id);
    return [...next].sort();
}
