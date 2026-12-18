# Coverage and maintenance notes

## Public API coverage audit

The package-wide review is recorded in [api-coverage-audit.md](./api-coverage-audit.md). It enumerates the root entry and all 17 statistical subpaths, separates statistical methods from I/O/formatting/locale utilities, records the historical export-inventory count with its version limitation, and lists method families that still need primary-source verification. Do not treat topical coverage as a per-function citation mapping.

## What is covered now

The imported ReactiveStat bibliography has 152 records in 35 topical sections. Fifty-seven rStats.js-specific records are now included (three method papers from preserved research notes, eight original random-number/SVD algorithm papers, and 46 further method/algorithm sources identified during the public-API audit), for 209 records total. The current sections cover:

- 2×2 contingency tables and McNemar tests
- propensity-score matching and inverse-probability weighting
- sample-size design and effect sizes
- survival analysis and competing risks
- mixed models and longitudinal data
- structural equation and factor analysis
- regularized regression and latent-class/mixture models
- missing-data imputation and network meta-analysis
- ROC analysis and meta-analysis
- difference-in-differences and correspondence analysis
- nonparametric tests, rank correlation, normality/variance tests, and multiple comparisons
- method-comparison regression and Bland–Altman analysis
- repeated-measures sphericity corrections, paired contingency tables, and kappa
- reproducibility/publication bias, quality control, and pairwise/APIM analyses
- selected R-package reference papers

The imported records include both primary sources and broader textbooks/reviews. A topical section does not imply that every variant or option in that area is covered.

## Known additions to make

The clean-room research files already identify at least the following primary papers that are not represented as distinct entries in the imported YAML:

1. Dufey (2020), DOI 10.1515/ijb-2019-0157 — analytical intervals for Passing–Bablok-derived regression.
2. Zou (2013), DOI 10.1177/0962280211402548 — repeated-measures Bland–Altman limits of agreement.
3. Obuchowski & McClish (1997), *Statistics in Medicine*, 16, 1529–1542 — ROC variance and covariance.

These three papers have now been added as `dufey2020`, `zou2013`, and `obuchowski1997`, with DOI/PMID links and method-specific notes. The public-API audit subsequently added sources for multiple-testing procedures, Loader's binomial probability algorithm, optimal 1-D clustering, class-interval styles, mixed-model inference, optimization, numerical integration, time-series algorithms, and Cox frailty models. Existing records such as `passing1983`, `bland1986`, `bland1999`, and `delong1988` should be cross-checked rather than duplicated.

## Important boundary: method-to-API coverage is still not exhaustive

The public-API audit now includes an entry-point and method-family map in `api-coverage-audit.md`, plus source-to-paper links for identified algorithms in `clean-room-algorithms.md`. It does not yet add citation fields to function metadata, generated bindings, or public API declarations, nor does it claim one verified citation per exported function/overload.

A later coverage pass should compare the exported API inventory with the bibliography, identify:
- methods with a direct primary-paper citation;
- methods supported by a textbook or authoritative standard;
- implementation-specific numerical algorithms requiring a separate numerical-analysis reference;
- options/variants whose evidence differs from the base method;
- methods with no adequate source yet.

## Adding or correcting a record

For each new or corrected record:

- use a stable, descriptive ID (retain the imported ID convention where practical);
- include authors, year, exact title, journal/book/publisher, volume/issue/pages, DOI and PMID when available;
- provide a DOI resolver or official full-text/official publisher link;
- add a concise Japanese note explaining exactly which method or formula it supports;
- distinguish an original proposal from later comparative evidence or recommended practice;
- verify metadata against the publisher, DOI registry, PubMed, or the issuing standards body;
- do not infer a DOI, page range, or edition from search snippets alone.

## Provenance

The initial `references.yaml` was copied from `numero-uno-jpn/ReactiveStat` at source revision represented by blob `01989c12bbfb55159600a72f167026915a6cd396`. The import preserves the original text and record IDs. New rStats.js-specific material is kept in separate files until the bibliography's schema and API relationship are designed.
