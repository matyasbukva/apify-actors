# Portfolio

Source of truth for the state of the experiment. Update it at the end of every session.

## Status

**Phase:** first Actor published (16 December 2026), listing check pending (up to 3 business days).

**Done by the owner:**

- [x] Apify account, free plan (16 December 2026).
- [x] Apify connector connected in Claude (16 December 2026).

**Done by the owner:** `APIFY_TOKEN` repository secret set (16 December 2026). The account is on
the free plan. The Creator plan is not needed yet: the first live run cost 0.0005 USD.

**Waiting on the owner:**

- [x] Published `career-site-jobs-scraper` with monetization (16 December 2026).
- [ ] Replace the "Hello world" template text on his Apify profile.
- [x] Store categories are auto-assigned by Apify (Build B2B prospect lists, Generate leads, Research markets & competitors; Job platforms; Job Listings). The connector shows `categories: []` anyway; ignore it.
- [ ] Update the Store title and description of `career-site-jobs-scraper` to the new values in
      its `PUBLISHING.md` (eight systems since 16 December 2026). The README is already live.

**Later:**

- [ ] Before the first payout: identity verification and payout details. The owner checks with
      his accountant whether to receive payouts privately or through his company.

**Next step for Claude:** finish the pre-publish list for `career-site-jobs-scraper`, then give
the owner the publishing and pricing values. After that, start the Microsoft ad library Actor:
first inspect the site's access method, terms and robots.txt, and drop it if it needs a browser
plus paid proxies.

**Staging:** to try a change on live data without touching the public Actor, push a branch and
run `gh workflow run actors.yml --ref <branch> -f actor=<name> -f staging=true`. CI deploys it as
the private Actor `<name>-staging`, smoke-runs it, and pushes raw samples to the branch
`samples/<name>-staging`. Merge to `main` only after that run is clean.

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
| `career-site-jobs-scraper` | public | 2026-12-16 | 2 USD (PPE, tier discounts to 1.40) | under 0.01 USD (estimate) | B | 2026-12-16 | Eight systems: Greenhouse, Lever, Ashby, Workday, SmartRecruiters, Workable, Recruitee, Personio. "Only new jobs" mode (named store `career-site-jobs-seen`, per-company IDs) since 0.2 (18 Dec). 65 tests, live smoke run on every deploy. |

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
- [x] Live boards with jobs: Greenhouse 6 (stripe, airbnb, greenhouse, figma, cloudflare, gitlab),
      Ashby 6 (ashby, openai, linear, ramp, perplexity, notion), Lever 2 (leverdemo, palantir).
      Lever and Ashby answer some unknown names with an empty list instead of 404; the Actor
      then reports "0 open jobs".
- [x] Bare company names are now looked up on all three systems at once (1.7 s instead of 17 s).
- [x] Ten captured live responses are in `test/fixtures/captured/` with their own tests. CI
      refreshes the samples on the branch `samples/career-site-jobs-scraper` at every deploy.
- [x] Cost: a run that fetched about 3,700 jobs from 20 companies cost 0.0016 USD in total.
- [x] Price proposed to the owner: 2 USD per 1,000 jobs. See `PUBLISHING.md` in the Actor's
      directory for all publishing values and the reasoning.
- [ ] Find three more live Lever boards and add them to `smoke/input.json`.
- [ ] Check whether Greenhouse boards hosted in the EU need a different API host.
- [x] Owner published and set the price (16 December 2026). Listing check pending.

Known limits from live runs (16 December 2026): some Workday sites answer HTTP 429 to Apify's
cloud addresses even after a minute of slow retries (NVIDIA wd5 and Bain Capital wd1 did,
Salesforce wd12 never did). Some Personio companies publish no texts in their feed.

Ideas for later versions, in order of likely value: an only-new-since-last-run mode, more
systems (iCIMS, Teamtailor, BambooHR, Jobvite), curated company lists. Workday reliability
would need proxies, which cost money: owner decision.

## Monthly numbers

| Month | Actor | Users | Runs | Revenue USD | Platform cost USD | Profit USD |
| --- | --- | --- | --- | --- | --- | --- |
| _none yet_ | | | | | | |

## Decision log

Newest first. One line each: date, decision, who decided, why.

- **2026-12-18** Owner asked for the "only new jobs" mode. Claude added it as an opt-in input (`onlyNewJobs`, `memoryName`), backwards compatible, version 0.2. Dev.to article published 17 Dec; Medium copy with canonical link prepared.

- **2026-12-16** Owner approved extending `career-site-jobs-scraper` ("bővítsd amivel lehet"). Claude added Workday, SmartRecruiters, Workable, Recruitee and Personio, tested each on live data through a private staging Actor, and shipped to the public Actor. Price unchanged. Microsoft ad library dropped.

- **2026-12-16** Microsoft ad library recheck: five Actors appeared, the best has 9 monthly users. Claude proposes dropping it; waiting for the owner. Alternative offered: add more career systems to `career-site-jobs-scraper`.

- **2026-12-16** Owner published `career-site-jobs-scraper` at 2 USD per 1,000 jobs. `.actorignore` added so pushes upload only the running code.

- **2026-12-16** `career-site-jobs-scraper` is ready to publish: parallel name detection,
  captured live fixtures, icon, publishing values. Price proposal lowered from 3 to 2 USD
  after comparing with the closest Actors.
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
