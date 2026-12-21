# Numerical algorithms cited by the clean-room implementation

The following references were identified from rStats.js source comments, method documentation, and verified definitions, and added to [references.yaml](./references.yaml). The links below connect each bibliographic source to the implementation area that uses it. These are source-to-method provenance links, not an assertion that a paper is the only evidence needed for every edge case.

| Method / algorithm | Primary source | rStats.js source |
|---|---|---|
| Gamma random variates, modified rejection GD (shape ≥ 1) | Ahrens & Dieter (1982), `ahrens_dieter1982_gamma` | [src/random/gamma.ts](../../src/random/gamma.ts) |
| Gamma random variates GS (shape < 1) | Dieter & Ahrens (1974), `dieter_ahrens1974` | [src/random/gamma.ts](../../src/random/gamma.ts) |
| Poisson random variates PD | Ahrens & Dieter (1982), `ahrens_dieter1982_poisson` | [src/random/poisson.ts](../../src/random/poisson.ts) |
| Binomial random variates BTPE / inversion | Kachitvichyanukul & Schmeiser (1988), `kachitvichyanukul_schmeiser1988` | [src/random/binomial.ts](../../src/random/binomial.ts) |
| Beta random variates BB / BC | Cheng (1978), `cheng1978` | [src/random/beta.ts](../../src/random/beta.ts) |
| Hypergeometric random variates HIN / H2PE | Kachitvichyanukul & Schmeiser (1985), `kachitvichyanukul_schmeiser1985` | [src/random/hyper.ts](../../src/random/hyper.ts) |
| MT19937 pseudorandom number generator | Matsumoto & Nishimura (1998), `matsumoto_nishimura1998` | [src/random/mt.ts](../../src/random/mt.ts) |
| Singular value decomposition and SVD-derived PCA / generalised inverse | Golub & Reinsch (1970), `golub_reinsch1970` | [src/linalg/svd.ts](../../src/linalg/svd.ts) |
| Accurate binomial probability mass (saddle-point expansion) | Loader (2000), `loader2000` | [src/special/loader.ts](../../src/special/loader.ts), [src/distributions/binomial.ts](../../src/distributions/binomial.ts) |
| Holm step-down FWER adjustment | Holm (1979), `holm1979` | [src/htest/pAdjust.ts](../../src/htest/pAdjust.ts) |
| Hochberg step-up FWER adjustment | Hochberg (1988), `hochberg1988` | [src/htest/pAdjust.ts](../../src/htest/pAdjust.ts) |
| Hommel stagewise FWER adjustment | Hommel (1988), `hommel1988` | [src/htest/pAdjust.ts](../../src/htest/pAdjust.ts) |
| Benjamini–Hochberg FDR adjustment | Benjamini & Hochberg (1995), `benjamini_hochberg1995` | [src/htest/pAdjust.ts](../../src/htest/pAdjust.ts) |
| Benjamini–Yekutieli FDR adjustment under dependency | Benjamini & Yekutieli (2001), `benjamini_yekutieli2001` | [src/htest/pAdjust.ts](../../src/htest/pAdjust.ts) |
| Adjusted p-value interpretation | Wright (1992), `wright1992` | [src/htest/pAdjust.ts](../../src/htest/pAdjust.ts) |
| Optimal one-dimensional k-means by dynamic programming | Wang & Song (2011), `ckmeans2011`; Song & Zhong (2020), `song_zhong2020`; Ckmeans.1d.dp 4.3.6 manual, `ckmeans_manual_2026` | [src/multivariate/ckmeans.ts](../../src/multivariate/ckmeans.ts) |
| Fisher / Jenks optimal class intervals | Fisher (1958), `fisher1958`; Jenks (1977), `jenks1977` | [src/multivariate/classIntervals.ts](../../src/multivariate/classIntervals.ts) |
| Head/tail breaks | Jiang (2013), `jiang2013` | [src/multivariate/classIntervals.ts](../../src/multivariate/classIntervals.ts) |
| Bagged clustering for class intervals | Leisch (1999), `leisch1999` | [src/multivariate/classIntervals.ts](../../src/multivariate/classIntervals.ts) |
| Data-based histogram bin width (dpih) | Wand (1997), `wand1997` | [src/multivariate/classIntervals.ts](../../src/multivariate/classIntervals.ts) |

