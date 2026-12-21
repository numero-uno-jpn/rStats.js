# Coverage and maintenance notes

## Public API coverage audit

The package-wide review is recorded in [api-coverage-audit.md](./api-coverage-audit.md). The current rStats-CS catalogue supplies 923 function records, and [api-reference-map.json](./api-reference-map.json) provides a function-level crosswalk. The map separates verified links from pending review and non-statistical utilities; do not treat a topical reference as a per-function citation.

## What is covered now

The current YAML bibliography and normalized index each contain 667 records with identical reference-ID sets (151 imported records remain). This is an inventory count, not a claim that every record has been re-verified in the current audit. The earlier documented additions included three preserved clean-room method papers, eight original random-number/SVD algorithm papers, and 131 method/algorithm sources identified during the initial public-API audit. The current sections cover:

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

## Current audit checkpoint

The review ledger covers all 667 normalized-index IDs, and the YAML and index ID sets match exactly. Bibliography screening: 597 verified and 70 verified with issues. Annotation review: 557 verified, 109 verified with issues, 1 in progress, and 0 pending. The ledger contains 158 references with one or more documented bibliography or annotation issues. `references-locales.json` contains annotations in all eight supported languages for all 667 references; each language has 666 completed annotations and 1 marked `needs_review`. The remaining provisional record is `newcombe1998`; its linked 1999 erratum has been identified but the correction text has not yet been obtained and checked, so its translations are not counted as completed. These counts describe a partial annotation and translation audit, not completion of all 667 index records. All 112 documented annotation issues carry issue-level supporting evidence (220 evidence items). Continue in small batches, preserve these evidence links, and validate cross-file ID coverage after each batch.

## Preserved clean-room method papers already included

The preserved clean-room research files identify the following primary papers, which were not in the imported ReactiveStat bibliography and have been added as distinct rStats.js records:

1. Dufey (2020), DOI 10.1515/ijb-2019-0157 — analytical intervals for Passing–Bablok-derived regression.
2. Zou (2013), DOI 10.1177/0962280211402548 — repeated-measures Bland–Altman limits of agreement.
3. Obuchowski & McClish (1997), *Statistics in Medicine*, 16, 1529–1542 — ROC variance and covariance.

These three papers have now been added as `dufey2020`, `zou2013`, and `obuchowski1997`, with DOI/PMID links and method-specific notes. The public-API audit subsequently added sources for multiple-testing procedures, Loader's binomial probability algorithm, optimal 1-D clustering, class-interval styles, mixed-model inference, optimization, numerical integration, time-series algorithms, Cox frailty models, matrix factorizations, special-function software lineage, interpolation, ODE methods, post-hoc tests, and generalized-Q meta-analysis. Existing records such as `passing1983`, `bland1986`, `bland1999`, and `delong1988` should be cross-checked rather than duplicated.

## Current function-level coverage and important boundary

The crosswalk now contains all 923 function records from the current catalogue: 805 functions have verified reference links (1,996 links), none remain `needs-method-review`, and 118 I/O, formatting, locale, data-wrangling, plot-data, or general-purpose matrix utility functions are `not-statistical-method`. The 805 mapped functions have at least one verified, scope-qualified reference. This does not mean every function has an original method paper: some utility APIs are supported by official manuals, and model-specific primary literature remains a separate research task. Fifteen general-purpose functions in `src/linalg/ops.ts` and `src/linalg/basic.ts` (element-wise arithmetic, matrix construction/manipulation, sequence generation, and general matrix products) were separately reviewed and classified as non-statistical utilities; this classification does not assert a statistical-method citation. Core triangular solves and matrix norms are instead linked to their numerical source routines. The normalized JSON index contains 667 unique IDs, 574 records carry API backlinks, and all 1,996 API-map links resolve through the index. The YAML and index contain identical sets of 667 reference IDs, including `magis2010_difR`. The protected files remain unchanged. The dedicated `scripts/validate-reference-data.mjs` script checks both new JSON Schemas, YAML/index ID equality, review-ledger coverage, locale ID validity, completed-translation text, and explicit identifier/URL duplication in annotations. It is a read-only check; bibliographic and API source datasets remain protected. The protected source files remain unchanged. The index counts 520 DOI, 118 PMID, and 82 ISBN identifiers. The `thesis` record type is included in the Draft 2020-12 schema. The map is documentation data and does not add citation fields to runtime declarations or generated bindings.

