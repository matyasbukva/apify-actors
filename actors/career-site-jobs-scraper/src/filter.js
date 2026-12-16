const lower = (list) =>
    (Array.isArray(list) ? list : [])
        .map((value) => (typeof value === 'string' ? value.trim().toLowerCase() : ''))
        .filter(Boolean);

/**
 * Build a predicate from the user's filters. Jobs it rejects are never saved,
 * so they are never charged.
 */
export function createFilter(options = {}, now = Date.now()) {
    const keywords = lower(options.keywords);
    const exclude = lower(options.excludeKeywords);
    const places = lower(options.locations);
    const remoteOnly = options.remoteOnly === true;
    const days = Number(options.postedWithinDays) > 0 ? Number(options.postedWithinDays) : null;
    const cutoff = days ? now - days * 24 * 60 * 60 * 1000 : null;

    const keep = (item) => {
        const title = (item.title ?? '').toLowerCase();
        if (keywords.length > 0 && !keywords.some((word) => title.includes(word))) return false;
        if (exclude.some((word) => title.includes(word))) return false;

        if (places.length > 0) {
            const haystack = [...(item.locations ?? []), item.country ?? ''].join(' | ').toLowerCase();
            if (!places.some((place) => haystack.includes(place))) return false;
        }

        if (remoteOnly && item.remote !== true) return false;

        if (cutoff !== null) {
            // A job without a date cannot be shown to be recent, so it is left out.
            const posted = item.postedAt ? Date.parse(item.postedAt) : NaN;
            if (Number.isNaN(posted) || posted < cutoff) return false;
        }
        return true;
    };
    /** True when no filter is set, so every job is kept. */
    keep.keepsAll = keywords.length === 0 && exclude.length === 0 && places.length === 0 && !remoteOnly && cutoff === null;
    return keep;
}