| classInt class-interval interface and style semantics | classInt 0.4-11 reference manual, `classint_manual_2025` | [src/multivariate/classIntervals.ts](../../src/multivariate/classIntervals.ts) |
| Quantile class intervals | Hyndman & Fan (1996), `hyndman_fan1996` | [src/multivariate/classIntervals.ts](../../src/multivariate/classIntervals.ts) |
| Pretty class-interval breaks | R base `pretty()` manual, `r_base_pretty_manual_2026` | [src/multivariate/classIntervals.ts](../../src/multivariate/classIntervals.ts) |
| Box class intervals and IQR fences | Tukey (1977), `tukey1977_book` | [src/multivariate/classIntervals.ts](../../src/multivariate/classIntervals.ts) |
| Standard-deviation class intervals | Sokal & Rohlf (1995), `sokal_rohlf1995_book` | [src/multivariate/classIntervals.ts](../../src/multivariate/classIntervals.ts) |
| k-means class intervals | Hartigan & Wong (1979), `hartigan_wong1979`; Lloyd (1982), `lloyd1982`; MacQueen (1967), `macqueen1967`; Forgy (1965), `forgy1965` | [src/multivariate/classIntervals.ts](../../src/multivariate/classIntervals.ts), [src/multivariate/kmeans.ts](../../src/multivariate/kmeans.ts) |
| Hierarchical-clustering class intervals | Lance & Williams (1967), `lance_williams1967`; Ward (1963), `ward1963`; Murtagh & Legendre (2014), `murtagh_legendre2014`; Gower & Ross (1969), `gower_ross1969` | [src/multivariate/classIntervals.ts](../../src/multivariate/classIntervals.ts), [src/multivariate/hclust.ts](../../src/multivariate/hclust.ts) |
| Kenward–Roger small-sample inference | Kenward & Roger (1997), `kenward_roger1997`; Halekoh & Højsgaard (2014), `halekoh_hojsgaard2014` | [src/models/kenwardRoger.ts](../../src/models/kenwardRoger.ts) |
| Population marginal means in linear models | Searle, Speed & Milliken (1980), `searle_population_1980` | [src/models/emmGrid.ts](../../src/models/emmGrid.ts), [src/models/emmeans.ts](../../src/models/emmeans.ts) |
| Estimated marginal means and contrast package lineage | Lenth (2016), `lenth2016_lsmeans` | [src/models/emmGrid.ts](../../src/models/emmGrid.ts), [src/models/emmeans.ts](../../src/models/emmeans.ts) |
| Delta-method covariance after response-scale regridding | Oehlert (1992), `oehlert1992_delta` | [src/models/emmeans.ts](../../src/models/emmeans.ts) |
| Meta-analysis fit integration for estimated marginal means | Viechtbauer (2010), `viechtbauer2010` | [src/models/emmRma.ts](../../src/models/emmRma.ts) |
| QUADPACK adaptive quadrature | Piessens et al. (1983), `quadpack1983_book` | [src/integrate/quadpack.ts](../../src/integrate/quadpack.ts), [src/numerics/integrate.ts](../../src/numerics/integrate.ts) |
| L-BFGS-B bound-constrained optimization | Byrd et al. (1995), `byrd_lu_nocedal_zhu1995`; Zhu et al. (1997), `zhu_byrd_lu_nocedal1997` | [src/optim/lbfgsb.ts](../../src/optim/lbfgsb.ts) |
| Nelder–Mead, BFGS and conjugate-gradient methods | Nash (1990), `nash1990_book` | [src/optim/optim.ts](../../src/optim/optim.ts) |
| Nonlinear optimization / nonlinear equations | Dennis & Schnabel (1983), `dennis_schnabel1983_book` | [src/optim/nlm.ts](../../src/optim/nlm.ts) |
| Brent minimization and root finding | Brent (1973), `brent1973_book` | [src/numerics/integrate.ts](../../src/numerics/integrate.ts) |
| Simulated annealing (SANN) | Bélisle (1992), `belisle1992` | [src/optim/optim.ts](../../src/optim/optim.ts) |
| STL seasonal-trend decomposition | Cleveland et al. (1990), `cleveland1990_stl` | [src/timeseries/stl.ts](../../src/timeseries/stl.ts) |
| SUPSMU variable-span smoothing | Friedman (1984), `friedman1984_report` | [src/timeseries/stl.ts](../../src/timeseries/stl.ts) |
| ETS state-space exponential smoothing | Hyndman et al. (2002), `hyndman2002_ets`; Hyndman, Koehler, Snyder & Grose (2005), `hyndman_koehler_snyder_grose2005`; Hyndman et al. (2008), `hyndman2008_book` | [src/timeseries/ets.ts](../../src/timeseries/ets.ts) |
| ARIMA / state-space likelihood | Brockwell & Davis (1996), `brockwell_davis1996_book`; Durbin & Koopman (2001), `durbin_koopman2001_book`; Gardner et al. (1980), `gardner_harvey_phillips1980`; Jones (1980), `jones1980_arma` | [src/timeseries/arima.ts](../../src/timeseries/arima.ts) |
| Cox mixed-effects / multivariate frailty | Ripatti & Palmgren (2000), `ripatti_palmgren2000`; Therneau & Grambsch (2000), `therneau2000_book`; Therneau, Grambsch & Pankratz (2003), `therneau_gramsch_pankratz2003` | [src/models/coxme.ts](../../src/models/coxme.ts) |
| Dunn and Steel rank-based post-hoc comparisons | Dunn (1964), `dunn1964`; Steel (1960), `steel1960` | [src/htest/multipleComparisons.ts](../../src/htest/multipleComparisons.ts) |
| Cox robust sandwich inference | Lin & Wei (1989), `linwei1989` | [src/models/coxph.ts](../../src/models/coxph.ts) |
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
| LAPACK linear solves and reciprocal-condition estimates | LAPACK 3.12.0 `dgetf2`, `dgetrs`, `dgecon`, `dtrcon`, `dlacn2`, `lapack3120_source` | [src/linalg/solve.ts](../../src/linalg/solve.ts) |
| Triangular backsolve / forwardsolve | LAPACK 3.12.0 BLAS `dtrsm`, `lapack3120_source` | [src/linalg/basic.ts](../../src/linalg/basic.ts) |
| Matrix one / infinity / Frobenius / maximum norms | LAPACK 3.12.0 `dlange` and scaled sum-of-squares `dlassq`, `lapack3120_source`; spectral norm via SVD, Golub & Reinsch (1970), `golub_reinsch1970` | [src/linalg/norm.ts](../../src/linalg/norm.ts), [src/linalg/svd.ts](../../src/linalg/svd.ts) |
| LINPACK triangular reciprocal-condition estimate | Dongarra et al. (1979), `linpack1979_book` | [src/linalg/kappa.ts](../../src/linalg/kappa.ts) |
| Smoothing-spline roughness penalty | Green & Silverman (1994), `green_silverman1994_book` | [src/smoothing/smoothSpline.ts](../../src/smoothing/smoothSpline.ts) |
| Generalized Q confidence interval for between-study variance | Jackson (2013), `jackson2013`; Imhof (1961), `imhof1961` | [src/meta/metagen.ts](../../src/meta/metagen.ts) |
| Graph-theoretic network meta-analysis | Rücker (2012), `ruecker2012` | [src/meta/netmeta.ts](../../src/meta/netmeta.ts) |
| Network consistency/inconsistency via multivariate meta-regression | White et al. (2012), `white_barrett_jackson_higgins2012` | [src/meta/netmeta.ts](../../src/meta/netmeta.ts) |
| Frequentist treatment ranking (P-scores) | Rücker & Schwarzer (2015), `ruecker_schwarzer2015` | [src/meta/netmeta.ts](../../src/meta/netmeta.ts) |
| Component network meta-analysis | Rücker, Petropoulou & Schwarzer (2020), `ruecker_petropoulou_schwarzer2020` | [src/meta/netmeta.ts](../../src/meta/netmeta.ts) |

| LINPACK-style Householder QR and LAPACK pivoted QR | Dongarra et al. (1979), `linpack1979_book`; Anderson et al. (1999), `lapack1999_book`; LAPACK 3.12.1 reference routines, `lapack3121_source` (only the `lapack: true` branch) | [src/linalg/qr.ts](../../src/linalg/qr.ts) |
| LU and Cholesky factorizations | Anderson et al. (1999), `lapack1999_book`; LAPACK 3.12.0 Cholesky routines, `lapack3120_source`; the independently written LU follows LAPACK's partial-pivoting conventions | [src/linalg/lu.ts](../../src/linalg/lu.ts), [src/linalg/chol.ts](../../src/linalg/chol.ts) |
| Symmetric QL / nonsymmetric Hessenberg–QR eigensolvers | Smith et al. (1976), `eispack1976_book`; LAPACK 3.12.0 balancing routines, `lapack3120_source` (balancing only) | [src/linalg/eigen.ts](../../src/linalg/eigen.ts) |
| Real Schur form and 2×2 block standardisation | Smith et al. (1976), `eispack1976_book`; LAPACK 3.12.0 `dlanv2`, `lapack3120_source` (block standardisation only) | [src/linalg/schur.ts](../../src/linalg/schur.ts) |
| Matrix exponential, Higham scaling-and-squaring / Padé | Higham (2005), `higham2005`; LAPACK 3.12.0 balancing, `lapack3120_source` (balancing only) | [src/linalg/expm.ts](../../src/linalg/expm.ts) |
| Inverse-normal tail rational approximations | Moshier, Cephes double-precision documentation, `cephes_doubledoc`; SciPy XSF snapshot, `scipy_xsf_c6a3afe` | [src/special/ndtri.ts](../../src/special/ndtri.ts) |
| Error function and complementary error-function approximations | Moshier, Cephes double-precision documentation, `cephes_doubledoc`; SciPy XSF snapshot, `scipy_xsf_c6a3afe` | [src/special/erf.ts](../../src/special/erf.ts) |
| Incomplete gamma series / continued fraction | Moshier, Cephes double-precision documentation, `cephes_doubledoc`; SciPy XSF snapshot, `scipy_xsf_c6a3afe` | [src/special/igam.ts](../../src/special/igam.ts) |

| Complete gamma, log-gamma and beta kernels | Cephes double-precision library, `cephes_doubledoc`; SciPy XSF source snapshot, `scipy_xsf_c6a3afe`; NIST DLMF | [src/special/gamma.ts](../../src/special/gamma.ts), [src/special/beta.ts](../../src/special/beta.ts) |
| Digamma and polygamma | Cephes `psi.h` / `zeta.h`, `cephes_doubledoc`; Boost.Math digamma approximation, `boost_math_digamma_2006`; Temme (1996), `temme1996_book` | [src/special/psigamma.ts](../../src/special/psigamma.ts) |
| Incomplete beta ratios | DiDonato & Morris (1992), `didonato_morris1992`; Temme (1987), `temme1987`; Cephes / SciPy XSF lineage | [src/special/incbet.ts](../../src/special/incbet.ts), [src/special/incbetLargeA.ts](../../src/special/incbetLargeA.ts), [src/special/incbetTemme.ts](../../src/special/incbetTemme.ts) |