A later coverage pass should compare the exported API inventory with the bibliography, identify:
- methods with a direct primary-paper citation;
- methods supported by a textbook or authoritative standard;
- implementation-specific numerical algorithms requiring a separate numerical-analysis reference;
- options/variants whose evidence differs from the base method;
- methods with no adequate source yet.

## Causal-inference sources added in the current audit

The current API-level pass added method-scoped sources for matching (Sekhon, 2011), covariate-balance diagnostics (Austin, 2009; Yang & Dalton, 2012), simple slopes and Johnson–Neyman intervals (Bauer & Curran, 2005), Sobel's indirect-effect test (Sobel, 1982), Monte Carlo mediation intervals (MacKinnon et al., 2004), moderated mediation (Hayes, 2015), inverse-probability weight truncation (Cole & Hernán, 2008), and Kish's effective sample size (Kish, 1965). The links intentionally distinguish the method supported from implementation-specific choices such as type-3 quantiles and type-7 interval endpoints.

## Estimated marginal means and contrast sources added in the current audit

The `./emmeans` public area now has function-level links for all 11 functions. Lenth (2016), `lenth2016_lsmeans`, is used as the package/software-lineage source for reference grids, estimated marginal means, contrasts, trend estimates, summaries and tests. Searle, Speed & Milliken (1980), `searle_population_1980`, is scoped to population marginal means and estimable contrasts in linear models. Existing Tukey, Scheffé, Dunnett, Holm, Hochberg, Hommel, BH, BY and Genz–Bretz records are linked only to the corresponding `adjust` choices. Oehlert (1992), `oehlert1992_delta`, supports the delta-method covariance transformation in `regrid`; Viechtbauer (2010), `viechtbauer2010`, supports the `metafor::emmprep` integration. Kenward–Roger references are attached only to lmer grids using that df method.

## Hypothesis-test, ROC and factor-analysis sources added in the current audit

The current pass linked 16 functions in the hypothesis-test catalogue. Added method sources cover Baujat influence plots (Baujat et al., 2002), GLM profile-likelihood intervals (Venzon & Moolgavkar, 1988), binomial and diagnostic-test intervals (Brown, Cai & DasGupta, 2001; Simel et al., 1991; Woolf, 1955), ROC threshold criteria (Youden, 1950; Perkins & Schisterman, 2006; Zweig & Campbell, 1993), maximum-likelihood factor analysis and score/rotation branches (Lawley, 1940; Bartlett, 1937; Thomson, 1938; Kaiser, 1958; Hendrickson & White, 1964), and equivalence-test / standardised-effect intervals (Schuirmann, 1987; Lakens, 2017; Hedges, 1981; Steiger & Fouladi, 1997; Bonett, 2008; Goulet-Pelletier & Cousineau, 2018). WebPower correlation and repeated-measures ANOVA power functions are linked to Zhang (2018). `modelMatrix` and `naResid` are classified as model-input/data-alignment utilities rather than independent statistical methods.

## Time-series and forecasting sources added in the current audit

The 16-function time-series group now has no pending entries. Kernel windows and spectral filtering are linked to Bloomfield (1976) and Brockwell & Davis (1991); `cvLm` links PRESS to Allen (1974), AIC to Akaike (1974), AICc to Hurvich & Tsai (1989), BIC to Schwarz (1978), and adjusted R-squared to Fox & Weisberg. AR and ARIMA prediction are scoped to Brockwell & Davis (1991), Gardner et al. (1980), Jones (1980), and Durbin & Koopman (2001). Structural time-series and Kalman smoothing are linked to Harvey (1989) and Durbin & Koopman (2001). Missing-value interpolation and outlier cleaning use the MSTL/STL, SUPSMU, and outer-fence sources, while `diffinv`, `tsFilter`, `kernelValue`, and `kernelCoefficients` are classified as generic transformations/accessors rather than independent methods.

## Mixed-model inference sources added in the current audit

The remaining three functions in the mixed-model catalogue are now linked: `coxmeAnova` and `coxmePredict` use Ripatti & Palmgren (2000), Therneau, Grambsch & Pankratz (2003), and Therneau & Grambsch (2000), with distinct scopes for integrated partial-likelihood comparisons and conditional frailty predictions; `glmerAnova` uses Bates et al. (2015) for the lme4 ANOVA and nested-fit comparison conventions. The mixed-model catalogue has no remaining `needs-method-review` functions. This does not make one estimator citation cover every Laplace, adaptive-quadrature, REML or degrees-of-freedom branch; those remain scoped separately on the corresponding fit and inference APIs.

