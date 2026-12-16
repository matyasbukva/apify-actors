# Fixtures

**`captured/`** holds responses from live job boards, saved by the Actor during a smoke run on
Apify on 16 December 2026 (input flag `debugRawSamples`). Each is trimmed to two jobs, and
email addresses were removed before saving. `captured.test.js` checks what must always hold
for them. To refresh: run the deploy workflow, then copy files from the branch
`samples/career-site-jobs-scraper`.

**`greenhouse.json`, `lever.json`, `ashby.json`** are small hand-written files in the same
layouts, with an invented company. They keep the exact-value unit tests readable and stable.
