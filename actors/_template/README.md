# Template Actor

<!--
TEMPLATE-README: delete this comment once every section is written. CI rejects an Actor that still has it.
This README becomes the Actor's public page on Apify Store, so it is also the listing copy.
Replace every section below. Keep the structure: Store search, Google and AI assistants all
read this text. See docs/listing-checklist.md in the repository root.
-->

## What does Template Actor do?

One or two sentences: which data it returns, from where, and for whom. Name the source and the
main fields in plain words that a user would type into a search box.

## Why use it?

- A concrete job it solves (for example price monitoring, market research, a data feed for an AI agent).
- What makes it dependable: maintained, tested on every change, predictable cost per result.

## How to use it

1. Open the Actor and fill in the input.
2. Click **Start**.
3. Download the results as JSON, CSV or Excel, or read them through the API.

## Input

| Field | Type | Description |
| --- | --- | --- |
| `startUrls` | array | Pages to process. Each URL produces one result. |
| `maxItems` | integer | The run stops after saving this many results. Default: 100. |
| `maxConcurrency` | integer | Pages processed in parallel. Default: 10. |
| `proxyConfiguration` | object | Optional proxy. Leave empty unless the site blocks direct requests. |

## Output

Each result is one item in the dataset:

```json
{
    "url": "https://example.com/",
    "title": "Example Domain",
    "description": null,
    "h1": "Example Domain",
    "scrapedAt": "2026-12-16T12:00:00.000Z"
}
```

## How much does it cost?

State the price per 1,000 results and give one worked example for a typical run. Mention that
`maxItems` and the run's maximum charge cap the cost.

## Limitations

Say plainly what the Actor does not do and which cases are not covered.

## Is it legal?

State what kind of data the Actor collects. This Actor does not collect personal data. It is not
affiliated with or endorsed by the source website. Users are responsible for how they use the data.

## Support

Found a problem or missing a field? Open an issue on the Actor's **Issues** tab. Issues are
answered and fixed quickly.