## Distribution summaries and multivariate classification sources added in the current audit

`distSummary` now links the three Johnson–Kotz distribution handbooks for the continuous and discrete distribution families it summarizes, plus QUADPACK for the numerical central-moment integration branches. `covWt` links the official R `stats::cov.wt` manual for the normalized-weight, unbiased and ML scaling semantics. `naiveBayes` and `naiveBayesPredict` link Domingos & Pazzani (1997) and Zhang (2004) for the conditional-independence classifier and its optimality conditions, including Gaussian predictors. `asDist` and `cov2cor` are classified as deterministic data/matrix conversions rather than independent statistical methods.

## Bradley–Terry, quasi-variance, log-linear and negative-binomial sources added in the current audit

The regression pass added primary and software references for Bradley–Terry paired comparisons and its PQL random-effects branch (Bradley & Terry, 1952; Turner & Firth, 2012; Breslow & Clayton, 1993), quasi-variances and their approximation-error bounds (Firth, 2003; Firth & De Menezes, 2004), hierarchical log-linear/IPF fitting and contingency-table diagnostics (Haberman, 1972/1973; Deming & Stephan, 1940; Bishop, Fienberg & Holland, 1975), and negative-binomial count regression and theta estimation (Cameron & Trivedi, 1986; Lawless, 1987; Venables & Ripley, 2002). The duplicate `venables2002_book` record was merged into `venables_ripley2002_book`, preserving its MASS/nnet documentation link and avoiding two records for the same edition.

## Maximum likelihood and multinomial-logit sources added in the current audit

The generic MLE API now links Pawitan (2001) for likelihood-based estimation and inference, with Venzon & Moolgavkar (1988) retained specifically for profile-likelihood endpoint computation; `mleSummary` separately links Akaike (1974) and Schwarz (1978) for AIC and BIC. The multinomial-logit functions now link Agresti (2012) for baseline-category logits and coefficient/prediction inference, and Venables & Ripley (2002) for the `nnet::multinom` software lineage. `multinomSummary` links McFadden (1974), Cox & Snell (1989), and Nagelkerke (1991) to the three distinct pseudo-R² definitions; the `decay` penalty is scoped to Hoerl & Kennard's (1970) ridge principle.

## Robust and quantile-regression sources added in the current audit

The robust-regression helpers now distinguish Huber's clipped psi (Huber, 1964), Hampel's three-part psi (Hampel, 1974), Tukey's bisquare (Beaton & Tukey, 1974), and the three-stage MM estimator (Yohai, 1987); `rlmSummary` and `rlmVcov` are scoped to robust M/MM covariance and inference references. The quantile-regression functions now distinguish the original regression-quantile estimator (Koenker & Bassett, 1978), computation (Portnoy & Koenker, 1997), Hall–Sheather bandwidth (1988), joint inference (Koenker & Machado, 1999), rank-score inference (Gutenbrunner et al., 1993), and the comprehensive method reference (Koenker, 2005).


## Regression-helper documentation sources added in the current audit

The 17 previously pending regression functions now have explicit, scope-limited links to the official R stats reference manual. The ten self-starting nonlinear model functions cite their individual R help pages for equations, parameterizations, and gradients. The six ANOVA helpers cite their matching function documentation. Chambers, Freeny & Heiberger (1992), chapter 5, is additionally linked to `alias`, `proj`, and `replications` for designed-experiment aliasing, projection decomposition, and replication/balance concepts. These manual citations document R-compatible function semantics; they are not represented as original papers for every underlying scientific model.

The `getInitial` crosswalk distinguishes R's initializer contract from rStats.js behavior: rStats.js currently calls `nls` and returns least-squares parameter estimates rather than evaluating each R `selfStart` object's `initial` attribute. Bates & Watts (1988) is linked for the nonlinear least-squares background, not as a claim of algorithm identity.


## One-dimensional clustering and class-interval references completed

The current audit now distinguishes the fixed-k univariate DP source (Wang & Song, 2011), the weighted optimal-clustering extension (Song & Zhong, 2020), and the Ckmeans.1d.dp 4.3.6 manual for the version-specific BIC and legacy `BIC 3.4.12` behavior. The implementation-specific weighted and zero-variance BIC rules remain traceable to `experiments/cluster138-log.md`; the manual is not presented as a substitute for the algorithm papers.

