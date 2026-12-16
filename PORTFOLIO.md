# Portfolio

Source of truth for the state of the experiment. Update it at the end of every session.

## Status

**Phase:** setup. No Actor exists yet.

**Waiting on the owner:**

- [ ] Apify account (email and password sign-in, two-factor on). Free plan is enough for now.
- [ ] Apify connector connected in Claude, so Store data and runs are reachable.

**Later, when the first Actor is ready to test on the platform:**

- [ ] Creator plan (about 6 USD for six months, with 500 USD of platform usage). Start it only then,
      because the usage credit expires six months after subscribing.
- [ ] API token saved as the repository secret `APIFY_TOKEN`.
- [ ] Before the first payout: identity verification and payout details. The owner checks with
      his accountant whether to receive payouts privately or through his company.

**Next step for Claude:** run the Store scan described in `docs/selection.md`, write
`docs/candidates.md` with 10 to 15 scored candidates, and ask the owner to pick three.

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

- **2026-12-16** Repository set up by Claude: template Actor, tests, CI with deploy, guardrails,
  selection and operations docs. Nothing deployed, no token present.
- **2026-12-14** Owner chose to try an Apify Store Actor portfolio as a low-touch income
  experiment, run by Claude. Realistic expectation stated to him: 0 to 300 USD a month in the
  first three months, most Actors earning nothing.
- **2026-12-14** Scope limits accepted with the plan: no personal data, no paid advertising,
  owner approves every publication and price. See `docs/guardrails.md` and `docs/operations.md`.