| Beta density through binomial probability | Loader (2000), `loader2000`; Cephes / SciPy XSF log-beta kernel | [src/distributions/beta.ts](../../src/distributions/beta.ts) |
| Gamma density through Poisson probability | Loader (2000), `loader2000`; Cephes / SciPy XSF log-gamma kernel | [src/distributions/gamma.ts](../../src/distributions/gamma.ts) |
| Incomplete gamma CDF and inverse | DiDonato & Morris (1986), `didonato_morris1986`; Temme (1987), `temme1987`; Wilson & Hilferty (1931), `wilson_hilferty1931` | [src/distributions/gamma.ts](../../src/distributions/gamma.ts), [src/special/igami.ts](../../src/special/igami.ts) |
| Beta quantile starting value and inversion | Abramowitz & Stegun (1964), §26.5.22, `abramowitz_stegun1964_book`; DiDonato & Morris (1992), `didonato_morris1992`; Temme (1987), `temme1987` | [src/distributions/beta.ts](../../src/distributions/beta.ts), [src/internal/invert.ts](../../src/internal/invert.ts) |
| Stable log(1 − exp(x)) and log(1 + exp(x)) | Mächler (2012), `maechler2012_log1mexp`; Goldberg (1991), `goldberg1991`; Higham (2002), `higham2002_book` | [src/special/log1p.ts](../../src/special/log1p.ts), [src/internal/ddexp.ts](../../src/internal/ddexp.ts) |
| Modified Bessel I/K continued fractions | Thompson & Barnett (1987), `thompson_barnett1987_bessel`; Temme (1975), `temme1975_bessel`; Boost.Math source snapshot | [src/special/besselIK.ts](../../src/special/besselIK.ts) |
| Bessel J/Y functions | Boost.Math source snapshot, `boost_math_bessel_0a0fb4e` | [src/special/besselJY.ts](../../src/special/besselJY.ts) |
| Modified Bessel I/K functions | Boost.Math source snapshot, `boost_math_bessel_0a0fb4e`; Thompson & Barnett (1987), `thompson_barnett1987_bessel`; Temme (1975), `temme1975_bessel` | [src/special/besselIK.ts](../../src/special/besselIK.ts) |
| Fixed-step Euler, Heun and classical RK4 ODE integration | Hairer, Nørsett & Wanner (1993), `hairer_noersett_wanner1993_book` (theoretical background) | [src/numerics/ode.ts](../../src/numerics/ode.ts) |
| Cubic spline interpolation (fmm / natural / periodic) | Forsythe, Malcolm & Moler (1977), `forsythe_malcolm_moler1977_book` | [src/numerics/interp.ts](../../src/numerics/interp.ts) |
| Hyman monotonicity-preserving cubic interpolation | Hyman (1983), `hyman1983` | [src/numerics/interp.ts](../../src/numerics/interp.ts) |
| Fritsch–Carlson monotone cubic Hermite interpolation | Fritsch & Carlson (1980), `fritsch_carlson1980` | [src/numerics/interp.ts](../../src/numerics/interp.ts) |
| Dunnett treatment-versus-control comparisons | Dunnett (1955), `dunnett1955` | [src/htest/multipleComparisons.ts](../../src/htest/multipleComparisons.ts), [src/htest/dunnett.ts](../../src/htest/dunnett.ts) |
| Games–Howell unequal-variance pairwise comparisons | Games & Howell (1976), `games_howell1976` | [src/htest/multipleComparisons.ts](../../src/htest/multipleComparisons.ts) |
| Dwass–Steel–Critchlow–Fligner all-pairs rank comparisons | Dwass (1960), `dwass1960`; Steel (1960), `steel1960`; Critchlow & Fligner (1991), `critchlow_fligner1991` | [src/htest/multipleComparisons.ts](../../src/htest/multipleComparisons.ts) |
| Steel rank-sum treatment-versus-control comparisons | Steel (1959), `steel1959` | [src/htest/multipleComparisons.ts](../../src/htest/multipleComparisons.ts) |
| Tukey HSD / Tukey–Kramer familywise comparisons | Tukey (1949), `tukey1949` | [src/htest/multipleComparisons.ts](../../src/htest/multipleComparisons.ts) |
| Generalised Q weighted chi-square distribution | Ruben (1962), `ruben1962`; Imhof (1961), `imhof1961` | [src/meta/genq.ts](../../src/meta/genq.ts) |
| Generalised Q method-of-moments estimator | DerSimonian & Kacker (2007), `dersimonian_kacker2007`; Jackson et al. (2014), `jackson_turner_rhodes_viechtbauer2014` | [src/meta/genq.ts](../../src/meta/genq.ts) |

| GEE marginal regression / correlated binary outcomes | Liang & Zeger (1986), `liang_zeger1986`; Prentice (1988), `prentice1988`; Højsgaard et al. (2006), `hojsgaard2006` | [src/models/gee.ts](../../src/models/gee.ts) |
| Ordinal cumulative-link regression | McCullagh (1980), `mccullagh1980`; Agresti (2002), `agresti2002` | [src/models/clm.ts](../../src/models/clm.ts), [src/models/clmm.ts](../../src/models/clmm.ts), [src/models/polr.ts](../../src/models/polr.ts) |
| Adaptive quadrature in mixed models | Pinheiro & Bates (1995), `pinheiro_bates1995`; Bates et al. (2015), `bates2015` | [src/models/clmm.ts](../../src/models/clmm.ts), [src/models/glmer.ts](../../src/models/glmer.ts) |
| Beta regression | Ferrari & Cribari-Neto (2004), `ferrari_cribari_neto2004`; Cribari-Neto & Zeileis (2010), `cribari_neto_zeileis2010` | [src/models/betareg.ts](../../src/models/betareg.ts) |
| Nonlinear least squares / separable nonlinear least squares | Bates & Watts (1988), `bates_watts1988_book`; Golub & Pereyra (1973), `golub_pereyra1973` | [src/models/nls.ts](../../src/models/nls.ts) |
| Tobit censored-normal regression | Tobin (1958), `tobin1958` | [src/models/tobit.ts](../../src/models/tobit.ts) |
| Cox lasso / elastic-net coordinate-descent paths | Tibshirani (1997), `tibshirani1997`; Simon et al. (2011), `simon_friedman_hastie_tibshirani2011` | [src/models/glmnet.ts](../../src/models/glmnet.ts) |
| Robust variance estimation for dependent meta-analytic effects | Hedges, Tipton & Johnson (2010), `hedges_tipton_johnson2010`; Bell & McCaffrey (2002), `bell_mccaffrey2002_report`; Pustejovsky & Tipton (2018), `pustejovsky_tipton2018`; Tipton & Pustejovsky (2015), `tipton_pustejovsky2015` | [src/meta/rmaRobust.ts](../../src/meta/rmaRobust.ts) |
| Small-sample cluster-robust inference | Cameron & Miller (2015), `cameron_miller2015` | [src/meta/rmaRobust.ts](../../src/meta/rmaRobust.ts) |
| Random-effects meta-analysis heterogeneity estimators | DerSimonian & Laird (1986), `dersimonian1986`; Paule & Mandel (1982), `paule_mandel1982`; Sidik & Jonkman (2005), `sidik_jonkman2005` | [src/meta/metagen.ts](../../src/meta/metagen.ts) |
| Hartung–Knapp inference / meta-regression | Hartung & Knapp (2001), `hartung_knapp2001`; Knapp & Hartung (2003), `knapp_hartung2003`; Thompson & Higgins (2002), `thompson_higgins2002` | [src/meta/metagen.ts](../../src/meta/metagen.ts) |
| Exact / Q-profile heterogeneity intervals | Biggerstaff & Jackson (2008), `biggerstaff_jackson2008`; Jackson (2013), `jackson2013`; Imhof (1961), `imhof1961` | [src/meta/metagen.ts](../../src/meta/metagen.ts), [src/meta/genq.ts](../../src/meta/genq.ts) |
| Standardised mean differences in continuous-outcome meta-analysis | Hedges (1981), `hedges1981` | [src/meta/metaother.ts](../../src/meta/metaother.ts) |
| Correlation meta-analysis Fisher-z transformation | Fisher (1921), `fisher1921` | [src/meta/metaother.ts](../../src/meta/metaother.ts) |
| Mantel–Haenszel stratified estimates and variance | Mantel & Haenszel (1959), `mantel_haenszel1959`; Greenland & Robins (1985), `greenland_robins1985`; Robins, Breslow & Greenland (1986), `robins_breslow_greenland1986`; Sato et al. (1989), `sato_greenland_robins1989` | [src/meta/rmaMh.ts](../../src/meta/rmaMh.ts), [src/meta/metabin.ts](../../src/meta/metabin.ts) |
| Peto pooled odds ratio for rare binary events | Yusuf et al. (1985), `yusuf_peto_lewis_collins_sleight1985`; Rothman et al. (2008), `rothman_greenland_lash2008_book` | [src/meta/rmaMh.ts](../../src/meta/rmaMh.ts), [src/meta/metabin.ts](../../src/meta/metabin.ts) |
| Breslow–Day / Tarone stratified heterogeneity tests | Breslow & Day (1980), `breslow_day1980_book`; Tarone (1985), `tarone1985` | [src/meta/rmaMh.ts](../../src/meta/rmaMh.ts) |
| Publication-bias tests and trim-and-fill | Begg & Mazumdar (1994), `begg_mazumdar1994`; Egger et al. (1997), `egger_smith_schneider_minder1997`; Duval & Tweedie (2000), `duval_tweedie2000` | [src/meta/ranktest.ts](../../src/meta/ranktest.ts), [src/meta/metaextra.ts](../../src/meta/metaextra.ts) |
| Kaplan–Meier survival curves / Greenwood variance | Kaplan & Meier (1958), `kaplan1958`; Greenwood (1926), `greenwood1926_report` | [src/models/survival.ts](../../src/models/survival.ts) |
| Median survival confidence intervals | Brookmeyer & Crowley (1982), `brookmeyer_crowley1982` | [src/models/survival.ts](../../src/models/survival.ts) |
| Weighted log-rank tests for censored survival | Mantel (1966), `mantel1966`; Peto & Peto (1972), `peto_peto1972`; Harrington & Fleming (1982), `harrington_fleming1982` | [src/models/survival.ts](../../src/models/survival.ts) |
| Cox proportional-hazards weighted Schoenfeld diagnostics | Grambsch & Therneau (1994), `grambsch_therneau1994` | [src/models/coxZph.ts](../../src/models/coxZph.ts) |
| Cox case-influence diagnostics and robust covariance | Cain & Lange (1984), `cain_lange1984`; Lin & Wei (1989), `linwei1989`; Therneau & Grambsch (2000), `therneau2000_book` | [src/models/coxphResiduals.ts](../../src/models/coxphResiduals.ts) |
| Aalen–Johansen cumulative-incidence estimator | Aalen & Johansen (1978), `aalen_johansen1978`; Kalbfleisch & Prentice (1980), `kalbfleisch_prentice1980_book` | [src/models/competingRisks.ts](../../src/models/competingRisks.ts) |
| Fine–Gray subdistribution-hazards regression | Fine & Gray (1999), `fine_gray1999` | [src/models/competingRisks.ts](../../src/models/competingRisks.ts) |
| Restricted mean survival/event time | Uno et al. (2014), `uno2014`; Tian, Zhao & Wei (2014), `tian_zhao_wei2014`; Klein & Moeschberger (2003), `klein_moeschberger2003_book` | [src/models/rmst2.ts](../../src/models/rmst2.ts) |

