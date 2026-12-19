# Public API reference-coverage audit

## Scope and audit basis

This audit compares the package's published API surface with the reference corpus in this directory. It is a literature/provenance audit, not a proof that every implementation is mathematically correct.

- Audited branch: `docs/statistical-references`.
- Package version at the inspected branch snapshot: `1.46.0`.
- Public entry points: root `.` plus 17 package subpaths in `package.json`; `./package.json` is metadata, not a statistical API.
- Root declarations are assembled by `src/index.ts`; the complete public API reference entry additionally re-exports the 11 areas that are intentionally outside the root barrel through `src/api-reference.ts`.
- API entry modules inspected: `src/entries/*.ts`.
- Reference sources inspected: `docs/references/references.yaml`, source comments in algorithm implementations, and preserved clean-room research notes.
- The source tree contains many internal modules. A method was counted as in scope only when reachable through a package export entry, not merely because an internal implementation file exists.

### Important count limitation

A previously recorded TypeScript-Compiler-API inventory (documented in `briefs/cs/rstats-cs-public-api-inventory.ja.md`) was produced against package version 1.44.3, not this 1.46.0 snapshot. It recorded 18 entry points, 3,265 export-path entries, 2,026 distinct resolved symbols, 1,500 callable function export paths, 923 distinct callable function symbols, and 1,103 distinct non-function type exports. These are historical baseline figures, **not certified current counts**. The generated inventory was deliberately not committed and the remote GitHub file interface used for this audit cannot execute `npm run spec:inventory` against the checkout. Therefore this report does not misrepresent those figures as a fresh 1.46.0 measurement.

The full, current denominator must be refreshed in a repository checkout with:

```sh
npm run spec:inventory
npm run spec:coverage
```

The historical inventory is still useful evidence that the public surface is much larger than a hand-written list of popular functions: it includes thousands of export paths, hundreds of distinct functions, and a large public type surface.

## Public entry-point inventory and reference assessment