The `classIntervals` crosswalk is now style-scoped: Fisher, Jenks, head/tail breaks, bagged clustering, and dpih each have their own method source; quantile, pretty, box, and sd styles have their respective statistical or official documentation; and the kmeans/hclust styles inherit the precise algorithm/linkage references selected by their options. The classInt 0.4-11 manual documents the interface and style semantics, not the original algorithms. In particular, `algorithm=Forgy` is now separately cited, and `box` is documented as the Tukey-IQR-fence style.


## Numerical optimization and integration sources completed

The numerical-method crosswalk now scopes each public method to its actual implementation. `optim` includes the complete method set, with separate sources for L-BFGS-B's 1995 algorithm and 1997 Fortran implementation, Bélisle's SANN convergence theory, and Brent's one-dimensional method. `optimHess` is treated as a finite-difference Hessian routine and no longer inherits optimization-method citations. `nlm` links its Newton-type line-search sources; `integrate` links QUADPACK only; `optimize` and `uniroot` link Brent. The R stats manual is attached to all six API functions for option, default, and return-value semantics, with the explicit caveat that manual links do not imply algorithmic identity.


## ETS and Holt-Winters prediction-interval sources completed

The ETS forecast path now records the exact variance strategy used by model class: analytic variance for additive-error models without multiplicative trend/season, a variance recursion for multiplicative-error models without multiplicative trend/season, exact first and second moments for multiplicative-error/multiplicative-season models without multiplicative trend, and simulation for all remaining classes. Hyndman, Koehler, Snyder & Grose (2005) and Hyndman et al. (2008, chapter 6) are the method sources; Hyndman et al. (2002) is limited to the ETS state-space family and AIC selection.

The classical Holt-Winters predictor is separate from ETS state-space forecasting. Additive/non-seasonal prediction intervals cite Yar & Chatfield (1990); multiplicative seasonal intervals cite Chatfield & Yar (1991). The implementation uses cyclic seasonal factors in the multiplicative variance formula and the experiment log records the R 19369 indexing difference. The R stats manual is attached for API arguments and return structure only, not as the source of either variance formula.


## Special-function kernel provenance reviewed

The special-function crosswalk now distinguishes mathematical method references from direct software lineage. Gamma/log-gamma/log-gamma1p, beta/log-beta, digamma/polygamma, and log1pmx link to the Cephes double-precision library and the exact SciPy XSF snapshot named in their source headers. Digamma additionally cites the Boost.Math [1,2] rational approximation; log1mexp/log1pexp cite Mächler's high-precision switching-point analysis. Modified Bessel I/K cite Thompson & Barnett (1987) for the Steed continued fraction, while Temme's small-argument series remains separate. AMOS is not linked as an implementation source because these files are ported from Boost.Math, not AMOS. The incomplete-beta method papers are attached to pbeta (the regularized incomplete beta consumer), not the complete beta()/lbeta() functions.


## Beta/gamma distribution consumers of special-function kernels

The distribution crosswalk now records the numerical dependency chain rather than citing only the distribution formula. `dbeta` and `dgamma` use Loader's stable binomial/Poisson probability relations for density evaluation, together with the Cephes/XSF log-beta or log-gamma kernels. `pbeta` and `pgamma` are linked to the incomplete-beta/gamma series, continued-fraction and large-parameter branches. `qbeta` cites A&S 26.5.22 for its starting value and the incomplete-beta sources used by its Newton solver. `qgamma` cites DiDonato & Morris (1986) for inverse-incomplete-gamma starting values and Wilson & Hilferty (1931) for the deep-tail cube-root starting approximation. The R manual is attached separately for public API semantics.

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

The initial `references.yaml` was copied from `numero-uno-jpn/ReactiveStat` at source revision represented by blob `01989c12bbfb55159600a72f167026915a6cd396`. The import preserves the original record IDs; two existing entries were subsequently augmented with verified alternate DOI/source details to avoid duplicate records. `references-index.json` is the normalized machine lookup layer; `api-reference-map.json` stores only verified API relationships and explicit pending states. Both JSON datasets have accompanying Draft 2020-12 schemas.

## Data maintenance rules

- Keep `references.yaml` and `references-index.json` synchronized; the YAML carries Japanese method notes, while the JSON index is the API-facing normalized record.
- Never reuse a bibliography ID for a different work. Before adding an ID, check the entire YAML key set for duplicates; merge alternate DOI resolver URLs into the existing record when they identify the same work.
- Every API link must cite a real implementation source file and state its exact scope in `appliesTo`. A paper for one option must not be presented as support for every option or overload.
- Preserve uncertainty: use `needs-method-review` until the algorithm and bibliographic record have both been checked. Do not infer a reference from a function name or a nearby topic.
- Verify bibliographic facts against publisher, DOI registry, PubMed, official standards/library documentation, or the issuing institution; use software commit URLs only when the implementation comment names that exact source revision.


