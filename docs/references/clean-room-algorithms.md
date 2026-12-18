# Numerical algorithms cited by the clean-room implementation

The following references were identified directly in rStats.js source comments and added to [references.yaml](./references.yaml). The links below connect each bibliographic source to the implementation area that names it. These are source-to-paper provenance links, not an assertion that the paper is the only evidence needed for every edge case.

| Method / algorithm | Primary source | rStats.js source |
|---|---|---|
| Gamma random variates, modified rejection GD (shape ≥ 1) | Ahrens & Dieter (1982), `ahrens_dieter1982_gamma` | [src/random/gamma.ts](../../src/random/gamma.ts) |
| Gamma random variates GS (shape < 1) | Dieter & Ahrens (1974), `dieter_ahrens1974` | [src/random/gamma.ts](../../src/random/gamma.ts) |
| Poisson random variates PD | Ahrens & Dieter (1982), `ahrens_dieter1982_poisson` | [src/random/poisson.ts](../../src/random/poisson.ts) |
| Binomial random variates BTPE / inversion | Kachitvichyanukul & Schmeiser (1988), `kachitvichyanukul_schmeiser1988` | [src/random/binomial.ts](../../src/random/binomial.ts) |
| Beta random variates BB / BC | Cheng (1978), `cheng1978` | [src/random/beta.ts](../../src/random/beta.ts) |
| Hypergeometric random variates HIN / H2PE | Kachitvichyanukul & Schmeiser (1985), `kachitvichyanukul_schmeiser1985` | [src/random/hyper.ts](../../src/random/hyper.ts) |
| MT19937 pseudorandom number generator | Matsumoto & Nishimura (1998), `matsumoto_nishimura1998` | [src/random/mt.ts](../../src/random/mt.ts) |
| Singular value decomposition (Golub–Reinsch) | Golub & Reinsch (1970), `golub_reinsch1970` | [src/linalg/svd.ts](../../src/linalg/svd.ts) |
| Accurate binomial probability mass (saddle-point expansion) | Loader (2000), `loader2000` | [src/special/loader.ts](../../src/special/loader.ts), [src/distributions/binomial.ts](../../src/distributions/binomial.ts) |
| Holm step-down FWER adjustment | Holm (1979), `holm1979` | [src/htest/pAdjust.ts](../../src/htest/pAdjust.ts) |
| Hochberg step-up FWER adjustment | Hochberg (1988), `hochberg1988` | [src/htest/pAdjust.ts](../../src/htest/pAdjust.ts) |
| Hommel stagewise FWER adjustment | Hommel (1988), `hommel1988` | [src/htest/pAdjust.ts](../../src/htest/pAdjust.ts) |
| Benjamini–Hochberg FDR adjustment | Benjamini & Hochberg (1995), `benjamini_hochberg1995` | [src/htest/pAdjust.ts](../../src/htest/pAdjust.ts) |
| Benjamini–Yekutieli FDR adjustment under dependency | Benjamini & Yekutieli (2001), `benjamini_yekutieli2001` | [src/htest/pAdjust.ts](../../src/htest/pAdjust.ts) |
| Adjusted p-value interpretation | Wright (1992), `wright1992` | [src/htest/pAdjust.ts](../../src/htest/pAdjust.ts) |
| Optimal one-dimensional k-means by dynamic programming | Wang & Song (2011), `ckmeans2011` | [src/multivariate/ckmeans.ts](../../src/multivariate/ckmeans.ts) |
| Fisher / Jenks optimal class intervals | Fisher (1958), `fisher1958`; Jenks (1977), `jenks1977` | [src/multivariate/classIntervals.ts](../../src/multivariate/classIntervals.ts) |
| Head/tail breaks | Jiang (2013), `jiang2013` | [src/multivariate/classIntervals.ts](../../src/multivariate/classIntervals.ts) |
| Bagged clustering for class intervals | Leisch (1999), `leisch1999` | [src/multivariate/classIntervals.ts](../../src/multivariate/classIntervals.ts) |
| Data-based histogram bin width (dpih) | Wand (1997), `wand1997` | [src/multivariate/classIntervals.ts](../../src/multivariate/classIntervals.ts) |
| Kenward–Roger small-sample inference | Kenward & Roger (1997), `kenward_roger1997`; Halekoh & Højsgaard (2014), `halekoh_hojsgaard2014` | [src/models/kenwardRoger.ts](../../src/models/kenwardRoger.ts) |
| QUADPACK adaptive quadrature | Piessens et al. (1983), `quadpack1983_book` | [src/integrate/quadpack.ts](../../src/integrate/quadpack.ts), [src/numerics/integrate.ts](../../src/numerics/integrate.ts) |
| L-BFGS-B bound-constrained optimization | Byrd et al. (1995), `byrd_lu_nocedal_zhu1995`; Zhu et al. (1997), `zhu_byrd_lu_nocedal1997` | [src/optim/lbfgsb.ts](../../src/optim/lbfgsb.ts) |
| Nelder–Mead, BFGS and conjugate-gradient methods | Nash (1990), `nash1990_book` | [src/optim/optim.ts](../../src/optim/optim.ts) |
| Nonlinear optimization / nonlinear equations | Dennis & Schnabel (1983), `dennis_schnabel1983_book` | [src/optim/nlm.ts](../../src/optim/nlm.ts) |
| Brent minimization and root finding | Brent (1973), `brent1973_book` | [src/numerics/integrate.ts](../../src/numerics/integrate.ts) |
| Simulated annealing (SANN) | Bélisle (1992), `belisle1992` | [src/optim/optim.ts](../../src/optim/optim.ts) |
| STL seasonal-trend decomposition | Cleveland et al. (1990), `cleveland1990_stl` | [src/timeseries/stl.ts](../../src/timeseries/stl.ts) |
| SUPSMU variable-span smoothing | Friedman (1984), `friedman1984_report` | [src/timeseries/stl.ts](../../src/timeseries/stl.ts) |
| ETS state-space exponential smoothing | Hyndman et al. (2008), `hyndman2008_book` | [src/timeseries/ets.ts](../../src/timeseries/ets.ts) |
| ARIMA / state-space likelihood | Brockwell & Davis (1996), `brockwell_davis1996_book`; Durbin & Koopman (2001), `durbin_koopman2001_book`; Gardner et al. (1980), `gardner_harvey_phillips1980`; Jones (1980), `jones1980_arma` | [src/timeseries/arima.ts](../../src/timeseries/arima.ts) |
| Cox mixed-effects / multivariate frailty | Ripatti & Palmgren (2000), `ripatti_palmgren2000`; Therneau & Grambsch (2000), `therneau2000_book` | [src/models/coxme.ts](../../src/models/coxme.ts) |
| Dunn and Steel rank-based post-hoc comparisons | Dunn (1964), `dunn1964`; Steel (1960), `steel1960` | [src/htest/multipleComparisons.ts](../../src/htest/multipleComparisons.ts) |
| Robust M-estimation and influence functions | Huber (1981), `huber1981_book`; Hampel et al. (1986), `hampel1986_book` | [src/models/rlm.ts](../../src/models/rlm.ts) |
| Quantile regression | Koenker & Bassett (1978), `koenker_bassett1978`; Portnoy & Koenker (1997), `portnoy_koenker1997` | [src/models/rq.ts](../../src/models/rq.ts) |
| Cox partial likelihood ties / counting processes | Efron (1977), `efron1977`; Breslow (1974), `breslow1974`; Andersen & Gill (1982), `andersen_gill1982` | [src/models/coxph.ts](../../src/models/coxph.ts) |
| Causal mediation | Imai, Keele & Tingley (2010), `imai_keele_tingley2010` | [src/causal/mediate.ts](../../src/causal/mediate.ts) |
| Covariate balancing propensity score | Imai & Ratkovic (2014), `imai_ratkovic2014` | [src/causal/weightit.ts](../../src/causal/weightit.ts) |
| Inverse probability tilting | Graham, Pinto & Egel (2012), `graham_pinto_egel2012` | [src/causal/weightit.ts](../../src/causal/weightit.ts) |
| Entropy balancing | Hainmueller (2012), `hainmueller2012` | [src/causal/weightit.ts](../../src/causal/weightit.ts) |
| Overlap / balancing weights | Li, Morgan & Zaslavsky (2018), `li_morgan_zaslavsky2018` | [src/causal/weightit.ts](../../src/causal/weightit.ts) |
| Weighted chi-square quadratic-form integration | Imhof (1961), `imhof1961` | [src/meta/metagen.ts](../../src/meta/metagen.ts) |
| REML variance-component theory | Harville (1977), `harville1977` | [src/meta/rmaMv.ts](../../src/meta/rmaMv.ts) |
| Smoothing-spline roughness penalty | Green & Silverman (1994), `green_silverman1994_book` | [src/smoothing/smoothSpline.ts](../../src/smoothing/smoothSpline.ts) |
| Generalized Q confidence interval for between-study variance | Jackson (2013), `jackson2013`; Imhof (1961), `imhof1961` | [src/meta/metagen.ts](../../src/meta/metagen.ts) |
| Graph-theoretic network meta-analysis | Rücker (2012), `ruecker2012` | [src/meta/netmeta.ts](../../src/meta/netmeta.ts) |
| Network consistency/inconsistency via multivariate meta-regression | White et al. (2012), `white_barrett_jackson_higgins2012` | [src/meta/netmeta.ts](../../src/meta/netmeta.ts) |
| Frequentist treatment ranking (P-scores) | Rücker & Schwarzer (2015), `ruecker_schwarzer2015` | [src/meta/netmeta.ts](../../src/meta/netmeta.ts) |
| Component network meta-analysis | Rücker, Petropoulou & Schwarzer (2020), `ruecker_petropoulou_schwarzer2020` | [src/meta/netmeta.ts](../../src/meta/netmeta.ts) |

## Additional algorithm citations already visible in source comments

The source comments also name the original Fisher/Jenks class-interval work, optimal one-dimensional clustering, smoothing/forecasting references, numerical optimization and integration algorithms, Kenward–Roger inference, and Cox frailty estimation. Their records and source links are listed above. Hommel (1988) was added because the public `pAdjust` API exposes the `hommel` method even though the brief source comment does not list it by name.

## Scope note

This is a curated extraction of explicit citations found in the inspected source files, not a complete survey of all numerical algorithms in the package. The source mapping is now substantially broader, but other methods still rely on general textbooks, R documentation, standard statistical theory, or dedicated oracle behavior specifications; the package-wide gap list remains in `api-coverage-audit.md`.
