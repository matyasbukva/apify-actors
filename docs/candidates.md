# Candidates

Store scan of 16 December 2026, through the Apify connector (Store search and Actor details).
"MU" is monthly users of an Actor. Prices are per 1,000 results on the free tier.
For comparison, the Store-wide median price of the main result event was 2.50 USD per 1,000
(Apify's own baseline, measured 7 December 2026).

## What the scan showed

- Twelve niches were checked. The Store API returns very large records, so this was a targeted
  scan, not a full sweep. Not yet covered: real estate, travel, SEO tools, app stores,
  automotive, MCP servers.
- **No free gap with proven demand turned up.** Every niche with real demand already has
  several maintained Actors. Niches with one or two Actors have almost no users.
- Open public-sector data (tenders, filings, federal jobs) is legally the cleanest and has the
  weakest demand: 3 to 17 MU per Actor.
- One market is large and still absorbs newcomers: job postings read from company career
  systems. Three Actors that are only months old already have 100 to 260 MU each.
- Others are scanning for the same gaps with the same data, so speed and upkeep matter more
  than a clever idea.

## Proposed for building

### 1. Career-site jobs feed (ATS job postings)

- **What it returns and who buys it:** open job postings read from company career systems
  (Greenhouse, Lever, Ashby, Workable, SmartRecruiters, Recruitee, Personio and similar),
  normalized to one schema with salary, location, remote flag and posting date. Buyers: job
  boards, recruiting tools, sales teams that use hiring as a buying signal, AI agents.
- **Evidence of demand:** `fantastic-jobs/career-site-job-listing-api` 1,649 MU (10,452 total),
  `jobo.world/ats-jobs-api` 415 MU, `factpipe/ats-jobs-feed` 258 MU, `yugenox/ats-jobs-search`
  224 MU, `agentx/all-jobs-scraper` 191 MU, `jtpalms/ats-jobs-index` 117 MU,
  `cleanrowdata/fresh-jobs-index` 103 MU (113 total, so it is new), three more at 46 to 54 MU.
  About 3,100 MU across the ten.
- **Incumbents and their weakness:** the leader charges 12 USD per 1,000 and is rated 4.11
  from 14 reviews. Challengers are decent, so there is no single weak incumbent. The opening
  is that the market keeps growing and newcomers get users.
- **Typical price:** 1.50 to 12 USD, most between 2 and 7.
- **Source and access:** the vendors' public job-board JSON or XML endpoints, built so that
  postings can be shown elsewhere. No login, no browser, no proxy.
- **Guardrail category:** B. Company job ads only. Recruiter names, emails and phone numbers
  are not collected, although several competitors sell them.
- **Scores:** demand 3, repeat 2, weakness 1, price 3, run cost 3, upkeep 3 = **15**
- **Verdict:** build first. Start with live fetching for companies the user names plus curated
  company lists. Add a prebuilt searchable index only if the first version gets users, because
  the index needs scheduled refresh runs that cost platform credit.
- **Open question:** a single-vendor slice has no demand (`jobo.world/personio-jobs-scraper-api`
  has 5 MU), so the Actor must be framed by the buyer's need ("job postings API"), not by a
  vendor name.

### 2. Microsoft Advertising ad library

- **What it returns and who buys it:** ads from Microsoft's public ad transparency library
  (Bing and the Microsoft network): advertiser, creative text, landing page, dates, countries.
  Buyers: search marketers and agencies doing competitor research.
- **Evidence of demand:** none direct. Adjacent demand is strong:
  `silva95gustavo/google-ads-scraper` 1,753 MU, LinkedIn ad library Actors 646 and 290 MU,
  `lexis-solutions/tiktok-ads-scraper` 577 MU.
- **Incumbents and their weakness:** two searches for Microsoft or Bing ad library Actors
  returned only Meta and Google Actors. No dedicated Actor was found. That is a likely gap,
  not a proven one.
- **Typical price:** ad library Actors charge 0.50 to 2 USD, Google's 1.90.
- **Source and access:** a public transparency site published under EU rules. Access method,
  terms and robots.txt still to be checked before any code is written.
- **Guardrail category:** B. Advertisers are businesses.
- **Scores:** demand 1, repeat 2, weakness 3, price 2, run cost 2, upkeep 2 = **12**
  (run cost and upkeep are estimates until the site is inspected)
- **Verdict:** build second as a cheap gap test. Drop it if the site needs a browser plus
  paid proxies.
- **Recheck 16 Dec 2026, before building:** the gap is gone. Five dedicated Actors now exist:
  `codebyte/microsoft-ads-library` (54 users, 9 monthly), `trovevault/bing-ads-library-scraper`
  (3 / 2), `devilscrapes/bing-ad-library-scraper` (2 / 1), `mochiboo/bing-ads-library-scraper`
  (2 / 1), `ivora/microsoft-ads-library-monitor` (2 / 1). Prices 1 to 3 USD per 1,000. The best
  one has 9 monthly users, so demand is very small. Weakness score 3 → 0, total 9.
  **Proposed to the owner: drop.** Not built.

### 3. Google Ads Transparency Center, second entrant

- **What it returns and who buys it:** ads from Google's public transparency center by
  advertiser or domain. Same buyers as above.
- **Evidence of demand:** `silva95gustavo/google-ads-scraper` 1,753 MU (7,390 total). A
  competing Actor by another developer made roughly 300 USD of profit in its first two months,
  according to that developer's public numbers.
- **Incumbents and their weakness:** none. The leader is rated 4.97 from 20 reviews and was
  updated in November 2026.
- **Typical price:** 1.90 USD.
- **Source and access:** undocumented endpoints of a public Google site. Google's terms apply.
- **Guardrail category:** B.
- **Scores:** demand 3, repeat 2, weakness 0, price 2, run cost 2, upkeep 1 = **10**
- **Verdict:** hold as third. Decide after the first two are live, because it only pays if
  there is time to keep up with Google's changes.

## Checked and not proposed

| Niche | Evidence | Why not |
| --- | --- | --- |
| Arbeitsagentur (German federal jobs) | 130 and 53 MU, about 136 runs per user for the leader, price 0.79 to 1.13 USD | Two solid Actors and a price far below the Store median. Total 11. Hold. |
| Shopify store products | 189 MU (rated 5.0 from 8) and 45 MU, price 0.90 to 2.49 USD | Strong, cheap leader on a stable source. Nothing to improve on. Hold. |
| idealo price comparison | 73, 64, 21 and 19 MU, about 209 runs per user for one, price 2 to 5 USD | Four Actors, bot protection that needs paid proxies, and the highest database-right risk of the list. Drop. |
| Meta ad library | 12,163, 10,678, 4,835 and 1,832 MU, leaders rated 3.88 and 3.99 | Huge demand and unhappy users, but a price war down to 0.15 USD and constant blocking. Drop. |
| TikTok ad library | 577 MU, rated 4.92, 0.49 USD plus usage | Needs challenge solving. Drop. |
| LinkedIn ad library | 646 and 290 MU, 1.50 to 4 USD | No personal data, but LinkedIn pursues scrapers. Excluded by choice. |
| Pinterest ads repository | 26 and 9 MU | No demand. Drop. |
| EU TED tenders | 11 and 3 MU at 4 USD | No demand. Drop. |
| SEC EDGAR filings | 14 and 17 MU, one Actor is free | No demand, and a free competitor. Drop. |
| USAJobs | 6 and 7 MU | No demand. Drop. |

## Next scan

Cover the categories not reached this time, and look inside the jobs market for a framing that
is not yet crowded (region, seniority, or industry feeds built on the same engine).

## Scan of 16 December 2026, afternoon: demand among the most used Actors

Method: the 135 most popular Store Actors (positions 46 to 180), read through the connector,
filtered by the guardrails (no personal data, no logins, no paid proxies).

- **Jobs are the strongest market that passes the guardrails.** LinkedIn job Actors have
  11,197, 4,553 and 3,303 monthly users; Indeed Actors 1,777 (rated 3.01 from 66 reviews),
  1,465 and 1,449; `fantastic-jobs/career-site-job-listing-api` 1,652 monthly users at
  12 USD per 1,000. LinkedIn and Indeed need anti-bot work or proxies, so they stay out.
- **Proposal:** extend `career-site-jobs-scraper` with Workday (public JSON endpoint, the
  system most large employers use), then SmartRecruiters, Workable, Recruitee and Personio.
  Pitch: the coverage of the 12 USD Actors at 2 USD.
- Google Ads Transparency now has two strong Actors (1,755 and 1,592 monthly users). Candidate
  3 stays on hold.
- Strong demand but blocked by the guardrails: Amazon reviews (login wall), YouTube transcripts
  (residential proxies), review sites (reviewer names), social media (personal data).

## 2026-12-18: statistics engine for AI agents (owner's idea, research only)

- Apify Store: no statistics-analysis Actor exists (searched "statistics", "statistical analysis",
  "data analysis", "hypothesis test", "A/B test significance"). Comparable compute-only Actors
  have little use: AI content detectors 2-8 monthly users, lottery analyzer 0.
- Outside Apify, free open-source MCP servers already cover it: RMCP (52 R-based tools),
  r-stats-mcp, rigor-mcp ("verified statistical inference for AI agents"). Paid API: oanor
  Statistical Inference API from 5 EUR/month.
- Verdict: weak as a pay-per-call Actor. Need is real, but free local alternatives exist and
  Apify buyers come for data, not computation. Not recommended unless narrowed to a niche the
  free tools do not serve (e.g. clinical reporting: Table 1, CONSORT flow, reviewer-ready text).