## Zero-cell continuity-correction evidence added

The `metabin` crosswalk now distinguishes method sources from comparative evidence for sparse 2×2 tables. Sweeting, Sutton & Lambert (2004), `sweeting_sutton_lambert2004`, is scoped to the bias and sensitivity implications of fixed versus arm-size-dependent corrections; it is explicitly not cited as the source of rStats.js's fixed-`incr` implementation, and the unsupported treatment-arm correction is not claimed. Weber et al. (2020), `weber_knapp_ickstadt_kundt_glass2020`, is scoped to its random-effects odds-ratio simulation comparing corrections in zero-cell studies only with corrections in every study. This supports the rationale for the `only0` default only within the scenarios studied, not a universal optimality claim.


## Incidence-rate zero-event evidence added

Spittal, Pirkis & Gurrin (2015), `spittal_pirkis_gurrin2015`, is linked to `metainc` only as comparative evidence on zero-event incidence-rate meta-analysis. It compares inverse-variance pooling with and without continuity correction against Poisson regression alternatives and reports poorer inverse-variance performance as zero counts increase. The crosswalk explicitly does not imply that rStats.js implements those Poisson alternatives, and keeps the paper separate from the Mantel–Haenszel estimator sources.


## GLMM model-scope and manual correction

The GLMM crosswalk now separates the single-proportion model from the broader `rmaGlmm` API. `metapropGlmm` uses a random-intercept logistic model in `src/meta/metaother.ts`; its evidence points to that function and the delegated `glm`/`glmer` implementations, and Stijnen et al. (2010) is retained as the event-outcome GLMM method source. Jackson et al. (2018), which compares random-effects models for summary odds ratios, is no longer attached to this single-proportion function. For `rmaGlmm`, Jackson et al. is limited to random-effects OR comparisons, Stijnen et al. is scoped to the non-experimental event-outcome measures, and the versioned metafor 5.2-1 manual documents the full option/model interface. The experimental RR, RD, PLN and PR branches remain distinct and are not represented as having the same established method source.


## meta 9.0-0 official manual crosswalk

The versioned CRAN manual for `meta` 9.0-0 (published 2026-11-14) is linked as a `manual` source to the corresponding rStats.js APIs: `metabias`, `metabin`, `metacont`, `metacor`, `metacum`, `metagen`, `metainc`, `metainf`, `metamean`, `metaprop`, `metapropGlmm`, `metarate`, and `metareg`. It documents upstream argument/default/effect-measure semantics only. It is not a primary method citation and does not imply that rStats.js implements every option in meta 9.0-0 or reproduces every internal algorithm.


## Continuous-outcome ratio-of-means source

Friedrich, Adhikari & Beyene (2008), `friedrich_adhikari_beyene2008`, is now linked specifically to `metacont(sm="ROM")`. Its log ratio-of-means and delta-method variance match the implemented study-level effect and standard-error formula. The applicability note preserves the positive-mean scale restriction; Hedges (1981) remains the SMD source and Oehlert (1992) the general delta-method background.


## Single-group rate API scope correction

The `metarate` implementation accepts single-group event counts and person-time with a transformation (`IRLN`, `IR`, `IRS`, or `IRFT`) and common pooling settings; it does not expose a Mantel–Haenszel `method` option or two-group stratified rate estimator. The Greenland & Robins (1985) Mantel–Haenszel source is therefore retained for `metainc` and related stratified estimators but removed from `metarate`. The `metarate` crosswalk keeps only its actual transformation sources, heterogeneity/weighted-pooling source, and official API manual.


## Raw-correlation pooling variance source

Borenstein, Hedges, Higgins & Rothstein (2009), chapter 6, `borenstein_hedges_higgins_rothstein2009_corr`, is linked to `metacor(sm="COR")` for the approximate variance of the raw sample correlation, `(1-r²)²/(n-1)`. Fisher (1921) remains the separate source for the `ZCOR` transformation and its variance. This avoids treating Fisher's z paper as support for the raw-correlation variance branch.


## Within-study binary effect and variance sources

