---
title: Eight career-site APIs, one JSON format: scraping jobs from Workday, Greenhouse, Lever and friends
published: false
description: Most company career pages run on a handful of applicant tracking systems, and almost all of them expose public job data. Here is what each one looks like, what is annoying about it, and how to get all of them in one format.
tags: webscraping, javascript, api, automation
---

If you want job postings straight from employers (not reposted by an aggregator three days later), the good news is that you almost never need to scrape HTML. Most company career pages are hosted by an applicant tracking system (ATS), and most of these systems publish the open jobs as structured data, because they want the jobs to be shared.

The bad news is that every one of them does it differently.

I wrote a scraper that covers eight of them and returns every job in the same shape. This post is about what I learned on the way: where the public data lives, what each system gets wrong, and what a normalized record ends up looking like.

## Where the jobs actually live

Here are the public endpoints, with `acme` standing in for the company's board name:

| System | Public job data | Format |
| --- | --- | --- |
| Greenhouse | `boards-api.greenhouse.io/v1/boards/acme/jobs?content=true` | JSON |
| Lever | `api.lever.co/v0/postings/acme?mode=json` | JSON |
| Ashby | `api.ashbyhq.com/posting-api/job-board/acme?includeCompensation=true` | JSON |
| SmartRecruiters | `api.smartrecruiters.com/v1/companies/acme/postings` | JSON, paged |
| Workable | `apply.workable.com/api/v1/widget/accounts/acme` | JSON |
| Recruitee | `acme.recruitee.com/api/offers/` | JSON |
| Personio | `acme.jobs.personio.de/xml` | XML |
| Workday | `POST acme.wd5.myworkdayjobs.com/wday/cxs/acme/Careers/jobs` | JSON, paged |

No login, no API key, no headless browser. A plain HTTP client is enough.

## What is annoying about each one

Getting the data is easy. Making it comparable is where the time goes.

**Greenhouse** returns the description as HTML that is itself HTML-escaped, so you decode it twice. It also has no employment type field at all, so "full time" vs "contract" is simply unknown.

**Lever** gives timestamps in milliseconds and puts salary in a separate `salaryRange` object that is only there when the company fills it in.

**Ashby** is the nicest of the bunch: clean JSON, an `isRemote` flag, and structured compensation if you ask for it with `includeCompensation=true`.

**SmartRecruiters** lists jobs without descriptions. You page through the list (100 per page) and then make one more request per job for the text. If you filter by title or location, filter *before* fetching the details, or you pay for thousands of requests you throw away.

**Workday** is the big one, because it is what large enterprises, banks, hospitals and universities use. It has a JSON API behind the career page, but:

- you need the tenant, the data-center number (`wd1`, `wd5`...) and the site name, so a bare company name is not enough; you need the career site URL;
- the list endpoint is a `POST` that returns 20 jobs per page;
- the list gives dates as text like `Posted 3 Days Ago` or `Posted 30+ Days Ago`; the exact date is only on the job detail page;
- some tenants answer `429 Too Many Requests` to cloud IPs even at a slow pace. The polite answer is to back off, retry for a while, and then give up and report it, not to rotate user agents.

**Workable** and **Recruitee** are straightforward, but use their own names for everything (`telecommuting`, `remote`, `location.city`, `city`...).

**Personio** returns XML, and the job text is often only in the company's local language. Ask for English, fall back to German (or whatever exists), and accept that a few companies publish descriptions only on their own website.

## One record per job

After all that, every job becomes the same object, whatever system it came from:

```json
{
  "id": "ashby:acme:11111111-aaaa-4bbb-8ccc-000000000001",
  "source": "ashby",
  "company": "acme",
  "title": "Machine Learning Engineer",
  "department": "Engineering",
  "location": "New York",
  "locations": ["New York", "Toronto"],
  "country": "United States",
  "remote": false,
  "workplaceType": "onsite",
  "employmentType": "Full time",
  "salaryMin": 180000,
  "salaryMax": 220000,
  "salaryCurrency": "USD",
  "salaryInterval": "year",
  "postedAt": "2026-12-01T12:00:00.000Z",
  "url": "https://jobs.ashbyhq.com/acme/...",
  "applyUrl": "https://jobs.ashbyhq.com/acme/.../application",
  "descriptionText": "..."
}
```

A few rules that made this work:

- **Every record has every key.** If the company did not publish something, it is `null`, not missing. Downstream code (and LLM pipelines) stays simple.
- **Dates are ISO 8601, salaries are numbers.** No `"$180k – $220k"` strings.
- **No personal data.** Several systems include the recruiter's or hiring manager's name and email in the payload. Those are dropped, and email addresses inside descriptions are removed. You want jobs, not people.
- **Test on saved responses.** Each system's parser is a pure function, tested against real responses saved as fixtures. When a system changes its format, a test fails before users notice.

## Using it without writing any of this

I packaged it as an Apify Actor, [Career Site Jobs Scraper](https://apify.com/b16f10/career-site-jobs-scraper). You give it company names or career page URLs, optionally some filters, and get back the records above as JSON, CSV or Excel.

The input accepts any of these, one per line:

```text
https://acme.wd5.myworkdayjobs.com/en-US/Careers
https://boards.greenhouse.io/acme
greenhouse:acme
acme
```

A bare name is tried on each system in turn (Workday needs the URL).

From code, with the official client:

```js
import { ApifyClient } from 'apify-client';

const client = new ApifyClient({ token: process.env.APIFY_TOKEN });

const run = await client.actor('b16f10/career-site-jobs-scraper').call({
  companies: ['greenhouse:acme', 'https://jobs.lever.co/acme'],
  keywords: ['engineer', 'data'],
  remoteOnly: true,
  postedWithinDays: 7,
  maxItems: 200,
});

const { items } = await client.dataset(run.defaultDatasetId).listItems();
console.log(items.length, items[0]?.title);
```

Or with a single HTTP call that runs it and returns the jobs:

```bash
curl -X POST \
  "https://api.apify.com/v2/acts/b16f10~career-site-jobs-scraper/run-sync-get-dataset-items?token=$APIFY_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"companies": ["greenhouse:acme"], "postedWithinDays": 1}'
```

Schedule that with `postedWithinDays: 1` and you have a daily feed of new postings from the companies you care about.

It is priced per saved job (2 USD per 1,000), and jobs removed by your filters are not charged, so a narrow filter keeps runs cheap.

## What people use this kind of data for

- **Job boards and newsletters** that want postings directly from the source.
- **Sales and recruiting teams** watching who is hiring, for what, and where. Hiring is one of the clearest public signals that a company is growing or moving into a new area.
- **Market and salary research**, now that more companies publish pay ranges.
- **AI agents** that need small, predictable records instead of raw career pages.

## Limits, honestly

- It reads the companies you name. It does not search across all companies.
- Salary only appears when the employer publishes it.
- A few Workday tenants refuse cloud traffic; those runs are reported as failed and not charged.

If you need another ATS or find a job that was parsed wrong, open an issue on the Actor page with the company name. I would especially like to hear which systems you run into that are not on the list.