| Public entry point | Main exported API families | Reference coverage in current corpus | Audit finding |
|---|---|---|---|
| `.` | Root barrel: special functions, probability distributions/random generation, tests/models, linear algebra, descriptive statistics, numerics | Mixed; it inherits the coverage of the areas below | A barrel is not a separate method family. Audit each underlying subpath; do not count a root re-export as new bibliographic coverage. |
| `./distributions` | Density/CDF/quantile functions; random variates; RNG algorithms and streams; multivariate normal/t distributions | Partial | The eight explicit RNG algorithm papers plus Loader now cover several named algorithms. General distribution theory, tail/quantile algorithms, noncentral distributions, multivariate probability integration, and several RNG generators still need a systematic source pass. |
| `./tests` | Hypothesis tests, confidence intervals, effect sizes, power/sample size, ANOVA, regression/survival tests, ROC, multiple comparisons, meta-analysis exports | Partial | Dunn, Dunnett, Steel, Dwass–Steel–Critchlow–Fligner, Games–Howell, Tukey, Loader and p-value adjustments now have source links for the relevant functions. Tamhane, trend tests, specialized power/sample-size methods and several diagnostic-test variants remain pending. |
| `./linalg` | QR, LU, Cholesky, eigen, Schur, SVD, matrix exponential, solve/inverse, condition numbers, PCA-related decomposition | Partial | The function crosswalk maps QR to LINPACK/LAPACK, LU and Cholesky to LAPACK, eigen/Schur to EISPACK/LAPACK, SVD to Golub–Reinsch, and `expm` to Higham (2005). It also links condition estimation, matrix norms and triangular solves to numerical sources. All catalogue linalg functions are now either linked or explicitly classified as general-purpose matrix utilities; none remains `needs-method-review`. |
| `./descriptive` | Summary/moments, quantiles/ranks, covariance/correlation, missingness, tables, density/histograms, LOWESS, factor analysis, omega, QCC | Partial | Correlation, factor analysis, quality control, and selected robust/descriptive methods have topical bibliography coverage. Robust moments, quantile conventions, bandwidth selection, density estimation, omega variants, and specific control-chart rules need a method-to-source check. |
| `./numerics` | Integration, optimization, roots, interpolation, derivatives/Jacobians/Hessians, ODE, polynomial roots | Partial | QUADPACK, Brent, Nash's optimizer methods, SANN, L-BFGS-B and Dennis–Schnabel have sources; `ode` has a verified numerical ODE textbook reference; fmm/natural/periodic, Hyman and Fritsch–Carlson interpolation paths have sources. Polynomial roots, derivative/Jacobian approximations, and remaining optimizer branches still need primary algorithm references. |
| `./special` | Gamma/beta, Bessel, erf, incomplete functions, digamma/polygamma, log-exp transforms | Partial | Cephes/xsf lineage is now linked to inverse-normal, error-function and incomplete-gamma implementations; Boost.Math source lineage is linked to Bessel J/Y/I/K. Other gamma/beta, digamma/polygamma, log-exp and asymptotic branches still need per-function review; software lineage is not a substitute for mathematical primary sources. |
| `./mixed` | Linear/generalized linear mixed models, random effects, inference, confidence intervals, simulation | Partial | The corpus includes mixed-model/longitudinal material, Bates et al. (2015), Kenward–Roger (1997), pbkrtest (2014), Harville (1977), Ripatti & Palmgren (2000), and Therneau et al. (2003). The current function-level pass has linked `coxmeAnova`, `coxmePredict`, and `glmerAnova`; together with the earlier Kenward–Roger links, the mixed-model catalogue has no pending functions. The Bradley–Terry PQL branch is separately supported by Breslow & Clayton (1993). Exact ML/REML, Laplace/adaptive quadrature, Satterthwaite, bootstrap and covariance-structure variants still require separate option-level checks. |
| `./regression` | LM/GLM, robust/quantile/ordinal/beta/Tobit/NLS/penalized regression, ANOVA tables and contrasts | Partial | General regression, robust M-estimation (Huber; Hampel et al.), quantile regression (Koenker–Bassett; Portnoy–Koenker), GLM, and selected regularized methods are represented. Missing or uncertain method-specific sources include MM variants, ordinal likelihoods, beta regression, Tobit, GEE/cluster-robust covariance and model-selection procedures. |
| `./multivariate` | Distances, hierarchical/k-means clustering, optimal 1-D clustering, class intervals, LDA, MANOVA, canonical correlation, CA/MCA, MDS | Partial | Ckmeans.1d.dp and Fisher/Jenks, head/tail, bagged-clustering and dpih class-interval styles have explicit sources. Linkage variants, Sammon mapping, non-metric MDS, naive Bayes, LDA, silhouette and distance definitions still need an explicit source-to-implementation audit. |
| `./timeseries` | ACF/PACF/CCF, ARIMA/auto-ARIMA, ETS, STL/MSTL, Holt–Winters, forecasts, unit-root tests, spectrum/FFT, Kalman/state-space | Partial | ARIMA/state-space likelihood (Brockwell–Davis, Durbin–Koopman, Gardner et al., Jones), ETS (Hyndman et al.), STL (Cleveland et al.) and SUPSMU (Friedman) are linked at function level. Unit-root tests (ADF/KPSS/PP/OCSB), MSTL, Holt–Winters, spectral estimators, automatic model selection and forecast interval methods still need dedicated source review. |
| `./smoothing` | Running median, Tukey smoothers, kernel smoothing, isotonic regression, LOWESS, splines, projection pursuit regression | Partial | Green–Silverman (1994) is linked to smoothing splines; Friedman (1984) is linked to SUPSMU and PPR/SMART. LOWESS/LOESS, isotonic regression, kernel bandwidth selection and exact spline-knot rules still need variant-level sources. |
| `./causal` | Matching, propensity score weights, balance diagnostics, mediation, moderation, scale/weight procedures | Moderate | Causal mediation (Imai et al.), CBPS, inverse-probability tilting, entropy balancing and overlap weights have explicit sources. The current pass also maps nearest-neighbour matching (`match`), balance diagnostics (`balTab`, `tableOneSmd`), weight truncation (`trimWeights`), mediation, moderated mediation, simple slopes, Johnson–Neyman probing and Kish effective sample size. `matchWeights` is classified as a result-conversion utility. Identification assumptions and sensitivity analysis remain outside this function-level pass unless a concrete public API and exact method are identified. |
| `./plot` | Plot-data builders for distributions, models, survival, multivariate, ordinal, meta-analysis and quality control | Inherited from the statistical method | Plot-data transformation itself generally does not need a separate statistical paper. The underlying interval, smoother, estimator, or diagnostic method does; do not cite a plot builder as if it were the method. |
| `./emmeans` | Estimated marginal means, contrasts, grids, reference trends, ordinal and meta-regression support, Kenward–Roger | Partial | All 11 functions in this area now have scoped links: Lenth (2016) for the lsmeans/emmeans software lineage; Searle, Speed & Milliken (1980) for population marginal means in linear models; Tukey, Dunnett, Scheffé and the p-adjustment papers for the corresponding contrast/adjustment options; Oehlert (1992) for `regrid`'s delta-method covariance transformation; Viechtbauer (2010) for `emmprep`; and Kenward–Roger (1997) plus Halekoh & Højsgaard (2014) for lmer grids using the KR df method. This does not claim that Searle's linear-model result alone covers the GLM, ordinal, Cox or meta-analysis extensions. |
| `./io` | Data-frame readers/writers and format parsers for delimited, Excel, Stata, SPSS, SAS and related formats | Not a statistical-method bibliography target | Cite official format specifications and parser provenance in an I/O standards register, not statistical-method papers. Binary-format implementation must remain license-clean. |
| `./format` | Statistical result formatting, printing, text/block conversion | Not applicable to statistical method coverage | Formatting conventions should be covered by behavior/API documentation and locale tests, not by inventing statistical citations. |
| `./locales` | Locale definitions and translated labels | Not applicable to statistical method coverage | Locale data needs translation provenance and review, not method papers. |