The `metabin` inverse-variance branches now cite the within-study formulas separately from between-study pooling: Woolf (1955) for `sm="OR"` and Katz et al. (1978) for `sm="RR"`. Katz's logarithmic risk-ratio method is explicitly not presented as the random-effects/fixed-effect pooling estimator. Mantel–Haenszel and Peto pooling remain linked to their own method sources.


## Risk-difference within-study variance scope

Newcombe (1998), `newcombe1998_independent_proportions`, is linked to `metabin(sm="RD")` as theoretical background for independent binomial-proportion difference intervals and the uncorrected Wald variance. The note explicitly distinguishes the implementation: rStats.js keeps the point estimate uncorrected and applies `incr` to cells used for the standard error, so Newcombe's uncorrected Wald method is not claimed as an exact match for the corrected branch.


## Shared between-study variance estimators

The `MetaCommonOptions.methodTau` choices are now individually sourced across the 13 public APIs that use the shared `metaCore`, including `metaSubgroup` and `trimfill`: REML/ML to Viechtbauer (2005), HE to Hedges & Olkin (1985), EB to Morris (1983), and HS to Hunter & Schmidt (2015). The existing DL, Paule–Mandel and Sidik–Jonkman references remain in place. The notes distinguish the EB and Paule–Mandel sources and distinguish the Hedges estimator for τ² from Hedges' standardized mean difference.


## Q-profile interval for between-study variance

Viechtbauer (2007), `viechtbauer2007_tau_ci`, is linked to the shared `methodTauCi="QP"` option across the 10 APIs that return tau² intervals. The crosswalk now distinguishes the three interval methods: QP (Viechtbauer, 2007), J (Jackson, 2013), and BJ (Biggerstaff & Jackson, 2008). The numerical weighted-chi-square integration used by the generalized-Q paths remains separately attributed to Imhof (1961).


## Shared metaCore implementation evidence

The function-level evidence for the 11 inverse-variance meta-analysis APIs now includes the shared implementation chain: `src/meta/metagen.ts` (MetaCommonOptions and metaCore), `src/models/metaAnalysis.ts` (between-study variance estimators), and `src/meta/genq.ts` (generalized-Q and weighted-chi-square interval calculations). The normalized index source-file backlinks were updated for every reference attached to these APIs, not only the newly added interval citation.


## Tau estimator scope for subgroup and trim-and-fill APIs

The shared tau estimators also apply to `metaSubgroup` (including its `tauCommon` path) and `trimfill`; their crosswalks and index backlinks now include the same estimator sources as the other `MetaCommonOptions` APIs. The QP/J/BJ interval sources are attached to `trimfill`, whose nested result returns the full meta-analysis object, but deliberately not to `metacum` or `metainf`, whose step results do not report tau² intervals. This keeps option acceptance separate from whether the corresponding statistic is returned.


## Complete shared tau-estimator backlinks

The original DL, Paule–Mandel and Sidik–Jonkman references are now linked across all 13 public APIs that accept and use `methodTau`, not only `metagen`. Together with the REML/ML, HE, EB and HS sources, this gives each shared estimator an explicit API-level backlink. The `metabin` Q.Cochrane mapping now identifies Cochran Q, DL, and the official manual separately and limits the variant to MH pooling with DL estimation.


## rma-specific estimators

The `rma` API also exposes estimators beyond the shared `metaCore` set. Its crosswalk now includes the Viechtbauer (2005) ML/REML, Hedges–Olkin HE, Morris EB, and Hunter–Schmidt HS/HSk sources, plus Viechtbauer's 2021 conference presentation for the median-unbiased PMM and GENQM estimators. The 2021 source is explicitly classified as a conference presentation rather than a peer-reviewed journal article. The multivariate `rmaMv` API is not linked to these scalar tau estimators because its exposed variance-component estimation is restricted to ML/REML and is separately sourced to Harville and Searle et al.


## rma method and manual crosswalk refinement

The scalar `rma` estimator sources now distinguish the original Hedges HE estimator (Hedges, 1983), the small-sample corrected Hunter–Schmidt HSk estimator (Brannick et al., 2019), and the ordinary HS estimator (Hunter & Schmidt, 2015). Viechtbauer (2021) remains scoped to PMM/GENQM, while the Veroniki et al. (2016) review is background only. Harville (1977) is linked to the ML/REML/EB variance-component computation. The metafor 5.2-1 manual record now covers `rma.uni`, `rma.mv`, and `rma.glmm` as separate API-semantics sections.


## Multivariate rmaMv estimator scope correction

