// The corrections applied by import.mjs: the record of what differs from origin/docs/statistical-references.

export const DUPLICATES = [
  // [kept, dropped]
  ["anderson_darling1954", "anderson1954"],
  ["begg_mazumdar1994", "begg1994"],
  ["chow_wang_shao2003_book", "chow_shao_wang2003_book"], // the title page's author order
  ["egger1997", "egger_smith_schneider_minder1997"],
  ["fine_gray1999", "fine1999"],
  ["kendall_babington_smith1939", "kendall1939"],
  ["liang_zeger1986", "liang1986"],
  ["newcombe1998", "newcombe1998_independent_proportions"],
  ["rucker2012", "ruecker2012"],
  ["therneau2000_book", "therneau_grambsch2000_book"],
];

const article = (authors, year, title, journal, volume, issue, pages, doi, more = {}) => ({
  type: "article", authors, year, title, journal, volume, issue, pages, doi, links: [], ...more,
});

const boost = "https://www.boost.org/doc/libs/latest/libs/math/doc/html/math_toolkit/";

export const REPLACED = [
  // [old id, new id, record] (a record without a note keeps the old one)
  // the source record gave as von Mises (1928) a DOI that Crossref resolves to Fisher and Tippett (1928), and a title
  // found nowhere: it is replaced by Cramér's paper of 1928 (the second part, on the statistical applications)
  ["cramer_von_mises1928", "cramer1928", article(["Cramér H"], 1928, "On the composition of elementary errors: Second paper: Statistical applications",
    "Scandinavian Actuarial Journal", 1928, 1, "141-180", "10.1080/03461238.1928.10416872")],
  ["boost_math_bessel_0a0fb4e", "boost_math_bessel_doc", {
    type: "webpage", authors: ["Boost.Math contributors"], year: null,
    title: "Boost.Math: Bessel functions of the first and second kinds, and modified Bessel functions", publisher: "Boost C++ Libraries",
    links: [
      { label: "Bessel J and Y", url: boost + "bessel/bessel_first.html" },
      { label: "Modified Bessel I and K", url: boost + "bessel/mbessel.html" },
    ],
  }],
  ["boost_math_noncentral2026", "boost_math_noncentral_doc", {
    type: "webpage", authors: ["Boost.Math contributors"], year: null,
    title: "Boost.Math: noncentral t and noncentral chi-squared distributions", publisher: "Boost C++ Libraries",
    links: [
      { label: "Noncentral t", url: boost + "dist_ref/dists/nc_t_dist.html" },
      { label: "Noncentral chi-squared", url: boost + "dist_ref/dists/nc_chi_squared_dist.html" },
    ],
  }],
  ["hyndman_koehler_snyder_grose2005", "hyndman_koehler_ord_snyder2005", article(
    ["Hyndman RJ", "Koehler AB", "Ord JK", "Snyder RD"], 2005,
    "Prediction Intervals for Exponential Smoothing Using Two New Classes of State Space Models", "Journal of Forecasting", 24, 1, "17-37", "10.1002/for.938")],
];