## Function-level API crosswalk

The package's current [rStats-CS catalogue](../../spec/rstats-cs/catalog.json) contains **923 function records** (88 draft contracts and 835 generated scaffold contracts). A complete machine-readable crosswalk is maintained in [api-reference-map.json](./api-reference-map.json), with validation rules in [api-reference-map.schema.json](./api-reference-map.schema.json). This count is the catalogue's function count; it is not a fresh TypeScript-Compiler-API count of all export paths, overloads or type exports.

At the audited 1.46.0 snapshot:

| Crosswalk status | Functions | Meaning |
|---|---:|---|
| `linked` | 805 | At least one verified reference ID is linked to an implementation source file, with an `appliesTo` scope. |
| `needs-method-review` | 0 | No verified function-level reference has yet been assigned. This is deliberately not filled by name-based inference. |
| `not-statistical-method` | 118 | I/O, formatting, locale, data-wrangling, or plot-data utility; use format, translation, or data-operation documentation rather than statistical-method papers. |
| **Total** | **923** | Every catalogue function is represented. |

The 805 linked functions carry 1,742 function-to-reference links. One function may link to multiple papers for distinct sub-methods; the `appliesTo` field narrows the scope. The map is a conservative first pass: a linked function is not necessarily covered for every overload or option, and a linked status does not imply that every overload or option has a primary method paper.

The YAML source contains **616 unique record IDs** (151 imported plus 465 rStats.js-specific records). The rebuilt [references-index.json](./references-index.json) contains all 616 unique YAML records; the duplicate `cochran1954` collision and duplicate `venables2002_book` record are merged, and all 1,742 API-map links resolve. The index has 524 records with API backlinks, 480 DOI identifiers, 107 PMID identifiers and 75 ISBN identifiers. It is validated against [references-index.schema.json](./references-index.schema.json). The YAML remains the annotated source.

Important provenance decisions in this pass:

- QR maps to LINPACK by default and to LAPACK only for the `lapack: true` branch.
- Hyman and Fritsch–Carlson citations are scoped to their corresponding spline methods; they are not blanket references for every spline mode.
- Cephes and Boost.Math records identify software lineage. They do not replace the mathematical references needed for other special-function branches.
- The network meta-analysis source comment says “Jackson, White and Riley (2012)”, which does not match the separately verified White, Barrett, Jackson and Higgins (2012) record. That disputed link is intentionally not inserted into the crosswalk pending source reconciliation.
- The ODE textbook is tagged as theoretical background, not as a claim that it is the original source of the Euler, Heun or classical RK4 coefficients.

