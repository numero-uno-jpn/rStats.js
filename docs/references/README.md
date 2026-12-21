# Statistical references

This directory contains the bibliographic source of truth, a normalized search index, and a function-level crosswalk for the statistical methods implemented by rStats.js.

## Contents

- [references.yaml](./references.yaml) — annotated bibliography, imported from [ReactiveStat](https://github.com/numero-uno-jpn/ReactiveStat/blob/main/scripts/resources/references.yaml) and extended with verified rStats.js sources.
- [references-index.json](./references-index.json) — normalized machine-readable records with stable citation keys, authors, publication metadata, DOI/PMID/ISBN identifiers, Japanese annotations, canonical URLs, verified API backlinks and implementation-source paths. The normalized JSON index and source YAML each contain 667 unique IDs, and their ID sets match exactly. The index has 520 DOI, 118 PMID, and 82 ISBN identifiers; 574 records have verified API backlinks.
- [api-reference-map.json](./api-reference-map.json) — one record for every function in the current rStats-CS catalogue, with verified reference links or an explicit review status.
- [references-index.schema.json](./references-index.schema.json) and [api-reference-map.schema.json](./api-reference-map.schema.json) — JSON Schemas for the existing machine-readable datasets.
- [references-locales.json](./references-locales.json) — separate multilingual explanatory annotations; bibliographic metadata remains in `references.yaml`.
- [references-review.json](./references-review.json) — per-reference bibliography, annotation, optional API-reference, and eight-language translation review status, issues, and evidence.
- [references-locales.schema.json](./references-locales.schema.json) and [references-review.schema.json](./references-review.schema.json) — JSON Schemas for the new locale and review datasets.
- [`scripts/validate-reference-data.mjs`](../../scripts/validate-reference-data.mjs) — validates the locale/review schemas, cross-file ID coverage, completed-translation text, and explicit identifier/URL duplication.
- [clean-room-research.md](./clean-room-research.md) — paper-based research notes already preserved in rStats.js.
- [clean-room-algorithms.md](./clean-room-algorithms.md) — numerical algorithm citations extracted from source comments and linked to implementation files.
- [coverage-and-maintenance.md](./coverage-and-maintenance.md) — scope, coverage boundaries, and rules for adding references.
- [api-coverage-audit.md](./api-coverage-audit.md) — public package entry-point inventory, function-level reference-coverage assessment, and prioritized literature gaps.

## Imported bibliography

The initial import from ReactiveStat contained 152 records across 35 topical sections; after merging one duplicate/collision, 151 imported records remain, with their existing IDs, bibliographic metadata, links, Japanese annotations, and topical organization preserved. The current YAML and normalized index each contain **667 records**, with identical reference-ID sets. The initial import from ReactiveStat retains 151 records. Earlier 294-record totals are obsolete. Imported record IDs are retained; two existing records were augmented with verified DOI/source details rather than duplicated. No runtime integration is introduced.

The imported bibliography is a valuable starting corpus, not a claim that every rStats.js public method is already covered. Some entries support whole subject areas, while others are method-specific. See the coverage notes before treating a citation as the exact source for a particular implementation.


## Validate the annotation datasets

From the repository root, run `node scripts/validate-reference-data.mjs`. The validator checks both new JSON Schemas, confirms that the YAML and normalized index contain the same unique IDs, checks that the review ledger covers every reference, verifies locale references and completed-translation text, and flags explicit identifiers or URLs duplicated in annotation text. It does not modify the protected bibliography or API crosswalk.

## Final completion check (required before sign-off)

The bibliographic screening, annotation review, and eight-language translation work are substantively complete. **Formal completion sign-off is still pending the official validator run.** The custom structural and cross-reference checks performed during this work are not a substitute for this final check.

Before declaring this work fully complete, run the following command from the repository root on the final branch state:

```sh
node scripts/validate-reference-data.mjs
```

Confirm that the command exits successfully with no validation errors. If it reports errors, investigate and fix the underlying issues in the permitted locale/review data or documentation, then rerun the validator. Do not modify the protected `references.yaml`, `references-index.json`, or `api-reference-map.json` as part of this final check.

After a successful run, record the command, successful result, date, and validated commit SHA in the project work record (or an appropriate validation record) before giving final sign-off. Until that evidence is recorded, describe the status as **content/review complete; official validation pending**, not fully validated.

## How to use it

1. Search the YAML by method name, statistical term, author, DOI, or record ID.
2. Prefer the primary paper or authoritative textbook for the mathematical definition.
3. Use official manuals and package documentation for documented behavior and option semantics, not as a substitute for a methodological source.
4. Check the rStats.js research notes for implementation-specific derivations and black-box verification records.
5. Use `api-reference-map.json` to resolve a public function to verified reference IDs, then resolve those IDs through `references-index.json` or the annotated `references.yaml`.

All imported notes should be checked before publication or reuse in user-facing documentation. In particular, confirm bibliographic details, DOI resolution, edition, and whether a citation supports the exact variant implemented.

## API data model

`references.yaml` is the annotated bibliographic catalogue; `references-index.json` is its normalized lookup representation. Each index record exposes a stable `citationKey`, `noteJa`, `apiFunctions`, `apiAreas`, and `sourceFiles`; the API backlink arrays are derived only from verified entries in the crosswalk. `api-reference-map.json` is keyed by the current 923-function rStats-CS catalogue and stores links by stable reference ID, plus the source files that establish why the link applies. Each link has an `appliesTo` qualifier so method-specific options (for example `method=hyman`) are not mistaken for blanket support of every overload. Any future function whose evidence has not been verified must remain explicitly marked `needs-method-review`; an empty reference list is not evidence that a method has no literature. The 17 regression helpers previously pending review now have scoped official-manual links; `alias`, `proj`, and `replications` also cite the ANOVA designed-experiments chapter, while `getInitial` explicitly distinguishes rStats.js least-squares fitting from R's initializer.

At the inspected branch snapshot, the API map has 923 functions: 805 `linked`, 0 `needs-method-review`, and 118 `not-statistical-method`, with 1,996 function-to-reference links. The JSON index contains 667 unique records, including 574 records with API backlinks; the YAML and index contain the same 667 reference IDs, including `magis2010_difR`. All 1,996 API-map reference links resolve through the index. The crosswalk is a conservative working map—not a claim that the full API has been bibliographically covered.


## Bibliographic review and multilingual annotations

The review workflow keeps the existing bibliography, normalized index, and API crosswalk read-only. Bibliography, annotation, and API-reference review sections may carry section-level evidence, while individual issue objects may carry evidence specific to a discrepancy; this keeps annotation corrections and API-scope findings traceable to publication pages and implementation sources. `references-review.json` contains one entry for each of the 667 normalized-index IDs, including `magis2010_difR`, which is present in both datasets. Bibliography checks, annotation checks, API-reference appropriateness, and translation status are tracked separately; a publication's existence does not by itself verify its annotation or relevance to a particular API option. The optional `apiReference` object records crosswalk review issues without conflating them with annotation-text issues.

`references-locales.json` stores annotation text only, keyed by the canonical reference ID. It does not duplicate authors, titles, dates, publication venues, identifiers, or API/source-file metadata. The supported locale codes are `ja`, `en`, `de`, `es`, `fr`, `ko`, `pt`, and `zh`. Unreviewed translations are omitted rather than represented by empty strings or placeholders.

The review ledger covers all 667 canonical IDs, and the YAML and normalized index ID sets match exactly. Bibliography screening: 597 verified and 70 verified with issues. Annotation review: 558 verified, 109 verified with issues, 0 in progress, and 0 pending. The ledger contains 158 references with one or more documented bibliography or annotation issues. `references-locales.json` contains annotations in all eight supported languages for all 667 references; each language has 667 completed translations. The `newcombe1998` annotation and all eight translations incorporate the inspected 1998 article and its one-page 1999 correction, including the corrected definitions of δ and ε for method 11. These counts describe a partial annotation and translation audit, not completion of all 667 records. All 111 remaining documented annotation issues carry issue-level supporting evidence (217 evidence items). Continue to preserve evidence links and validate cross-file ID coverage. Before each commit, verify that the three protected source datasets remain unchanged and that every locale/review ID resolves to the normalized index.

The review ledger also records a suspected duplicate pair: `anderson_darling1954` and `anderson1954` contain identical bibliographic metadata. Both records remain intact pending an explicit deduplication decision.

The review ledger additionally records a second suspected duplicate pair: `begg_mazumdar1994` and `begg1994` identify the same 1994 Begg–Mazumdar publication. Both IDs remain intact pending an explicit deduplication decision. The `bell_mccaffrey2002_report` entry is also flagged because the source is published as an article in *Survey Methodology*, although the current record type is `report`.

The DOI omitted from the protected `bland1986` bibliography record is recorded for follow-up: 10.1016/S0140-6736(86)90837-8. The record itself remains unchanged.

The screening also found that the two Boost.Math source commits cited by `boost_math_bessel_0a0fb4e` and `boost_math_noncentral2026` resolve to unrelated changes (TuRBO optimization and a `policy<>` redefinition fix, respectively). Their provenance claims remain blocked until the correct upstream commits are identified. The Box–Cox article's pages are 211–243; pages 244–252 are the separate discussion.

The `chatfield_yar1991` DOI in the protected bibliography is incorrect: the publisher DOI ends in uppercase `Y` (`10.1016/0169-2070(91)90030-Y`), not the digit `2`. The `cheng1978` record also lacks the ACM DOI `10.1145/359460.359482`. Both discrepancies are recorded for later bibliography maintenance.

The two 2003 first-edition `Sample Size Calculations in Clinical Research` entries (`chow_shao_wang2003_book` and `chow_wang_shao2003_book`) are the same book. The title-page/catalog author order is Chow, Wang, Shao; the former record reverses the final two authors. Both IDs remain pending deduplication.

The `conger1980` note distinguishes Conger's coefficient variant from an exact hypothesis test. The `connor1987` note distinguishes Connor's conservative matched-pair sample-size approximation from Duffy's exact-power method. These are annotation corrections, not changes to the protected bibliography.

The `breslow1974` entry has two separately recorded bibliography omissions: issue number 1 and DOI 10.2307/2529620. Its DOI is distinct from the polyserial-correlation article by Cox (1974), DOI 10.2307/2529626.

The `dickey_fuller1979` annotation distinguishes the original AR(1) Dickey–Fuller unit-root test from the later augmented Dickey–Fuller extension. The `dunnett_gent1977` annotation records that the paper recommends a continuity-corrected chi-square approximation to Gart's method, not a generic normal approximation.

The ledger records another duplicate pair: `egger_smith_schneider_minder1997` and `egger1997` identify the same 1997 BMJ Egger-test paper. Both IDs remain intact pending an explicit deduplication decision.

The `fine_gray1999` and `fine1999` entries are duplicate records for the same Fine–Gray competing-risks article. Both IDs remain intact pending explicit deduplication. The `filliben1975` annotation is limited to the probability-plot correlation coefficient normality test and is not treated as the source for general plotting functions.

The `fleiss2003` annotation has been corrected to match Wiley's table of contents, which does not include a survival-analysis chapter. The `fox2019_book` entry retains a year discrepancy for follow-up: SAGE lists a September 2018 release, while the author site and some library catalogues cite 2019.

The ledger also records a suspected duplicate pair: `therneau2000_book` and `therneau_grambsch2000_book` identify the same 2000 first-edition book by Therneau and Grambsch. Both IDs remain intact pending an explicit deduplication decision.

The optional `apiReference` review section also records that the `thompson_barnett1987_bessel` citation directly supports the K-function Steed continued fraction, but the `besselI` path uses a separate A&S 9.1.73 continued fraction and Wronskian normalization. The protected API crosswalk remains unchanged.

Thirteen references currently have fifteen documented `apiReference` issues: `tukey1949` (Tukey–Kramer attribution), `thompson_barnett1987_bessel` (Bessel I scope), `thompson_higgins2002` (background versus algorithm-source role), `thompson_sharp1999` (inherited τ² estimator), `newcombe1998` (fixed-denominator versus conditional ratio scope, the `propTest` method-4 citation to a distinct single-proportion paper, and scaffold API/sample-size crosswalk roles), `tipton_pustejovsky2015` (CR2 attribution scope), `tsiatis1981` (score-process scope), `tian_zhao_wei2014` (adjusted RMST regression scope), `uno2014` (method-source role), `pearson1895` (correlation formula and test scope), `rothman_greenland_lash2008_book` (textbook role), `ruecker2012` (design-by-treatment and direct/indirect decomposition), and `fisher1935` (Fisher-exact method versus chi-square crosswalk attribution). The protected API crosswalk remains unchanged.

The review ledger also records a suspected duplicate pair: `newcombe1998` and `newcombe1998_independent_proportions` identify the same 1998 Newcombe article (identical DOI and PMID). Both IDs remain intact pending an explicit canonical-ID decision.

All eight `newcombe1998` translations are completed and reviewed against the 1998 article and its 1999 correction. The correction resolves the ambiguity in method 11: use the first expression for each of δ and ε, giving the interval [ĥ−δ, ĥ+ε] with δ=√{(a/m−l₁)²+(u₂−b/n)²} and ε=√{(u₁−a/m)²+(b/n−l₂)²}. The annotation status is `verified`; the separate suspected duplicate bibliography record and API-crosswalk issues remain documented.

In `api-reference-map.json`, `status` values such as `draft` and `scaffold` describe API-specification maturity, not whether runtime implementation code exists. Review the specification path and implementation evidence separately.

The review ledger also records a suspected duplicate pair: `rucker2012` and `ruecker2012` identify the same graph-theoretic network meta-analysis publication; both IDs remain intact pending an explicit canonical-ID decision.
