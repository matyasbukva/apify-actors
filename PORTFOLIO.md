# Portfolio

Source of truth for the state of the experiment. Update it at the end of every session.

## Status

**Phase:** building. The first Actor is written and tested locally, not yet deployed.

**Done by the owner:**

- [x] Apify account, free plan (16 December 2026).
- [x] Apify connector connected in Claude (16 December 2026).

**Waiting on the owner** (this now blocks the first real test run):

- [ ] Creator plan (about 6 USD for six months, with 500 USD of platform usage). Check the total
      on the checkout page before paying.
- [ ] API token saved as the repository secret `APIFY_TOKEN`
      (GitHub: Settings > Secrets and variables > Actions > New repository secret).

**Later:**

- [ ] Before the first payout: identity verification and payout details. The owner checks with
      his accountant whether to receive payouts privately or through his company.

**Next step for Claude:** when `APIFY_TOKEN` is set, re-run the workflow (or push) so
`career-site-jobs-scraper` is built on Apify as a private Actor. Then do the pre-publish list
in its row below. After that, start the Microsoft ad library Actor: first inspect the site's
access method, terms and robots.txt, and drop it if it needs a browser plus paid proxies.

**Connector notes:** this session's connector can search the Store, read Actor details, read
Apify API GET endpoints as resources (server name `Apify`), and run only a few built-in Actors
(`apify/web-fetch`, `apify/rag-web-browser`, `apify/website-content-crawler`,
`apify/screenshot-url`). Store search results are very large, so query with a small `limit`.

## Actors

Status values: `idea`, `building`, `private` (deployed, not listed), `public`, `frozen`, `removed`.

| Actor | Status | Since | Price per 1,000 | Cost per 1,000 | Guardrail | Last checked | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `career-site-jobs-scraper` | building | 2026-12-16 | not set | not measured | B | 2026-12-16 | Greenhouse, Lever, Ashby. 16 tests pass. See pre-publish list below. |

### Pre-publish list for `career-site-jobs-scraper`

- [ ] Deployed as a private Actor (needs `APIFY_TOKEN`).
- [ ] Real runs against at least five boards per system, including a large one and a wrong name.
- [ ] Fixtures in `test/fixtures/` are hand-written from the vendors' documented formats. Replace
      or extend them with captured responses and add tests for anything that differs.
- [ ] Confirm the prefilled input (`https://jobs.ashbyhq.com/ashby`, `greenhouse:greenhouse`)
      points at boards that exist and return jobs. Change it if not.
- [ ] Check how each system answers for an unknown board (the code expects HTTP 404 or an
      empty list) and whether Greenhouse boards hosted in the EU need a different API host.
- [ ] Measure platform cost per 1,000 jobs and write it in the table.
- [ ] Propose a price to the owner. Comparable Actors charge 1.50 to 7 USD per 1,000; start
      near 3 USD.
- [ ] Owner publishes and sets the price in Apify Console.

Ideas for later versions, in order of likely value: more career systems (Workable,
SmartRecruiters, Recruitee, Personio), an only-new-since-last-run mode, curated company lists.

## Monthly numbers

| Month | Actor | Users | Runs | Revenue USD | Platform cost USD | Profit USD |
| --- | --- | --- | --- | --- | --- | --- |
| _none yet_ | | | | | | |

## Decision log

Newest first. One line each: date, decision, who decided, why.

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
