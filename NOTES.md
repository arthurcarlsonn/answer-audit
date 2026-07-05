# NOTES

Assumptions made while building, per the operating rules.

## Spec interpretation

- **Check count is 29, not 28.** The PRD tables define 10 + 5 + 9 + 5 = 29 checks (the PRD itself says "~28"). All 29 are implemented; the README quotes the generated table rather than a count.
- **Non-pass defaults.** Where the PRD gives only pass criteria, missing-entirely is `fail` and present-but-degraded is `warn`: C1/C2 out-of-range length → warn; C3 multiple h1 → warn (zero → fail); C5 relative canonical → warn (missing → fail); C8 coverage 50-80% → warn, below 50% → fail.
- **B2 with zero JSON-LD blocks** returns `warn` ("nothing to validate") rather than a vacuous pass — B1 already carries the fail.
- **A2-A6 with no robots.txt at all** pass: nothing blocks the bot. A1 still fails, which keeps the incentive to add the file.
- **B4/B5 Article matching** also accepts `BlogPosting` and `NewsArticle` subtypes.
- **B5 Product price** also accepts `offers.lowPrice` (AggregateOffer).
- **D2 "near top of content"** = first 2000 characters of tag-stripped HTML.
- **Top-fix tie-break**: Structured Data (25) and Content Extractability (25) tie by weight; registry order (B before C) breaks the tie via a stable sort.

## Technical

- **Redirects are followed manually** (`redirect: "manual"`, max 5 hops) because native fetch neither exposes hop counts nor lets us cap at 5.
- **robots.txt UA matching** is substring-based in both directions (`gptbot` group matches agent `GPTBot`), which is looser than the RFC's prefix rule but right for a diagnostic tool.
- **HTML-served-as-text-file detection**: robots.txt/llms.txt responses count as missing when the content-type is text/html or the body starts with `<`.
- **The version string** is injected by tsup (`__PKG_VERSION__` define); dev/test runs fall back to `"dev"`.
- **zod** is used to validate the public `audit()` options (its one internal-validation job in v1).
- **Integration tests run over http://127.0.0.1**, so D5 (HTTPS) fails by design there; the "perfect fixture ≥ 95" assertion accounts for it (perfect = 96).
- **Package name**: `answer-audit` assumed available. Fallbacks per PRD: `aeo-audit`, then a scoped name.

## Left for Arthur (from the PRD)

1. Create the GitHub repo and push (update `repository`/user-agent URL if the org differs from `arthurcarlson`).
2. `npm login && npm publish`.
3. Record `docs/demo.gif` (vhs or terminalizer).
4. Launch posts.

## Post-v1 deviation

- **Node floor raised from 18 to 20** (engines, CI matrix, tsup target). cheerio 1.x pulls in undici, which references the `File` global that only exists from Node 20; CI on Node 18 failed at import time. Node 18 has been end-of-life since April 2025, so the PRD's ">= 18" is not worth a dependency downgrade.