export const ADDED = {
  kramer1956: article(["Kramer CY"], 1956, "Extension of Multiple Range Tests to Group Means with Unequal Numbers of Replications", "Biometrics", 12, 3, "307-310", "10.2307/3001469"),
  newcombe1998_single_proportion: article(["Newcombe RG"], 1998, "Two-sided confidence intervals for the single proportion: comparison of seven methods", "Statistics in Medicine", 17, 8, "857-872",
    "10.1002/(SICI)1097-0258(19980430)17:8<857::AID-SIM777>3.0.CO;2-E", { pmid: "9595616" }),
  koopman1984: article(["Koopman PAR"], 1984, "Confidence Intervals for the Ratio of Two Binomial Proportions", "Biometrics", 40, 2, "513-517", "10.2307/2531405"),
  higgins_jackson2012: article(["Higgins JPT", "Jackson D", "Barrett JK", "Lu G", "Ades AE", "White IR"], 2012,
    "Consistency and inconsistency in network meta-analysis: concepts and models for multi-arm studies", "Research Synthesis Methods", 3, 2, "98-110", "10.1002/jrsm.1044"),
  dias2010: article(["Dias S", "Welton NJ", "Caldwell DM", "Ades AE"], 2010, "Checking consistency in mixed treatment comparison meta-analysis", "Statistics in Medicine", 29, "7-8", "932-944", "10.1002/sim.3767"),
  harrell1982: article(["Harrell FE", "Califf RM", "Pryor DB", "Lee KL", "Rosati RA"], 1982, "Evaluating the Yield of Medical Tests", "JAMA", 247, 18, "2543-2546", "10.1001/jama.1982.03320430047030"),
  therneau_atkinson_concordance: {
    type: "webpage", authors: ["Therneau TM", "Atkinson E"], year: null, title: "Concordance", publisher: "survival package vignette, CRAN",
    links: [{ label: "Vignette", url: "https://cran.r-project.org/web/packages/survival/vignettes/concordance.pdf" }],
  },
  lau1992: article(["Lau J", "Antman EM", "Jimenez-Silva J", "Kupelnick B", "Mosteller F", "Chalmers TC"], 1992,
    "Cumulative Meta-Analysis of Therapeutic Trials for Myocardial Infarction", "New England Journal of Medicine", 327, 4, "248-254", "10.1056/NEJM199207233270406"),
  wichmann_hill1982: article(["Wichmann BA", "Hill ID"], 1982, "Algorithm AS 183: An Efficient and Portable Pseudo-Random Number Generator", "Applied Statistics", 31, 2, "188-190", "10.2307/2347988"),
  box_muller1958: article(["Box GEP", "Muller ME"], 1958, "A Note on the Generation of Random Normal Deviates", "The Annals of Mathematical Statistics", 29, 2, "610-611", "10.1214/aoms/1177706645"),
  kinderman_ramage1976: article(["Kinderman AJ", "Ramage JG"], 1976, "Computer Generation of Normal Random Variables", "Journal of the American Statistical Association", 71, 356, "893-896", "10.1080/01621459.1976.10480965"),
  knuth_taocp2_book: {
    type: "book", authors: ["Knuth DE"], year: 1997, title: "The Art of Computer Programming, Volume 2: Seminumerical Algorithms", publisher: "Addison-Wesley",
    edition: 3, isbn: "0-201-89684-2", links: [{ label: "Author's page", url: "https://www-cs-faculty.stanford.edu/~knuth/taocp.html" }],
  },
};

