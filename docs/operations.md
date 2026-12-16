# Operations

How the portfolio is kept running with almost no owner time. Each routine ends by writing what
the next session needs into `PORTFOLIO.md`.

## Weekly check

1. Read `PORTFOLIO.md`.
2. For every `public` and `private` Actor, through the Apify connector:
   - runs in the last 7 days, share that failed, and the most common error;
   - one fresh run with the prefilled input, compared with the expected output shape;
   - open issues on the Issues tab.
3. Fix what is broken: reproduce with a fixture, add a test that fails, fix, push.
4. For each open issue, draft a reply in the report. Do not post it.
5. Update the "Last checked" column, and add a log line for anything that changed.

An Actor that stops working stops earning and loses ranking, so a broken public Actor is the
first thing to fix in any session.

## Monthly report

On the first working days of the month, after Apify has closed the previous month:

1. Collect per Actor: users, runs, revenue, platform cost, profit.
2. Add a row per Actor to the monthly table in `PORTFOLIO.md`.
3. Propose, with numbers: which Actors to drop, which to improve, what to build next, price changes.
4. Send the owner a report in Hungarian, in this shape, and nothing longer:

```text
<hónap> összefoglaló
Bevétel: X USD, költség: Y USD, profit: Z USD (előző hó: W USD)
Ami működik: <eszköz>: <felhasználó>, <profit>
Ami nem: <eszköz>: <miért>
Javítottam: <rövid lista>
Tőled kérek döntést: <legfeljebb 3 pont, mindegyik igen/nem kérdés>
Következő hónap: <mit építek vagy javítok>
```

## Stop rule

Claude proposed the first rule on 14 December 2026 and the owner started the experiment on that
basis. The other two are defaults. The owner can change any of them.

- Ninety days after the first Actor is published, if the whole portfolio makes under 50 USD a
  month and no Actor has returning users, the experiment stops. Public Actors are then either
  left running without maintenance or unpublished, as the owner chooses.
- An individual Actor with no outside user 60 days after publishing is frozen: no more work on it.
- Total budget: the Creator plan (about 6 USD for six months). No advertising spend.

## Incidents

- **Takedown or complaint** from a site owner or from Apify: stop work on that Actor, tell the
  owner at once with the full text, and wait. Do not reply on his behalf.
- **Security notice from Apify or GitHub:** tell the owner at once. He rotates the token and
  updates the `APIFY_TOKEN` secret.
- **Negative profit** on an Actor (platform cost above 80% of revenue): raise it in the next
  report with the measured numbers and a proposed price or memory change.
- **A user reports wrong data:** treat as a bug. Reproduce, add a fixture, fix, draft the reply.
