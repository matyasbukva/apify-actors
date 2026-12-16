# Store listing checklist

Nobody is paid to advertise these Actors. Buyers arrive through Store search, Google and AI
assistants, and all three read the listing. The listing is the marketing.

## Before asking the owner to publish

**Name and description**

- [ ] The name says what a buyer would type: the source plus the job, for example "X Price Scraper".
- [ ] `name` in `actor.json` is the same words with hyphens. It becomes the URL and cannot change
      later without breaking links.
- [ ] `description` is under 300 characters: what it returns, from where, for whom.

**README** (it is the public page)

- [ ] Opens with one or two plain sentences on what the Actor does.
- [ ] Sections: why use it, how to use it, input table, output with a real JSON sample, cost with
      one worked example, limitations, legal note, support.
- [ ] Uses the phrases people search for, including common variants, without stuffing.
- [ ] States what data is collected, that no personal data is collected, and that the Actor is
      not affiliated with the source.
- [ ] At least 300 words. The template marker comment is removed.

**Input and output**

- [ ] Every input has a title, a description and a sensible default or prefill.
- [ ] A run with the prefilled input succeeds and costs little, because many users only try that.
- [ ] `dataset_schema.json` lists every output field and has an overview table.
- [ ] `maxItems` exists and works, so users can cap cost.

**Quality**

- [ ] Unit tests on fixtures and the end-to-end test pass in CI.
- [ ] Three or more real runs on the platform succeeded, including one large and one with bad input.
- [ ] Bad input ends with a clear status message, not a stack trace.
- [ ] Memory limits are set in `actor.json`, and the measured cost per 1,000 results is written in
      `PORTFOLIO.md`.

**Pricing** (the owner sets it in Apify Console; give him exact values)

- [ ] Pay per event, one paid event per saved result. If the Console asks for a custom result
      event instead of the default dataset item event, pass its name to `Actor.pushData()` and
      set `ITEM_EVENT` in `src/main.js` to match.
- [ ] Price per 1,000 results is at least five times the measured platform cost per 1,000.
- [ ] Price is in line with the closest comparable Actors, not below them. Undercutting removes
      the margin, and one developer's public numbers show it did not bring more users.

## After publishing

- [ ] Status in `PORTFOLIO.md` changed to `public`, with the date and the price.
- [ ] First week: check runs daily for failures a new user would hit.
