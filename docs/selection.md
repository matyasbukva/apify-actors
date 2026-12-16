# Selecting what to build

Most Actors on the Store earn nothing. A public sample of the 900 most used Actors found a
median of 14 USD a month among those that earn at all, and one developer's public accounts show
two of 24 Actors bringing 91% of the profit. So the portfolio is a set of small bets, and the
choice of niche matters more than the code.

A candidate is worth building when people already pay for that data and the existing tools
serve them badly. Never build because something is merely possible.

## Where candidates come from

1. **Store scan.** For each category, list Actors by monthly users, then look for demand with a
   weak incumbent: low success rate, low rating, stale "last modified", an "under maintenance"
   notice, unanswered issues, or a price well above the rest.
2. **Orphans.** Rental pricing was retired on 1 October 2026. Rental Actors that were never
   migrated left users without a tool.
3. **Requests.** Apify's ideas board and the Issues tabs of popular Actors ("please add X").
4. **Gaps by region or language.** A tool exists for the US site but not for the European ones.

## Scorecard

Score each candidate from 0 to 3 on every line. Record the evidence, not an impression.

| Criterion | 0 | 3 |
| --- | --- | --- |
| **Demand** | No comparable Actor has users | Comparable Actors have hundreds of monthly users |
| **Repeat use** | One-off trials (few runs per user) | Pipelines and agents (many runs per user) |
| **Incumbent weakness** | A well-kept, well-rated Actor already wins | Leaders fail often, are stale or badly rated |
| **Price room** | Race to the bottom, under 1 USD per 1,000 | Buyers compare against paid APIs and pay several USD per 1,000 |
| **Cost to run** | Needs a browser and residential proxies | Plain HTTP or an official API |
| **Cost to keep alive** | Target changes monthly and fights bots | Stable structure or a documented API |

Guardrail category (see `guardrails.md`) is a gate, not a score: C is never built, B needs the
owner's OK.

Build order: highest total first, and prefer a spread across unrelated sources so one site
change cannot take down the whole portfolio.

## Candidate entry

Candidates live in `docs/candidates.md`, one block each:

```markdown
### <working name>
- What it returns and who buys it:
- Evidence of demand (Actors, monthly users, runs per user, date checked):
- Incumbents and their weakness:
- Typical price per 1,000 results:
- Source, access method, terms and robots.txt notes:
- Guardrail category: A | B
- Scores: demand _, repeat _, weakness _, price _, run cost _, upkeep _ = total _
- Verdict: build | hold | drop, and why
```