export const PATCHES = {
  // found by crossref.mjs
  quade1979: { doi: "10.1080/01621459.1979.10481670" },
  yar_chatfield1990: { doi: "10.1016/0169-2070(90)90103-I", links: [], issue: 1 },
  dieter_ahrens1974: { authors: ["Ahrens JH", "Dieter U"] },
  hojsgaard2006: { authors: ["Halekoh U", "Højsgaard S", "Yan J"] },
  agresti2002: { isbn: "978-0-471-36093-3" },
  agresti2012: { isbn: "978-0-470-46363-5" },
  ahrens_dieter1982_poisson: { doi: "10.1145/355993.355997" },
  austin2015: { doi: "10.1002/sim.6607" },
  bates_chambers1992: { pages: "421-454" },
  bell_mccaffrey2002_report: { type: "article", journal: "Survey Methodology", series: undefined, publisher: "Statistics Canada" },
  box_cox1964: { pages: "211-243" },
  breslow1974: { issue: 1, doi: "10.2307/2529620" },
  casagrande_pike1978: { authors: ["Casagrande JT", "Pike MC", "Smith PG"], doi: "10.2307/2530613", links: [] },
  chatfield_yar1991: { doi: "10.1016/0169-2070(91)90030-Y", links: [] },
  cheng1978: { doi: "10.1145/359460.359482" },
  cochrane_handbook_v6: { year: 2019 },
  cox1972: { doi: "10.1111/j.2517-6161.1972.tb00899.x" },
  delong1988: { doi: "10.2307/2531595" },
  fagerland2017_book: { isbn: "9781466588172" },
  golub_reinsch1970: { doi: "10.1007/BF02163027", issue: 5, links: [] },
  had_software: { year: null },
  holm1979: { issue: 2 },
  holt1957_report: { title: "Forecasting Seasonals and Trends by Exponentially Weighted Moving Averages" },
  jis_z9021_1998: { authors: ["Japanese Standards Association"] },
  juran1951_book: { editorsAsAuthors: true },
  kachitvichyanukul_schmeiser1985: { issue: 2, doi: "10.1080/00949658508810839" },
  kendall_babington_smith1939: { authors: ["Kendall MG", "Babington Smith B"] },
  le2008: { title: "FactoMineR: An R Package for Multivariate Analysis" },
  levene1960: { editors: ["Olkin I", "Ghurye SG", "Hoeffding W", "Madow WG", "Mann HB"] },
  mahalanobis1936: { issue: 1 },
  montgomery2019_book: { isbn: "9781119399308" },
  passing1983: { doi: "10.1515/cclm.1983.21.11.709" },
  pearson1895: { title: "Note on Regression and Inheritance in the Case of Two Parents" },
  rothman_greenland_lash2008_book: { editorsAsAuthors: true },
  sato_greenland_robins1989: { doi: undefined, links: [] },
  sobel1982: { editors: ["Leinhardt S"] },
  terpstra1952: { issue: 3 },
  uno2014: {
    authors: ["Uno H", "Claggett B", "Tian L", "Inoue E", "Gallo P", "Miyata T", "Schrag D", "Takeuchi M", "Uyama Y", "Zhao L", "Skali H", "Solomon SD", "Jacobus S", "Hughes M", "Packer M", "Wei LJ"],
  },
  wand_jones1995_book: { issue: undefined, volume: 60 },
  yang_dalton2012: { issue: undefined, series: "Paper 335-2012" },
  zhang2018_book: { editorsAsAuthors: true },
  zou2004: { doi: "10.1093/aje/kwh090" },
};

export const ADDED_LINKS = [
  ["bandara_hyndman_bergmeir2021", "Journal version (2025)", "https://doi.org/10.1504/IJOR.2025.143957"],
  ["r_stats_manual_2026", "simulate", "https://stat.ethz.ch/R-manual/R-devel/library/stats/html/simulate.html"],
  ["venables_ripley2002_book", "DOI", "https://doi.org/10.1007/978-0-387-21706-2"],
];

// the book's software directory holds GPL package sources; the publisher's DOI stands for the book
export const DROPPED_LINKS = [
  // answered 404 (or the host does not exist) when the links were tried on 2026-12-23
  "https://nvlpubs.nist.gov/nistpubs/Legacy/hb/ams55.pdf",
  "https://www.routledge.com/Sample-Size-Calculations-in-Clinical-Research/Chow-Shao-Wang/p/book/9780824748234",
  "https://books.google.com/books?id=Zg9HAAAAMAAJ",
  "https://www.cambridge.org/core/journals/psychometrika/article/maximum-likelihood-estimation-of-the-polychoric-correlation-coefficient/6B7F0D9F3A3B2E0A",
  "https://www.calgo.org/",
  "https://www.stats.ox.ac.uk/pub/MASS4/"];