| K-means algorithm variants | Hartigan & Wong (1979), `hartigan_wong1979`; MacQueen (1967), `macqueen1967`; Lloyd (1982), `lloyd1982` | [src/multivariate/kmeans.ts](../../src/multivariate/kmeans.ts) |
| Hierarchical linkage recurrences | Lance & Williams (1967), `lance_williams1967`; Gower & Ross (1969), `gower_ross1969` | [src/multivariate/hclust.ts](../../src/multivariate/hclust.ts) |
| Ward minimum-variance clustering | Ward (1963), `ward1963`; Murtagh & Legendre (2014), `murtagh_legendre2014` | [src/multivariate/hclust.ts](../../src/multivariate/hclust.ts) |
| Mixed-scale and Mahalanobis distances | Gower (1971), `gower1971`; Mahalanobis (1936), `mahalanobis1936` | [src/multivariate/dist.ts](../../src/multivariate/dist.ts) |
| Fisher linear discriminant analysis | Fisher (1936), `fisher1936`; Rao (1948), `rao1948` | [src/multivariate/lda.ts](../../src/multivariate/lda.ts) |
| MANOVA test criteria | Wilks (1932), `wilks1932`; Hotelling (1931), `hotelling1931`; Pillai (1955), `pillai1955`; Roy (1953), `roy1953` | [src/multivariate/manova.ts](../../src/multivariate/manova.ts) |
| Canonical correlation | Hotelling (1936), `hotelling1936` | [src/multivariate/cancor.ts](../../src/multivariate/cancor.ts) |
| Correspondence and multiple correspondence analysis | Greenacre (1984), `greenacre1984_book`; Nenadić & Greenacre (2007), `nenadic2007` | [src/multivariate/ca.ts](../../src/multivariate/ca.ts), [src/multivariate/mjca.ts](../../src/multivariate/mjca.ts) |
| Classical metric multidimensional scaling | Torgerson (1952), `torgerson1952`; Gower (1966), `gower1966`; Cailliez (1983), `cailliez1983` | [src/multivariate/cmdscale.ts](../../src/multivariate/cmdscale.ts) |
| Non-metric multidimensional scaling | Kruskal (1964), `kruskal1964` | [src/multivariate/isoMDS.ts](../../src/multivariate/isoMDS.ts) |
| Sammon nonlinear mapping | Sammon (1969), `sammon1969` | [src/multivariate/sammon.ts](../../src/multivariate/sammon.ts) |
| Silhouette cluster validation | Rousseeuw (1987), `rousseeuw1987` | [src/multivariate/silhouette.ts](../../src/multivariate/silhouette.ts) |
| Principal component analysis | Pearson (1901), `pearson1901`; Hotelling (1933), `hotelling1933`; Jolliffe (2002), `jolliffe2002_book` | [src/multivariate/princomp.ts](../../src/multivariate/princomp.ts) |
| Varimax and Promax factor rotations | Kaiser (1958), `kaiser1958`; Hendrickson & White (1964), `hendrickson_white1964` | [src/descriptive/factanal.ts](../../src/descriptive/factanal.ts) |

| Automatic ARIMA order selection | Hyndman & Khandakar (2008), `hyndman_khandakar2008`; Osborn et al. (1988), `osborn_chui_smith_birchenhall1988` | [src/timeseries/autoArima.ts](../../src/timeseries/autoArima.ts) |
| ETS state-space exponential smoothing | Hyndman et al. (2002), `hyndman2002_ets`; Hyndman et al. (2008), `hyndman2008_book` | [src/timeseries/ets.ts](../../src/timeseries/ets.ts) |
| Holt–Winters exponential smoothing | Holt (1957), `holt1957_report`; Winters (1960), `winters1960`; Gardner (1985), `gardner1985` | [src/timeseries/holtWinters.ts](../../src/timeseries/holtWinters.ts) |
| Additive / non-seasonal Holt-Winters prediction intervals | Yar & Chatfield (1990), `yar_chatfield1990` | [src/timeseries/holtWinters.ts](../../src/timeseries/holtWinters.ts) |
| Multiplicative seasonal Holt-Winters prediction intervals | Chatfield & Yar (1991), `chatfield_yar1991` | [src/timeseries/holtWinters.ts](../../src/timeseries/holtWinters.ts) |
| STL and multiple-seasonal MSTL decomposition | Cleveland et al. (1990), `cleveland1990_stl`; Bandara et al. (2021), `bandara_hyndman_bergmeir2021` | [src/timeseries/stl.ts](../../src/timeseries/stl.ts) |
| ADF / KPSS / Phillips–Perron unit-root tests | Dickey & Fuller (1979), `dickey_fuller1979`; Kwiatkowski et al. (1992), `kpss1992`; Phillips & Perron (1988), `phillips_perron1988`; Fuller (1976), `fuller1976_book` | [src/timeseries/tseries.ts](../../src/timeseries/tseries.ts) |
| Phillips–Ouliaris cointegration test | Phillips & Ouliaris (1990), `phillips_ouliaris1990` | [src/timeseries/tseries.ts](../../src/timeseries/tseries.ts) |
| OCSB seasonal unit-root test | Osborn et al. (1988), `osborn_chui_smith_birchenhall1988` | [src/timeseries/ocsbCritical.ts](../../src/timeseries/ocsbCritical.ts) |
| Box–Cox and Guerrero power transformations | Box & Cox (1964), `box_cox1964`; Guerrero (1993), `guerrero1993` | [src/timeseries/forecastArima.ts](../../src/timeseries/forecastArima.ts) |
| Ljung–Box / Box–Pierce residual portmanteau tests | Ljung & Box (1978), `ljung_box1978`; Box & Pierce (1970), `box_pierce1970` | [src/timeseries/statsTs.ts](../../src/timeseries/statsTs.ts) |
| Forecast accuracy and predictive-accuracy tests | Hyndman & Koehler (2006), `hyndman_koehler2006`; Diebold & Mariano (1995), `diebold_mariano1995`; Harvey et al. (1997), `harvey_leybourne_newbold1997` | [src/timeseries/forecastUtils.ts](../../src/timeseries/forecastUtils.ts) |
| Theta forecasting | Assimakopoulos & Nikolopoulos (2000), `assimakopoulos_nikolopoulos2000`; Hyndman & Billah (2003), `hyndman_billah2003` | [src/timeseries/forecastSimple.ts](../../src/timeseries/forecastSimple.ts) |
| Intermittent-demand forecasting | Croston (1972), `croston1972`; Syntetos & Boylan (2005), `syntetos_boylan2005`; Shale et al. (2006), `shale_boylan_johnston2006` | [src/timeseries/forecastSimple.ts](../../src/timeseries/forecastSimple.ts) |
| Time-series FFT and spectral estimation | Cooley & Tukey (1965), `cooley_tukey1965`; Bloomfield (1976), `bloomfield1976_book`; Venables & Ripley (2002), `venables_ripley2002_book` | [src/timeseries/fft.ts](../../src/timeseries/fft.ts), [src/timeseries/spectrum.ts](../../src/timeseries/spectrum.ts) |
| Neural-network nonlinearity tests for time series | Teräsvirta, Lin & Granger (1993), `terasvirta_lin_granger1993`; White (1989), `white1989` | [src/timeseries/tseries.ts](../../src/timeseries/tseries.ts) |
| Wald–Wolfowitz runs test | Wald & Wolfowitz (1940), `wald_wolfowitz1940` | [src/timeseries/tseries.ts](../../src/timeseries/tseries.ts) |