## Verified bibliography additions made in this audit

461 rStats.js-specific records are currently present in `references.yaml` after checking source citations and bibliographic metadata against authoritative publisher, DOI registry, PubMed, university repository, R manual, or original-report pages. The seven records that close the clearest source-comment omissions are:

| Record ID | Source | Public API / implementation relevance |
|---|---|---|
| `loader2000` | Loader (2000), *Fast and Accurate Computation of Binomial Probabilities* | Stable binomial mass evaluation in `src/special/loader.ts` and `src/distributions/binomial.ts`. This is a technical report/manuscript, not a journal article. |
| `holm1979` | Holm (1979), *A simple sequentially rejective multiple test procedure* | `pAdjust(method: "holm")`. |
| `hochberg1988` | Hochberg (1988), *A sharper Bonferroni procedure for multiple tests of significance* | `pAdjust(method: "hochberg")`. |
| `hommel1988` | Hommel (1988), *A stagewise rejective multiple test procedure based on a modified Bonferroni test* | `pAdjust(method: "hommel")`. |
| `benjamini_hochberg1995` | Benjamini & Hochberg (1995), *Controlling the False Discovery Rate* | `pAdjust(method: "BH" / "fdr")`; independence conditions must not be generalized away. |
| `benjamini_yekutieli2001` | Benjamini & Yekutieli (2001), *The control of the false discovery rate in multiple testing under dependency* | `pAdjust(method: "BY")`. |
| `wright1992` | Wright (1992), *Adjusted P-values for simultaneous inference* | Interpretation/background for adjusted p-values; not a replacement for each procedure's original paper. |

The following grouped list shows representative sources added for public source comments and algorithm files; it is not a complete enumeration of the additions. The existing `dunn1964` record was reused and its source note was expanded:

- **Clustering and class intervals:** `ckmeans2011` (Wang & Song 2011), `fisher1958`, `jenks1977`, `jiang2013`, `leisch1999`, `wand1997`.
- **Mixed-model inference:** `kenward_roger1997`, `halekoh_hojsgaard2014`.
- **Numerical integration and optimization:** `quadpack1983_book`, `byrd_lu_nocedal_zhu1995`, `zhu_byrd_lu_nocedal1997`, `dennis_schnabel1983_book`, `brent1973_book`, `nash1990_book`, `belisle1992`.
- **Time series and smoothing:** `cleveland1990_stl`, `friedman1984_report`, `hyndman2008_book`, `brockwell_davis1996_book`, `durbin_koopman2001_book`, `gardner_harvey_phillips1980`, `jones1980_arma`.
- **Cox frailty models:** `ripatti_palmgren2000`.
- **Robust and quantile regression:** `huber1981_book`, `hampel1986_book`, `koenker_bassett1978`, `portnoy_koenker1997`.
- **Survival regression:** `efron1977`, `breslow1974`, `andersen_gill1982`.
- **Causal inference and weighting:** `imai_keele_tingley2010`, `imai_ratkovic2014`, `graham_pinto_egel2012`, `hainmueller2012`, `li_morgan_zaslavsky2018`, `sekhon2011`, `austin2009`, `yang_dalton2012`, `bauer_curran2005`, `hayes2015`, `mackinnon_lockwood_williams2004`, `sobel1982`, `cole_hernan2008`, `kish1965_book`.
- **Estimated marginal means and contrasts:** `lenth2016_lsmeans`, `searle_population_1980`, `oehlert1992_delta`; existing `viechtbauer2010`, Tukey, Dunnett, Scheffé, multiple-testing and Kenward–Roger records are cross-linked at their option-specific scopes.
- **Hypothesis tests, diagnostics and factor analysis:** `baujat2002`, `venzon_moolgavkar1988`, `brown_cai_dasgupta2001`, `simel_samsa_matchar1991`, `woolf1955`, `youden1950`, `perkins_schisterman2006`, `zweig_campbell1993`, `lawley1940`, `bartlett_mental_factors1937`, `thomson1938`, `lakens2017`, `steiger_fouladi1997`, `bonett2008`, `goulet_pelletier_cousineau2018`.
- **Time series and forecasting:** `allen1974`, `hurvich_tsai1989`, `schwarz1978`, `brockwell_davis1991_book`, `harvey1989_book`; existing `bloomfield1976_book`, `bandara_hyndman_bergmeir2021`, `hyndman_khandakar2008`, `cleveland1990_stl`, `friedman1984_report`, `gardner_harvey_phillips1980`, `jones1980_arma` and `durbin_koopman2001_book` are linked at function-specific scopes.
- **Mixed models and frailty:** `ripatti_palmgren2000`, `therneau_gramsch_pankratz2003`, `therneau2000_book`, `bates2015`, and `breslow_clayton1993` are linked to Cox frailty, GLMM ANOVA and Bradley–Terry PQL APIs.
- **Log-linear, negative-binomial and quasi-variance methods:** `haberman1972`, `deming_stephan1940`, `bishop_fienberg_holland1975`, `cameron_trivedi1986`, `lawless1987`, `bradley_terry1952`, `turner_firth2012`, `firth2003`, and `firth_menezes2004`.
- **MLE and multinomial-logit inference:** `pawitan2001_book`, `venzon_moolgavkar1988`, `agresti2012`, `mcfadden1974`, `cox_snell1989_book`, `nagelkerke1991`, and `hoerl_kennard1970`.
- **Robust and quantile regression:** `huber1964`, `hampel1974`, `beaton_tukey1974`, `yohai1987`, `koenker2005_book`, `hall_sheather1988`, `koenker_machado1999`, and `gutenbrunner1993`.
- **Distribution summaries and naive Bayes:** `johnson_kotz_balakrishnan1994_v1`, `johnson_kotz_balakrishnan1995_v2`, `johnson_kotz_kemp1992_discrete`, `domingos_pazzani1997`, `zhang2004_naive_bayes`, and the `r_covwt_manual` implementation reference.
- **Meta-analysis and smoothing:** `imhof1961`, `harville1977`, `green_silverman1994_book`, `jackson2013`, `ruecker2012`, `white_barrett_jackson_higgins2012`, `ruecker_schwarzer2015`, `ruecker_petropoulou_schwarzer2020`.

The three preserved clean-room method papers (Dufey 2020, Zou 2013, Obuchowski & McClish 1997) and eight original random-number/SVD papers remain in the corpus. The current YAML bibliography has **616 records: 151 imported records and 465 rStats.js-specific additions**.


The descriptive-statistics pass has now verified two additional function-level relationships: `ecdf` links to Donsker (1952) for empirical-process asymptotics, and `cv` links to Sokal & Braumann (1980) for the finite-sample expectation expansion underlying its small-sample adjustment. The latter is deliberately described as theoretical background; the map does not label the implementation's `unbiased` option as an exact unbiased estimator. The core summary functions `mean`, `variance`, `sd`, `median`, `geometricMean`, `modes`, `meanAD`, `weightedMean`, and `scale` are linked to the specific descriptive-statistics sections of Sokal & Rohlf (1995); `rank` is linked to Conover (1999), with implementation-specific tie-ordering options explicitly excluded from the citation scope.

The two-sample proportion power function is linked to Cohen (1988), Chapter 6, as theoretical background. Its direct normal approximation on the raw proportions is explicitly distinguished from Cohen's arcsine effect-size parameterization.

The next hypothesis-test pass verified survival power and phase-II design sources: `powerEpiInt`/`ssizeEpiInt` map to Schmoor et al. (2000); `powerStratify`/`ssizeStratify` to Palta & Amini (1985); `selectionDesign` to Simon, Wittes & Ellenberg (1985); and `ph2single` to A'Hern (2001). `powerPaired2x2` and `ssizePaired2x2` cite McNemar (1947) and Fagerland et al. (2013), with the latter limited to the central exact-conditional option; the minlike and blaker options remain without a separate source.

