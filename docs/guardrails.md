# Guardrails: what may be built

The Apify account, and so the legal responsibility, belongs to the owner, who lives in the EU.
These rules keep the portfolio in the low-risk part of the market. They cost revenue: the best
paid category on the Store is people and lead data, and it is excluded here on purpose.

This is a working policy, not legal advice. When a candidate is not clearly in category A,
the owner decides, and for anything unclear he should ask a lawyer.

## Categories

| Category | Meaning | Rule |
| --- | --- | --- |
| **A. Clear** | Open data with a reuse licence, public-sector registers, official APIs whose terms allow this use, and tools that process only what the user supplies (converters, validators, parsers). | Build freely. |
| **B. Owner decides** | Public, non-personal business data on commercial sites: prices, product catalogues, company job ads, ad-transparency libraries, public listings without the advertiser's personal details. | Note the site's terms and `robots.txt` in the candidate entry. Build only after the owner's OK. |
| **C. Excluded** | Anything below. | Never build. |

## Excluded (category C)

- **Personal data as the product.** Profiles, names, emails, phone numbers, addresses, photos,
  reviews tied to a named person, social media accounts and their posts, followers, contact
  enrichment, lead lists of individuals. Under the GDPR whoever runs the scraper is a data
  controller, and "it was public" is not a legal basis.
- **Access controls.** Content behind a login, a paywall or a CAPTCHA. Anything that needs
  credentials, session cookies of a real account, or defeating bot protection.
- **Copyrighted content as the product.** Full article text, books, lyrics, images, video,
  course material. Metadata and facts are fine; the work itself is not.
- **Sensitive or regulated data.** Health, finance of individuals, minors, biometric data,
  anything about protected characteristics.
- **Harm.** Tools whose main use is spam, fake engagement, stalking, surveillance, ticket or
  stock scalping, or evading a platform's rate limits at its expense.

## Always

- Remove incidental personal fields (author names, usernames, avatars) from output and fixtures
  when the Actor's purpose does not need them.
- Crawl politely: modest default concurrency, back off on 429 and 5xx, no proxy unless needed.
- Say in every README what is collected, that no personal data is collected, and that the
  Actor is not affiliated with the source.
- Do not use another company's logo, and use its name only to describe what the Actor reads.
- If a site owner or Apify asks for a takedown, stop the Actor first and tell the owner at once.
- A database that a company built at real cost is protected in the EU even when each record is a
  plain fact. Prefer Actors that fetch what the user asks for over Actors that copy a whole site.
