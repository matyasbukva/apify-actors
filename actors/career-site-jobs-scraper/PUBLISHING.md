# Publishing values for career-site-jobs-scraper

What the owner sets in Apify Console (Development > My Actors > the Actor > Publishing tab).
Keep this file in step with what is live.

## Display information

- **Title:** Career Site Jobs Scraper: Greenhouse, Lever, Ashby & 5 more
- **Description:** Every open job from company career sites on Workday, Greenhouse, Lever, Ashby, SmartRecruiters, Workable, Recruitee and Personio, in one clean format: title, location, remote flag, salary, posting date, apply link and description. Filters. No login or API key.
  (Until 16 December 2026 the title named only Greenhouse, Lever & Ashby.)
- **Logo:** `assets/icon.png` from this directory (original artwork, 512 x 512).
- **Categories:** assigned by Apify automatically (use case: B2B prospect lists, leads, market
  research; industry: Job platforms; output: Job Listings). Nothing to set.
- **SEO title** (if asked): Workday, Greenhouse & Lever Jobs Scraper | Career Site Job Postings
- **SEO description** (if asked): Scrape open jobs from Workday, Greenhouse, Lever, Ashby,
  SmartRecruiters, Workable, Recruitee and Personio career sites into one format. No login.
- **Source code:** leave hidden.

## Monetization

- **Model:** pay per event.
- **Job** (the default dataset item event): **0.002 USD**, that is 2 USD per 1,000 jobs.
- **Actor start:** leave at the default (0.00005 USD).
- No other events. Do not turn on "Users absorb platform costs".

Why 2 USD: the closest Actors, which also read only the companies the user names, charge 1.50 to
2 USD. Actors with a searchable index of all companies charge 3 to 12 USD. Platform cost is far
below one cent per 1,000 jobs. Raise the price once there are users and reviews; an increase
reaches existing users after 14 days.

## Other sections

- **Sample output** and **Output schema:** filled from the repository, nothing to type.
- **Actor permissions:** limited permissions.
- The owner accepts the Store Publishing Terms and Conditions himself.

## After publishing

Apify checks the listing within about three business days. Status "Listed" means the Actor
appears in Store search. Then update `PORTFOLIO.md`: status `public`, date, price.
