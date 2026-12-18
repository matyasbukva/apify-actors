# Career Site Jobs Scraper: Greenhouse, Lever, Ashby, Workday & more

## What does Career Site Jobs Scraper do?

It collects every open job from company career sites and returns them in one consistent format:
title, department, location, remote flag, salary range, posting date, apply link and the full
job description. Eight career systems are supported:

| System | Typical employers | What to enter |
| --- | --- | --- |
| **Workday** | large enterprises, banks, hospitals, universities | the career site URL |
| **Greenhouse** | tech companies and scale-ups | URL or name |
| **Lever** | tech companies and scale-ups | URL or name |
| **Ashby** | startups and AI companies | URL or name |
| **SmartRecruiters** | international enterprises | URL or name |
| **Workable** | small and mid-sized companies | URL or name |
| **Recruitee** | European small and mid-sized companies | URL or name |
| **Personio** | German, Austrian and Swiss companies | URL or name |

Give it company names or career page URLs. It reads the career systems' public job data
directly, so there is no login, no API key, no browser and no proxy involved.

## Why use it?

- **One format for eight systems.** Every career system describes jobs differently. You get
  the same fields for all of them, with dates in ISO 8601 and salaries as numbers. One Actor
  instead of eight, in one dataset.
- **Job boards and aggregators:** pull fresh postings straight from the employer, not from a
  reposting site.
- **Recruiting and sales teams:** watch which companies are hiring, for which roles and where.
  Hiring is one of the clearest signals that a company is growing.
- **Market research:** compare salary ranges, remote policies and hiring focus across companies.
- **AI agents and automations:** a small, predictable JSON record per job, ready for a pipeline.
- **Predictable cost.** You pay per saved job. Jobs removed by your filters are never charged.

## How to use it

1. Add the companies, one per line. Any of these work:
   - a career page URL, for example `https://acme.wd5.myworkdayjobs.com/en-US/Careers`,
     `https://boards.greenhouse.io/acme`, `https://jobs.lever.co/acme`,
     `https://jobs.ashbyhq.com/acme`, `https://jobs.smartrecruiters.com/Acme`,
     `https://apply.workable.com/acme`, `https://acme.recruitee.com` or
     `https://acme.jobs.personio.de`
   - `system:name`, for example `greenhouse:acme`, `smartrecruiters:Acme` or `personio:acme`
   - just `acme`, and the system is detected for you (all systems except Workday, which needs
     the career site URL)
2. Optionally set filters: title keywords, locations, remote only, posted within N days.
3. Click **Start**, then download the results as JSON, CSV or Excel, or read them through the API.

### Get only new jobs on a schedule

Turn on **Only new jobs** and schedule the Actor (daily or weekly). The first run saves every
matching job and remembers it. Every later run saves only the jobs that appeared since, so you
pay only for new postings. This works even for systems that do not publish a posting date, such
as some Workday sites, which "Posted within days" cannot filter.

- The memory is kept per company in a key-value store named `career-site-jobs-seen` in your
  account. Delete that store to start over.
- Runs with the same **Memory name** share their memory. Give each schedule its own name if they
  should not affect each other.
- Jobs cut off by "Maximum jobs" or by your spending limit are not remembered, so the next run
  still delivers them.
- A job that closes and is posted again later counts as new.

## Input

| Field | Type | Description |
| --- | --- | --- |
| `companies` | array | Company names or career page URLs. Required. |
| `keywords` | array | Keep jobs whose title contains any of these. |
| `excludeKeywords` | array | Drop jobs whose title contains any of these. |
| `locations` | array | Keep jobs whose location or country contains any of these. |
| `remoteOnly` | boolean | Keep only jobs marked as remote. |
| `postedWithinDays` | integer | Keep only jobs published in the last N days. |
| `onlyNewJobs` | boolean | Save only jobs that earlier runs have not delivered. Default: false. |
| `memoryName` | string | Runs with the same name share their memory. Default: "default". |
| `includeDescription` | boolean | Include the description as plain text. Default: true. |
| `includeDescriptionHtml` | boolean | Also include the description as HTML. Default: false. |
| `maxItems` | integer | Stop after this many jobs in total. Default: 1000. |
| `maxItemsPerCompany` | integer | Limit per company. 0 means no limit. |

## Output

One item per job:

```json
{
    "id": "ashby:acme:11111111-aaaa-4bbb-8ccc-000000000001",
    "source": "ashby",
    "company": "acme",
    "companyName": null,
    "title": "Machine Learning Engineer",
    "department": "Engineering",
    "team": "Research",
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
    "updatedAt": null,
    "url": "https://jobs.ashbyhq.com/acme/11111111-aaaa-4bbb-8ccc-000000000001",
    "applyUrl": "https://jobs.ashbyhq.com/acme/11111111-aaaa-4bbb-8ccc-000000000001/application",
    "descriptionText": "Train models.",
    "descriptionHtml": null,
    "scrapedAt": "2026-12-16T12:00:00.000Z"
}
```

Every item has the same keys. A value the company did not publish is `null`.

## How much does it cost?

You pay per job saved to the dataset. The current price is on the **Pricing** tab. A company
with 80 open jobs produces 80 results, or fewer if you filter. Use `maxItems`, or the maximum
charge of the run, to cap what a run can cost. The Actor stops cleanly when either is reached.

## Limitations

- Salary is returned only when the company publishes a pay range in the job data.
- Greenhouse does not state the employment type, so that field is `null` for Greenhouse jobs.
- Workday and SmartRecruiters list jobs without descriptions, so the Actor makes one more
  request per job for the description. Only jobs that pass your filters and fit your limits are
  fetched. Switch descriptions off for the fastest runs.
- Workday shows posting dates as "Posted 3 Days Ago". With descriptions on, the exact date is
  read from the job page; with them off, the date is approximate (to the day).
- Some Workday sites refuse requests from cloud servers (they answer "too many requests" even
  to a single, slow reader). The Actor waits and retries for about a minute; if the site keeps
  refusing, the run reports it as failed and charges nothing for it. Most Workday sites work.
- Some Personio companies publish their job texts only on their website, not in their job
  feed. For them the description is empty.
- A bare company name is tried on each system in turn. If two different companies use the same
  board name on different systems, paste the career page URL to pick the right one.
- The Actor reads the companies you name. It is not a search across all companies.

## Is it legal?

The Actor reads the public job data that these systems provide so that open positions can
be displayed and shared. It collects job postings only. It does **not** collect personal data:
no recruiter names, emails or phone numbers are extracted into fields, and email addresses that
appear inside a job description are removed. This Actor is not affiliated with or endorsed by
Workday, Greenhouse, Lever, Ashby, SmartRecruiters, Workable, Recruitee or Personio. You are responsible for how you use the data.

## Support

Missing a field, a career system, or found a job that was parsed wrongly? Open an issue on the
**Issues** tab with the company name. Issues are answered and fixed quickly.
