# Career Site Jobs Scraper: Greenhouse, Lever & Ashby

## What does Career Site Jobs Scraper do?

It collects every open job from company career sites that run on **Greenhouse**, **Lever** or
**Ashby**, and returns them in one consistent format: title, department, location, remote flag,
salary range, posting date, apply link and the full job description.

Give it company names or career page URLs. It reads the job boards' public APIs directly, so
there is no login, no API key, no browser and no proxy involved.

## Why use it?

- **One format for three systems.** Greenhouse, Lever and Ashby each describe jobs differently.
  You get the same fields for all of them, with dates in ISO 8601 and salaries as numbers.
- **Job boards and aggregators:** pull fresh postings straight from the employer, not from a
  reposting site.
- **Recruiting and sales teams:** watch which companies are hiring, for which roles and where.
  Hiring is one of the clearest signals that a company is growing.
- **Market research:** compare salary ranges, remote policies and hiring focus across companies.
- **AI agents and automations:** a small, predictable JSON record per job, ready for a pipeline.
- **Predictable cost.** You pay per saved job. Jobs removed by your filters are never charged.

## How to use it

1. Add the companies, one per line. Any of these work:
   - a career page URL such as `https://boards.greenhouse.io/acme`, `https://jobs.lever.co/acme`
     or `https://jobs.ashbyhq.com/acme`
   - `greenhouse:acme`, `lever:acme` or `ashby:acme`
   - just `acme`, and the system is detected for you
2. Optionally set filters: title keywords, locations, remote only, posted within N days.
3. Click **Start**, then download the results as JSON, CSV or Excel, or read them through the API.

Schedule the Actor with "Posted within days" set to 1 to get a daily feed of new jobs.

## Input

| Field | Type | Description |
| --- | --- | --- |
| `companies` | array | Company names or career page URLs. Required. |
| `keywords` | array | Keep jobs whose title contains any of these. |
| `excludeKeywords` | array | Drop jobs whose title contains any of these. |
| `locations` | array | Keep jobs whose location or country contains any of these. |
| `remoteOnly` | boolean | Keep only jobs marked as remote. |
| `postedWithinDays` | integer | Keep only jobs published in the last N days. |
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

- Supported systems: Greenhouse, Lever and Ashby. Other career systems are not read yet.
- Salary is returned only when the company publishes a pay range in the job board data.
- Greenhouse does not state the employment type, so that field is `null` for Greenhouse jobs.
- A bare company name is tried on each system in turn. If two different companies use the same
  board name on different systems, paste the career page URL to pick the right one.
- The Actor reads the companies you name. It is not a search across all companies.

## Is it legal?

The Actor reads the public job board APIs that these systems provide so that open positions can
be displayed and shared. It collects job postings only. It does **not** collect personal data:
no recruiter names, emails or phone numbers are extracted into fields, and email addresses that
appear inside a job description are removed. This Actor is not affiliated with or endorsed by
Greenhouse, Lever or Ashby. You are responsible for how you use the data.

## Support

Missing a field, a career system, or found a job that was parsed wrongly? Open an issue on the
**Issues** tab with the company name. Issues are answered and fixed quickly.