The epiR estimation and equivalence pass links `epiSssimpleestb` to Humphry, Cameron & Gunn (2004), `epiSssimpleestc` to Levy & Lemeshow (1999), and the two equality/equivalence functions to Chow, Wang & Shao (2003). Non-inferiority and superiority variants remain pending until their specific margin-based normal-approximation sources are confirmed.

The margin-based epiR comparison pass now maps `epiSsequb` to Dunnett & Gent (1977), `epiSsninfb` to Makuch & Simon (1978), and the continuous-outcome non-inferiority/superiority functions to the relevant two-sample mean and bioequivalence chapters of Chow, Wang & Shao (2003). These are scoped as theoretical background where the implementation's epiR normal approximation differs from the paper's exact test or recommended procedure.

The hypothesis-test audit also linked `poissonTest` to Garwood (1936) for exact one-sample Poisson limits, Przyborowski & Wilenski (1940) for the conditional two-Poisson test, and Clopper & Pearson (1934) for the two-sample conditional interval. `pairwisePropTest` is linked to Agresti (2012) for the pairwise two-proportion Pearson tests; its adjustment procedures remain cross-referenced through `pAdjust`.

The 2 x 2 odds-ratio API now has option-scoped sources: Agresti (2012) for the Wald/log-Wald and Pearson background, Fisher (1935) for the conditional exact p-value, Fay (2010) for mid-p inference, and Miettinen & Nurminen (1985) for the constrained-score interval. The map explicitly avoids attributing the score method to Fisher or the mid-p interval to the original Fisher paper.

The Shapiro–Francia normality test (`sfTest`), ANOVA epsilon-squared (`epsilonSquared`), and McDonald's omega (`omega`) have since been linked to their respective sources: Shapiro & Francia (1972) and Royston (1993); Kelley (1935); and McDonald (1999), Schmid & Leiman (1957), and Revelle & Zinbarg (2009). The current hypothesis-test pass adds the separate function-level links documented above for diagnostic tests, ROC thresholds, factor analysis, equivalence testing, GLM inference and WebPower.

The ANOVA pass now maps `Anova` and `anova` to Fox & Weisberg (2019) for Type II/III and sequential model-comparison tables; `aov` and `aovSummary` to the relevant linear-model and repeated-measures treatments in Fox (2019) and Maxwell & Delaney (2004); and `aovEz` to Maxwell & Delaney plus Mauchly (1940), Greenhouse & Geisser (1959), Huynh & Feldt (1976), and Bakeman (2005) for sphericity, corrections and generalized eta-squared.

The survival-model pass links `clogit` to Gail, Lubin & Rubinstein (1981) for exact conditional likelihood, Cox (1972) and Breslow (1974) for the approximate partial-likelihood/ties method, and Therneau & Grambsch (2000) for fitting. `svyglm` is linked to Lumley (2004, 2010). `timepoints`, `tmerge`, and `tmergeCounts` are explicitly classified as curve-extraction/data-transformation utilities rather than statistical methods.

The ROC pass adds method-specific links: `multiclassRoc` to Hand & Till (2001), `ciCoords` to Carpenter & Bithell (2000) for percentile bootstrap intervals, and `smoothRoc` to Hanley (1988) for binormal smoothing and Zou, Hall & Shapiro (1997) for kernel smoothing.


## Regression helpers and self-starting nonlinear models

The 17 previously pending regression functions are now linked to function-specific pages in the official R stats manual. The ten `SS*` functions are documented for their model equations, parameterizations, and analytic gradients; these manual links establish the exact documented model form, not the historical origin of each scientific model. `alias`, `dummyCoef`, `modelTables`, `proj`, `replications`, and `seContrast` are linked to their corresponding R help pages for function semantics and output conventions. The original ANOVA designed-experiments chapter by Chambers, Freeny & Heiberger (1992) is additionally linked to `alias`, `proj`, and `replications`, for which the R manual explicitly cites that chapter.

`getInitial` requires a scope qualification: R's function evaluates a self-start model's `initial` attribute, whereas rStats.js currently fits the formula with `nls` and returns its least-squares coefficients. The R manual is therefore linked only for API ancestry and terminology; Bates & Watts (1988) is linked for the nonlinear least-squares background. Neither citation is presented as evidence that the two initialization algorithms are identical.