| Nadaraya–Watson kernel regression | Nadaraya (1964), `nadaraya1964`; Watson (1964), `watson1964`; Silverman (1986), `silverman1986_book`; Wand & Jones (1995), `wand_jones1995_book` | [src/smoothing/ksmooth.ts](../../src/smoothing/ksmooth.ts) |
| LOESS local polynomial regression and robust iterations | Cleveland (1979), `cleveland1979`; Cleveland & Devlin (1988), `cleveland_devlin1988`; Cleveland & Grosse (1991), `cleveland_grosse1991`; Cleveland, Grosse & Shyu (1992), `cleveland_grosse_shyu1992` | [src/smoothing/loess.ts](../../src/smoothing/loess.ts) |
| Isotonic regression / PAVA | Ayer et al. (1955), `ayer_brunk_ewing_reid_silverman1955`; Barlow et al. (1972), `barlow_bartholomew_bremner_brunk1972_book` | [src/smoothing/ksmooth.ts](../../src/smoothing/ksmooth.ts) |
| Projection pursuit regression | Friedman & Stuetzle (1981), `friedman_stuetzle1981`; Friedman (1984), `friedman1984_report` | [src/smoothing/ppr.ts](../../src/smoothing/ppr.ts) |
| Tukey running-median smoothers | Tukey (1977), `tukey1977_book` | [src/smoothing/runmed.ts](../../src/smoothing/runmed.ts), [src/smoothing/tukeySmooth.ts](../../src/smoothing/tukeySmooth.ts) |
| Cubic smoothing splines | Reinsch (1967), `reinsch1967`; Green & Silverman (1994), `green_silverman1994_book`; Eilers & Marx (1996), `eilers_marx1996` | [src/smoothing/smoothSpline.ts](../../src/smoothing/smoothSpline.ts) |
| B-spline bases, interpolation and periodic splines | de Boor (1978), `de_boor1978_book`; Hastie & Tibshirani (1990), `hastie_tibshirani1990_book`; Green & Silverman (1994), `green_silverman1994_book` | [src/models/splines.ts](../../src/models/splines.ts) |

| Nelder–Mead / simplex optimization | Nelder & Mead (1965), `nelder_mead1965`; Nash (1990), `nash1990_book` | [src/optim/optim.ts](../../src/optim/optim.ts) |
| BFGS variable-metric optimization | Broyden (1970), `broyden1970`; Fletcher (1970), `fletcher1970`; Goldfarb (1970), `goldfarb1970`; Shanno (1970), `shanno1970` | [src/optim/optim.ts](../../src/optim/optim.ts) |
| Conjugate-gradient optimization | Fletcher & Reeves (1964), `fletcher_reeves1964`; Polak & Ribiere (1969), `polak_ribiere1969` | [src/optim/optim.ts](../../src/optim/optim.ts) |
| L-BFGS-B bound-constrained optimization | Byrd et al. (1995), `byrd_lu_nocedal_zhu1995`; Zhu et al. (1997), `zhu_byrd_lu_nocedal1997` | [src/optim/lbfgsb.ts](../../src/optim/lbfgsb.ts) |
| SANN simulated annealing | Bélisle (1992), `belisle1992` | [src/optim/optim.ts](../../src/optim/optim.ts) |
| Newton-type nonlinear minimization | Dennis & Schnabel (1983), `dennis_schnabel1983_book`; Schnabel et al. (1985), `schnabel_koonatz_weiss1985` | [src/optim/nlm.ts](../../src/optim/nlm.ts) |
| PORT trust-region reference semantics for nlminb | Gay (1983), `gay1983`; actual rStats.js engine is L-BFGS-B, not PORT | [src/optim/nlminb.ts](../../src/optim/nlminb.ts) |
| Adaptive Gauss–Kronrod integration | QUADPACK (1983), `quadpack1983_book` | [src/integrate/quadpack.ts](../../src/integrate/quadpack.ts) |
| Brent minimization and root finding | Brent (1973), `brent1973_book` | [src/numerics/integrate.ts](../../src/numerics/integrate.ts), [src/optim/localmin.ts](../../src/optim/localmin.ts) |
| Richardson-extrapolated numerical derivatives | Richardson (1911), `richardson1911`; Bates & Watts (1988), `bates_watts1988_book` | [src/numerics/deriv.ts](../../src/numerics/deriv.ts) |
| ODE Euler / Heun / Runge–Kutta integration | Butcher (2008), `butcher2008_book`; Hairer, Nørsett & Wanner (1993), `hairer_noersett_wanner1993_book` | [src/numerics/ode.ts](../../src/numerics/ode.ts) |
| Polynomial roots by companion-matrix eigenvalues | Golub & Van Loan (2013), `golub_van_loan2013_book`; Jenkins & Traub (1970), `jenkins_traub1970` (R reference algorithm, not the rStats.js implementation) | [src/numerics/polyroot.ts](../../src/numerics/polyroot.ts) |
| Monotone cubic interpolation | Hyman (1983), `hyman1983`; Fritsch & Carlson (1980), `fritsch_carlson1980` | [src/numerics/interp.ts](../../src/numerics/interp.ts) |
| Barycentric Lagrange interpolation | Berrut & Trefethen (2004), `berrut_trefethen2004` | [src/numerics/interp.ts](../../src/numerics/interp.ts) |