The `rmaMv` implementation accepts only `method="ML"` or `method="REML"` for variance-component estimation. Univariate DL, Paule–Mandel, Sidik–Jonkman and generalized-Q tau² estimator references have therefore been removed from its crosswalk. The multivariate API retains Harville (1977) and Searle, Casella & McCulloch (1992) for ML/REML variance components, Cochran (1954) for the QE heterogeneity statistic, Higgins & Thompson (2002) for I², and Hartung–Knapp / Knapp–Hartung for t/F inference. Its evidence paths now point only to the actual multivariate implementation and profile code.


## rma versus rmaMv small-sample inference

The univariate `rma` API supports `test="knha"`; Hartung & Knapp (2001) is now scoped to the coefficient adjustment, and Knapp & Hartung (2003) to the single-moderator omnibus test. The multivariate `rmaMv` API exposes only `test="z"|"t"` with residual/containment degrees of freedom and does not implement the Knapp–Hartung variance adjustment; both Knapp–Hartung references have been removed from its crosswalk. Its test semantics are documented by the metafor `rma.mv` manual.


## Meta-analysis coverage status refresh

The shared `methodTau` estimator matrix and the QP/J/BJ `methodTauCi` interval sources are now closed at the method-source level. The `rma` method set (including HSk, PMM, GENQ and GENQM) and the distinct ML/REML-only `rmaMv` path are documented separately. Remaining work is limited to zero-event/continuity-correction variants, the full measure × pooling × correction combinations in `metabin`/`metainc`, GLMM model/measure combinations, network multi-arm/additive-component methods, and CR2/Satterthwaite/HTZ inference.


## Proportion and rate correction branch audit

The `metaprop` transformation crosswalk now distinguishes the edge-count behavior: PLOGIT adjusts both cells at 0/n boundaries, PRAW leaves the point estimate raw while adjusting only the variance inputs, PLN has its own zero-event and full-event variance rules, and PFT/PAS do not use `incr`. For `metarate`, `incr` applies only to zero events in IRLN/IR; IRS and IRFT do not use it. Oehlert (1992) is linked to the inverse-variance log-IRR branch in `metainc` and the log-rate delta-method branch in `metarate` as general theoretical background, not as the source of the continuity correction.


## Binary meta-analysis option semantics

The `metabin` manual crosswalk now explicitly records that `MHexact` disables the increment in the MH pooled estimate; it is not an exact conditional test. It also scopes `methodIncr` variants, `allstudies`, and `Q.Cochrane` to the upstream manual. For `metainc`, the map distinguishes inverse-variance study-level continuity correction from the MH pooled estimator, which uses raw event counts without the increment.


## Mixed-model approximation and interval sources

The `glmer` crosswalk now distinguishes nAGQ=0 (penalized-IRLS fixed-effect approximation), nAGQ=1 (Laplace), and nAGQ>1 (adaptive Gauss–Hermite quadrature). Breslow & Clayton (1993) is retained only for the Bradley–Terry PQL implementation and removed from `glmer`, which does not implement PQL. `confintLmer` and `confintGlmer` now cite Venzon & Moolgavkar (1988) for profile-likelihood intervals and Davison & Hinkley (1997) for parametric bootstrap intervals; the bootstrap reference is also linked to `bootMerLmer` and `bootMerGlmer`. Evidence paths now include the shared mixed-model fitting, profile and bootstrap modules.


## Coxme frailty scope

The `coxme` crosswalk now includes the versioned CRAN 2.2-22 manual for API arguments and defaults, while Ripatti & Palmgren (2000) and Therneau, Grambsch & Pankratz (2003) remain the method sources for Gaussian frailty and penalized partial likelihood/Laplace estimation. The implemented model is explicitly scoped to Gaussian random effects (including nested/crossed terms and correlated random slopes); it does not claim support for gamma frailty distributions. The manual documents `vfixed`, `vinit`, `sparse`, `ties` and `control` options.


## lme4 upstream manual

The lme4 2.0-6 CRAN manual is now linked to `lmer`, `glmer`, `confintLmer`, `confintGlmer`, `bootMerLmer` and `bootMerGlmer` for current upstream argument/default/control semantics. The crosswalk explicitly treats it as an upstream reference, not a claim that rStats.js implements all lme4 options.


## Mixed-model minimizer and unsupported controls