These are verified documentation and method-background links, not a claim that every model has a newly identified original scientific paper. The remaining priority list below continues to track method variants that need primary or authoritative numerical sources.

## Explicit coverage gaps and next references to verify

These are gaps in the *reference audit*, not claims that the corresponding implementation is incorrect. Add a record only after confirming that the paper supports the actual algorithm/variant in source.

### Highest priority: explicitly named implementation algorithms

1. **One-dimensional optimal clustering — completed for the current `ckmeans` API.** Wang & Song (2011) supports the fixed-k one-dimensional DP objective; Song & Zhong (2020) supports the weighted univariate clustering extension and fast optimality theory; the versioned Ckmeans.1d.dp 4.3.6 manual documents the Gaussian-mixture BIC and legacy `BIC 3.4.12` option. `experiments/cluster138-log.md` records the zero-variance and weighted BIC rules checked against R. The `method` option is accepted for compatibility, while rStats.js uses its own divide-and-conquer DP rather than porting the package's implementation.
2. **Class intervals — completed at style level for the current API.** `classInt` 0.4-11 is linked as the function/option manual, while Fisher, Jenks, head/tail breaks, bagged clustering, and `dpih` each retain their own method sources. Quantile types link to Hyndman & Fan; `pretty` to the R base manual; `box` to Tukey; `sd` to the sample-SD reference; and `kmeans` / `hclust` link to the exact selected algorithm or linkage (including Forgy, Ward.D2, and single linkage). The `classInt` manual is not used as a substitute for any original method paper.
3. **Numerical optimization and integration — completed for the current public APIs.** `optim` now maps all six branches separately: Nelder–Mead, BFGS, CG, L-BFGS-B (1995 method paper plus 1997 Fortran Algorithm 778), SANN (Bélisle, 1992), and Brent (delegation to `optimize`). `optimHess` is correctly linked only to the official manual for its finite-difference Hessian calculation, not to the optimizer algorithms. `nlm` links Dennis & Schnabel (1983), Schnabel et al. (1985), and the R manual. `integrate` links QUADPACK and its manual; `optimize` and `uniroot` link Brent (1973) and their function manuals. The manual is used for API behavior, not as a substitute for algorithm papers.
4. **Time-series decomposition and forecasting — interval-source review completed for ETS and Holt-Winters.** `forecastEts` distinguishes additive-error analytic variances (class 1), multiplicative-error variance recursion without multiplicative trend/season (class 2), exact first/second moments for multiplicative-error plus multiplicative-season models without multiplicative trend (class 3), and simulation for all other model classes. Hyndman, Koehler, Snyder & Grose (2005) and Hyndman et al. (2008, ch. 6) are scoped to these interval methods; Hyndman et al. (2002) remains scoped to ETS state-space model construction and AIC selection. `predictHoltWinters` cites Yar & Chatfield (1990) for additive/non-seasonal intervals and Chatfield & Yar (1991) for multiplicative seasonal intervals; the R manual is used only for API semantics. The forecast generic's Holt-Winters branch is cross-linked to those interval sources.
5. **Linear algebra** — the function-level pass now links QR/LU/Cholesky/eigen/Schur, matrix exponential, balancing, condition estimation, triangular solves (BLAS DTRSM), and matrix norms (LAPACK DLANGE/DLASSQ plus SVD for the spectral norm). General-purpose matrix products and element-wise/matrix-construction helpers are explicitly classified as non-statistical utilities. No linalg function remains in `needs-method-review`; future changes should preserve option-specific scopes and versioned LAPACK source links.
6. **Special functions — kernel and distribution-consumer crosswalk completed.** Gamma/log-gamma, beta/log-beta, digamma/polygamma and log1p-family kernels now distinguish Cephes/XSF software lineage from mathematical references; digamma separately cites the Boost.Math rational approximation; log1mexp/log1pexp cite Mächler (2012). Modified Bessel I/K cite Thompson & Barnett (1987) for Steed's continued fraction; Bessel J/Y retain the separate Temme (1976) source. `pbeta/pgamma` map to incomplete-beta/gamma methods; `qbeta` maps to A&S 26.5.22 and the incomplete-beta solver; `qgamma` maps to DiDonato & Morris (1986) and Wilson-Hilferty (1931); `dbeta/dgamma` map to Loader's probability identities. One source-comment discrepancy remains: `besselIK.ts` cites Temme JCP 21 (1976), while the modified-Bessel K series maps to Temme JCP 19 (1975); the code comment should be corrected separately.