| Continuous univariate distribution definitions and parameterizations | Johnson, Kotz & Balakrishnan (1994), `johnson_kotz_balakrishnan1994_v1`; Johnson, Kotz & Balakrishnan (1995), `johnson_kotz_balakrishnan1995_v2` | [src/distributions](../../src/distributions) |
| Discrete univariate distributions | Johnson, Kotz & Kemp (1992), `johnson_kotz_kemp1992_discrete` | [src/distributions](../../src/distributions) |
| Kumaraswamy double-bounded distribution | Kumaraswamy (1980), `kumaraswamy1980` | [src/distributions/kumaraswamy.ts](../../src/distributions/kumaraswamy.ts) |
| Bivariate normal probabilities | Drezner & Wesolowsky (1990), `drezner_wesolowsky1990`; Genz (2004), `genz2004` | [src/distributions/bvnorm.ts](../../src/distributions/bvnorm.ts) |
| Multivariate normal and t probabilities / quantiles | Genz & Bretz (2009), `genz_bretz2009_book`; Genz (2004), `genz2004` | [src/distributions/mvt.ts](../../src/distributions/mvt.ts) |
| Studentized-range distribution | Copenhaver & Holland (1988), `copenhaver_holland1988`; Tukey (1953), `tukey1953` | [src/distributions/tukey.ts](../../src/distributions/tukey.ts) |
| Exact two-sample Smirnov distribution | Schröer & Trenkler (1995), `schroer_trenkler1995` | [src/distributions/smirnov.ts](../../src/distributions/smirnov.ts) |
| Exact Mann–Whitney / Wilcoxon rank-sum distribution | Mann & Whitney (1947), `mann1947`; Harding (1984), `harding1984` | [src/distributions/wilcox.ts](../../src/distributions/wilcox.ts) |
| Exact Wilcoxon signed-rank distribution | Wilcoxon (1945), `wilcoxon1945`; Pratt (1959), `pratt1959` | [src/distributions/signrank.ts](../../src/distributions/signrank.ts) |
| Birthday coincidence probabilities | Feller (1968), `feller1968_book`; Diaconis & Mosteller (1989), `diaconis_mosteller1989` | [src/distributions/birthday.ts](../../src/distributions/birthday.ts) |
| Wishart random matrix generation (Bartlett decomposition) | Wishart (1928), `wishart1928`; Mardia, Kent & Bibby (1979), `mardia_kent_bibby1979_book`; Muirhead (1982), `muirhead1982_book` | [src/random/wishart.ts](../../src/random/wishart.ts) |
| Pearson, Spearman and Kendall correlation methods | Pearson (1895), `pearson1895`; Spearman (1904), `spearman1904`; Kendall (1938), `kendall1938` | [src/descriptive/cov.ts](../../src/descriptive/cov.ts) |
| Blom normal plotting positions | Blom (1958), `blom1958_book` | [src/descriptive/qq.ts](../../src/descriptive/qq.ts) |
| Tukey median polish and resistant line | Tukey (1977), `tukey1977_book`; Velleman & Hoaglin (1981), `velleman_hoaglin1981_book` | [src/models/tukeyEda.ts](../../src/models/tukeyEda.ts) |
| Hotelling T-squared multivariate quality-control chart | Hotelling (1947), `hotelling1947` | [src/descriptive/qccTools.ts](../../src/descriptive/qccTools.ts) |
| Process capability indices and confidence limits | Chou, Owen & Borrego (1990), `chou_owen_borrego1990`; Bissell (1990), `bissell1990`; Boyles (1991), `boyles1991` | [src/descriptive/qccTools.ts](../../src/descriptive/qccTools.ts) |
| Nelson tests for special causes on Shewhart charts | Nelson (1984), `nelson1984` | [src/descriptive/qcc.ts](../../src/descriptive/qcc.ts) |
| ROC AUC and partial AUC | Hanley & McNeil (1982), `hanley_mcneil1982`; McClish (1989), `mcclish1989` | [src/htest/roc.ts](../../src/htest/roc.ts) |
| Bland–Altman limits of agreement and exact confidence intervals | Bland & Altman (1986), `bland1986`; Carkeet (2015), `carkeet2015` | [src/htest/blandAltman.ts](../../src/htest/blandAltman.ts) |
| Stuart–Maxwell marginal homogeneity and Goodman–Kruskal gamma | Stuart (1955), `stuart1955`; Maxwell (1970), `maxwell1970`; Goodman & Kruskal (1954), `goodman1954`; Agresti (2010), `agresti_ordinal2010_book` | [src/htest/tableTests.ts](../../src/htest/tableTests.ts) |
| Linear-by-linear association for ordinal tables | Mantel (1963), `mantel1963`; Agresti (2013), `agresti2012` | [src/htest/tableTests.ts](../../src/htest/tableTests.ts) |
| F test for the ratio of two independent variances | Fisher (1924), `fisher1924_fdistribution` | [src/htest/varTest.ts](../../src/htest/varTest.ts) |
| Welch one-way test for several means | Welch (1951), `welch1951` | [src/htest/onewayTest.ts](../../src/htest/onewayTest.ts) |
| Time-dependent ROC curves for censored survival data | Heagerty, Lumley & Pepe (2000), `heagerty2000`; Blanche et al. (2013), `blanche2013` | [src/htest/timeROC.ts](../../src/htest/timeROC.ts) |
| Correlated ROC AUC variance, comparison and power | DeLong et al. (1988), `delong1988`; Obuchowski (1997), `obuchowski1997`; Obuchowski, Lieber & Wians (2004), `obuchowski_lieber_wians2004`; Sun & Xu (2014), `sun_xu2014` | [src/htest/rocVar.ts](../../src/htest/rocVar.ts), [src/htest/rocTest.ts](../../src/htest/rocTest.ts) |
| Bland–Altman agreement with repeated observations | Bland & Altman (1999), `bland1999`; Bland & Altman (2007), `bland_altman2007` | [src/htest/blandAltmanMore.ts](../../src/htest/blandAltmanMore.ts) |
| Method-comparison regression (Deming, Passing–Bablok and proportional-error models) | Deming (1943), `deming1943`; Passing & Bablok (1983), `passing1983`; Linnet (1990, 1993), `linnet1990`, `linnet1993`; Efron & Tibshirani (1993), `efron_tibshirani1993_book`; Strike (1991), `strike1991_book` | [src/htest/mcreg.ts](../../src/htest/mcreg.ts) |
| Cohen conventional effect sizes and noncentral-distribution power calculations | Cohen (1988), `cohen1988` | [src/htest/pwr.ts](../../src/htest/pwr.ts) |
| Cohen's d and Hedges' g standardized mean differences | Cohen (1988), `cohen1988`; Hedges (1981), `hedges1981`; Hedges, Tipton & Johnson (2010), `hedges_tipton_johnson2010`; Lakens (2013), `lakens2013` | [src/htest/effectSize.ts](../../src/htest/effectSize.ts) |
| Generalized eta-squared and omega-squared for ANOVA designs | Olejnik & Algina (2003), `olejnik_algina2003`; Lakens (2013), `lakens2013` | [src/htest/effectSize.ts](../../src/htest/effectSize.ts) |
| Group-sequential efficacy/futility boundaries and binomial/survival designs | Wang & Tsiatis (1987), `wang_tsiatis1987`; Pampallona & Tsiatis (1994), `pampallona_tsiatis1994`; Armitage, McPherson & Rowe (1969), `armitage_mcpherson_rowe1969`; Jennison & Turnbull (2000), `jennison_turnbull2000_book`; Casagrande & Pike (1978), `casagrande_pike1978`; Fleiss, Tytun & Ury (1980), `fleiss_tytun_ury1980`; Schoenfeld (1983), `schoenfeld1983` | [src/htest/gsdesign.ts](../../src/htest/gsdesign.ts) |
| Two-sample clinical-trial sample sizes for means, proportions, survival and Cox models | Chow, Shao & Wang (2003), `chow_shao_wang2003_book`; Freedman (1982), `freedman1982`; Schoenfeld (1983), `schoenfeld1983` | [src/htest/trialSize.ts](../../src/htest/trialSize.ts) |
| Logrank/Cox survival-trial power, sample size and event count | Freedman (1982), `freedman1982`; Rosner (2006), `rosner2006_book`; Schoenfeld (1983), `schoenfeld1983`; Latouche, Porcher & Chevret (2004), `latouche2004` | [src/htest/sampleSize.ts](../../src/htest/sampleSize.ts) |
| Two-stage Phase II minimax and optimal designs | Simon (1989), `simon1989` | [src/htest/sampleSize.ts](../../src/htest/sampleSize.ts) |
| Linear and generalized-linear-model influence diagnostics | Belsley, Kuh & Welsch (1980), `belsley_kuh_welsch1980_book`; Cook & Weisberg (1982), `cook_weisberg1982_book`; Williams (1987), `williams1987`; Pregibon (1981), `pregibon1981` | [src/models/influenceMeasures.ts](../../src/models/influenceMeasures.ts), [src/models/lmInfluence.ts](../../src/models/lmInfluence.ts), [src/models/glm.ts](../../src/models/glm.ts) |
| AIC-based stepwise model selection | Akaike (1974), `akaike1974`; Burnham & Anderson (2002), `burnham_anderson2002_book` | [src/models/step.ts](../../src/models/step.ts) |
| Frequentist network meta-analysis, inconsistency decomposition and treatment ranking | Rücker (2012), `ruecker2012`; White, Barrett, Jackson & Higgins (2012), `white_barrett_jackson_higgins2012`; Rücker & Schwarzer (2015), `ruecker_schwarzer2015`; Rücker, Petropoulou & Schwarzer (2020), `ruecker_petropoulou_schwarzer2020`; Jackson (2013), `jackson2013` | [src/meta/netmeta.ts](../../src/meta/netmeta.ts) |
| Random/mixed-effects meta-analysis, prediction intervals and small-study-effect tests | Viechtbauer (2010), `viechtbauer2010`; Hartung & Knapp (2001), `hartung_knapp2001`; Sidik & Jonkman (2005), `sidik_jonkman2005`; Egger et al. (1997), `egger1997`; Harbord, Egger & Sterne (2006), `harbord2006`; Peters et al. (2006), `peters2006` | [src/models/metaAnalysis.ts](../../src/models/metaAnalysis.ts) |
| Heteroskedasticity-consistent and cluster-robust covariance matrices | White (1980), `white1980`; MacKinnon & White (1985), `mackinnon_white1985`; Zeileis (2004), `zeileis2004`; Cameron & Miller (2015), `cameron_miller2015` | [src/models/sandwich.ts](../../src/models/sandwich.ts) |
| Polychoric and polyserial correlations | Olsson (1979), `olsson1979`; Drasgow (1986), `drasgow1986`; Cox (1974), `cox1974_polyserial` | [src/htest/polycor.ts](../../src/htest/polycor.ts) |
| Two one-sided tests and bootstrap equivalence tests | Schuirmann (1987), `schuirmann1987`; Efron & Tibshirani (1993), `efron_tibshirani1993_book` | [src/htest/tostExtra.ts](../../src/htest/tostExtra.ts) |
| Pairwise rank comparisons and multiplicity adjustment | Dunn (1964), `dunn1964`; Conover (1999), `conover1999_book`; Holm (1979), `holm1979` | [src/htest/pairwise.ts](../../src/htest/pairwise.ts) |
| Brunner–Munzel relative-effect test | Brunner & Munzel (2000), `brunner2000` | [src/htest/brunnerMunzelTest.ts](../../src/htest/brunnerMunzelTest.ts) |
| Cohen/Fleiss kappa, ICC, and internal-consistency reliability | Cohen (1960, 1968), `cohen1960`, `cohen1968`; Fleiss (1971), `fleiss1971`; Conger (1980), `conger1980`; Shrout & Fleiss (1979), `shrout_fleiss1979`; McGraw & Wong (1996), `mcgraw_wong1996`; Cronbach (1951), `cronbach1951`; Guttman (1945), `guttman1945` | [src/htest/agreement.ts](../../src/htest/agreement.ts), [src/htest/iccPsych.ts](../../src/htest/iccPsych.ts) |
| Kendall coefficient of concordance W | Kendall & Babington Smith (1939), `kendall_babington_smith1939` | [src/htest/scheffe.ts](../../src/htest/scheffe.ts) |
| Mauchly test of sphericity | Mauchly (1940), `mauchly1940` | [src/models/mauchly.ts](../../src/models/mauchly.ts) |
| McNemar paired-proportion sample size | Connor (1987), `connor1987` | [src/htest/trialSize.ts](../../src/htest/trialSize.ts) |
| Sample quantiles (types 1–9) | Hyndman & Fan (1996), `hyndman_fan1996` | [src/descriptive/quantile.ts](../../src/descriptive/quantile.ts) |
| Sample skewness and kurtosis estimators | Joanes & Gill (1998), `joanes_gill1998` | [src/descriptive/moments.ts](../../src/descriptive/moments.ts) |
| Histogram class-count and bin-width rules | Sturges (1926), `sturges1926`; Scott (1979), `scott1979`; Freedman & Diaconis (1981), `freedman_diaconis1981` | [src/descriptive/hist.ts](../../src/descriptive/hist.ts) |
| Robust locally weighted regression (LOWESS) | Cleveland (1979), `cleveland1979`; Cleveland (1981), `cleveland1981` | [src/descriptive/lowess.ts](../../src/descriptive/lowess.ts) |
| Kernel density estimation and normal-reference bandwidths | Silverman (1986), `silverman1986_book`; Wand & Jones (1995), `wand_jones1995_book` | [src/descriptive/density.ts](../../src/descriptive/density.ts) |
| Propensity-score matching without replacement | Sekhon (2011), `sekhon2011` | [src/causal/match.ts](../../src/causal/match.ts) |
| Covariate balance and standardised mean differences | Austin (2009), `austin2009`; Yang & Dalton (2012), `yang_dalton2012` | [src/causal/balance.ts](../../src/causal/balance.ts) |
| Simple slopes and Johnson–Neyman intervals | Bauer & Curran (2005), `bauer_curran2005` | [src/causal/moderation.ts](../../src/causal/moderation.ts) |
| Sobel delta-method test of indirect effect | Sobel (1982), `sobel1982` | [src/causal/mediationProcedures.ts](../../src/causal/mediationProcedures.ts) |
| Monte Carlo confidence intervals for indirect effects | MacKinnon, Lockwood & Williams (2004), `mackinnon_lockwood_williams2004` | [src/causal/mediationProcedures.ts](../../src/causal/mediationProcedures.ts) |
| Index of moderated mediation | Hayes (2015), `hayes2015` | [src/causal/mediationProcedures.ts](../../src/causal/mediationProcedures.ts) |
| Spectral smoothing windows and kernel filtering | Bloomfield (1976), `bloomfield1976_book`; Brockwell & Davis (1991), `brockwell_davis1991_book` | [src/timeseries/kernel.ts](../../src/timeseries/kernel.ts) |
| PRESS cross-validation and information criteria | Allen (1974), `allen1974`; Akaike (1974), `akaike1974`; Hurvich & Tsai (1989), `hurvich_tsai1989`; Schwarz (1978), `schwarz1978` | [src/timeseries/forecastUtils.ts](../../src/timeseries/forecastUtils.ts) |
| AR / ARIMA prediction and forecast-error variance | Brockwell & Davis (1991), `brockwell_davis1991_book`; Gardner et al. (1980), `gardner_harvey_phillips1980`; Jones (1980), `jones1980_arma`; Durbin & Koopman (2001), `durbin_koopman2001_book` | [src/timeseries/statsTs.ts](../../src/timeseries/statsTs.ts), [src/timeseries/arima.ts](../../src/timeseries/arima.ts) |
| Structural time-series models and Kalman smoothing | Harvey (1989), `harvey1989_book`; Durbin & Koopman (2001), `durbin_koopman2001_book` | [src/timeseries/structTS.ts](../../src/timeseries/structTS.ts) |
| Multiple-seasonal interpolation and robust outlier cleaning | Bandara, Hyndman & Bergmeir (2021), `bandara_hyndman_bergmeir2021`; Cleveland et al. (1990), `cleveland1990_stl`; Friedman (1984), `friedman1984_report`; Tukey (1977), `tukey1977_book`; Hyndman & Khandakar (2008), `hyndman_khandakar2008` (software lineage) | [src/timeseries/forecastUtils.ts](../../src/timeseries/forecastUtils.ts) |
| Cox frailty integrated partial likelihood and conditional predictions | Ripatti & Palmgren (2000), `ripatti_palmgren2000`; Therneau, Grambsch & Pankratz (2003), `therneau_gramsch_pankratz2003`; Therneau & Grambsch (2000), `therneau2000_book` | [src/models/coxme.ts](../../src/models/coxme.ts) |
| Generalized linear mixed-model ANOVA and nested-fit comparisons | Bates et al. (2015), `bates2015` | [src/models/glmerAnova.ts](../../src/models/glmerAnova.ts), [src/models/glmer.ts](../../src/models/glmer.ts) |
| Distribution moments and quantiles across continuous/discrete families | Johnson, Kotz & Balakrishnan (1994, 1995), `johnson_kotz_balakrishnan1994_v1`, `johnson_kotz_balakrishnan1995_v2`; Johnson, Kotz & Kemp (1992), `johnson_kotz_kemp1992_discrete`; QUADPACK (1983), `quadpack1983_book` | [src/distributions/summary.ts](../../src/distributions/summary.ts) |
| Naive Bayes conditional-independence classification and prediction | Domingos & Pazzani (1997), `domingos_pazzani1997`; Zhang (2004), `zhang2004_naive_bayes` | [src/multivariate/naiveBayes.ts](../../src/multivariate/naiveBayes.ts) |
| Weighted covariance estimator and unbiased/ML scaling semantics | R Core Team, `r_covwt_manual` (official `stats::cov.wt` manual) | [src/multivariate/princomp.ts](../../src/multivariate/princomp.ts) |
| Bradley–Terry paired-comparison model and PQL random effects | Bradley & Terry (1952), `bradley_terry1952`; Turner & Firth (2012), `turner_firth2012`; Breslow & Clayton (1993), `breslow_clayton1993` | [src/models/bradleyterry.ts](../../src/models/bradleyterry.ts) |
| Quasi-variances and maximum contrast approximation error | Firth (2003), `firth2003`; Firth & De Menezes (2004), `firth_menezes2004` | [src/models/bradleyterry.ts](../../src/models/bradleyterry.ts) |
| Hierarchical log-linear models and iterative proportional fitting | Haberman (1972), `haberman1972`; Deming & Stephan (1940), `deming_stephan1940`; Bishop, Fienberg & Holland (1975), `bishop_fienberg_holland1975`; Haberman (1973), `haberman1973` | [src/models/loglin.ts](../../src/models/loglin.ts) |
| Negative-binomial regression, dispersion estimation and nested-model tests | Cameron & Trivedi (1986), `cameron_trivedi1986`; Lawless (1987), `lawless1987`; Venables & Ripley (2002), `venables_ripley2002_book` | [src/models/glmNb.ts](../../src/models/glmNb.ts) |
| Generic maximum-likelihood estimation and profile-likelihood intervals | Pawitan (2001), `pawitan2001_book`; Venzon & Moolgavkar (1988), `venzon_moolgavkar1988` | [src/models/mle.ts](../../src/models/mle.ts) |
| AIC / BIC model-selection criteria | Akaike (1974), `akaike1974`; Schwarz (1978), `schwarz1978` | [src/models/mle.ts](../../src/models/mle.ts) |
| Baseline-category multinomial logistic regression and inference | Agresti (2012), `agresti2012`; Venables & Ripley (2002), `venables_ripley2002_book` (nnet software lineage) | [src/models/multinom.ts](../../src/models/multinom.ts) |
| Multinomial pseudo-R² definitions and ridge coefficient decay | McFadden (1974), `mcfadden1974`; Cox & Snell (1989), `cox_snell1989_book`; Nagelkerke (1991), `nagelkerke1991`; Hoerl & Kennard (1970), `hoerl_kennard1970` | [src/models/multinom.ts](../../src/models/multinom.ts) |
| Huber, Hampel and Tukey robust psi functions; MM regression | Huber (1964), `huber1964`; Hampel (1974), `hampel1974`; Beaton & Tukey (1974), `beaton_tukey1974`; Yohai (1987), `yohai1987`; Huber (1981), `huber1981_book`; Hampel et al. (1986), `hampel1986_book` | [src/models/rlm.ts](../../src/models/rlm.ts) |
| Quantile regression estimation, bandwidth, rank and joint inference | Koenker & Bassett (1978), `koenker_bassett1978`; Portnoy & Koenker (1997), `portnoy_koenker1997`; Hall & Sheather (1988), `hall_sheather1988`; Koenker & Machado (1999), `koenker_machado1999`; Gutenbrunner et al. (1993), `gutenbrunner1993`; Koenker (2005), `koenker2005_book` | [src/models/rq.ts](../../src/models/rq.ts) |
| Baujat influence plot for meta-analysis | Baujat et al. (2002), `baujat2002` | [src/meta/metaextra.ts](../../src/meta/metaextra.ts) |
| Profile-likelihood confidence-interval endpoint algorithm | Venzon & Moolgavkar (1988), `venzon_moolgavkar1988` | [src/models/glmConfint.ts](../../src/models/glmConfint.ts) |
| Wilson / Jeffreys binomial intervals and diagnostic likelihood-ratio intervals | Brown, Cai & DasGupta (2001), `brown_cai_dasgupta2001`; Simel et al. (1991), `simel_samsa_matchar1991`; Woolf (1955), `woolf1955` | [src/htest/diagnosticTests.ts](../../src/htest/diagnosticTests.ts) |
| ROC threshold criteria (Youden and closest-to-top-left) | Youden (1950), `youden1950`; Perkins & Schisterman (2006), `perkins_schisterman2006`; Zweig & Campbell (1993), `zweig_campbell1993` | [src/htest/roc.ts](../../src/htest/roc.ts) |
| Maximum-likelihood factor analysis and score/rotation branches | Lawley (1940), `lawley1940`; Bartlett (1937), `bartlett_mental_factors1937`; Thomson (1938), `thomson1938`; Kaiser (1958), `kaiser1958`; Hendrickson & White (1964), `hendrickson_white1964` | [src/descriptive/factanal.ts](../../src/descriptive/factanal.ts) |
| Two one-sided equivalence tests and standardised-effect intervals | Schuirmann (1987), `schuirmann1987`; Lakens (2017), `lakens2017`; Hedges (1981), `hedges1981`; Steiger & Fouladi (1997), `steiger_fouladi1997`; Bonett (2008), `bonett2008`; Goulet-Pelletier & Cousineau (2018), `goulet_pelletier_cousineau2018` | [src/htest/tTOST.ts](../../src/htest/tTOST.ts) |
| Truncation of inverse-probability weights | Cole & Hernán (2008), `cole_hernan2008` | [src/causal/weightit.ts](../../src/causal/weightit.ts) |
| Kish effective sample size for weights | Kish (1965), `kish1965_book` | [src/causal/weightit.ts](../../src/causal/weightit.ts) |
| Tukey five-number summary and boxplot hinges / fences | Tukey (1977), `tukey1977_book` | [src/descriptive/quantile.ts](../../src/descriptive/quantile.ts), [src/descriptive/boxplotStats.ts](../../src/descriptive/boxplotStats.ts) |
| Shewhart control charts | Shewhart (1931), `shewhart1931_book` | [src/descriptive/qcc.ts](../../src/descriptive/qcc.ts) |
| Tabular cumulative-sum control chart (CUSUM) | Page (1954), `page1954_cusum` | [src/descriptive/qcc.ts](../../src/descriptive/qcc.ts) |
| Exponentially weighted moving-average control chart (EWMA) | Roberts (1959), `roberts1959` | [src/descriptive/qcc.ts](../../src/descriptive/qcc.ts) |

## Additional algorithm citations already visible in source comments

The source comments also name the original Fisher/Jenks class-interval work, optimal one-dimensional clustering, smoothing/forecasting references, numerical optimization and integration algorithms, Kenward–Roger inference, and Cox frailty estimation. Their records and source links are listed above. The API crosswalk records the exact function and method-option scope where it has been confirmed. Hommel (1988) was added because the public `pAdjust` API exposes the `hommel` method even though the brief source comment does not list it by name.

## Scope note

This is a curated extraction of explicit citations found in the inspected source files, not a complete survey of all numerical algorithms in the package. The function-level crosswalk in `api-reference-map.json` is the broader status inventory; methods without a confirmed source remain pending there. The source mapping is now substantially broader, but other methods still rely on general textbooks, R documentation, standard statistical theory, or dedicated oracle behavior specifications; the package-wide gap list remains in `api-coverage-audit.md`.