export const ENGLISH = {
  "線形モデル・分散分析における完全／部分エイリアシングの関数仕様。": "specification of complete and partial aliasing in linear models and ANOVA",
  "実験計画における完全・部分エイリアシングと推定可能性。": "complete and partial aliasing and estimability in designed experiments",
  "対比符号化された線形モデル係数を因子水準の元の符号化へ戻す関数仕様。": "specification of recovering the factor-level coding from contrast-coded linear-model coefficients",
  "R getInitial API の由来と selfStart の用語・呼び出し仕様。rStats.js は R の initial 属性評価を再現せず、nls による最小二乗フィットを返す。": "origin and calling convention of getInitial and selfStart; rStats.js returns a least-squares fit by nls and does not evaluate R's initial attribute",
  "rStats.js getInitial が nls を用いて返す非線形最小二乗パラメータ推定の理論的背景。R の initial 属性による初期値推定アルゴリズムとは区別する。": "nonlinear least-squares estimation returned by getInitial (not R's initial-value algorithm)",
  "aov フィットから因子項の effects / means 表と均衡デザインの標準誤差を構成する関数仕様。": "specification of the effects and means tables and standard errors of balanced designs from an aov fit",
  "lm / aov の項別・係数別射影と多層誤差項の関数仕様。": "specification of projections by term and by coefficient and of error strata",
  "分散分析の項別射影、直交分解、逐次平方和。": "projections by term, orthogonal decomposition and sequential sums of squares in ANOVA",
  "モデル項ごとの反復数とデザインの均衡性を要約する関数仕様。": "specification of the replications of each term and the balance of the design",
  "実験計画における項ごとの反復数と均衡性の評価。": "replications and balance of the terms of a designed experiment",
  "aov フィットの線形対比に対する標準誤差の関数仕様。": "specification of the standard errors of linear contrasts of an aov fit",
  "固定 k に対する一次元 k-means の動的計画法と、クラスタ内平方和を最小化する分割。": "dynamic programming for one-dimensional k-means with a fixed k (minimum within-cluster sum of squares)",
  "重み付き一次元 k-means の目的関数・最適性と高速化理論。rStats.js は独自の divide-and-conquer DP を実装し、論文のコードは移植していない。": "objective, optimality and speed-up of weighted one-dimensional k-means (rStats.js has its own divide-and-conquer dynamic program)",
  "Ckmeans.1d.dp 4.3.6 の重み y、Gaussian-mixture BIC、BIC 3.4.12 の版別仕様。rStats.js の method は互換性のため受け付けるが、外部パッケージの各実装経路は選択しない。": "weights y and BIC of Ckmeans.1d.dp 4.3.6 and earlier versions (method is accepted for compatibility and selects no other implementation)",
  "classInt 0.4-11 の classIntervals スタイル名・引数・区間閉包・大標本時のサンプリング・各スタイルの仕様。原著手法の代替ではない。": "style names, arguments, interval closure and large-sample sampling of classIntervals (classInt 0.4-11); not a substitute for the method papers",
  "style=pretty の丸い等間隔ブレークポイントの定義と R base pretty() の仕様。": "style=pretty: round equally spaced breakpoints, as pretty()",
  "style=fisher の群内変動を最小化する最適分割。": "style=fisher: optimal partition minimizing the within-group variation",
  "style=jenks のコロプレス地図向け最適分類。rStats.js はクラス最大値を境界にし、右閉区間を用いる。": "style=jenks: optimal classification for choropleth maps (breaks at the class maxima, intervals closed on the right)",
  "style=headtails の平均による反復分割と head share threshold。": "style=headtails: repeated splits at the mean with a head-share threshold",
  "style=bclust の bootstrap aggregation による bagged clustering。": "style=bclust: bagged clustering",
  "style=dpih の plug-in histogram bin-width selection。": "style=dpih: plug-in selection of the histogram bin width",
  "style=quantile の type=1..9 による標本分位点定義。": "style=quantile: sample quantiles of types 1 to 9",
  "style=box の四分位数と 1.5 IQR fence による箱ひげ図型の区間。": "style=box: intervals from the quartiles and the 1.5 IQR fences",
  "style=sd の平均 ± 標準偏差倍数。標本標準偏差の定義に限る。": "style=sd: the sample standard deviation used for the intervals",
  "style=kmeans で algorithm=Hartigan-Wong を選択した場合。": "style=kmeans with algorithm=Hartigan-Wong",
  "style=kmeans で algorithm=Lloyd を選択した場合。": "style=kmeans with algorithm=Lloyd",
  "style=kmeans で algorithm=MacQueen を選択した場合。": "style=kmeans with algorithm=MacQueen",
  "style=kmeans で algorithm=Forgy を選択した場合。": "style=kmeans with algorithm=Forgy",
  "style=hclust の complete、average、mcquitty、median、centroid など Lance–Williams 更新式を使う linkage。": "style=hclust: linkages by the Lance-Williams update (complete, average, mcquitty, median, centroid)",
  "style=hclust で method=ward.D / ward.D2 を選択した場合の Ward 最小平方和基準。": "style=hclust with method=ward.D or ward.D2: Ward's minimum sum of squares",
  "style=hclust で method=ward.D2 を選択した場合の Ward 基準を保持する実装と ward.D との差。": "style=hclust with method=ward.D2: the update that keeps Ward's criterion, and its difference from ward.D",
  "style=hclust で method=single を選択した場合の最小全域木との同値性。": "style=hclust with method=single: equivalence with the minimum spanning tree",
  "optim の全6手法（Nelder-Mead、BFGS、CG、L-BFGS-B、SANN、Brent）の引数・制御オプション・収束コード。": "arguments, control options and convergence codes of the six methods of optim",
  "forecast が stats::HoltWinters fit を受け取った場合の additive / non-seasonal prediction interval variance.": "forecast of a HoltWinters fit: prediction-interval variance of the additive and non-seasonal models",
  "forecast が stats::HoltWinters fit を受け取った場合の multiplicative seasonal prediction interval variance.": "forecast of a HoltWinters fit: prediction-interval variance of the multiplicative seasonal model",
  "forecast の stats::HoltWinters branch が呼ぶ predict.HoltWinters の R API 仕様。": "forecast of a HoltWinters fit: specification of predict.HoltWinters",
  ...Object.fromEntries(
    ["SSasympOff", "SSasympOrig", "SSasymp", "SSbiexp", "SSfol", "SSfpl", "SSgompertz", "SSlogis", "SSmicmen", "SSweibull"].map((m) => [
      `公式R仕様に記載された ${m} のモデル式・パラメータ化・解析勾配。モデルの歴史的原著論文を示すものではない。`,
      `model formula, parameterization and gradient of ${m} (not the model's original paper)`,
    ]),
  ),
};