Moré & Sorensen (1983) is linked to `lmer` and `glmer` as general trust-region Newton subproblem background. The implementation is a new rStats.js minimizer with explicit boundary handling and restarts, not a port of lme4's optimizer. The lme4 manual links are upstream references only: `lmer` rejects `control`, `start`, `verbose` and `devFunOnly`; `glmer` rejects `control`, `verbose` and `devFunOnly`. Both report a singular-fit flag using the documented 1e-4 diagonal-factor threshold; their optimizer/convergence warnings are not reproduced.


## Bibliographic screening and multilingual annotation ledger

The annotated bibliography (`references.yaml`), normalized index (`references-index.json`), and API crosswalk (`api-reference-map.json`) remain the protected bibliographic source datasets. Do not edit or regenerate them during the screening and translation workflow.

The new `references-review.json` file contains one review entry for every canonical reference ID. It tracks bibliographic verification, Japanese annotation accuracy, and the status of each of the eight target languages independently. Evidence entries should identify an authoritative source, exact URL, checked date, and the fields or claims supported. Record discrepancies as issues rather than silently changing the protected bibliography.

The new `references-locales.json` file contains annotation text only. It is keyed by existing reference IDs and supports `ja`, `en`, `de`, `es`, `fr`, `ko`, `pt`, and `zh`. It must not duplicate bibliographic metadata or API/source-file lists. Only fact-checked annotations should be treated as approved; provisional drafts must remain marked `needs_review` in the ledger.

The review ledger covers all 667 canonical IDs, and the YAML and normalized index ID sets match exactly. Bibliography screening: 597 verified and 70 verified with issues. Annotation review: 557 verified, 110 verified with issues, 0 in progress, and 0 pending. The ledger contains 158 references with one or more documented bibliography or annotation issues. `references-locales.json` contains annotations in all eight supported languages for all 667 references; each language has 667 completed annotations. The revised `newcombe1998` annotation is based on the inspected full text of the 1998 article and has been translated and reviewed in all eight languages. Its annotation status remains `verified_with_issues` because the linked one-page 1999 correction is identified by its DOI and bibliographic record, but the correction text itself is not available; no claims are made about its contents. These counts describe a partial annotation and translation audit, not completion of all 667 records. All 112 documented annotation issues carry issue-level supporting evidence (221 evidence items). Continue to preserve evidence links and validate cross-file ID coverage. Before each commit, verify that the three protected source datasets remain unchanged and that every locale/review ID resolves to the normalized index.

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

The optional `apiReference` review section flags the `tukey1949` crosswalk scope: Tukey (1949) supports the original equal-sample-size HSD procedure, whereas the unequal-sample-size Tukey–Kramer extension requires a separately verified Kramer (1956) source. The protected API crosswalk remains unchanged.

The optional `apiReference` review section also records that the `thompson_barnett1987_bessel` citation directly supports the K-function Steed continued fraction, but the `besselI` path uses a separate A&S 9.1.73 continued fraction and Wronskian normalization. The protected API crosswalk remains unchanged.

Thirteen references currently have fifteen documented `apiReference` issues: `tukey1949` (Tukey–Kramer attribution), `thompson_barnett1987_bessel` (Bessel I scope), `thompson_higgins2002` (background versus algorithm-source role), `thompson_sharp1999` (inherited τ² estimator), `newcombe1998` (conditional ratio scope, `propTest` attribution, and scaffold evidence/roles), `tipton_pustejovsky2015` (CR2 attribution scope), `tsiatis1981` (score-process scope), `tian_zhao_wei2014` (adjusted RMST regression scope), `uno2014` (method-source role), `pearson1895` (correlation formula and test scope), `rothman_greenland_lash2008_book` (textbook role), `ruecker2012` (design-by-treatment and direct/indirect decomposition), and `fisher1935` (Fisher-exact method versus chi-square crosswalk attribution). The protected API crosswalk remains unchanged.

The review ledger also records a suspected duplicate pair: `newcombe1998` and `newcombe1998_independent_proportions` identify the same 1998 Newcombe article (identical DOI and PMID). Both IDs remain intact pending an explicit canonical-ID decision.

All eight `newcombe1998` translations have been completed and reviewed against the inspected 1998 article. The annotation remains `verified_with_issues` because the 1999 correction's full text is unavailable; the locale text does not speculate about that correction.

In `api-reference-map.json`, `status` values such as `draft` and `scaffold` describe API-specification maturity, not whether runtime implementation code exists. Review the specification path and implementation evidence separately.

The review ledger also records a suspected duplicate pair: `rucker2012` and `ruecker2012` identify the same graph-theoretic network meta-analysis publication; both IDs remain intact pending an explicit canonical-ID decision.
