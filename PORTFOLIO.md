# Portfolio

Source of truth for the state of the experiment. Update it at the end of every session.

## Status

**Phase:** candidate selection. No Actor exists yet.

**Done by the owner:**

- [x] Apify account, free plan (16 December 2026).
- [x] Apify connector connected in Claude (16 December 2026).

**Waiting on the owner:**

- [ ] Choose which candidates from `docs/candidates.md` to build. Claude proposed the
      career-site jobs feed first and the Microsoft ad library second.

**Later, when the first Actor is ready to test on the platform:**

- [ ] Creator plan (about 6 USD for six months, with 500 USD of platform usage). Start it only then,
      because the usage credit expires six months after subscribing.
- [ ] API token saved as the repository secret `APIFY_TOKEN`.
- [ ] Before the first payout: identity verification and payout details. The owner checks with
      his accountant whether to receive payouts privately or through his company.

**Next step for Claude:** once the owner has chosen, inspect the chosen source's access method,
terms and robots.txt, then build the first Actor from the template. A later scan should cover
real estate, travel, SEO tools, app stores, automotive and MCP servers.

**Connector notes:** this session's connector can search the Store, read Actor details, read
Apify API GET endpoints as resources (server name `Apify`), and run only a few built-in Actors
(`apify/web-fetch`, `apify/rag-web-browser`, `apify/website-content-crawler`,
`apify/screenshot-url`). Store search results are very large, so query with a small `limit`.

## Actors

Status values: `idea`, `building`, `private` (deployed, not listed), `public`, `frozen`, `removed`.

| Actor | Status | Since | Price per 1,000 | Cost per 1,000 | Guardrail | Last checked | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| _none yet_ | | | | | | | |

## Monthly numbers

| Month | Actor | Users | Runs | Revenue USD | Platform cost USD | Profit USD |
| --- | --- | --- | --- | --- | --- | --- |
| _none yet_ | | | | | | |

## Decision log

Newest first. One line each: date, decision, who decided, why.

- **2026-12-16** First Store scan (12 niches). No free gap with proven demand found. Three
  candidates proposed in `docs/candidates.md`; the owner's choice is pending.
- **2026-12-16** Repository set up by Claude: template Actor, tests, CI with deploy, guardrails,
  selection and operations docs. Nothing deployed, no token present.
- **2026-12-14** Owner chose to try an Apify Store Actor portfolio as a low-touch income
  experiment, run by Claude. Realistic expectation stated to him: 0 to 300 USD a month in the
  first three months, most Actors earning nothing.
- **2026-12-14** Scope limits accepted with the plan: no personal data, no paid advertising,
  owner approves every publication and price. See `docs/guardrails.md` and `docs/operations.md`.