export function patchMap(f) {
  const ref = (id, role, appliesTo) => ({ id, role, appliesTo });
  const SOURCE = "algorithm-or-method-source";
  const BACKGROUND = "theoretical-background";
  const LINEAGE = "software-lineage";
  const MANUAL = "manual";
  const drop = (name, id) => (f[name].refs = f[name].refs.filter((r) => r.id !== id));
  const set = (name, id, patch) => {
    const r = f[name].refs.find((x) => x.id === id);
    if (!r) throw new Error(`${name}: no ${id}`);
    Object.assign(r, patch);
  };
  const add = (name, ...refs) => f[name].refs.push(...refs);

  // the review's findings on the crosswalk (13 references)
  drop("chisqTest", "fisher1935");
  set("chisqTest", "fisher1922", { appliesTo: "degrees of freedom of the chi-square statistic for contingency tables" });
  drop("fisherTest", "fisher1922");
  for (const n of ["TukeyHSD", "tukeyTest"]) {
    set(n, "tukey1949", { appliesTo: "all pairs compared with the studentized range (equal group sizes)" });
    add(n, ref("kramer1956", SOURCE, "Tukey-Kramer form for unequal group sizes"));
  }
  set("besselI", "thompson_barnett1987_bessel", { appliesTo: "the K values of the Wronskian normalization of I (Steed continued fraction)" });
  set("besselI", "abramowitz_stegun1964_book", { role: SOURCE, appliesTo: "continued fraction 9.1.73 for the ratio of adjacent orders of I; classical identities" });
  for (const [n, what] of [["besselI", "modified Bessel I and K"], ["besselK", "modified Bessel I and K"], ["besselJ", "Bessel J and Y"], ["besselY", "Bessel J and Y"]]) {
    set(n, "boost_math_bessel_doc", { role: LINEAGE, appliesTo: `Boost.Math routines for ${what}, ported (Boost Software License 1.0)` });
  }
  for (const n of ["metaSubgroup", "metareg"]) set(n, "thompson_higgins2002", { role: BACKGROUND });
  set("metabias", "thompson_sharp1999", { appliesTo: "method=Thompson: random-effects meta-regression of the effects on their standard errors (tau-squared estimator of the input meta-analysis, REML by default), t test with k-2 df" });
  drop("binomRatioCI", "newcombe1998");
  add("binomRatioCI", ref("katz_baptista_azen_pike1978", SOURCE, "log risk-ratio interval"), ref("koopman1984", SOURCE, "score interval of the risk ratio"));
  drop("propTest", "newcombe1998");
  for (const n of ["propTest", "binomCI"]) add(n, ref("newcombe1998_single_proportion", SOURCE, "Wilson score interval with continuity correction (method 4)"));
  set("binomDiffCI", "newcombe1998", { appliesTo: 'method="score": Newcombe\'s hybrid score interval (method 10)' });
  set("binomDiffEquivalenceTest", "newcombe1998", { role: BACKGROUND, appliesTo: "confidence intervals for a difference of independent proportions" });
  drop("twoSampleProportionEquality", "newcombe1998");
  drop("twoSampleProportionEquivalence", "newcombe1998");
  set("robustRma", "tipton_pustejovsky2015", { appliesTo: "small-sample t (Satterthwaite) and HTZ tests of moderators and model fit" });
  set("survfitCoxph", "tsiatis1981", { role: BACKGROUND, appliesTo: "asymptotic distribution of the score process of the Cox model" });
  set("rmst2", "tian_zhao_wei2014", { appliesTo: "covariate-adjusted regression of the restricted mean event time" });
  set("rmst2", "uno2014", { role: BACKGROUND, appliesTo: "interpretation of between-group contrasts of restricted mean survival time" });
  set("cor", "pearson1895", { role: BACKGROUND, appliesTo: "method=pearson: early use of the coefficient of correlation" });
  set("corTest", "pearson1895", { role: BACKGROUND, appliesTo: "method=pearson: early use of the coefficient of correlation" });
  set("corTest", "spearman1904", { appliesTo: "method=spearman" });
  set("corTest", "kendall1938", { appliesTo: "method=kendall" });
  for (const n of ["metabin", "metacum", "metainf", "rmaMh"]) set(n, "rothman_greenland_lash2008_book", { role: BACKGROUND });
  set("decompDesign", "rucker2012", { role: BACKGROUND, appliesTo: "graph-theoretical network model that is decomposed" });
  add("decompDesign", ref("higgins_jackson2012", SOURCE, "design-by-treatment interaction model of inconsistency"));
  set("netsplit", "rucker2012", { role: BACKGROUND, appliesTo: "graph-theoretical network model" });
  add("netsplit", ref("dias2010", SOURCE, "direct and indirect evidence compared"));

  // the manuals' notes told of options that 1.48.0 has added
  set("lmer", "lme4_manual_2_0_6_2026", { appliesTo: "lme4 2.0-6 reference manual: formulas, REML, weights and offset, control, random-effects structures and singular-fit conventions (rStats.js uses its own minimizer, not lme4's optimizer)" });
  set("glmer", "lme4_manual_2_0_6_2026", { appliesTo: "lme4 2.0-6 reference manual: formulas, family and link, weights and offset, nAGQ, control and random-effects structures (rStats.js uses its own minimizer and reports singularity at its documented 1e-4 threshold)" });

  // functions added after 1.46.0
  const linked = (name, evidence, ...refs) => (f[name] = { refs, evidence });
  const roc = (name, what) =>
    linked(name, ["src/htest/ciRoc.ts"],
      ref("carpenter_bithell2000", SOURCE, `percentile bootstrap intervals of ${what}`),
      ref("hyndman_fan1996", BACKGROUND, "type 7 sample quantiles"),
      ref("robin2011", LINEAGE, "pROC, whose function this follows"));
  roc("ciSe", "the sensitivity at given specificities");
  roc("ciSp", "the specificity at given sensitivities");
  roc("ciThresholds", "sensitivity and specificity at given thresholds");
  linked("concordance", ["src/models/concordance.ts"],
    ref("harrell1982", SOURCE, "concordance index C"),
    ref("therneau_atkinson_concordance", SOURCE, "comparable pairs of censored times and infinitesimal-jackknife variance"));
  linked("cumulRmaMh", ["src/meta/rmaMh.ts"],
    ref("lau1992", SOURCE, "cumulative meta-analysis"),
    ref("mantel_haenszel1959", BACKGROUND, "Mantel-Haenszel estimator refitted at each step"),
    ref("yusuf_peto_lewis_collins_sleight1985", BACKGROUND, "Peto odds ratio refitted at each step"),
    ref("viechtbauer2010", LINEAGE, "cumul() of metafor"));
  linked("leave1outRmaMh", ["src/meta/rmaMh.ts"],
    ref("mantel_haenszel1959", BACKGROUND, "Mantel-Haenszel estimator refitted without each study"),
    ref("yusuf_peto_lewis_collins_sleight1985", BACKGROUND, "Peto odds ratio refitted without each study"),
    ref("viechtbauer2010", LINEAGE, "leave1out() of metafor"));
  const lmerTest = (name, what, ...more) => linked(name, ["src/models/lmerStep.ts"], ref("kuznetsova2017", SOURCE, what), ...more);
  lmerTest("lmerStep", "backward elimination of random and fixed effects, step() of lmerTest",
    ref("satterthwaite1946", BACKGROUND, "degrees of freedom of the F tests"));
  lmerTest("lsMeans", "ls_means() of lmerTest",
    ref("searle_population_1980", BACKGROUND, "population marginal means"),
    ref("satterthwaite1946", BACKGROUND, "default degrees of freedom"),
    ref("kenward_roger1997", SOURCE, 'ddf: "Kenward-Roger"'));
  lmerTest("ranova", "likelihood-ratio tests of the random-effects terms, ranova() of lmerTest");
  for (const [n, what] of [["clmConvergence", "convergence()"], ["clmSlice", "slice.clm()"]]) {
    linked(n, ["src/models/clm.ts"],
      ref("christensen2019_ordinal", LINEAGE, `${what} of the ordinal package`),
      ref("mccullagh1980", BACKGROUND, "cumulative link model and its likelihood"));
  }
  linked("simulateLm", ["src/models/simulateFit.ts"], ref("r_stats_manual_2026", MANUAL, "simulate() for a linear model fit"));
  linked("simulateGlm", ["src/models/simulateFit.ts"],
    ref("r_stats_manual_2026", MANUAL, "simulate() for a generalized linear model fit"),
    ref("venables_ripley2002_book", LINEAGE, "negative binomial fits (glm.nb of MASS)"));
  linked("rnegbin", ["src/random/negbin.ts"],
    ref("venables_ripley2002_book", LINEAGE, "rnegbin() of MASS"),
    ref("johnson_kotz_kemp1992_discrete", BACKGROUND, "negative binomial distribution as a gamma mixture of Poisson"));
  linked("report", ["src/format/report.ts"], ref("apa2020", MANUAL, "style of the result sentences"));
  f.translateWarning = { notStatistical: true };

  // options added in 1.47.0 and 1.48.0
  add("RNGkind",
    ref("wichmann_hill1982", SOURCE, 'kind="Wichmann-Hill"'),
    ref("knuth_taocp2_book", SOURCE, 'kind="Knuth-TAOCP" and "Knuth-TAOCP-2002"'),
    ref("box_muller1958", SOURCE, 'normalKind="Box-Muller"'),
    ref("kinderman_ramage1976", SOURCE, 'normalKind="Kinderman-Ramage"'));
  add("confintRma", ref("higgins2002", SOURCE, 'type="HT": interval of I-squared and H-squared'));
}