### Statistical methods requiring variant-level references

7. **Mixed models and inference** — distinguish ML/REML estimation, Laplace vs quadrature, KR vs Satterthwaite degrees of freedom, profile likelihood and bootstrap intervals.
8. **Regression** — Huber, Hampel and Tukey psi functions, robust M/MM summaries and covariance, and quantile-regression estimation/inference now have function-level sources. Still verify beta regression, ordinal cumulative-link models, GEE, penalized Cox/GLM, Tobit and nonlinear least squares against their exact estimators.
9. **Multivariate analysis** — the remaining catalogue functions `covWt`, `naiveBayes` and `naiveBayesPredict` now have scoped links, while `asDist` and `cov2cor` are classified as deterministic conversions. The remaining method-level audit is concentrated in LDA, canonical correlation, MANOVA statistics, CA/MCA, Sammon mapping, non-metric MDS, silhouette and each clustering linkage; check those options against their exact implementations.
10. **Smoothing and splines** — SUPSMU now has its technical report; verify LOWESS/LOESS, PPR, kernel smoothers, isotonic regression, smoothing splines and basis construction separately.
11. **Causal inference** — CBPS, inverse probability tilting, entropy balancing and overlap weights remain linked to their method papers. The latest function-level pass now separately maps nearest-neighbour matching (`match` → Sekhon, 2011), balance diagnostics (`balTab` / `tableOneSmd` → Austin, 2009; Yang & Dalton, 2012), weight truncation (`trimWeights` → Cole & Hernán, 2008), simple slopes and Johnson–Neyman probing (`simSlopes` / `johnsonNeyman` → Bauer & Curran, 2005), Sobel's delta-method test (Sobel, 1982), Monte Carlo indirect effects (MacKinnon et al., 2004), moderated mediation (Hayes, 2015), and Kish effective sample size (`weightSummary` → Kish, 1965). `matchWeights` is explicitly a result-conversion utility, not a separate estimator. Identification assumptions and sensitivity analysis should only be added to the map when a concrete public function and its exact scope are identified.
12. **Meta-analysis** — Imhof (1961), Jackson (2013), Harville (1977), Rücker (2012), White et al. (2012), Rücker & Schwarzer (2015), and Rücker et al. (2020) now cover generalized Q intervals and key network-meta-analysis algorithms. Cross-check `metagen`, `metabin`, `metacont`, `rma*`, network meta-analysis, robust variance, GLMM and publication-bias variants against primary sources; the broad meta-analysis section is not sufficient evidence for every estimator. The source comment's `Jackson, White and Riley (2012)` author string does not match the verified White, Barrett, Jackson & Higgins (2012) paper; this attribution needs reconciliation before being treated as definitive.

## Audit status and interpretation

- **Completed:** all 18 package entry points were enumerated and their functional domains classified; the main public method families were compared against the current bibliography; 131 source-cited references had been added in the earlier audit; this continuation has added 10 further method-source records, 4 official manuals, and 1 software-lineage record; the source-to-reference map was expanded for distributions, random generation, p-value adjustment, class intervals, clustering, mixed-model inference, optimization, quadrature, time series and Cox frailty; remaining gaps are recorded above.
- **Not claimed:** a fresh Compiler-API export inventory for version 1.46.0; a one-row-per-overload API/citation matrix; verification of every paper in the inherited 152-record bibliography; proof that every method variant has an adequate primary source.
- **No runtime source or statistical implementation was changed.** Changes are limited to `docs/references/` on the requested branch.

The next rigorous step is to regenerate the current export inventory and join each callable symbol/overload to a canonical method record. A method-family table is a useful audit index, but it is not a substitute for that machine-checkable API-level mapping.
