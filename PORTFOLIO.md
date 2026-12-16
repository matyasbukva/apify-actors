# Portfolio

Source of truth for the state of the experiment. Update it at the end of every session.

## Status

**Phase:** pre-publish. The first Actor runs on Apify as a private Actor and passed its first live run.

**Done by the owner:**

- [x] Apify account, free plan (16 December 2026).
- [x] Apify connector connected in Claude (16 December 2026).

**Done by the owner:** `APIFY_TOKEN` repository secret set (16 December 2026). The account is on
the free plan. The Creator plan is not needed yet: the first live run cost 0.0005 USD.

**Waiting on the owner:**

- [ ] Publish `career-site-jobs-scraper` and set its price, once Claude has finished the
      pre-publish list and given him the exact values.

**Later:**

- [ ] Before the first payout: identity verification and payout details. The owner checks with
      his accountant whether to receive payouts privately or through his company.

**Next step for Claude:** finish the pre-publish list for `career-site-jobs-scraper`, then give
the owner the publishing and pricing values. After that, start the Microsoft ad library Actor:
first inspect the site's access method, terms and robots.txt, and drop it if it needs a browser
plus paid proxies.

**How live testing works:** every deploy from `main` runs the Actor once on Apify with
`actors/<name>/smoke/input.json` and prints a report in the GitHub Actions log
(`gh run view --job=<id> --log`). The run, its log and its dataset are also readable through the
connector (`get-actor-run-list` with the Actor name, then `get-dataset-items` with the run ID).

**Connector notes:** this session's connector can search the Store, read Actor details, read
Apify API GET endpoints as resources (server name `Apify`), and run only a few built-in Actors
(`apify/web-fetch`, `apify/rag-web-browser`, `apify/website-content-crawler`,
`apify/screenshot-url`). Store search results are very large, so query with a small `limit`.

## Actors

Status values: `idea`, `building`, `private` (deployed, not listed), `public`, `frozen`, `removed`.

| Actor | Status | Since | Price per 1,000 | Cost per 1,000 | Guardrail | Last checked | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `career-site-jobs-scraper` | private | 2026-12-16 | not set (propose 3 USD) | under 0.05 USD (estimate) | B | 2026-12-16 | Greenhouse, Lever, Ashby. Live run: 27 jobs from 9 boards in 5 s. See pre-publish list below. |

### Pre-publish list for `career-site-jobs-scraper`

- [x] Deployed as a private Actor (16 December 2026, build 0.1.1).
- [x] First live run: Greenhouse (stripe, airbnb, greenhouse), Lever (leverdemo, palantir),
      Ashby (ashby, openai, linear, notion by bare name). Titles, locations, dates, salaries and
      descriptions came through. Unknown boards on Greenhouse and Lever answer 404 as expected.
- [x] Prefilled input boards exist (ashby: 61 jobs, greenhouse: 18 jobs). `maxItems` is
      prefilled with 50 so a trial run stays cheap.
- [x] Remote flag fixed after the live run: an explicit workplace type now wins over Ashby's
      `isRemote`, which is true for hybrid jobs, and "Anywhere in ..." counts as remote.
- [x] Second live run (build 0.1.2) confirmed the remote fix and that an unknown Ashby board is
      reported as not found.
- [ ] Two more boards per system so each has five.
- [ ] Bare company names are tried on the three systems one after another. In the second run
      this took 17 s for one company because one system answered slowly. Try the systems in
      parallel and keep the first, in order, that has jobs.
- [ ] Fixtures in `test/fixtures/` are still hand-written from the documented formats. Add
      captured responses for at least one board per system.
- [ ] Check whether Greenhouse boards hosted in the EU need a different API host.
- [ ] Measure platform cost per 1,000 saved jobs with a full run of a large board. The first run
      fetched 2,414 jobs and saved 27 for 0.0005 USD in total, so cost is far below the price.
- [ ] Propose the price to the owner. Comparable Actors charge 1.50 to 7 USD per 1,000; the
      plan is 3 USD per 1,000 jobs on the default dataset item event.
- [ ] Owner publishes and sets the price in Apify Console.

Ideas for later versions, in order of likely value: more career systems (Workable,
SmartRecruiters, Recruitee, Personio), an only-new-since-last-run mode, curated company lists.

## Monthly numbers

| Month | Actor | Users | Runs | Revenue USD | Platform cost USD | Profit USD |
| --- | --- | --- | --- | --- | --- | --- |
| _none yet_ | | | | | | |

## Decision log

Newest first. One line each: date, decision, who decided, why.

- **2026-12-16** `career-site-jobs-scraper` deployed as a private Actor and run live for the first
  time. CI now smoke-tests every deploy on Apify. Remote flag corrected from live data.
- **2026-12-16** Owner set the `APIFY_TOKEN` secret himself. Claude does not handle tokens.
- **2026-12-16** `career-site-jobs-scraper` written by Claude from the template: three systems,
  one output format, filters, budget-safe saving, email addresses removed from descriptions.
- **2026-12-16** Owner chose candidates 1 and 2 (career-site jobs feed, then Microsoft ad
  library). Candidate 3 stays on hold.
- **2026-12-16** First Store scan (12 niches). No free gap with proven demand found. Three
  candidates proposed in `docs/candidates.md`.
- **2026-12-16** Repository set up by Claude: template Actor, tests, CI with deploy, guardrails,
  selection and operations docs. Nothing deployed, no token present.
- **2026-12-14** Owner chose to try an Apify Store Actor portfolio as a low-touch income
  experiment, run by Claude. Realistic expectation stated to him: 0 to 300 USD a month in the
  first three months, most Actors earning nothing.
- **2026-12-14** Scope limits accepted with the plan: no personal data, no paid advertising,
  owner approves every publication and price. See `docs/guardrails.md` and `docs/operations.md`.
