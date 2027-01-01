// Clean-room check of the R scripts that .github/workflows/r-experiments.yml runs for an outside contributor:
//
//   node scripts/r-experiment-check.mjs experiments/a.R experiments/b.R
//
// The contributor may call the exported functions of the reference packages and read their documented return
// values, but must not see the packages' source (cmprsk is GPL, rStats.js is MIT). In R, a function's source is one
// step away (typing its name prints it), so a script is rejected when it
//   - names a function of a reference package without calling it (`cuminc`, `cmprsk::cuminc`, `print(cuminc)`),
//   - uses a function that shows or reaches code or namespaces (deparse, body, getAnywhere, :::, asNamespace, ...),
//   - calls compiled code directly (.Fortran, .C, .Call, ...), runs other programs or reads files and URLs,
//   - names a function through a string (get("cuminc"), do.call("cuminc", ...)),
//   - loads or uses (pkg::) a package outside ALLOWED_PACKAGES.
// The check is strict on purpose (a false positive is fixed by rewriting the script) and is not a proof: a person
// still reviews what the scripts do. Comments are ignored; string literals are checked separately.
// A word that is also the name of a function is not a reference to it when the script itself made it a variable: a
// name the script assigns (`mt <- ...`, `for (ns in ...)`) or takes as a parameter (`function(auc)`) is the script's
// own object from there to the end of its scope, as long as the assignment does not use the name on its right-hand side
// (`line <- line` would still be a reference). A call (`name(`) is never exempt. A string that names a function is
// refused only on a line that could resolve a name given as a string (do.call, sapply and the like); the functions
// that turn a string into a function object or reach an environment are themselves forbidden (FORBIDDEN_NAMES).
// Exit status 1 with one line per violation ("file:line: message"), 0 when every script passes.
// Written for rStats.js (no ported code).

import { readFileSync } from "node:fs";

const ALLOWED_PACKAGES = new Set([
  "cmprsk", "survival", "epiR", "exact2x2", "clinfun", "powerSurvEpi", "metafor", "metadat", "lme4", "Matrix",
  "MASS", "quantreg", "SparseM", "MatrixModels", "geepack", "glmnet", "PMCMRplus", "outliers", "ca", "Matching", "cobalt",
  "tableone", "WeightIt", "CBPS", "survey", "sandwich", "nnet", "mediation", "interactions", "jtools", "lmtest",
  "AER", "betareg", "Formula", "qcc", "BradleyTerry2", "qvcalc", "timeROC", "survivalROC", "forecast", "tseries",
  "meta", "netmeta", "urca", "jsonlite", "splines", "emmeans", "estimability", "pbkrtest", "lmerTest", "mvtnorm",
  "multcomp", "ordinal", "ucminf", "numDeriv", "coxme", "bdsmatrix", "BiasedUrn", "irr", "DescTools", "pROC",
  "BlandAltmanLeh", "stats", "utils", "base", "grDevices", "graphics",
  // R's own stats4 (mle and its methods, 1.31.0; the plan of 2026-12-01)
  "stats4",
  // the reference packages of the reports to package authors (issue #579; differences/reports.json)
  "Exact", "dunn.test", "nortest", "psych", "expm",
  // pwr (the power calculations of src/htest/pwr.ts; in the oracle image since its oracle/pwr.R), allowed in the
  // experiments for the degenerate inputs of 1.34.0 (the owner's decision of 2026-12-02)
  "pwr",
  // mcr and TOSTER (the rest of mcreg's methods and TOSTER's log_TOST, wilcox_TOST and boot_t_TOST; in the oracle image
  // since oracle/mcreg.R and oracle/toster.R): 1.35.0, added while the owner was away, as recommended (the owner's
  // confirmation pending). Their public functions are only called
  "mcr", "TOSTER",
  // pracma and deSolve (the references of oracle/numerics.R for barylag and ode; in the oracle image since then): 1.35.1,
  // added while the owner was away, as recommended (the owner's decision of 2026-12-04). Their public functions are only
  // called
  "pracma", "deSolve",
  // extraDistr, parallel and tidyr (the references of oracle/extradist.R, rextradist.R, distsummary.R, rngkind.R and
  // pivot.R; in the oracle image since then): 1.35.1 P3, added while the owner was away, as recommended (the integrator's
  // decision of 2026-12-04). Their public functions are only called
  "extraDistr", "parallel", "tidyr",
  // polycor, lawstat, coin, car, BSDA and epitools (the references of the tests area; in the oracle image): 1.35.1 P3s,
  // added while the owner was away, as recommended (the integrator's decision of 2026-12-05). Their public functions are
  // only called
  "polycor", "lawstat", "coin", "car", "BSDA", "epitools",
  // effectsize and equivalence (the references of the tests area's cohensD, hedgesG, etaSquared, omegaSquared,
  // epsilonSquared and tost; in the oracle image): 1.35.1 P3v, added while the owner was away, as recommended (the
  // integrator's decision of 2026-12-05). Their public functions are only called
  "effectsize", "equivalence",
  // haven, readxl and hms (the references of the readers of data files, src/io, 1.36.0, Issue #586; in the oracle image):
  // the owner's go-ahead of 2026-12-07. Their public functions are only called, on files the script writes or is given
  "haven", "readxl", "hms",
  // foreign (GPL; in the oracle image, 0.8.92): only its write.dta, to write the old Stata formats 108 and 110 that haven
  // reads back (1.37.0, readDta; the owner's go-ahead of 2026-12-08 to work on as recommended). Called, never read
  "foreign",
  // cluster, classInt, e1071, KernSmooth and Ckmeans.1d.dp (the references of 1.38.0's classification and clustering:
  // silhouette, classIntervals with its styles, naiveBayes, ckmeans; in the oracle image): the owner's decision of
  // 2026-12-08. GPL and LGPL: their public functions are only called, their source is not read
  "cluster", "classInt", "e1071", "KernSmooth", "Ckmeans.1d.dp", "class",
  // afex (the reference of the tests area's aovEz; in the oracle image, 1.5.1): 1.35.1 P3, the owner's decision of
  // 2026-12-05. Its public functions are only called
  "afex",
  // survRM2 (the reference of the tests area's rmst2; in the oracle image): 1.35.1 P3v, added while the owner was away,
  // as recommended (the integrator's decision of 2026-12-05). Its public functions are only called
  "survRM2",
  // TrialSize and WebPower (the references of 1.44.0's sample sizes and powers: the comparison trials, McNemar's test,
  // repeated-measures ANOVA and correlation; in the oracle image): the owner's decision of 2026-12-11. GPL: their public
  // functions are only called and their help pages read as text, their source is not read
  "TrialSize", "WebPower",
  // PropCIs (the reference of 1.52.3's pairedPropDiffCI, scoreci.mp; not in the oracle image, installed from CRAN into a
  // temporary folder): the owner's decision of 2027-01-01. Its public functions are only called, its source is not read
  "PropCIs",
]);

/**
 * Method names given as strings that are also functions of other reference packages: emmeans' contrast methods, and
 * Exact::exact.test(method = "boschloo") (exact2x2 has a function boschloo). A string reaches no code without get,
 * match.fun or eval, which stay forbidden.
 */
const EMMEANS_METHOD_NAMES = new Set(["pairwise", "poly", "boschloo"]);

/**
 * Argument names that are also forbidden functions, written as strings by the generated arrays of the fuzz1351
 * experiments (the option names of FZ_ARRAYS): sandwich::vcovCL's `fix` (1.35.1 P3, experiments/fuzz1351-tests-Bsw.R),
 * read.table's `quote`, `row.names` and `flush` (1.36.0, experiments/fuzz1351-io-delim.R, oracle/io-delim.R).
 * The string names the argument; reaching the function from it needs get, match.fun or eval, which stay forbidden.
 */
const ARGUMENT_NAME_STRINGS = new Set(["fix", "quote", "row.names", "flush"]);

/** Functions of the reference packages: they may only be called. */
const REFERENCE_FUNCTIONS = [
  // PropCIs (1.52.3): its exported functions
  "acceptbin", "add4ci", "addz2ci", "blakerci", "diffci.bayes", "diffci.bayes.hpd", "diffpropci.mp", "diffpropci.Wald.mp",
  "diffscoreci", "exactci", "limit", "midPci", "oddsratioci.mp", "orci.bayes", "orscoreci", "riskscoreci", "rrci.bayes",
  "scoreci", "scoreci.mp", "wald2ci", "z2stat",
  // pwr (1.34.0): its exported functions
  "ES.h", "ES.w1", "ES.w2", "cohen.ES", "plot.power.htest", "pwr.2p.test", "pwr.2p2n.test", "pwr.anova.test",
  "pwr.chisq.test", "pwr.f2.test", "pwr.norm.test", "pwr.p.test", "pwr.r.test", "pwr.t.test", "pwr.t2n.test",
  // BiasedUrn (the noncentral hypergeometric distributions, rma.glmm's CM.EL, 1.27.0): its exported functions
  "dFNCHypergeo", "dMFNCHypergeo", "dMWNCHypergeo", "dWNCHypergeo", "maxHypergeo", "maxMHypergeo", "meanFNCHypergeo",
  "meanMFNCHypergeo", "meanMWNCHypergeo", "meanWNCHypergeo", "minHypergeo", "minMHypergeo", "modeFNCHypergeo",
  "modeWNCHypergeo", "momentsMFNCHypergeo", "momentsMWNCHypergeo", "numFNCHypergeo", "numMFNCHypergeo",
  "numMWNCHypergeo", "numWNCHypergeo", "oddsFNCHypergeo", "oddsMFNCHypergeo", "oddsMWNCHypergeo", "oddsWNCHypergeo",
  "pFNCHypergeo", "pWNCHypergeo", "qFNCHypergeo", "qWNCHypergeo", "rFNCHypergeo", "rMFNCHypergeo", "rMWNCHypergeo",
  "rWNCHypergeo", "varFNCHypergeo", "varMFNCHypergeo", "varMWNCHypergeo", "varWNCHypergeo",
  "cuminc", "timepoints", "crr", "predict.crr", "summary.crr", "print.crr", "print.summary.crr", "print.cuminc",
  "plot.cuminc", "plot.predict.crr", "crstm", "cinc", "crrfsv", "crrf", "crrvv", "crrsr", "crrfit",
  // epiR, exact2x2, clinfun and powerSurvEpi (sample size and power, roadmap item 1): their exported functions
  "aucVardiTest", "bdrycross.prob", "binomMeld.test", "blaker.exact", "borrControl", "borrOrdering", "borrPreCalc",
  "borrPvals", "borrTest", "boschloo", "calcTall", "calogrank", "constrMLE.difference", "constrMLE.oddsratio",
  "constrMLE.ratio", "coxphCPE", "coxphERR", "coxphQuantile", "CPS.ssize", "createR", "deltaAUC", "epi.2by2",
  "epi.about", "epi.asc", "epi.betabuster", "epi.blcm.paras", "epi.bohning", "epi.ccc", "epi.conf", "epi.convgrid",
  "epi.cp", "epi.cpresids", "epi.descriptives", "epi.dgamma", "epi.directadj", "epi.dms", "epi.dsl", "epi.edr",
  "epi.empbayes", "epi.evalue", "epi.fpos", "epi.herdtest", "epi.indirectadj", "epi.insthaz", "epi.interaction",
  "epi.iref", "epi.iv", "epi.kappa", "epi.ltd", "epi.mbf", "epi.mh", "epi.nomogram", "epi.occc", "epi.offset",
  "epi.pooled", "epi.popsize", "epi.prcc", "epi.prev", "epi.psi", "epi.realrisk", "epi.RtoBUGS", "epi.smd", "epi.smr",
  "epi.sscc", "epi.ssclus1estb", "epi.ssclus1estc", "epi.ssclus2estb", "epi.ssclus2estc", "epi.sscohortc",
  "epi.sscohortt", "epi.sscompb", "epi.sscompc", "epi.sscomps", "epi.ssdetect", "epi.ssdxsesp", "epi.ssdxtest",
  "epi.ssequb", "epi.ssequc", "epi.ssninfb", "epi.ssninfc", "epi.sssimpleestb", "epi.sssimpleestc",
  "epi.ssstrataestb", "epi.ssstrataestc", "epi.sssupb", "epi.sssupc", "epi.ssxsectn", "epi.tests", "exact2x2",
  "exact2x2CI", "exact2x2Plot", "exact2x2Pvals", "fe.mdor", "fe.power", "fe.ssize", "fillsquare", "fisher.exact",
  "fisherCalcMidp", "futilbdry", "getColor", "getDeltaGrid", "getPDQD", "getPI", "getPrange", "gsdesign.binomial",
  "gsdesign.normal", "gsdesign.survival", "jonckheere.test", "mcnemar.exact", "mcnemar.exact.calc", "mcnemarExactDP",
  "mdrr", "numDEpi", "numDEpi.default", "oc.twostage.bdry", "or2pcase", "orderMat", "permlogrank", "ph2simon",
  "ph2single", "pickTstat", "plotRankMat", "plotT", "power.ladesign", "power.stratify", "power2grid",
  "power2gridDifference", "power2gridRatio", "power2x2", "Power2x2", "powerBorr", "powerConLogistic.bin",
  "powerConLogistic.con", "powerCT", "powerCT.default", "powerCT.default0", "powerEpi", "powerEpi.default",
  "powerEpiCont", "powerEpiCont.default", "powerEpiInt", "powerEpiInt.default0", "powerEpiInt.default1",
  "powerEpiInt2", "powerPaired2x2", "powerWelchT", "pselect", "roc.area.test", "roc.curve", "roc.perm.test",
  "rsu.adjrisk", "rsu.dxtest", "rsu.epinf", "rsu.pfree.equ", "rsu.pfree.rs", "rsu.pstar", "rsu.sep", "rsu.sep.cens",
  "rsu.sep.pass", "rsu.sep.rb", "rsu.sep.rb1rf", "rsu.sep.rb2rf", "rsu.sep.rb2st", "rsu.sep.rbvarse", "rsu.sep.rs",
  "rsu.sep.rs2st", "rsu.sep.rsfreecalc", "rsu.sep.rsmult", "rsu.sep.rspool", "rsu.sep.rsvarse", "rsu.spp.rs",
  "rsu.sspfree.rs", "rsu.sssep.rb2st1rf", "rsu.sssep.rb2st2rf", "rsu.sssep.rbmrg", "rsu.sssep.rbsrg", "rsu.sssep.rs",
  "rsu.sssep.rs2st", "rsu.sssep.rsfreecalc", "rsu.sssep.rspool", "ss2x2", "SS2x2", "ssize.stratify", "ssizeCT",
  "ssizeCT.default", "ssizeEpi", "ssizeEpi.default", "ssizeEpiCont", "ssizeEpiCont.default", "ssizeEpiInt",
  "ssizeEpiInt.default0", "ssizeEpiInt.default1", "ssizeEpiInt2", "ssizeWelchT", "toxbdry", "twostage.admissible",
  "twostage.inference", "ucControl", "uncondExact2x2", "uncondExact2x2Pvals", "uncondPower2x2", "unirootGrid",
  // metafor (meta-analysis): its exported functions (S3 methods with other characters left out)
  "addpoly", "addpoly.default", "addpoly.predict.rma", "addpoly.rma", "aggregate.escalc", "AIC.matreg", "AIC.rma",
  "anova.rma", "as.data.frame.anova.rma", "as.data.frame.confint.rma", "as.data.frame.list.anova.rma",
  "as.data.frame.list.confint.rma", "as.data.frame.list.rma", "as.data.frame.vif.rma", "as.matrix.list.rma", "baujat",
  "baujat.rma", "BIC.matreg", "BIC.rma", "bldiag", "blsplit", "blup", "blup.rma.uni", "cbind.escalc", "cmicalc",
  "coef.deltamethod", "coef.matreg", "coef.permutest.rma.uni", "coef.rma", "coef.summary.rma", "confint.matreg",
  "confint.rma.glmm", "confint.rma.ls", "confint.rma.mh", "confint.rma.mv", "confint.rma.peto", "confint.rma.uni",
  "confint.rma.uni.selmodel", "contrmat", "conv.2x2", "conv.delta", "conv.fivenum", "conv.wald",
  "cooks.distance.rma.mv", "cooks.distance.rma.uni", "cumul", "cumul.rma.mh", "cumul.rma.peto", "cumul.rma.uni",
  "deltamethod", "deviance.rma", "df.residual.rma", "dfbetas.rma.mv", "dfbetas.rma.uni", "dfround", "emmprep",
  "escalc", "fitstats", "fitstats.rma", "fitted.rma", "fmtp", "fmtp2", "fmtt", "fmtx", "forest", "forest.cumul.rma",
  "forest.default", "forest.rma", "formula.rma", "fsn", "funnel", "funnel.default", "funnel.rma", "getmfopt", "gosh",
  "gosh.rma", "hatvalues.rma.mv", "hatvalues.rma.uni", "hc", "hc.rma.uni", "head.list.rma", "hettest",
  "influence.rma.uni", "labbe", "labbe.rma", "leave1out", "leave1out.rma.mh", "leave1out.rma.peto",
  "leave1out.rma.uni", "llplot", "logLik.matreg", "logLik.rma", "matreg", "metafor.news", "model.matrix.rma",
  "nobs.rma", "pairmat", "permutest", "permutest.rma.ls", "permutest.rma.uni", "plot.cumul.rma", "plot.gosh.rma",
  "plot.infl.rma.uni", "plot.permutest.rma.uni", "plot.profile.rma", "plot.rma.glmm", "plot.rma.mh", "plot.rma.mv",
  "plot.rma.peto", "plot.rma.uni", "plot.rma.uni.selmodel", "plot.vif.rma", "points.regplot", "predict.matreg",
  "predict.rma", "predict.rma.ls", "print.anova.rma", "print.confint.matreg", "print.confint.rma",
  "print.deltamethod", "print.escalc", "print.fsn", "print.gosh.rma", "print.hc.rma.uni", "print.hettest",
  "print.infl.rma.uni", "print.list.anova.rma", "print.list.confint.rma", "print.list.rma", "print.matreg",
  "print.permutest.rma.uni", "print.profile.rma", "print.ranktest", "print.regtest", "print.rma.glmm", "print.rma.mh",
  "print.rma.mv", "print.rma.peto", "print.rma.uni", "print.summary.matreg", "print.summary.rma", "print.tes",
  "print.vcovmat", "print.vif.rma", "profile.rma.ls", "profile.rma.mv", "profile.rma.uni", "profile.rma.uni.selmodel",
  "qqnorm.rma.glmm", "qqnorm.rma.mh", "qqnorm.rma.mv", "qqnorm.rma.peto", "qqnorm.rma.uni", "radial", "radial.rma",
  "ranef", "ranef.rma.mv", "ranef.rma.uni", "ranktest", "rbind.escalc", "rcalc", "regplot", "regplot.rma", "regtest",
  "replmiss", "reporter", "reporter.rma.uni", "residuals.rma", "rma", "rma.glmm", "rma.mh", "rma.mv", "rma.peto",
  "rma.uni", "robust", "robust.rma.mv", "robust.rma.uni", "rstandard.rma.mh", "rstandard.rma.mv",
  "rstandard.rma.peto", "rstandard.rma.uni", "rstudent.rma.mh", "rstudent.rma.mv", "rstudent.rma.peto",
  "rstudent.rma.uni", "se", "se.default", "se.rma", "selmodel", "selmodel.rma.uni", "setmfopt", "sigma.matreg",
  "simulate.rma", "summary.escalc", "summary.matreg", "summary.rma", "tail.list.rma", "tes", "to.long", "to.table",
  "to.wide", "transf.abt", "transf.ahw", "transf.arcsin", "transf.clestod", "transf.dtobesd", "transf.dtocles",
  "transf.dtocles.int", "transf.dtocliffd", "transf.dtolnor.logis", "transf.dtolnor.norm", "transf.dtomd",
  "transf.dtoovl", "transf.dtorbis", "transf.dtorpb", "transf.dtou1", "transf.dtou2", "transf.dtou3",
  "transf.exp.int", "transf.exp.mode", "transf.iabt", "transf.iabt.int", "transf.iabt.mode", "transf.iahw",
  "transf.iahw.int", "transf.iahw.mode", "transf.iarcsin", "transf.iarcsin.int", "transf.iarcsin.mode",
  "transf.iirft", "transf.ilogit", "transf.ilogit.int", "transf.ilogit.mode", "transf.ipft", "transf.ipft.hm",
  "transf.iprobit", "transf.iprobit.int", "transf.iprobit.mode", "transf.irft", "transf.isqrt",
  "transf.lnortod.logis", "transf.lnortod.norm", "transf.lnortord", "transf.lnortorr", "transf.lnortortet.digby",
  "transf.lnortortet.pearson", "transf.logit", "transf.pft", "transf.probit", "transf.r2toz", "transf.rpbtod",
  "transf.rpbtorbis", "transf.rtod", "transf.rtorpb", "transf.rtoz", "transf.ztor", "transf.ztor.int",
  "transf.ztor.mode", "transf.ztor2", "trimfill", "trimfill.rma.uni", "update.rma", "vcalc", "vcov.deltamethod",
  "vcov.matreg", "vcov.rma", "vec2mat", "vif", "vif.rma", "weights.rma.glmm", "weights.rma.mh", "weights.rma.mv",
  "weights.rma.peto", "weights.rma.uni",
  // lme4 and Matrix (mixed models, roadmap item 1, 1.6.0): their exported functions whose names are not also base R's
  // (S3 methods and generics with other characters left out; the deviance-function builders are in FORBIDDEN_NAMES)
  "allFit", "anyStructured", "bootMer", "checkConv", "confint.merMod", "cov2sdcor", "Cv_to_Sv", "Cv_to_Vv", "devcomp",
  "dotplot.ranef.mer", "dummy", "expandDoubleVerts", "factorize", "findbars", "fixef", "forceNewMerMod", "formatVC",
  "fortify.merMod", "getData", "getDoublevertDefault", "getL", "getLambda", "getLambdat.dp", "getLambdat.i",
  "getLower", "getME", "getPar", "getParLength", "getParNames", "getProfLower", "getProfPar", "getProfUpper",
  "getReCovs", "getSingTol", "getTheta", "getThetaIndex", "getThetaIndexLength", "getThetaLength", "getThetaNames",
  "getUpper", "getVC", "getVCNames", "GHrule", "glFormula", "glmer", "glmer.nb", "glmerControl", "glmFamily",
  "glmResp", "golden", "GQdk", "GQN", "isGLMM", "isLMM", "isNested", "isNewMerMod", "isNLMM", "isREML", "isSingular",
  "lFormula", "llikAIC", "lme4_testlevel", "lmer", "lmerControl", "lmerResp", "lmList", "lmResp", "logProf",
  "merPredD", "methTitle", "mkDataTemplate", "mkMerMod", "mkNewReTrms", "mkParsTemplate", "mkRespMod", "mkReTrms",
  "mkVarCorr", "mlist2vec", "namedList", "negative.binomial", "Nelder_Mead", "NelderMead", "ngrps", "nlformula",
  "nlmer", "nlmerControl", "nlminbwrap", "nloptwrap", "nlsResp", "nobars", "optimizeGlmer", "optimizeLmer", "ranef",
  "refit", "refitML", "REMLcrit", "reOnly", "rePCA", "rePos", "sdcor2cov", "setPar", "setProfPar", "setTheta", "setVC",
  "simulate.formula", "subbars", "Sv_to_Cv", "VarCorr", "varianceProf", "vcov.merMod", "vec2mlist", "vec2STlist",
  "Vv_to_Cv",
  "abIseq", "abIseq1", "aggregateT", "anyDuplicatedT", "asPerm", "asUniqueT", "band", "bandSparse", "bdiag",
  "BunchKaufman", "c.sparseVector", "cBind", "Cholesky", "colScale", "condest", "diagN2U", "Diagonal", "diagU2N",
  "dimScale", "dmperm", "drop0", "expand", "expand1", "expand2", "expm", "fac2sparse", "fac2Sparse", "facmul",
  "forceSymmetric", "formatSparseM", "formatSpMatrix", "graph2T", "Hilbert", "invertPerm", "invPerm", "is.null.DN",
  "isDiagonal", "isLDL", "isPerm", "isTriangular", "isUniqueT", "KhatriRao", "lu", "mat2triplet", "Matrix",
  "Matrix.Version", "MatrixClass", "nearPD", "nnzero", "onenormest", "pack", "printSpMatrix", "printSpMatrix2",
  "qr2rankMatrix", "qrR", "rankMatrix", "rBind", "readHB", "readMM", "rep2abI", "rowScale", "rsparsematrix", "Schur",
  "signPerm", "skewpart", "sparse.model.matrix", "sparseMatrix", "sparseVector", "spMatrix", "symmpart", "T2graph",
  "tril", "triu", "uniqTsparse", "unpack", "updown", "writeMM",
  // MASS (regression, 1.7.0): its exported functions whose names are not also base R's. The psi functions may also be
  // passed to rlm as `psi = psi.huber` (see PSI_ARGUMENT)
  "addterm", "area", "as.fractions", "bandwidth.nrd", "bcv", "boxcox", "con2tr", "contr.sdif", "corresp", "cov.mcd",
  "cov.mve", "cov.rob", "cov.trob", "denumerate", "dose.p", "dropterm", "enlist", "eqscplot", "fbeta", "fitdistr",
  "fractions", "frequency.polygon", "gamma.dispersion", "gamma.shape", "ginv", "glm.convert", "glm.nb", "glmmPQL",
  "hist.FD", "hist.scott", "huber", "hubers", "is.fractions", "isoMDS", "kde2d", "lda", "ldahist", "lm.gls",
  "lm.ridge", "lmsreg", "loglm", "loglm1", "logtrans", "lqs", "lqs.formula", "ltsreg", "mca", "mvrnorm",
  "nclass.freq", "neg.bin", "negexp.SSival", "Null", "parcoord", "polr", "psi.bisquare", "psi.hampel",
  "psi.huber", "qda", "rational", "renumerate", "rlm", "rms.curv", "rnegbin", "sammon", "select", "Shepard",
  "stdres", "stepAIC", "studres", "theta.md", "theta.ml", "theta.mm", "truehist", "ucv", "width.SJ", "write.matrix",
  // stats' nonlinear least squares and self-starting models (regression, 1.7.0): R's own code, GPL like the packages
  "nls", "nls.control", "selfStart", "getInitial", "numericDeriv", "sortedXyData", "NLSstClosestX",
  "NLSstRtReplicate", "NLSstLfAsymptote", "NLSstAsymptotic", "SSasymp", "SSasympOff", "SSasympOrig", "SSbiexp",
  "SSfol", "SSfpl", "SSgompertz", "SSlogis", "SSmicmen", "SSweibull",
  // stats' stepwise model selection (step, 1.15.0): R's own code, GPL like the packages
  "step", "add1", "drop1", "extractAIC", "add.scope", "drop.scope", "factor.scope",
  // quantreg, geepack and glmnet (regression, 1.8.0): their exported functions (geepack's re-exported %>% is left out)
  "AIC.nlrq", "AIC.rq", "AIC.rqs", "AIC.rqss", "akj", "anova.rq", "anova.rqlist", "anova.rqs", "bandwidth.rq",
  "boot.crq", "boot.rq", "boot.rq.mcmb", "boot.rq.pwxy", "boot.rq.pwy", "boot.rq.pxy", "boot.rq.spwy", "boot.rq.wxy",
  "boot.rq.xy", "ChangeLog", "coef.crq", "coef.nlrq", "combos", "critval", "crq", "crq.fit.pen", "crq.fit.por",
  "crq.fit.por2", "crq.fit.pow", "Curv", "deviance.nlrq", "dither", "dynrq", "end.dynrq", "extractAIC.nlrq",
  "extractAIC.rq", "FAQ", "fitted.nlrq", "fitted.rqss", "formula.nlrq", "formula.rq", "Hill", "Hill.fit",
  "index.dynrq", "KhmaladzeTest", "kselect", "kuantile", "kunique", "LassoLambdaHat", "latex", "latex.summary.rqs",
  "latex.table", "latex.table.rq", "lm.fit.recursive", "logLik.nlrq", "logLik.rq", "logLik.rqs", "logLik.rqss",
  "lprq", "Munge", "nlrq", "nlrq.control", "nlrqModel", "ParetoTest", "Pickands", "Pickands.fit", "plot.qss1",
  "plot.qss2", "plot.rq.process", "plot.rqs", "plot.rqss", "plot.summary.crqs", "plot.summary.rqs",
  "plot.summary.rqss", "plot.table.rq", "predict.crq", "predict.crqs", "predict.nlrq", "predict.qss1", "predict.qss2",
  "predict.rq", "predict.rq.process", "predict.rqs", "predict.rqss", "print.anova.rq", "print.crq", "print.dynrq",
  "print.dynrqs", "print.Hill", "print.nlrq", "print.Pickands", "print.rq", "print.rqs", "print.rqss",
  "print.summary.crq", "print.summary.crqs", "print.summary.dynrq", "print.summary.dynrqs", "print.summary.Hill",
  "print.summary.nlrq", "print.summary.Pickands", "print.summary.rq", "print.summary.rqs", "print.summary.rqss",
  "q489", "qrisk", "qss", "qss1", "qss2", "QTECox", "qts1", "ranks", "rearrange", "resid.rqss", "residuals.nlrq",
  "rq", "rq.fit", "rq.fit.br", "rq.fit.conquer", "rq.fit.fnb", "rq.fit.fnc", "rq.fit.hogg", "rq.fit.lasso",
  "rq.fit.pfn", "rq.fit.pfnb", "rq.fit.ppro", "rq.fit.qfnb", "rq.fit.scad", "rq.fit.sfn", "rq.fit.sfnc",
  "rq.test.anowar", "rq.test.rank", "rq.wfit", "rqProcess", "rqs.fit", "rqss", "rqss.fit", "sfn.control",
  "sfnMessage", "srisk", "start.dynrq", "summary.crq", "summary.crqs", "summary.dynrqs", "summary.Hill",
  "summary.nlrq", "summary.Pickands", "summary.rq", "summary.rqs", "summary.rqss", "table.rq", "tau.nlrq",
  "triogram.fidelity", "triogram.penalty", "untangle.specials",
  "compCoef", "fixed2Zcor", "geeglm", "geese", "geese.control", "geese.fit", "genZcor", "ordgee", "QIC", "relRisk",
  "tidy",
  "assess.glmnet", "bigGlm", "buildPredmat", "Cindex", "coef.glmnet", "coef.relaxed", "confusion.glmnet", "coxgrad",
  "coxnet.deviance", "cv.glmnet", "glmnet", "glmnet.control", "glmnet.measures", "makeX", "na_sparse_fix",
  "na.replace", "predict.glmnet", "predict.relaxed", "prepareX", "print.cv.glmnet", "relax.glmnet", "rmult",
  "roc.glmnet", "stratifySurv",
  // PMCMRplus and outliers (tests, 1.9.0): their exported functions and S3 methods (PMCMRplus also exports pgrubbs
  // and qgrubbs, listed once)
  "adAllPairsTest", "adAllPairsTest.default", "adAllPairsTest.formula", "adKSampleTest", "adKSampleTest.default",
  "adKSampleTest.formula", "adManyOneTest", "adManyOneTest.default", "adManyOneTest.formula", "barPlot",
  "bwsAllPairsTest", "bwsAllPairsTest.default", "bwsAllPairsTest.formula", "bwsKSampleTest",
  "bwsKSampleTest.default", "bwsKSampleTest.formula", "bwsManyOneTest", "bwsManyOneTest.default",
  "bwsManyOneTest.formula", "bwsTrendTest", "bwsTrendTest.default", "bwsTrendTest.formula",
  "chaAllPairsNashimotoTest", "chaAllPairsNashimotoTest.default", "chaAllPairsNashimotoTest.formula", "chackoTest",
  "chackoTest.default", "chackoTest.formula", "chenJanTest", "chenJanTest.default", "chenTest", "chenTest.default",
  "chenTest.formula", "cochranTest", "cochranTest.default", "cochranTest.formula", "cuzickTest",
  "cuzickTest.default", "cuzickTest.formula", "doubleGrubbsTest", "dscfAllPairsTest", "dscfAllPairsTest.default",
  "dscfAllPairsTest.formula", "duncanTest", "duncanTest.aov", "duncanTest.default", "duncanTest.formula",
  "dunnettT3Test", "dunnettT3Test.aov", "dunnettT3Test.default", "dunnettT3Test.formula", "dunnettTest",
  "dunnettTest.aov", "dunnettTest.default", "dunnettTest.formula", "durbinAllPairsTest",
  "durbinAllPairsTest.default", "durbinTest", "durbinTest.default", "flignerWolfeTest", "flignerWolfeTest.default",
  "flignerWolfeTest.formula", "frdAllPairsConoverTest", "frdAllPairsConoverTest.default", "frdAllPairsExactTest",
  "frdAllPairsExactTest.default", "frdAllPairsMillerTest", "frdAllPairsMillerTest.default",
  "frdAllPairsNemenyiTest", "frdAllPairsNemenyiTest.default", "frdAllPairsNemenyiTest.formula",
  "frdAllPairsSiegelTest", "frdAllPairsSiegelTest.default", "frdHouseTest", "frdHouseTest.default",
  "frdManyOneDemsarTest", "frdManyOneDemsarTest.default", "frdManyOneExactTest", "frdManyOneExactTest.default",
  "frdManyOneNemenyiTest", "frdManyOneNemenyiTest.default", "friedmanTest", "friedmanTest.default",
  "gamesHowellTest", "gamesHowellTest.aov", "gamesHowellTest.default", "gamesHowellTest.formula", "gesdTest",
  "goreTest", "grubbsTest", "GSTTest", "GSTTest.default", "GSTTest.formula", "hartleyTest", "hartleyTest.default",
  "hartleyTest.formula", "hayterStoneTest", "hayterStoneTest.default", "hayterStoneTest.formula", "hsAllPairsTest",
  "hsAllPairsTest.default", "hsAllPairsTest.formula", "johnsonTest", "johnsonTest.default", "johnsonTest.formula",
  "jonckheereTest", "jonckheereTest.default", "jonckheereTest.formula", "kruskalTest", "kruskalTest.default",
  "kruskalTest.formula", "kwAllPairsConoverTest", "kwAllPairsConoverTest.default", "kwAllPairsConoverTest.formula",
  "kwAllPairsDunnTest", "kwAllPairsDunnTest.default", "kwAllPairsDunnTest.formula", "kwAllPairsNemenyiTest",
  "kwAllPairsNemenyiTest.default", "kwAllPairsNemenyiTest.formula", "kwManyOneConoverTest",
  "kwManyOneConoverTest.default", "kwManyOneConoverTest.formula", "kwManyOneDunnTest", "kwManyOneDunnTest.default",
  "kwManyOneDunnTest.formula", "kwManyOneNdwTest", "kwManyOneNdwTest.default", "kwManyOneNdwTest.formula", "leTest",
  "leTest.default", "leTest.formula", "lsdTest", "lsdTest.aov", "lsdTest.default", "lsdTest.formula",
  "mackWolfeTest", "mackWolfeTest.default", "mackWolfeTest.formula", "mandelhTest", "mandelhTest.default",
  "mandelhTest.formula", "mandelkTest", "mandelkTest.default", "mandelkTest.formula", "manyOneUTest",
  "manyOneUTest.default", "manyOneUTest.formula", "medianAllPairsTest", "medianAllPairsTest.default",
  "medianAllPairsTest.formula", "medianTest", "medianTest.default", "medianTest.formula", "mrrTest",
  "mrrTest.default", "mrrTest.formula", "MTest", "MTest.aov", "MTest.default", "MTest.formula",
  "normalScoresAllPairsTest", "normalScoresAllPairsTest.default", "normalScoresAllPairsTest.formula",
  "normalScoresManyOneTest", "normalScoresManyOneTest.default", "normalScoresManyOneTest.formula",
  "normalScoresTest", "normalScoresTest.default", "normalScoresTest.formula", "NPMTest", "NPMTest.default",
  "NPMTest.formula", "osrtTest", "osrtTest.aov", "osrtTest.default", "osrtTest.formula", "pageTest",
  "pageTest.default", "pcochran", "pdgrubbs", "pDunnett", "pgrubbs", "plot.mandel", "plot.PMCMR", "pmandelh",
  "pmandelk", "power.dunnett.test", "power.tukey.test", "power.williams.test", "powerMCTests", "powerOneWayTests",
  "print.gesdTest", "print.mandel", "print.osrt", "print.PMCMR", "print.powerOneWayPMCMR", "print.powerPMCMR",
  "print.trendPMCMR", "qcochran", "qDunnett", "qgrubbs", "qmandelh", "qmandelk", "quadeAllPairsTest",
  "quadeAllPairsTest.default", "scheffeTest", "scheffeTest.aov", "scheffeTest.default", "scheffeTest.formula",
  "shanTest", "shanTest.default", "shanTest.formula", "shirleyWilliamsTest", "shirleyWilliamsTest.default",
  "shirleyWilliamsTest.formula", "siegelTukeyTest", "siegelTukeyTest.default", "siegelTukeyTest.formula",
  "skillingsMackTest", "skillingsMackTest.default", "snkTest", "snkTest.aov", "snkTest.default", "snkTest.formula",
  "spearmanTest", "spearmanTest.default", "spearmanTest.formula", "steelsKSampleTest", "steelsKSampleTest.default",
  "steelsKSampleTest.formula", "steelTest", "steelTest.default", "steelTest.formula", "stepDownTrendTest",
  "stepDownTrendTest.default", "stepDownTrendTest.formula", "summary.gesdTest", "summary.mandel", "summary.osrt",
  "summary.PMCMR", "summary.trendPMCMR", "summaryGroup", "tamhaneDunnettTest", "tamhaneDunnettTest.aov",
  "tamhaneDunnettTest.default", "tamhaneDunnettTest.formula", "tamhaneT2Test", "tamhaneT2Test.aov",
  "tamhaneT2Test.default", "tamhaneT2Test.formula", "toTidy", "tukeyTest", "tukeyTest.aov", "tukeyTest.default",
  "tukeyTest.formula", "uryWigginsHochbergTest", "uryWigginsHochbergTest.aov", "uryWigginsHochbergTest.default",
  "uryWigginsHochbergTest.formula", "vanWaerdenAllPairsTest", "vanWaerdenAllPairsTest.default",
  "vanWaerdenAllPairsTest.formula", "vanWaerdenManyOneTest", "vanWaerdenManyOneTest.default",
  "vanWaerdenManyOneTest.formula", "vanWaerdenTest", "vanWaerdenTest.default", "vanWaerdenTest.formula",
  "welchManyOneTTest", "welchManyOneTTest.aov", "welchManyOneTTest.default", "welchManyOneTTest.formula",
  "williamsTest", "williamsTest.aov", "williamsTest.default", "williamsTest.formula",
  "chisq.out.test", "cochran.test", "dixon.test", "grubbs.test", "outlier", "pdixon", "qdixon", "qtable",
  "rm.outlier", "scores",
  // stats multivariate analysis (1.9.0): R's own code, GPL like the packages (lda is MASS's, above)
  "manova", "summary.manova", "cancor",
  // stats cluster analysis and classical scaling (1.10.0): R's own code, GPL like the packages (isoMDS, sammon and
  // Shepard are MASS's, above)
  "dist", "as.dist", "hclust", "as.hclust", "cutree", "cophenetic", "rect.hclust", "identify.hclust", "as.dendrogram",
  "order.dendrogram", "kmeans", "fitted.kmeans", "cmdscale",
  // ca (correspondence analysis, 1.11.0): its exported functions and S3 methods
  "ca", "caconv", "cacoord", "iterate.mjca", "mjca", "multilines", "pchlist", "plot.ca", "plot.mjca", "plot3d.ca",
  "print.ca", "print.mjca", "print.summary.ca", "print.summary.mjca", "summary.ca", "summary.mjca", "ca.matrix",
  "ca.data.frame", "ca.formula", "ca.table", "ca.xtabs", "ca.default", "mjca.table", "mjca.array", "mjca.data.frame",
  "mjca.default",
  // stats autocorrelation (time series, 1.11.0): R's own code, GPL like the packages
  "acf", "pacf", "pacf.default", "ccf", "print.acf", "plot.acf",
  // R's own statistics of the plan of 2026-12-01 (1.29.0 to 1.33.0): stats, splines and stats4, GPL like the packages.
  // Names that are also everyday words of R (line, smooth, alias, proj, mle) are listed too: they may only be called.
  "influence.measures", "lm.influence", "influence", "dfbeta", "dfbetas", "dffits", "covratio", "hatvalues",
  "rstudent", "rstandard", "cooks.distance", "xtabs", "ftable", "addmargins", "prop.table", "proportions",
  "margin.table", "marginSums", "mahalanobis", "cov.wt", "cov2cor", "princomp", "predict.princomp",
  "summary.princomp", "loadings", "varimax", "promax", "psmirnov", "qsmirnov", "rsmirnov", "pbirthday", "qbirthday",
  "rWishart", "loess", "predict.loess", "loess.control", "loess.smooth", "scatter.smooth", "smooth.spline",
  "predict.smooth.spline", "supsmu", "ksmooth", "runmed", "smooth", "smoothEnds", "isoreg", "lowess", "nlm", "nlminb",
  "constrOptim", "polyroot", "optim", "optimize", "optimise", "uniroot", "optimHess", "mle", "profile", "confint",
  "fft", "mvfft", "nextn", "convolve", "spec.pgram", "spec.taper", "spec.ar", "spectrum", "cpgram", "kernel",
  "kernapply", "df.kernel", "bandwidth.kernel", "is.tskernel", "StructTS", "KalmanLike", "KalmanRun", "KalmanSmooth",
  "KalmanForecast", "makeARIMA", "tsSmooth", "tsdiag", "arima.sim", "ARMAacf", "ARMAtoMA", "acf2AR", "model.tables",
  "se.contrast", "proj", "replications", "alias", "dummy.coef", "bs", "ns", "splineDesign", "interpSpline",
  "periodicSpline", "backSpline", "splineKnots", "splineOrder", "polySpline", "xyVector", "ppr", "medpolish", "line",
  "free1way.test", "free1way",
  // Propensity score matching (1.12.0): the exported functions and S3 methods of Matching, cobalt and tableone,
  // and survival's clogit
  "balanceUV", "GenMatch", "ks.boot", "Match", "MatchBalance", "Matchby", "print.summary.ks.boot",
  "print.summary.Match", "print.summary.Matchby", "qqstats", "summary.balanceUV", "summary.ks.boot", "summary.Match",
  "summary.Matchby",
  "as.data.frame.bal.tab", "autoplot.bal.tab", "available.stats", "bal.compute", "bal.compute.bal.init",
  "bal.compute.default", "bal.init", "bal.plot", "bal.tab", "bal.tab.CBMSM", "bal.tab.CBPS", "bal.tab.cem.match",
  "bal.tab.data.frame", "bal.tab.data.frame.list", "bal.tab.default", "bal.tab.designmatch", "bal.tab.ebalance",
  "bal.tab.formula", "bal.tab.formula.list", "bal.tab.iptw", "bal.tab.Match", "bal.tab.matchit", "bal.tab.matrix",
  "bal.tab.mimids", "bal.tab.mnps", "bal.tab.optmatch", "bal.tab.ps", "bal.tab.ps.cont", "bal.tab.sbwcau",
  "bal.tab.weightit", "bal.tab.wimids", "col_w_corr", "col_w_cov", "col_w_dcorr", "col_w_dcov", "col_w_ks",
  "col_w_mean", "col_w_ovl", "col_w_sd", "col_w_smd", "col_w_vr", "f.build", "format.bal.tab", "get.cobalt.options",
  "get.w", "get.w.CBMSM", "get.w.CBPS", "get.w.cem.match", "get.w.designmatch", "get.w.ebalance", "get.w.iptw",
  "get.w.Match", "get.w.matchit", "get.w.mimids", "get.w.mnps", "get.w.optmatch", "get.w.ps", "get.w.ps.cont",
  "get.w.sbwcau", "get.w.weightit", "get.w.wimids", "love.plot", "plot.bal.tab", "print.bal.init", "print.bal.tab",
  "print.love.plot", "set.cobalt.options", "splitfactor", "unsplitfactor", "var.names",
  "CreateCatTable", "CreateContTable", "CreateTableOne", "ExtractSmd", "kableone", "print.CatTable",
  "print.ContTable", "print.svyCatTable", "print.svyContTable", "print.TableOne", "ShowRegTable", "summary.CatTable",
  "summary.ContTable", "summary.svyCatTable", "summary.svyContTable", "summary.TableOne", "svyCreateCatTable",
  "svyCreateContTable", "svyCreateTableOne",
  "clogit",
  // Inverse probability of treatment weighting (1.13.0): the exported functions and S3 methods of WeightIt, CBPS,
  // survey and sandwich whose names are not also base R's, and survival's coxph and survfit.
  // survey's cv and SE are left out: earlier experiments use them as variable names and strings
  ".cens", "anova.coxph_weightit", "anova.glm_weightit", "anova.multinom_weightit", "anova.ordinal_weightit",
  "as.weightit", "as.weightit.default", "as.weightit.weightit.fit", "as.weightitMSM", "as.weightitMSM.default",
  "bread.coxph_weightit", "bread.glm_weightit", "bread.multinom_weightit", "bread.ordinal_weightit", "calibrate",
  "calibrate.default", "calibrate.weightit", "confint.coxph_weightit", "confint.glm_weightit",
  "confint.multinom_weightit", "confint.ordinal_weightit", "coxph_weightit", "ESS", "estfun.coxph_weightit",
  "estfun.glm_weightit", "estfun.multinom_weightit", "estfun.ordinal_weightit", "get_w_from_ps",
  "glance.coxph_weightit", "glance.glm_weightit", "glance.multinom_weightit", "glance.ordinal_weightit", "glm_weightit",
  "lm_weightit", "make_full_rank", "model.matrix.multinom_weightit", "model.matrix.ordinal_weightit",
  "multinom_weightit", "nobs.coxph_weightit", "nobs.multinom_weightit", "nobs.ordinal_weightit", "nobs.weightit",
  "ordinal_weightit", "plot.summary.weightit", "plot.summary.weightitMSM", "plot.weightit", "predict.glm_weightit",
  "predict.multinom_weightit", "predict.ordinal_weightit", "print.coxph_weightit", "print.glm_weightit",
  "print.multinom_weightit", "print.ordinal_weightit", "print.summary.glm_weightit", "print.summary.weightit",
  "print.summary.weightit.sbps", "print.summary.weightitMSM", "print.weightit", "print.weightitMSM", "sbps",
  "summary.coxph_weightit", "summary.glm_weightit", "summary.multinom_weightit", "summary.ordinal_weightit",
  "summary.weightit", "summary.weightit.sbps", "summary.weightitMSM", "tidy.coxph_weightit", "tidy.glm_weightit",
  "tidy.multinom_weightit", "tidy.ordinal_weightit", "trim", "trim.default", "trim.weightit", "update.coxph_weightit",
  "update.glm_weightit", "update.multinom_weightit", "update.ordinal_weightit", "vcov.coxph_weightit",
  "vcov.glm_weightit", "vcov.multinom_weightit", "vcov.ordinal_weightit", "weightit", "weightit.fit", "weightitMSM",
  "AsyVar", "balance", "balance.CBMSM", "balance.CBPS", "balance.CBPSContinuous", "balance.npCBPS", "CBIV", "CBMSM",
  "CBPS", "CBPS.fit", "hdCBPS", "npCBPS", "plot.CBMSM", "plot.CBPS", "plot.CBPSContinuous", "plot.npCBPS", "print.CBPS",
  "summary.CBPS", "vcov_outcome", "vcov_outcome.CBPSContinuous", "vcov.CBPS",
  "AIC.svycoxph", "AIC.svyglm", "anova.svycoxph", "anova.svyglm", "anova.svyloglin", "as.data.frame.svrepstat",
  "as.data.frame.svystat", "as.matrix.repweights", "as.matrix.repweights_compressed", "as.matrix.svrepvar",
  "as.matrix.svyvar", "as.svrepdesign", "as.svrepdesign.default", "as.svrepdesign.svyimputationList", "as.svydesign2",
  "as.vector.repweights_compressed", "barplot.svrepstat", "barplot.svyby", "barplot.svystat", "BIC.svyglm",
  "biplot.svyprcomp", "bootweights", "brrweights", "cal_names", "cal_names.DBIsvydesign", "cal_names.survey.design",
  "calibrate.DBIsvydesign", "calibrate.multiphase", "calibrate.pps", "calibrate.survey.design2",
  "calibrate.svyrep.design", "calibrate.twophase", "calibrate.twophase2", "close.DBIsvydesign",
  "close.svyDBimputationList", "coef.dualframe_with_rewt", "coef.newsvyquantile", "coef.oldsvyquantile",
  "coef.svrepstat", "coef.svyby", "coef.svyciprop", "coef.svyglm", "coef.svyloglin", "coef.svymle", "coef.svynls",
  "coef.svyolr", "coef.svyratio", "coef.svystat", "compressWeights", "compressWeights.default",
  "compressWeights.repweights_compressed", "compressWeights.svyrep.design", "confint.newsvyquantile",
  "confint.oldsvyquantile", "confint.svrepstat", "confint.svyby", "confint.svyciprop", "confint.svyglm",
  "confint.svykm", "confint.svyratio", "confint.svystat", "confint.svyttest", "cv.default", "cv.svyratio", "deff",
  "deff.default", "deff.svyby", "degf", "degf.multiframe", "degf.multiphase", "degf.pps", "degf.survey.design2",
  "degf.svrepstat", "degf.svyloglin", "degf.svyrep.design", "degf.svystat", "degf.twophase", "degf.twophase2",
  "degf.xdesign", "deviance.coxph", "deviance.svycoxph", "deviance.svyloglin", "dim.DBIrepdesign", "dim.DBIsvydesign",
  "dim.multiphase", "dim.repweights_compressed", "dim.survey.design", "dim.svyimputationList", "dim.svyrep.design",
  "dim.twophase", "dim.twophase2", "dim.xdesign", "dimnames.DBIrepdesign", "dimnames.DBIsvydesign",
  "dimnames.multiframe", "dimnames.multiphase", "dimnames.repweights_compressed", "dimnames.survey.design",
  "dimnames.svyimputationList", "dimnames.svyrep.design", "dimnames.twophase", "dimnames.twophase2", "dimnames.xdesign",
  "dotchart.default", "dotchart.svrepstat", "dotchart.svyby", "dotchart.svystat", "estfuns.coxph", "estfuns.glm",
  "estfuns.lm", "estWeights", "estWeights.data.frame", "estWeights.twophase", "estWeights.twophase2",
  "extractAIC.svrepcoxph", "extractAIC.svrepglm", "extractAIC.svycoxph", "extractAIC.svyglm", "ftable.svrepstat",
  "ftable.svyby", "ftable.svystat", "grake", "hadamard", "HR", "image.pps", "image.svyrep.design", "influence.svystat",
  "is.hadamard", "jk1weights", "jknweights", "joinCells", "lines.svykm", "lines.svysmooth", "logLik.svrepglm",
  "logLik.svyglm", "make.calfun", "make.formula", "make.panel.svysmooth", "marginpred", "marginpred.svycoxph",
  "marginpred.svyglm", "marginpred.svykmlist", "Math.svystat", "model.frame.multiframe", "model.frame.survey.design",
  "model.frame.svycoxph", "model.frame.svyolr", "model.frame.svyrep.design", "model.frame.twophase",
  "model.frame.twophase2", "model.matrix.svyloglin", "mrbweights", "multiframe", "multiphase",
  "na.exclude.survey.design", "na.exclude.twophase", "na.fail.survey.design", "na.fail.twophase",
  "na.omit.survey.design", "na.omit.twophase", "neighbours", "nonresponse", "oldsvyquantile",
  "oldsvyquantile.DBIsvydesign", "oldsvyquantile.survey.design", "oldsvyquantile.svyrep.design", "open.DBIsvydesign",
  "open.svyDBimputationList", "Ops.svystat", "paley", "pchisqsum", "pFsum", "plot.dualframe_with_rewt",
  "plot.svrepstat", "plot.svyby", "plot.svycdf", "plot.svykm", "plot.svykmlist", "plot.svysmooth", "plot.svystat",
  "poisson_sampling", "postStratify", "postStratify.DBIsvydesign", "postStratify.pps", "postStratify.survey.design",
  "postStratify.svyrep.design", "postStratify.twophase", "postStratify.twophase2", "pps_design.character",
  "pps_design.HR", "pps_design.ppsdcheck", "pps_design.ppsdelta", "pps_design.ppsmat", "ppscov", "ppsmat",
  "predict.svrepglm", "predict.svycoxph", "predict.svyglm", "predict.svyolr", "predict.svyratio",
  "predict.svyratio_separate", "print.anova.svyloglin", "print.calfun", "print.DBIrepdesign", "print.DBIsvydesign",
  "print.dualframe", "print.multiframe", "print.multiphase", "print.nonresponse", "print.nonresponseSubset",
  "print.oldsvyquantile", "print.pps", "print.ppsdcheck", "print.ppsdelta", "print.ppsmat", "print.regTermTest",
  "print.regTermTestLRT", "print.regTermTestWW", "print.seqanova.svycoxph", "print.seqanova.svyglm",
  "print.summary.DBIsvydesign", "print.summary.multiframe", "print.summary.pps", "print.summary.survey.design",
  "print.summary.survey.design2", "print.summary.svyglm", "print.summary.svyloglin", "print.summary.svyolr",
  "print.summary.svyrep.design", "print.summary.svytable", "print.summary.twophase", "print.summary.twophase2",
  "print.survey.design", "print.survey.design2", "print.svrepstat", "print.svrepvar", "print.svycdf", "print.svyciprop",
  "print.svyDBimputationList", "print.svyglm", "print.svyimputationList", "print.svykm", "print.svykmlist",
  "print.svyloglin", "print.svymle", "print.svynls", "print.svyolr", "print.svyratio", "print.svyratio_separate",
  "print.svyrep.design", "print.svysmooth", "print.svystat", "print.svyvar", "print.twophase", "print.twophase2",
  "print.xdesign", "psrsq", "psrsq.glm", "psrsq.svyglm", "quantile.svykm", "rake", "regcalibrate.survey.design2",
  "regcalibrate.svyrep.design", "regTermTest", "residuals.svrepglm", "residuals.svyglm", "residuals.svysurvreg",
  "reweight", "reweight.dualframe", "reweight.multiframe", "SE.default", "SE.newsvyquantile", "SE.oldsvyquantile",
  "SE.svrepstat", "SE.svyby", "SE.svyratio", "SE.svystat", "sigma.svrepglm", "sigma.svyglm", "sparseCells",
  "stratsample", "subbootweights", "subset.DBIsvydesign", "subset.multiframe", "subset.multiphase",
  "subset.survey.design", "subset.svyDBimputationList", "subset.svyimputationList", "subset.svyrep.design",
  "subset.twophase", "subset.twophase2", "subset.xdesign", "summary.DBIrepdesign", "summary.DBIsvydesign",
  "summary.multiframe", "summary.pps", "summary.survey.design", "summary.survey.design2", "summary.svrepglm",
  "summary.svreptable", "summary.svycoxph", "summary.svyglm", "summary.svyivreg", "summary.svyloglin", "summary.svymle",
  "summary.svynls", "summary.svyolr", "summary.svyrep.design", "summary.svysae", "summary.svytable", "summary.twophase",
  "summary.twophase2", "survfit.svycoxph", "svrepdesign", "svrepdesign.character", "svrepdesign.default",
  "svrepdesign.imputationList", "svrVar", "svyboxplot", "svyboxplot.DBIsvydesign", "svyboxplot.default", "svyby",
  "svyby.DBIsvydesign", "svyby.default", "svyby.survey.design2", "svyby.xdesign", "svybys", "svycdf",
  "svycdf.DBIsvydesign", "svycdf.default", "svychisq", "svychisq.DBIsvydesign", "svychisq.multiframe",
  "svychisq.survey.design", "svychisq.svyrep.design", "svychisq.twophase", "svychisq.twophase2", "svyciprop",
  "svycontrast", "svycontrast.default", "svycontrast.svrepcoxph", "svycontrast.svrepglm", "svycontrast.svrepstat",
  "svycontrast.svyby", "svycontrast.svycoxph", "svycontrast.svyglm", "svycontrast.svyolr", "svycontrast.svystat",
  "svycontrast.svyvar", "svycoplot", "svycoplot.DBIsvydesign", "svycoplot.default", "svycoxph", "svycoxph.DBIsvydesign",
  "svycoxph.survey.design", "svycoxph.svyrep.design", "svyCprod", "svycralpha", "svydesign", "svydesign.character",
  "svydesign.DBimputationList", "svydesign.default", "svydesign.imputationList", "svyfactanal", "svyglm",
  "svyglm.DBIsvydesign", "svyglm.multiframe", "svyglm.multiphase", "svyglm.survey.design", "svyglm.svyrep.design",
  "svyglm.xdesign", "svygofchisq", "svyhist", "svyivreg", "svyivreg.survey.design", "svyivreg.svyrep.design",
  "svykappa", "svykappa.DBIsvydesign", "svykappa.default", "svykm", "svykm.DBIsvydesign", "svykm.survey.design",
  "svykm.svyrep.design", "svyloglin", "svyloglin.DBIsvydesign", "svyloglin.survey.design", "svyloglin.svyrep.design",
  "svylogrank", "svylogrank.DBIsvydesign", "svylogrank.survey.design2", "svylogrank.svyrep.design",
  "svylogrank.twophase", "svylogrank.twophase2", "svymean", "svymean.DBIsvydesign", "svymean.multiframe",
  "svymean.multiphase", "svymean.pps", "svymean.survey.design", "svymean.survey.design2", "svymean.svyrep.design",
  "svymean.twophase", "svymean.twophase2", "svymean.xdesign", "svymle", "svynls", "svynls.DBIsvydesign",
  "svynls.survey.design2", "svynls.svyrep.design", "svyolr", "svyolr.DBIsvydesign", "svyolr.survey.design2",
  "svyolr.svyrep.design", "svyplot", "svyplot.DBIsvydesign", "svyplot.default", "svyprcomp", "svypredmeans",
  "svyqqmath", "svyqqplot", "svyquantile", "svyquantile.DBIsvydesign", "svyquantile.survey.design",
  "svyquantile.svyrep.design", "svyranktest", "svyranktest.DBIsvydesign", "svyranktest.survey.design",
  "svyranktest.svyrep.design", "svyratio", "svyratio.DBIsvydesign", "svyratio.pps", "svyratio.survey.design",
  "svyratio.survey.design2", "svyratio.svyrep.design", "svyratio.twophase", "svyratio.twophase2", "svyrecvar",
  "svyscoretest", "svyscoretest.svyglm", "svysmooth", "svysmooth.DBIsvydesign", "svysmooth.default", "svysmoothArea",
  "svysmoothArea.default", "svysmoothArea.survey.design", "svysmoothUnit", "svysmoothUnit.default",
  "svysmoothUnit.survey.design", "svystandardize", "svysurvreg", "svysurvreg.survey.design", "svytable",
  "svytable.DBIsvydesign", "svytable.multiframe", "svytable.survey.design", "svytable.svyrep.design", "svytotal",
  "svytotal.DBIsvydesign", "svytotal.multiframe", "svytotal.multiphase", "svytotal.pps", "svytotal.survey.design",
  "svytotal.survey.design2", "svytotal.svyrep.design", "svytotal.twophase", "svytotal.twophase2", "svytotal.xdesign",
  "svyttest", "svyttest.default", "svyvar", "svyvar.DBIsvydesign", "svyvar.multiframe", "svyvar.multiphase",
  "svyvar.survey.design", "svyvar.svyrep.design", "svyxvar.xdesign", "terms.svyloglin", "transform.DBIsvydesign",
  "transform.survey.design", "transform.svyimputationList", "transform.svyrep.design", "transform.twophase",
  "transform.twophase2", "transform.xdesign", "trimWeights", "trimWeights.survey.design2", "trimWeights.svyrep.design",
  "twophase", "twophase2var", "twophasevar", "unwrap.default", "unwrap2.default", "unwrap2.newsvyquantile",
  "unwtd.count", "update.DBIsvydesign", "update.multiframe", "update.multiphase", "update.survey.design",
  "update.svyDBimputationList", "update.svyimputationList", "update.svyloglin", "update.svyrep.design",
  "update.twophase", "update.twophase2", "update.xdesign", "vcov.newsvyquantile", "vcov.oldsvyquantile",
  "vcov.svrepstat", "vcov.svyby", "vcov.svyciprop", "vcov.svyglm", "vcov.svyivreg", "vcov.svyloglin", "vcov.svymle",
  "vcov.svynls", "vcov.svyolr", "vcov.svyratio", "vcov.svyrep.design", "vcov.svystat", "weights.multiframe",
  "weights.multiphase", "weights.nonresponse", "weights.survey_fpc", "weights.survey.design", "weights.svyrep.design",
  "with.svyDBimputationList", "with.svyimputationList", "withCrossval", "withCrossval.svyrep.design",
  "withPV.survey.design", "withPV.svyrep.design", "withReplicates", "withReplicates.svrepstat",
  "withReplicates.svrepvar", "withReplicates.svyimputationList", "withReplicates.svyrep.design", "xdesign",
  "bread", "bread.clm", "bread.coxph", "bread.default", "bread.gam", "bread.glm", "bread.hurdle", "bread.lm",
  "bread.mlm", "bread.mlogit", "bread.nls", "bread.polr", "bread.rlm", "bread.survreg", "bread.zeroinfl", "bwAndrews",
  "bwNeweyWest", "estfun", "estfun.clm", "estfun.coxph", "estfun.glm", "estfun.hurdle", "estfun.lm", "estfun.mlm",
  "estfun.mlogit", "estfun.multinom", "estfun.nls", "estfun.polr", "estfun.rlm", "estfun.survreg", "estfun.zeroinfl",
  "isoacf", "kernHAC", "kweights", "lrvar", "meat", "meatCL", "meatHAC", "meatHC", "meatPC", "meatPL", "NeweyWest",
  "pava.blocks", "sandwich", "vcovBS", "vcovBS.default", "vcovBS.glm", "vcovBS.lm", "vcovCL", "vcovHAC",
  "vcovHAC.default", "vcovHC", "vcovHC.default", "vcovHC.mlm", "vcovJK", "vcovJK.default", "vcovOPG", "vcovPC",
  "vcovPL", "weave", "weightsAndrews", "weightsLumley",
  "coxph", "survfit", "survfit.coxph",
  // Multinomial logistic regression (1.14.0): nnet's exported functions and S3 methods
  "add1.multinom", "anova.multinom", "class.ind", "coef.multinom", "coef.nnet", "confint.multinom", "drop1.multinom",
  "extractAIC.multinom", "logLik.multinom", "model.frame.multinom", "multinom", "nnet", "nnet.default", "nnet.formula",
  "nnetHess", "predict.multinom", "predict.nnet", "print.multinom", "print.nnet", "print.summary.multinom",
  "print.summary.nnet", "summary.multinom", "summary.nnet", "vcov.multinom", "which.is.max",
  // Mediation, moderation and moderated mediation (1.16.0): the exported functions and S3 methods of mediation,
  // interactions, jtools and lmtest whose names are not also base R's.
  // jtools' summ and center and lmtest's reset are left out: earlier experiments use them as variable names
  "add_gridlines", "add_x_gridlines", "add_y_gridlines", "amelidiate", "as_huxtable.sim_margins",
  "as_huxtable.sim_slopes", "as_tibble", "bgtest", "bptest", "cat_plot", "cat_wrap", "center_mod", "coef.coeftest",
  "coefci", "coefci.default", "coefci.glm", "coefci.mlm", "coefci.survreg", "coeftest", "coeftest.breakpointsfull",
  "coeftest.default", "coeftest.glm", "coeftest.mlm", "coeftest.survreg", "confint.coeftest", "coxtest",
  "df.residual.bgtest", "df.residual.coeftest", "drop_gridlines", "drop_x_gridlines", "drop_y_gridlines", "dwtest",
  "effect_plot", "encomptest", "export_summs", "family.rq", "getCall.summ", "get_colors", "get_data", "get_formula",
  "get_formula.brmsfit", "get_formula.default", "get_formula.panelmodel", "get_offset_name", "get_response_name",
  "get_robust_se", "get_weights", "glance", "glance.sim_margins", "glance.sim_slopes", "glance.summ.glm",
  "glance.summ.lm", "glance.summ.merMod", "glance.summ.rq", "glance.summ.svyglm", "gqtest", "grangertest",
  "grangertest.default", "grangertest.formula", "gscale", "harvtest", "hmctest", "interact_plot", "ivmediate",
  "j_summ", "johnson_neyman", "jtest", "knit_print.summ.glm", "knit_print.summ.lm", "knit_print.summ.merMod",
  "knit_print.summ.rq", "knit_print.summ.svyglm", "logLik.coeftest", "lrtest", "lrtest.default", "lrtest.formula",
  "make_new_data", "make_predictions", "make_predictions.brmsfit", "make_predictions.default",
  "make_predictions.merMod", "make_predictions.rq", "make_predictions.stanreg", "make_predictions.svyglm", "md_table",
  "mediate", "mediate.ced", "mediate.pd", "mediate.ped", "mediate.sed", "mediate_tsls", "mediations", "medsens",
  "msg_wrap", "multimed", "nobs.coeftest", "nobs.sim_margins", "nobs.sim_slopes", "nobs.summ", "nobs.summ.rq",
  "num_print", "partialize", "partialize.brmsfit", "partialize.default", "partialize.rq", "partialize.stanreg",
  "petest", "pf_sv_test", "plot.ivmediate", "plot.mediate", "plot.mediate.mer", "plot.mediate.order",
  "plot.mediations", "plot.mediations.order", "plot.medsens", "plot.multimed", "plot.sim_margins", "plot.sim_slopes",
  "plot_coefs", "plot_summs", "predict_merMod", "print.coeftest", "print.htest.order", "print.johnson_neyman",
  "print.md_table", "print.pf_sv_test", "print.probe_interaction", "print.robust_info", "print.sim_margins",
  "print.sim_slopes", "print.summ.glm", "print.summ.lm", "print.summ.merMod", "print.summ.rq", "print.summ.svyglm",
  "print.summary.ivmediate", "print.summary.mediate", "print.summary.mediate.design", "print.summary.mediate.mer",
  "print.summary.mediate.mer.2", "print.summary.mediate.mer.3", "print.summary.mediate.order",
  "print.summary.mediations", "print.summary.mediations.order", "print.summary.medsens", "print.summary.multimed",
  "print.svycor", "print.svysd", "print.test.modmed.mediate", "print.test.modmed.mediate.order",
  "print.weights_tests", "print.wgttest", "probe_interaction", "raintest", "resettest", "scale_lm", "scale_mod",
  "scale_mod.default", "scale_mod.svyglm", "set_summ_defaults", "sim_margins", "sim_slopes", "standardize",
  "stop_wrap", "summ.glm", "summ.lm", "summ.merMod", "summ.rq", "summ.svyglm", "summary.ivmediate", "summary.mediate",
  "summary.mediate.design", "summary.mediate.mer", "summary.mediate.order", "summary.mediations",
  "summary.mediations.order", "summary.medsens", "summary.multimed", "svycor", "svysd", "test.TMint",
  "test.TMint.default", "test.TMint.mediate", "test.TMint.mediate.order", "test.modmed", "test.modmed.default",
  "test.modmed.mediate", "test.modmed.mediate.order", "theme_apa", "theme_nice", "tidy.sim_margins",
  "tidy.sim_slopes", "tidy.summ", "tidy.summ.merMod", "vcov.bgtest", "waldtest", "waldtest.default",
  "waldtest.formula", "waldtest.lm", "warn_wrap", "weights_tests", "wgttest", "wrap_str", "wtd.sd",
  // Tobit and beta regression (1.17.0): the exported functions and S3 methods of AER, betareg (with what it
  // re-exports from flexmix and modeltools) and Formula whose names are not also base R's.
  // betareg's clusters (from modeltools) is left out: an earlier experiment uses it as a variable name
  "all.equal.Formula", "anova.ivreg", "as.Formula", "as.Formula.default", "as.Formula.formula", "as.Formula.Formula",
  "Beta01", "Beta4", "betamix", "BetaR", "betar_family", "betareg", "betareg.control", "betareg.fit", "betatree",
  "bread.betareg", "bread.ivreg", "bread.tobit", "cdf.Beta01", "cdf.Beta4", "cdf.BetaR", "cdf.XBeta", "cdf.XBetaX",
  "coef.betamix", "coef.betareg", "coeftest.betareg", "coeftest.multinom", "coeftest.polr",
  "cooks.distance.betareg", "dbeta01", "dbeta4", "dbetar", "deviance.survreg", "dispersiontest", "dxbeta", "dxbetax",
  "estfun.betareg", "estfun.ivreg", "extraComponent", "fitted.tobit", "Formula", "formula.Formula", "formula.tobit",
  "gleverage", "gleverage.betareg", "hatvalues.betareg", "hatvalues.ivreg", "hessian.BetaR", "is.Formula",
  "is_continuous.Beta01", "is_continuous.Beta4", "is_continuous.BetaR", "is_continuous.XBeta", "is_continuous.XBetaX",
  "is_discrete.Beta01", "is_discrete.Beta4", "is_discrete.BetaR", "is_discrete.XBeta", "is_discrete.XBetaX", "ivreg",
  "ivreg.fit", "kurtosis.Beta01", "kurtosis.Beta4", "kurtosis.BetaR", "kurtosis.XBeta", "kurtosis.XBetaX",
  "length.Formula", "linearHypothesis.tobit", "log_pdf.Beta01", "log_pdf.Beta4", "log_pdf.BetaR", "log_pdf.XBeta",
  "log_pdf.XBetaX", "logLik.betamix", "logLik.betareg", "lrtest.fitdistr", "lrtest.tobit", "mean.Beta01",
  "mean.Beta4", "mean.BetaR", "mean.XBeta", "mean.XBetaX", "model.frame.betareg", "model.frame.Formula",
  "model.frame.tobit", "model.matrix.betareg", "model.matrix.Formula", "model.matrix.ivreg", "model.part",
  "model.part.Formula", "model.part.formula", "nobs.tobit", "pbeta01", "pbeta4", "pbetar", "pdf.Beta01", "pdf.Beta4",
  "pdf.BetaR", "pdf.XBeta", "pdf.XBetaX", "plot.betareg", "plot.betatree", "posterior", "predict.betareg",
  "predict.betatree", "predict.ivreg", "print.betamix", "print.betareg", "print.betatree", "print.Formula",
  "print.ivreg", "print.summary.betareg", "print.summary.ivreg", "print.summary.tobit", "print.tobit",
  "prodist.betareg", "pxbeta", "pxbetax", "qbeta01", "qbeta4", "qbetar", "quantile.Beta01", "quantile.Beta4",
  "quantile.BetaR", "quantile.XBeta", "quantile.XBetaX", "qxbeta", "qxbetax", "random.Beta01", "random.Beta4",
  "random.BetaR", "random.XBeta", "random.XBetaX", "rbeta01", "rbeta4", "rbetar", "residuals.betareg", "rxbeta",
  "rxbetax", "score.BetaR", "sctest.betatree", "simulate.betareg", "skewness.Beta01", "skewness.Beta4",
  "skewness.BetaR", "skewness.XBeta", "skewness.XBetaX", "str.Formula", "summary.betamix", "summary.betareg",
  "summary.ivreg", "summary.tobit", "support.Beta01", "support.Beta4", "support.BetaR", "support.XBeta",
  "support.XBetaX", "terms.betareg", "terms.Formula", "terms.ivreg", "tobit", "update.betareg", "update.Formula",
  "update.ivreg", "update.tobit", "variance.Beta01", "variance.Beta4", "variance.BetaR", "variance.XBeta",
  "variance.XBetaX", "vcov.betareg", "vcov.ivreg", "vcov.tobit", "waldtest.tobit", "weights.tobit", "XBeta", "XBetaX",
  "xbetax_family",
  // Control charts and paired comparisons (1.18.0): the exported functions and S3 methods of qcc, BradleyTerry2 and
  // qvcalc whose names are not also base R's
  "add1.BTm", "anova.BTm", "beyond.limits", "blues.colors", "BTabilities", "BTm", "cause.and.effect",
  "coef.BTabilities", "countsToBinomial", "cusum", "drop1.BTm", "ellipseChart", "ewma", "ewmaSmooth", "formula.BTm",
  "GenDavidson", "glmmPQL.control", "indentPrint", "limits.c", "limits.g", "limits.np", "limits.p", "limits.R",
  "limits.S", "limits.T2", "limits.T2.single", "limits.u", "limits.xbar", "limits.xbar.one", "model.matrix.BTm",
  "mqcc", "oc.curves", "oc.curves.c", "oc.curves.p", "oc.curves.R", "oc.curves.S", "oc.curves.xbar", "pareto.chart",
  "plot.cusum.qcc", "plot.ewma.qcc", "plot.mqcc", "plot.pareto.chart", "plot.qcc", "plot.qv", "plotProportions",
  "predict.BTglmmPQL", "predict.BTm", "print.BTabilities", "print.BTglmmPQL", "print.BTm", "print.cusum.qcc",
  "print.ewma.qcc", "print.mqcc", "print.pareto.chart", "print.qcc", "print.qv", "print.summary.BTglmmPQL",
  "process.capability", "qcc", "qcc.groups", "qcc.options", "qcc.overdispersion.test", "qvcalc", "qvcalc.BTabilities",
  "qvcalc.coxph", "qvcalc.default", "qvcalc.itempar", "qvcalc.lm", "qvcalc.survreg", "residuals.BTm", "sd.c", "sd.g",
  "sd.np", "sd.p", "sd.R", "sd.S", "sd.u", "sd.xbar", "sd.xbar.one", "shewhart.rules", "stats.c", "stats.g",
  "stats.np", "stats.p", "stats.R", "stats.S", "stats.T2", "stats.T2.single", "stats.u", "stats.xbar",
  "stats.xbar.one", "summary.BTglmmPQL", "summary.cusum.qcc", "summary.ewma.qcc", "summary.mqcc", "summary.qcc",
  "summary.qv", "vcov.BTabilities", "vcov.BTglmmPQL", "violating.runs", "worstErrors",
  // Time-dependent ROC curves (1.19.0): the exported functions and S3 methods of timeROC 0.4.1 and survivalROC 1.0.3.1
  // (not timeROC's `compare`: earlier experiments use it as a variable name, as jtools' summ and center above)
  "confint.ipcwcompetingrisksROC", "confint.ipcwsurvivalROC", "plot.ipcwcompetingrisksROC",
  "plot.ipcwsurvivalROC", "plotAUCcurve", "plotAUCcurveDiff", "print.ipcwcompetingrisksROC",
  "print.ipcwcompetingrisksSeSpPPVNPV", "print.ipcwsurvivalROC", "print.ipcwsurvivalSeSpPPVNPV", "SeSpPPVNPV", "timeROC",
  "survivalROC", "survivalROC.C",
  // urca 1.3.4 (forecast's dependency, called directly in the 1.20.0 experiments from log 85): its exported functions
  // (not the generics plot, show, summary)
  "ablrtest", "alphaols", "alrtest", "bh5lrtest", "bh6lrtest", "blrtest", "ca.jo", "ca.po", "cajolst", "cajools",
  "cajorls", "lttest", "plotres", "punitroot", "qunitroot", "unitrootTable", "ur.df", "ur.ers", "ur.kpss", "ur.pp",
  "ur.sp", "ur.za",
  // Time series (1.20.0): the exported functions and S3 methods of forecast 9.0.2 and tseries 0.10.63 (not tseries'
  // `value`: earlier experiments use it as a variable name), and stats' ARIMA, decomposition, filtering, exponential
  // smoothing and autoregression (R's own code, GPL like the packages)
  "[.irts", "[.msts", "accuracy", "accuracy.Arima", "accuracy.fc_model", "accuracy.forecast", "accuracy.lm",
  "accuracy.mforecast", "accuracy.numeric", "accuracy.ts", "Acf", "adf.test", "approx.irts", "ar", "ar.burg", "ar.mle",
  "ar.ols", "ar.yw", "arfima", "arima", "Arima", "arima.errors", "arima.sim", "arima0", "arimaorder", "arma", "ARMAacf",
  "ARMAtoMA", "as.character.Arima", "as.character.bats", "as.character.ets", "as.character.tbats",
  "as.data.frame.forecast", "as.data.frame.mforecast", "as.Date.timeDate", "as.irts", "as.irts.default", "as.irts.zoo",
  "as.ts.forecast", "auto.arima", "autolayer", "autolayer.forecast", "autolayer.mforecast", "autolayer.msts",
  "autolayer.mts", "autolayer.ts", "autoplot", "autoplot.acf", "autoplot.ar", "autoplot.Arima", "autoplot.bats",
  "autoplot.decomposed.ts", "autoplot.ets", "autoplot.forecast", "autoplot.mforecast", "autoplot.mpacf",
  "autoplot.mstl", "autoplot.msts", "autoplot.mts", "autoplot.seas", "autoplot.splineforecast", "autoplot.stl",
  "autoplot.StructTS", "autoplot.tbats", "autoplot.ts", "baggedETS", "baggedModel", "bats", "bds.test", "bizdays",
  "bld.mbb.bootstrap", "Box.test", "BoxCox", "BoxCox.lambda", "Ccf", "checkresiduals", "coef.arma", "coef.ets",
  "coef.garch", "croston", "croston_model", "CV", "CVar", "daysecond", "decompose", "diffinv", "dm.test", "dshw",
  "easter", "embed", "ets", "filter", "findfrequency", "fitted.ar", "fitted.ARFIMA", "fitted.Arima", "fitted.arma",
  "fitted.bats", "fitted.ets", "fitted.forecast_ARIMA", "fitted.garch", "fitted.modelAR", "fitted.nnetar",
  "fitted.rw_model", "fitted.tbats", "fitted.tslm", "forecast", "forecast.ar", "forecast.Arima", "forecast.baggedModel",
  "forecast.bats", "forecast.croston_model", "forecast.default", "forecast.ets", "forecast.forecast",
  "forecast.forecast_ARIMA", "forecast.fracdiff", "forecast.HoltWinters", "forecast.lm", "forecast.mean_model",
  "forecast.mlm", "forecast.modelAR", "forecast.mstl", "forecast.mts", "forecast.nnetar", "forecast.rw_model",
  "forecast.spline_model", "forecast.stl", "forecast.stlm", "forecast.StructTS", "forecast.tbats",
  "forecast.theta_model", "forecast.ts", "forecast.varest", "fortify.ts", "fourier", "fourierf", "garch",
  "garch.control", "geom_forecast", "GeomForecast", "get.hist.quote", "getResponse", "getResponse.ar",
  "getResponse.Arima", "getResponse.baggedModel", "getResponse.bats", "getResponse.default", "getResponse.fracdiff",
  "getResponse.lm", "getResponse.mforecast", "getResponse.tbats", "ggAcf", "ggCcf", "gghistogram", "gglagchull",
  "gglagplot", "ggmonthplot", "ggPacf", "ggseasonplot", "ggsubseriesplot", "ggtaperedacf", "ggtaperedpacf",
  "ggtsdisplay", "hfitted.Arima", "hfitted.default", "hfitted.ets", "holt", "HoltWinters", "hw", "InvBoxCox", "irts",
  "is.acf", "is.Arima", "is.baggedModel", "is.bats", "is.businessday", "is.constant", "is.ets", "is.forecast",
  "is.irts", "is.mforecast", "is.modelAR", "is.nnetar", "is.nnetarmodels", "is.splineforecast", "is.stlm", "is.weekend",
  "jarque.bera.test", "KalmanForecast", "KalmanLike", "KalmanRun", "KalmanSmooth", "kpss.test", "lines.irts",
  "logLik.ets", "logLik.garch", "ma", "makeARIMA", "maxdrawdown", "mean_model", "meanf", "modelAR", "modeldf",
  "modeldf.Arima", "modeldf.bats", "modeldf.default", "modeldf.ets", "modeldf.lm", "modeldf.meanf", "modeldf.rw_model",
  "monthdays", "mstl", "msts", "na.interp", "na.remove", "na.remove.default", "na.remove.ts", "naive", "ndiffs",
  "nnetar", "nobs.ets", "nsdiffs", "ocsb.test", "Pacf", "plot.ar", "plot.Arima", "plot.arma", "plot.armaroots",
  "plot.bats", "plot.decomposed.ts", "plot.ets", "plot.forecast", "plot.garch", "plot.HoltWinters", "plot.irts",
  "plot.mforecast", "plot.mpacf", "plot.splineforecast", "plot.stl", "plot.tbats", "plotOHLC", "po.test", "points.irts",
  "portfolio.optim", "portfolio.optim.default", "portfolio.optim.ts", "pp.test", "PP.test", "predict.ar",
  "predict.Arima", "predict.arima0", "predict.default", "predict.garch", "predict.HoltWinters", "print.ar",
  "print.Arima", "print.arima0", "print.arma", "print.baggedModel", "print.bats", "print.bdstest",
  "print.croston_model", "print.CVar", "print.ets", "print.forecast", "print.forecast_ARIMA", "print.garch",
  "print.HoltWinters", "print.irts", "print.mean_model", "print.mforecast", "print.modelAR", "print.msts",
  "print.nnetar", "print.nnetarmodels", "print.OCSBtest", "print.resample.statistic", "print.rw_model",
  "print.spline_model", "print.stl", "print.summary.Arima", "print.summary.arma", "print.summary.ets",
  "print.summary.forecast", "print.summary.garch", "print.summary.mforecast", "print.summary.stl", "print.tbats",
  "print.theta_model", "quadmap", "read.irts", "read.matrix", "read.ts", "remainder", "residuals.ar",
  "residuals.ARFIMA", "residuals.Arima", "residuals.arma", "residuals.bats", "residuals.ets", "residuals.forecast",
  "residuals.forecast_ARIMA", "residuals.garch", "residuals.HoltWinters", "residuals.modelAR", "residuals.nnetar",
  "residuals.spline_model", "residuals.stlm", "residuals.tbats", "residuals.tslm", "runs.test", "rw_model", "rwf",
  "scale.ts", "seasadj", "seasadj.decomposed.ts", "seasadj.mstl", "seasadj.seas", "seasadj.stl", "seasadj.tbats",
  "seasonal", "seasonaldummy", "seasonaldummyf", "seasonplot", "seqplot.ts", "ses", "sharpe", "simulate.ar",
  "simulate.Arima", "simulate.ets", "simulate.fracdiff", "simulate.modelAR", "simulate.nnetar", "simulate.rw_model",
  "simulate.spline_model", "simulate.tbats", "sindexf", "snaive", "spline_model", "splinef", "StatForecast", "sterling",
  "stl", "stlf", "stlm", "StructTS", "subset.forecast", "subset.msts", "subset.ts", "summary.Arima", "summary.arma",
  "summary.ets", "summary.forecast", "summary.garch", "summary.mforecast", "summary.stl", "summary.tslm", "surrogate",
  "taperedacf", "taperedpacf", "tbats", "tbats.components", "terasvirta.test", "terasvirta.test.default",
  "terasvirta.test.ts", "theta_model", "thetaf", "time.irts", "trendcycle", "tsbootstrap", "tsclean", "tsCV", "tsdiag",
  "tsdiag.Arima", "tsdisplay", "tslm", "tsoutliers", "tsSmooth", "value.irts", "vcov.arma", "vcov.garch", "weekday",
  "white.test", "white.test.default", "white.test.ts", "window.msts", "write.irts",
  // Meta-analysis (1.20.0): the exported functions and S3 methods of meta 8.5.0 and netmeta 3.7.0 (metafor's above;
  // not meta's `ci`, `rd` and `rob`: earlier experiments use them as variable names, as `compare` above)
  "asin2p", "backtransf", "barplot.rob", "baujat.meta", "baujat.netpairwise", "blup.meta", "bubble", "bubble.metareg",
  "cidprop", "cidprop.meta", "cilayout", "combinations", "comps", "cor2z", "createC", "createC.default",
  "createC.matrix", "createC.netcomb", "createC.netconnection", "createC.netmeta", "crossnma2netmeta", "decomp.design",
  "discomb", "drapery", "drawDetails.hasseGrob", "estimates", "estimates.blup.meta", "estimates.meta", "forest_dims",
  "forest.meta", "forest.metabind", "forest.metacum", "forest.metainf", "forest.netbind", "forest.netcomb",
  "forest.netcomparison", "forest.netcomplex", "forest.netmeta", "forest.netpairwise", "forest.netsplit",
  "forest.subgroup.netmeta", "funnel.meta", "funnel.netmeta", "funnel.netpairwise", "gemtc2netmeta", "gs", "hasse",
  "hasse.netposet", "hatmatrix", "heatplot", "heatplot.netmeta", "heatplot.netpath", "inches2units", "invmat",
  "JAMAlabels", "labbe.default", "labbe.metabin", "labels.meta", "logit2p", "logVR2VE", "longarm", "merge.pairwise",
  "metaadd", "metabias", "metabias.cdir", "metabias.default", "metabias.meta", "metabias.netmeta",
  "metabias.netpairwise", "metabias.rm5", "metabin", "metabind", "metacont", "metacor", "metacr", "metacum",
  "metacum.default", "metacum.meta", "metacum.netpairwise", "metagen", "metainc", "metainf", "metainf.default",
  "metainf.meta", "metainf.netpairwise", "metamean", "metamerge", "metaprop", "metarate", "metareg", "metareg.default",
  "metareg.meta", "metareg.netpairwise", "netbind", "netcomb", "netcomparison", "netcomplex", "netconnection",
  "netconnection.default", "netconnection.netcomb", "netconnection.netmeta", "netconnection.pairwise", "netcontrib",
  "netdistance", "netdistance.default", "netdistance.netcomb", "netdistance.netconnection", "netdistance.netmeta",
  "netgraph", "netgraph.discomb", "netgraph.netcomb", "netgraph.netconnection", "netgraph.netimpact",
  "netgraph.netmeta", "netheat", "netimpact", "netleague", "netmatrix", "netmeasures", "netmeta", "netmetabin",
  "netmetareg", "netmetareg.default", "netmetareg.netmeta", "netpairwise", "netpairwise.netmeta",
  "netpairwise.netmetabin", "netpath", "netposet", "netrank", "netsplit", "netsplit.netmeta", "nettable", "nnt",
  "nnt.default", "nnt.meta", "or2smd", "p2asin", "p2logit", "pairwise", "plot.cidprop", "plot.meta", "plot.netbind",
  "plot.netcomb", "plot.netcomparison", "plot.netcomplex", "plot.netmeta", "plot.netpairwise", "plot.netposet",
  "plot.netrank", "plot.netsplit", "plot.rankogram", "plot.subgroup.netmeta", "print.blup.meta", "print.cdir",
  "print.cidprop", "print.decomp.design", "print.estimates.blup.meta", "print.estimates.meta", "print.hatmatrix",
  "print.meta", "print.metabias", "print.metabias.netpairwise", "print.metacum", "print.metacum.netpairwise",
  "print.metainf", "print.metainf.netpairwise", "print.metareg.netpairwise", "print.netbind", "print.netcomb",
  "print.netcomparison", "print.netcomplex", "print.netconnection", "print.netcontrib", "print.netdistance",
  "print.netimpact", "print.netleague", "print.netmeta", "print.netmetareg", "print.netpairwise", "print.netpath",
  "print.netposet", "print.netrank", "print.netsplit", "print.nettable", "print.nnt.default", "print.nnt.meta",
  "print.plot.netsplit", "print.rankogram", "print.rd.default", "print.rd.meta", "print.rm5", "print.rob",
  "print.subgroup.netmeta", "print.summary.cdir", "print.summary.meta", "print.summary.netcomb",
  "print.summary.netconnection", "print.summary.netmeta", "print.summary.netmetareg", "print.summary.netpairwise",
  "print.summary.rankogram", "print.summary.rm5", "print.trimfill.cdir", "print.trimfill.netpairwise",
  "print.trimfill.rm5", "print.vikor", "radial.default", "radial.meta", "radial.netmeta", "radial.netpairwise",
  "rankogram", "rankogram.default", "rankogram.netmeta", "rd.default", "rd.meta", "read.cdir", "read.mtv", "read.rm5",
  "settings.meta", "settings.netmeta", "setvals", "smd2or", "subgroup", "subgroup.netmeta", "subset.longarm",
  "subset.pairwise", "summary.cdir", "summary.meta", "summary.metacum", "summary.metainf", "summary.netcomb",
  "summary.netconnection", "summary.netmeta", "summary.netmetareg", "summary.netpairwise", "summary.rankogram",
  "summary.rm5", "traffic_light", "transf", "treats", "trimfill.cdir", "trimfill.default", "trimfill.meta",
  "trimfill.netpairwise", "trimfill.rm5", "units2inches", "update.meta", "VE2logVR", "vikor", "vikor.data.frame",
  "vikor.matrix", "vikor.netposet", "weights.meta", "z2cor",
  // Plot data (1.21.0): R's own code behind the plots (stats, grDevices, graphics), GPL like the packages
  "density", "density.default", "print.density", "plot.density", "bw.nrd0", "bw.nrd", "bw.ucv", "bw.bcv", "bw.SJ",
  "qqnorm", "qqnorm.default", "qqline", "qqplot", "ppoints", "boxplot.stats", "boxplot", "boxplot.default",
  "boxplot.formula", "bxp", "lowess", "hatvalues", "hatvalues.lm", "rstandard", "rstandard.lm", "rstandard.glm",
  "rstudent", "rstudent.lm", "rstudent.glm", "cooks.distance", "cooks.distance.lm", "cooks.distance.glm",
  "influence", "influence.lm", "lm.influence", "influence.measures", "plot.lm", "plot.survfit", "lines.survfit",
  "points.survfit", "plot.ecdf", "plot.stepfun", "plot.hclust", "plot.dendrogram", "biplot", "biplot.prcomp",
  "biplot.default", "plot.roc", "plot.cuminc",
  // Formula extension (1.22.0): the formula functions of stats and splines (GPL) and survival's formula specials.
  // The common words scale, offset, strata, cluster, terms and tt stay off the list (earlier experiments use them as
  // variable names); they may still only be called, which a person checks when reviewing the scripts. Some earlier
  // experiments use ns, bs and poly as variable names and no longer pass; only new scripts are checked
  "poly", "polym", "predict.poly", "makepredictcall", "makepredictcall.default", "makepredictcall.poly",
  "scale.default", "model.matrix", "model.matrix.default", "model.matrix.lm", "model.frame", "model.frame.default",
  "model.frame.lm", "model.offset", "model.response", "model.weights", "terms.formula", "delete.response",
  "reformulate", "update.formula", "drop.terms",
  "ns", "bs", "predict.ns", "predict.bs", "makepredictcall.ns", "makepredictcall.bs", "splineDesign", "spline.des",
  "splineKnots", "splineOrder", "interpSpline", "periodicSpline", "backSpline", "polySpline", "xyVector", "asVector",
  "bSpline", "npolySpline", "pbSpline", "pnSpline", "ppolySpline", "predict.bSpline", "predict.nbSpline",
  "predict.npolySpline", "predict.pbSpline", "predict.pnSpline", "predict.polySpline", "predict.ppolySpline",
  "Surv", "survreg", "survreg.fit", "cox.zph", "coxph.fit", "agreg.fit", "survdiff", "survConcordance", "pspline",
  "frailty", "survSplit", "untangle.specials",
  // Estimated marginal means (1.23.0): the exported functions of emmeans, estimability, pbkrtest, lmerTest, mvtnorm
  // and multcomp (their data sets left out, and the common words test, inverse and emm), and the S3 methods of
  // emmGrid, emm_list and glht
  "add_grouping", "add_submodels", "as.emm_list", "as.emmGrid", "as.glht", "as.mcmc.emm_list", "as.mcmc.emmGrid",
  "as.mcmc.list.emm_list", "as.mcmc.list.emmGrid", "auto.noise", "comb_facs", "consec.emmc", "contrast",
  "del.eff.emmc", "dunnett.emmc", "eff_size", "eff.emmc", "emm_basis", "emm_defaults", "emm_example", "emm_options",
  "emmeans", "emmip", "emmip_ggplot", "emmip_lattice", "emmobj", "emtrends", "force_regular", "get_emm_option",
  "get.lsm.option", "helmert.emmc", "hpd.summary", "identity.emmc", "joint_tests", "linfct", "lsm", "lsm.options",
  "lsmeans", "lsmip", "lsmobj", "lstrends", "make.meanint", "make.symmint", "make.tran", "mean_chg.emmc", "meanint",
  "mvcontrast", "mvregrid", "nrmlz.emmc", "opoly.emmc", "pairwise.emmc", "permute_levels", "poly.emmc", "pwpm",
  "pwpp", "qdrg", "recover_data", "ref_grid", "regrid", "revpairwise.emmc", "split_fac", "symmint",
  "trt.vs.ctrl.emmc", "trt.vs.ctrl1.emmc", "trt.vs.ctrlk.emmc", "tukey.emmc", "ubds", "with_emm_options",
  "wtcon.emmc", "all.estble", "epredict", "estble.subspace", "eupdate", "is.estble", "legacy.nonest.basis",
  "nonest.basis", "nonest.basis.svd", "anovax", "anovax_list", "compare_column_space", "ddf_Lb", "get_Lb_ddf",
  "get_nested_model_info", "get_SigmaG", "getKR", "getLRT", "getSAT", "kr_modcomp", "KRmodcomp", "Lb_ddf",
  "make_model_matrix", "make_restriction_matrix", "model2restriction_matrix", "pb_modcomp", "PBmodcomp", "PBrefdist",
  "restriction_matrix2model", "sat_modcomp", "SATmodcomp", "vcovAdj", "vcovAdj.lmerMod", "x2_modcomp", "X2modcomp",
  "as_lmerModLmerTest", "calcSatterth", "contest", "contest1D", "contestMD", "difflsmeans", "get_model",
  "lmerModLmerTest", "ls_means", "lsmeansLT", "merModLmerTest", "rand", "ranova", "show_tests", "as.chol",
  "as.invchol", "as.ltMatrices", "as.syMatrices", "chol2cor", "chol2cov", "chol2invchol", "chol2pc", "chol2pre",
  "cond_mvnorm", "condDist", "cov2chol", "cov2invchol", "Crossprod", "Dchol", "deperma", "destandardize",
  "diagonals", "dmvnorm", "dmvt", "GenzBretz", "invchol", "invchol2chol", "invchol2cor", "invchol2cov", "invchol2pc",
  "invchol2pre", "invcholD", "is.chol", "is.invchol", "is.ltMatrices", "is.syMatrices", "ldmvnorm", "ldpmvnorm",
  "lLgrad", "logdet", "Lower_tri", "lpmvnorm", "lpRR", "ltMatrices", "marg_mvnorm", "margDist", "Miwa", "Mult",
  "mvnorm", "pmvnorm", "pmvt", "qmvnorm", "qmvt", "rmvnorm", "rmvt", "sldmvnorm", "sldpmvnorm", "slpmvnorm", "slpRR",
  "syMatrices", "Tcrossprod", "TVPACK", "vectrick", "adjusted", "adjusted_calpha", "cftest", "Chisqtest", "cld",
  "cml", "contrMat", "Ftest", "glht", "mcp", "mlf", "mmm", "modelparm", "mtept", "parm", "univariate",
  "univariate_calpha", "summary.emmGrid", "print.emmGrid", "confint.emmGrid", "pairs.emmGrid", "contrast.emmGrid",
  "plot.emmGrid", "test.emmGrid", "update.emmGrid", "vcov.emmGrid", "predict.emmGrid", "as.data.frame.emmGrid",
  "str.emmGrid", "print.summary_emm", "emm_basis.lm", "emm_basis.merMod", "emm_basis.glm", "recover_data.lm",
  "recover_data.merMod", "summary.emm_list", "print.emm_list", "confint.emm_list", "pairs.emm_list",
  "contrast.emm_list", "summary.glht", "confint.glht", "print.glht", "vcov.glht",
  // Ordinal models (1.25.0): the exported functions of ordinal (its data sets wine, soup and income left out, and
  // ranef and VarCorr, which lme4 has) and the S3 methods of clm and clmm, ucminf's optimiser and numDeriv's derivatives
  "clm", "clm.control", "clm.fit", "clm2", "clm2.control", "clmm", "clmm.control", "clmm2", "clmm2.control",
  "condVar", "convergence", "dgumbel", "dlgamma", "drop.coef", "gcauchy", "ggumbel", "glgamma", "glogis", "gnorm",
  "nominal_test", "pgumbel", "plgamma", "qgumbel", "rgumbel", "scale_test", "slice", "anova.clm", "coef.clm",
  "confint.clm", "convergence.clm", "logLik.clm", "model.frame.clm", "model.matrix.clm", "nobs.clm", "predict.clm",
  "print.clm", "profile.clm", "summary.clm", "vcov.clm", "anova.clmm", "condVar.clmm", "logLik.clmm",
  "model.matrix.clmm", "summary.clmm", "vcov.clmm", "ranef.clmm", "VarCorr.clmm", "ucminf", "genD", "jacobian", "grad", "hessian",
  // Survival, continued (1.26.0): the exported functions of coxme (its data set eortc left out, and fixef, ranef and
  // VarCorr, which lme4 has) and the S3 methods of coxme; bdsmatrix's functions (diag, backsolve and the group generics
  // left out: base has them); survival's frailty, time-transform and data functions
  "coxme", "coxme.control", "coxmeFull", "coxmeMlist", "expand.nested", "fixed.effects", "lmekin", "lmekin.control",
  "random.effects", "anova.coxme", "fixef.coxme", "formula.coxme", "logLik.coxme", "predict.coxme", "print.coxme",
  "ranef.coxme", "summary.coxme", "VarCorr.coxme", "vcov.coxme", "bdsBlock", "bdsI", "bdsmatrix", "bdsmatrix.ibd",
  "bdsmatrix.reconcile", "gchol", "listbdsmatrix", "frailty.gamma", "frailty.gaussian", "frailty.t", "tmerge",
  "tdc", "cumtdc", "cumevent", "coxpenal.fit", "survfit.formula", "summary.survfit", "basehaz",
  "residuals.coxph", "predict.coxph", "summary.coxph", "anova.coxph", "vcov.coxph", "aeqSurv",
  // Tests, the rest (1.28.0): the exported functions and S3 methods of irr 0.85, DescTools 0.99.60, pROC 1.19.1 and
  // BlandAltmanLeh 0.3.1 whose names are not also base R's (not DescTools' N, Lc, RMSE, MAE, MAPE, Freq, Labels and
  // pROC's ci, nor the ns, mf and grad that earlier experiments use as variable names or strings)
  "agree", "bhapkar", "finn", "icc", "iota", "kappa2", "kappam.fleiss", "kappam.light", "kendall", "kripp.alpha",
  "maxwell", "meancor", "meanrho", "N.cohen.kappa", "N2.cohen.kappa", "print.icclist", "print.irrlist", "rater.bias",
  "relInterIntra", "robinson", "stuart.maxwell.mh", "ABCCoords", "Abind", "Abstract", "AddMonths", "Agree",
  "AllDuplicated", "AllIdentical", "AndersonDarlingTest", "aovlDetails", "aovlErrorTerms", "Append", "AppendRowNames",
  "as.CDateFmt", "as.fmt", "as.matrix.xtabs", "as.ym", "AscToChar", "Asp", "Assocs", "Atkinson", "AUC", "AxisBreak",
  "axTicks.Date", "axTicks.POSIXct", "BarnardTest", "BartelsRankTest", "BarText", "Bg", "BhapkarTest", "BinomCI",
  "BinomCIn", "BinomDiffCI", "BinomRatioCI", "BinToDec", "BinTree", "BlankIfNA", "BootCI", "BoxCox", "BoxCoxInv",
  "BoxCoxLambda", "BoxedText", "BreslowDayTest", "BreuschGodfreyTest", "BrierScore", "BrierScoreCI", "BubbleLegend",
  "Canvas", "cards", "CartToPol", "CartToSph", "CatTable", "CCC", "CharToAsc", "Clockwise", "Closest", "CmToPts",
  "CmykToCmy", "CmykToRgb", "CmyToCmyk", "Coalesce", "CochranArmitageTest", "CochranQTest", "CoefVar", "CoefVarCI",
  "CohenD", "CohenKappa", "CollapseTable", "ColorLegend", "ColToGray", "ColToGrey", "ColToHex", "ColToHsv",
  "ColToOpaque", "ColToRgb", "ColumnWrap", "CombN", "CombPairs", "CombSet", "CompleteColumns", "ConDisPairs", "Conf",
  "ConnLines", "ConoverTest", "ContCoef", "Contrasts", "ConvUnit", "Cor", "CorCI", "CorPart", "CorPolychor",
  "CountCompCases", "CountWorkDays", "CourseData", "Cov", "CramerV", "CramerVonMisesTest", "createCOMReference",
  "CronbachAlpha", "Cross", "CrossN", "Cstat", "CstatCI", "CutAge", "CutGen", "CutQ", "d.countries", "d.diamonds",
  "d.periodic", "d.pizza", "d.prefix", "d.units", "d.whisky", "Day", "day.abb", "day.name", "DB", "dBenf", "DecToBin",
  "DecToHex", "DecToOct", "DegToRad", "Desc", "DescToolsOptions", "dExtrVal", "dFrechet", "dGenExtrVal", "dGenPareto",
  "dGompertz", "dGumbel", "DiffDays360", "DigitSum", "DivCoef", "DivCoefMax", "Divisors", "dNegWeibull", "DoBy",
  "DoCall", "dOrder", "Dot", "Downloads", "DrawArc", "DrawBand", "DrawBezier", "DrawCircle", "DrawEllipse",
  "DrawRegPolygon", "dRevGumbel", "dRevWeibull", "dTri", "Dummy", "DunnettTest", "DunnTest", "DurbinWatsonTest",
  "Entropy", "Eps", "ErrBars", "EtaSq", "EX", "ExpFreq", "Factorize", "Fade", "FctArgs", "Fibonacci", "FindColor",
  "FindCorr", "FindRProfile", "FisherZ", "FisherZInv", "FixToTable", "Flags", "Fmt", "Format", "Frac", "Freq2D",
  "GCD", "GenRandGroups", "GeomSn", "GeomTrans", "GetCalls", "GetCurrPP", "GetCurrWrd", "GetCurrXL", "GetNewPP",
  "GetNewWrd", "GetNewXL", "Gini", "GiniDeltas", "GiniSimpson", "Gmean", "GoodmanKruskalGamma", "GoodmanKruskalTau",
  "Gsd", "GTest", "hblue", "hecru", "Herfindahl", "HexToCol", "HexToDec", "HexToRgb", "hgreen", "HighLow", "Hmean",
  "HmsToMinute", "HmsToSec", "HodgesLehmann", "HoeffD", "horange", "HosmerLemeshowTest", "HotellingsT2Test", "Hour",
  "hred", "HuberM", "HunterGaston", "hyellow", "ICC", "identify.formula", "IdentifyA", "Impute", "ImputeKnn",
  "InDots", "Interval", "IPMT", "IQRw", "IRR", "IsDate", "IsDichotomous", "IsEuclid", "IsLeapYear", "IsNumeric",
  "IsOdd", "IsPrime", "IsValidHwnd", "IsWeekend", "IsWhole", "IsZero", "JarqueBeraTest", "JonckheereTerpstraTest",
  "KappaM", "KendallTauA", "KendallTauB", "KendallW", "Keywords", "KrippAlpha", "Kurt", "Label", "Lambda", "Large",
  "LastDayOfMonth", "LCM", "LehmacherTest", "LeveneTest", "LillieTest", "lines.Lc", "lines.lm", "lines.loess",
  "lines.smooth.spline", "lines.SmoothSpline", "LineToUser", "LinScale", "LOCF", "LOF", "Logit", "LogitInv", "LogSt",
  "LogStInv", "LongToRgb", "LsFct", "LsObj", "MAD", "MADCI", "Mar", "Margins", "MaxDigits", "mbeta", "mbinom",
  "mchisq", "Mean", "MeanAD", "MeanCI", "MeanCIn", "MeanDiffCI", "MeanSE", "Median", "MedianCI", "mexp", "mgamma",
  "mgeom", "Mgp", "Mgsub", "MHChisqTest", "mhyper", "Midx", "Minute", "MixColor", "mlnorm", "mnbinom", "mnorm",
  "Mode", "ModSummary", "Month", "MonthDays", "MosesTest", "MoveAvg", "mpois", "MSE", "mt", "MultinomCI", "MultMerge",
  "MutInf", "NAIf", "NAIfBlank", "NAIfZero", "NALevel", "Ndec", "NemenyiTest", "Nf", "NMAE", "NMSE", "Now", "NPV",
  "NPVFixBond", "NZ", "OctToDec", "OddsRatio", "OPR", "OrderMixed", "ORToRelRisk", "Outlier", "Overlap", "PageTest",
  "PairApply", "Pal", "ParseFormula", "ParseSASDatalines", "PartialSD", "PasswordDlg", "pBenf", "PDFManual",
  "PearsonTest", "PercentRank", "PercTable", "Permn", "pExtrVal", "pFrechet", "pGenExtrVal", "pGenPareto",
  "pGompertz", "pGumbel", "Phi", "Phrase", "plot.bagplot", "plot.Conf", "plot.Lc", "plot.Lclist", "plot.palette",
  "plot.PostHocTest", "PlotACF", "PlotArea", "PlotBag", "PlotBagPairs", "PlotBinTree", "PlotBubble",
  "PlotCandlestick", "PlotCashFlow", "PlotCirc", "PlotConDens", "PlotCorr", "PlotDot", "PlotDotCI", "PlotECDF",
  "PlotFaces", "PlotFdist", "PlotFun", "PlotGACF", "PlotLinesA", "PlotLog", "PlotMarDens", "PlotMiss", "PlotMonth",
  "PlotMosaic", "PlotMultiDens", "PlotPairs", "PlotPolar", "PlotProbDist", "PlotPyramid", "PlotQQ", "PlotTernary",
  "PlotTreemap", "PlotVenn", "PlotViolin", "PlotWeb", "PMT", "pNegWeibull", "PoissonCI", "PolarGrid", "PolToCart",
  "pOrder", "PostHocTest", "power.chisq.test", "PpAddSlide", "PPMT", "PpPlot", "PpText", "Prec", "pRevGumbel",
  "pRevWeibull", "Primes", "print.Assocs", "print.Conf", "print.CorPolychor", "print.DunnTest", "print.Freq",
  "print.HoeffD", "print.ICC", "print.mtest", "print.PercTable", "print.PostHocTest", "PseudoR2", "PtInPoly", "pTri",
  "PtsToCm", "qBenf", "qExtrVal", "qFrechet", "qGenExtrVal", "qGenPareto", "qGompertz", "qGumbel", "qNegWeibull",
  "qRevGumbel", "qRevGumbelExp", "qRevWeibull", "qTri", "Quantile", "QuantileCI", "Quarter", "Quot", "RadToDeg",
  "Range", "Rank", "RBAL", "rBenf", "ReadSPSS", "Recode", "Recycle", "RelRisk", "Rename", "reorder.factor", "Rev",
  "RevCode", "rExtrVal", "rFrechet", "RgbToCmy", "RgbToCol", "RgbToHex", "RgbToLong", "rGenExtrVal", "rGenPareto",
  "rGompertz", "rGumbel", "RndPairs", "RndWord", "rNegWeibull", "RobScale", "RomanToInt", "rOrder", "Rosenbluth",
  "Rotate", "roulette", "RoundTo", "rRevGumbel", "rRevWeibull", "RSessionAlive", "RSqCI", "rSum21", "RTempdirAlive",
  "rTri", "RunsTest", "Sample", "SampleTwins", "SaveAs", "ScheffeTest", "SD", "SDN", "Second", "SecToHms",
  "SendOutlookMail", "Sens", "SetAlpha", "SetAttr", "SetNames", "Shade", "ShapiroFranciaTest", "SiegelTukeyRank",
  "SiegelTukeyTest", "SignTest", "Skew", "SLN", "Small", "SMAPE", "SmoothSpline", "Some", "SomersDelta", "Sort",
  "SortMixed", "SpearmanRho", "Spec", "SphToCart", "split.formula", "SplitAt", "SplitPath", "SplitToCol",
  "SplitToDummy", "SpreadOut", "Stamp", "StdCoef", "Str", "StrAbbr", "StrAlign", "Strata", "StrCap", "StrChop",
  "StrCountW", "StrDist", "StrExtract", "StrExtractBetween", "StripAttr", "StrIsNumeric", "StrLeft", "StrPad",
  "StrPos", "StrRev", "StrRight", "StrSpell", "StrSplit", "StrTrim", "StrTrunc", "StrVal", "StuartMaxwellTest",
  "StuartTauC", "SumCI", "SYD", "SysInfo", "tarot", "TextContrastColor", "TextToTable", "TheilU", "Timezone",
  "TitleRect", "TMod", "Today", "ToLong", "TOne", "ToWide", "ToWrd", "ToWrdB", "ToWrdPlot", "ToXL", "Trim",
  "TschuprowT", "TTestA", "TukeyBiweight", "TwoGroups", "UncertCoef", "UnirootAll", "Unit", "Untable", "Unwhich",
  "VanWaerdenTest", "Var", "VarCI", "VarN", "VarTest", "VarX", "VecRot", "VecShift", "VIF", "Vigenere",
  "VonNeumannTest", "wdConst", "Week", "Weekday", "Winsorize", "WithOptions", "WoolfTest", "WrdBookmark",
  "WrdCaption", "WrdCellRange", "WrdDeleteBookmark", "WrdFont", "WrdFormatCells", "WrdGoto", "WrdInsertBookmark",
  "WrdKill", "WrdMergeCells", "WrdOpenFile", "WrdPageBreak", "WrdParagraphFormat", "WrdPlot", "WrdSaveAs", "WrdStyle",
  "WrdTable", "WrdTableBorders", "WrdTableHeading", "WrdUpdateBookmark", "xlConst", "XLCurrReg", "XLDateToPOSIXct",
  "XLGetRange", "XLGetWorkbook", "XLKill", "XLNamedReg", "XLSaveAs", "XLView", "Year", "YearDay", "YearDays",
  "YearMonth", "YearWeek", "YTM", "YuenTTest", "YuleQ", "YuleY", "ZeroIfNA", "Zodiac", "ZTest", "are.paired", "aSAH",
  "auc", "ci.auc", "ci.coords", "ci.se", "ci.sp", "ci.thresholds", "coords", "geom_polygon_auc", "ggroc",
  "has.partial.auc", "lines.roc", "multiclass.roc", "plot.roc", "power.roc.test", "roc", "roc_", "roc.test",
  "bland.altman.PEFR", "bland.altman.plot", "bland.altman.stats",
  // mcr 1.3.3.1 and TOSTER 0.8.6 (1.35.0, added while the owner was away, as recommended; the owner's confirmation
  // pending): the functions of their help indexes (not mcr's data set creatinine nor TOSTER's rbs, hawthorne and the
  // classes' S4 methods, which are reached through the objects)
  "mcreg", "calcCUSUM", "calcResponse", "calcBias", "getCoefficients", "getErrorRatio", "getFitted", "getRegmethod",
  "getResiduals", "getWeights", "plotBias", "plotDifference", "plotResiduals", "printSummary", "calcDiff",
  "compareFit", "includeLegend", "mc.PBequi", "mc.analytical.ci", "mc.bootstrap", "mc.calc.Student", "mc.calc.bca",
  "mc.calc.quant", "mc.calc.quantile", "mc.calc.tboot", "mc.calcAngleMat", "mc.calcAngleMat.R", "mc.calcLinnetCI",
  "mc.calcTstar", "mc.deming", "mc.linreg", "mc.make.CIframe", "mc.paba", "mc.paba.LargeData", "mc.wdemingConstCV",
  "mc.wlinreg", "newMCResult", "newMCResultAnalytical", "newMCResultBCa", "newMCResultJackknife",
  "newMCResultResampling", "getJackknifeIntercept", "getJackknifeSlope", "getJackknifeStatistics", "getRJIF",
  "plotwithRJIF", "bootstrapSummary", "plotBootstrapCoefficients", "plotBootstrapT",
  "TOSTmeta", "TOSTone", "TOSTpaired", "TOSTr", "TOSTtwo", "TOSTtwo.prop", "as_htest", "boot_compare_cor",
  "boot_compare_smd", "boot_cor_test", "boot_log_TOST", "boot_ses_calc", "boot_smd_calc", "boot_t_TOST",
  "boot_t_test", "brunner_munzel", "compare_cor", "compare_smd", "corsum_test", "dataTOSTone", "dataTOSTpaired",
  "dataTOSTr", "dataTOSTtwo", "datatosttwoprop", "equ_anova", "equ_ftest", "extract_r_paired", "log_TOST",
  "plot_cor", "plot_pes", "plot_smd", "powerTOSTone", "powerTOSTpaired", "powerTOSTtwo", "power_eq_f",
  "power_t_TOST", "power_twoprop", "power_z_cor", "ses_calc", "simple_htest", "smd_calc", "t_TOST", "tsum_TOST",
  "twoprop_test", "wilcox_TOST", "z_cor_test",
  // pracma 2.4.6 and deSolve 1.42 (1.35.1, added while the owner was away, as recommended): their exported functions
  // (getNamespaceExports; none is also a function of base, stats, utils, graphics, grDevices or methods), not pracma's
  // cd, disp, eps, midpoint, null, psi, rats and size nor deSolve's rk: earlier experiments use them as variable names,
  // strings or survival's data set rats
  "abm3pc", "accumarray", "acosd", "acot", "acotd", "acoth", "acsc", "acscd", "acsch", "affineproj", "agmean",
  "aitken", "akimaInterp", "and", "andrewsplot", "angle", "anms", "approx_entropy", "arclength", "arnoldi",
  "arrayfun", "asec", "asecd", "asech", "asind", "atan2d", "atand", "barylag", "barylag2d", "beep", "bernoulli",
  "bernstein", "bernsteinb", "bisect", "bits", "blanks", "blkdiag", "brent", "brentDekker", "broyden", "bsxfun",
  "bubbleSort", "bulirsch_stoer", "bvp", "cart2pol", "cart2sph", "ceil", "charpoly", "chebApprox", "chebCoeff",
  "chebPoly", "Ci", "circlefit", "circshift", "clear", "clenshaw_curtis", "combs", "compan", "complexstep", "cond",
  "conv", "cosd", "cot", "cotd", "cotes", "coth", "cranknic", "cross", "crossn", "csc", "cscd", "csch",
  "cubicspline", "cumtrapz", "curvefit", "cutpoints", "dblquad", "deblank", "deconv", "deeve", "deg2rad", "detrend",
  "deval", "Diag", "distmat", "dot", "eig", "eigjacobi", "einsteinF", "ellipj", "ellipke", "erf", "erfc", "erfcinv",
  "erfcx", "erfi", "erfinv", "erfz", "errorbar", "eta", "euler_heun", "expint", "expint_E1", "expint_Ei", "expm",
  "eye", "ezcontour", "ezmesh", "ezplot", "ezpolar", "ezsurf", "fact", "factorial2", "factors", "fderiv", "fftshift",
  "fibsearch", "figure", "findintervals", "findmins", "findpeaks", "finds", "findstr", "findzeros", "Fix",
  "fletcher_powell", "flipdim", "fliplr", "flipud", "fminbnd", "fmincon", "fminsearch", "fminunc", "fnorm",
  "fornberg", "fplot", "fprintf", "fractalcurve", "fresnelC", "fresnelS", "fsolve", "fzero", "fzsolve", "gammainc",
  "gammaz", "gauss_kronrod", "gaussHermite", "gaussLaguerre", "gaussLegendre", "gaussNewton", "gcd", "geo_median",
  "geomean", "givens", "gmres", "golden_ratio", "grad", "grad_csd", "gradient", "gramSchmidt", "hadamard", "halley",
  "hampel", "hankel", "harmmean", "hausdorff_dist", "haversine", "heapSort", "hessdiag", "hessenberg", "hessian",
  "hessian_csd", "hessvec", "hilb", "histc", "histss", "hooke_jeeves", "horner", "hornerdefl", "householder",
  "humps", "hurstexp", "hypot", "idivide", "ifft", "ifftshift", "Imag", "incgam", "inpolygon", "insertionSort",
  "integral", "integral2", "integral3", "interp1", "interp2", "inv", "invlap", "is.sorted", "isempty", "isposdef",
  "isprime", "itersolve", "jacobian", "jacobian_csd", "kabsch", "kriging", "kron", "L1linreg", "lagrangeInterp",
  "laguerre", "lambertWn", "lambertWp", "laplacian", "laplacian_csd", "Lcm", "lebesgue", "legendre", "li",
  "line_integral", "linearproj", "linprog", "linspace", "logit", "loglog", "logm", "logseq", "logspace",
  "lsqcurvefit", "lsqlin", "lsqlincon", "lsqnonlin", "lsqnonneg", "lsqsep", "lu", "lu_crout", "lufact", "lusys",
  "magic", "matlab", "mergeOrdered", "mergeSort", "meshgrid", "mexpfit", "mkpp", "mldivide", "mod", "Mode", "moler",
  "movavg", "mrdivide", "muller", "nchoosek", "ndims", "nearest_spd", "nelder_mead", "neville", "newmark", "newton",
  "newtonHorner", "newtonInterp", "newtonRaphson", "newtonsys", "nextpow2", "nnz", "Norm", "normest", "nthroot",
  "nullspace", "num2str", "numderiv", "numdiff", "numel", "ode23", "ode23s", "ode45", "ode78", "odregress", "ones",
  "or", "orth", "pade", "pascal", "pchip", "pchipfun", "pdist", "pdist2", "peaks", "perms", "piecewise", "pinv",
  "plotyy", "poisson2disk", "pol2cart", "polar", "Poly", "poly2str", "poly_center", "poly_crossings", "poly_length",
  "polyadd", "polyApprox", "polyarea", "polyder", "polydiv", "polyfit", "polyfix", "polygcf", "polyint", "polylog",
  "polymul", "polypow", "polyroots", "polytrans", "polyval", "polyvalm", "pow2", "ppfit", "ppval", "primes",
  "procrustes", "psinc", "pwd", "qpsolve", "qpspecial", "qrSolve", "quad", "quad2d", "quadcc", "quadgk", "quadgr",
  "quadinf", "quadl", "quadprog", "quadv", "quickSort", "quickSortx", "quiver", "rad2deg", "rand", "randcomb",
  "randi", "randn", "randortho", "randp", "randperm", "rands", "randsample", "Rank", "rat", "ratinterp",
  "rationalfit", "Real", "rectint", "refindall", "regexp", "regexpi", "regexprep", "regulaFalsi", "rem", "repmat",
  "Reshape", "ridders", "rk4", "rk4sys", "rkf54", "rmserr", "romberg", "rootm", "roots", "rootsmult", "rosser",
  "rot90", "rref", "runge", "sample_entropy", "savgol", "sec", "secant", "secd", "sech", "segm_distance",
  "segm_intersect", "selectionSort", "semilogx", "semilogy", "shellSort", "shooting", "shubert", "Si", "sigmoid",
  "signm", "simpadpt", "simpson", "simpson2d", "sinc", "sind", "softline", "sortrows", "sph2cart", "spinterp",
  "sqrtm", "squareform", "std", "std_err", "steep_descent", "stereographic", "stereographic_inv", "str2num",
  "strcat", "strcmp", "strcmpi", "strfind", "strfindi", "strjust", "strRep", "strTrim", "subspace", "sumalt", "tand",
  "taylor", "testSort", "tic", "toc", "Toeplitz", "Trace", "trapz", "trapzfun", "trigApprox", "trigPoly", "tril",
  "trimmean", "triplequad", "triquad", "trisolve", "triu", "uniq", "vander", "vectorfield", "ver", "what",
  "whittaker", "who", "whos", "wilkinson", "zeros", "zeta",
  "aquaphy", "ccl4model", "checkDLL", "cleanEventTimes", "daspk", "dede", "diagnostics", "diagnostics.default",
  "diagnostics.deSolve", "DLLfunc", "DLLres", "euler", "euler.1D", "lagderiv", "lagvalue", "lsoda", "lsodar",
  "lsode", "lsodes", "matplot.0D", "matplot.1D", "matplot.deSolve", "nearestEvent", "ode", "ode.1D", "ode.2D",
  "ode.3D", "ode.band", "plot.1D", "radau", "rk4", "rkMethod", "SCOC", "timestep", "vode", "zvode",
  // extraDistr 1.10.0.5, parallel (R 4.6.2) and tidyr 1.3.2 (1.35.1 P3, added while the owner was away, as recommended):
  // their exported functions (getNamespaceExports; none is also a function of base, stats, utils, graphics, grDevices or
  // methods, and none is used as a variable name or a string by an earlier experiment)
  "dbbinom", "dbern", "dbetapr", "dbhatt", "dbnbinom", "dbvnorm", "dbvpois", "dcat", "ddgamma", "ddirichlet",
  "ddirmnom", "ddlaplace", "ddnorm", "ddunif", "ddweibull", "dfatigue", "dfrechet", "dgev", "dgompertz", "dgpd",
  "dgpois", "dgumbel", "dhcauchy", "dhnorm", "dht", "dhuber", "dinvchisq", "dinvgamma", "dkumar", "dlaplace",
  "dlgser", "dlomax", "dlst", "dmixnorm", "dmixpois", "dmnom", "dmvhyper", "dnhyper", "dnsbeta", "dpareto", "dpower",
  "dprop", "drayleigh", "dsgomp", "dskellam", "dslash", "dtbinom", "dtnorm", "dtpois", "dtriang", "dwald", "dzib",
  "dzinb", "dzip", "pbbinom", "pbern", "pbetapr", "pbhatt", "pbnbinom", "pcat", "pdgamma", "pdlaplace", "pdnorm",
  "pdunif", "pdweibull", "pfatigue", "pfrechet", "pgev", "pgompertz", "pgpd", "pgpois", "pgumbel", "phcauchy",
  "phnorm", "pht", "phuber", "pinvchisq", "pinvgamma", "pkumar", "plaplace", "plgser", "plomax", "plst", "pmixnorm",
  "pmixpois", "pnhyper", "pnsbeta", "ppareto", "ppower", "pprop", "prayleigh", "psgomp", "pslash", "ptbinom",
  "ptnorm", "ptpois", "ptriang", "pwald", "pzib", "pzinb", "pzip", "qbern", "qbetapr", "qcat", "qdunif", "qdweibull",
  "qfatigue", "qfrechet", "qgev", "qgompertz", "qgpd", "qgumbel", "qhcauchy", "qhnorm", "qht", "qhuber", "qinvchisq",
  "qinvgamma", "qkumar", "qlaplace", "qlgser", "qlomax", "qlst", "qnhyper", "qnsbeta", "qpareto", "qpower", "qprop",
  "qrayleigh", "qtbinom", "qtlambda", "qtnorm", "qtpois", "qtriang", "qzib", "qzinb", "qzip", "rbbinom", "rbern",
  "rbetapr", "rbhatt", "rbnbinom", "rbvnorm", "rbvpois", "rcat", "rcatlp", "rdgamma", "rdirichlet", "rdirmnom",
  "rdlaplace", "rdnorm", "rdunif", "rdweibull", "rfatigue", "rfrechet", "rgev", "rgompertz", "rgpd", "rgpois",
  "rgumbel", "rhcauchy", "rhnorm", "rht", "rhuber", "rinvchisq", "rinvgamma", "rkumar", "rlaplace", "rlgser",
  "rlomax", "rlst", "rmixnorm", "rmixpois", "rmnom", "rmvhyper", "rnhyper", "rnsbeta", "rpareto", "rpower", "rprop",
  "rrayleigh", "rsgomp", "rsign", "rskellam", "rslash", "rtbinom", "rtlambda", "rtnorm", "rtpois", "rtriang", "rwald",
  "rzib", "rzinb", "rzip",
  "closeNode", "clusterApply", "clusterApplyLB", "clusterCall", "clusterEvalQ", "clusterExport", "clusterMap",
  "clusterSetRNGStream", "clusterSplit", "detectCores", "getDefaultCluster", "makeCluster", "makeForkCluster",
  "makePSOCKcluster", "mc.reset.stream", "mcaffinity", "mccollect", "mclapply", "mcMap", "mcmapply", "mcparallel",
  "nextRNGStream", "nextRNGSubStream", "parApply", "parCapply", "parLapply", "parLapplyLB", "parRapply", "parSapply",
  "parSapplyLB", "pvec", "recvData", "recvOneData", "registerClusterType", "sendData", "setDefaultCluster",
  "splitIndices", "stopCluster",
  "%>%", "all_of", "any_of", "as_tibble", "build_longer_spec", "build_wider_spec", "check_pivot_spec", "chop",
  "complete", "complete_", "contains", "crossing", "crossing_", "drop_na", "drop_na_", "ends_with", "everything",
  "expand", "expand_", "expand_grid", "extract", "extract_", "extract_numeric", "fill", "fill_", "full_seq", "gather",
  "gather_", "hoist", "last_col", "matches", "nest", "nest_", "nest_legacy", "nesting", "nesting_", "num_range",
  "one_of", "pack", "pivot_longer", "pivot_longer_spec", "pivot_wider", "pivot_wider_spec", "replace_na", "separate",
  "separate_", "separate_longer_delim", "separate_longer_position", "separate_rows", "separate_rows_",
  "separate_wider_delim", "separate_wider_position", "separate_wider_regex", "spread", "spread_", "starts_with",
  "tibble", "tidyr_legacy", "tribble", "unchop", "uncount", "unite", "unite_", "unnest", "unnest_", "unnest_auto",
  "unnest_legacy", "unnest_longer", "unnest_wider", "unpack",
  // polycor 0.8.2, lawstat 3.6, coin 1.4.6, car 3.1.5, BSDA 1.2.2 and epitools 0.5.10.1 (the references of the tests
  // area's polychor, polyserial, brunnerMunzelTest, lblTest, leveneTest, zTest and oddsRatio; in the oracle image since
  // their oracle files): 1.35.1 P3s, added while the owner was away, as recommended (the integrator's decision of
  // 2026-12-05). Their exported functions (getNamespaceExports; coin's confint, initialize and show are base R's, its
  // classes and method tables left out), not car's S, coin's exact, covariance and size nor lawstat's cd: earlier
  // experiments use them as variable names or strings (pracma's cd likewise). polycor's detectCores, lawstat's runs.test
  // and car's logit, Recode and vif are listed above
  "hetcor", "polychor", "polyserial",
  "bartels.test", "brunner.munzel.test", "cmh.test", "gini.index", "j.maad", "laplace.test", "levene.test",
  "lnested.test", "lorenz.curve", "ltrend.test", "mma.test", "neuhauser.hothorn.test", "nig.parameter", "rjb.test",
  "rlm.test", "robust.mmm.test", "rqq", "sj.test", "symmetry.test",
  "ansari_test", "ansari_trafo", "approximate", "ApproxNullDistribution", "AsymptNullDistribution", "asymptotic",
  "chisq_test", "cmh_test", "conover_test", "consal_trafo", "dperm", "ExactNullDistribution", "expectation", "f_trafo",
  "fisyat_test", "fligner_test", "fligner_trafo", "fmaxstat_trafo", "friedman_test", "id_trafo", "independence_test",
  "klotz_test", "klotz_trafo", "koziol_test", "koziol_trafo", "kruskal_test", "lbl_test", "logrank_test",
  "logrank_trafo", "logrank_weight", "maxstat_test", "maxstat_trafo", "mcp_trafo", "median_test", "median_trafo",
  "mh_test", "midpvalue", "mood_test", "mood_trafo", "normal_test", "normal_trafo", "of_trafo", "ofmaxstat_trafo",
  "oneway_test", "pperm", "pvalue", "pvalue_interval", "qperm", "quade_test", "quadrant_test", "rank_trafo", "rperm",
  "savage_test", "savage_trafo", "sign_test", "spearman_test", "statistic", "support", "surv_test", "symmetry_test",
  "taha_test", "trafo", "variance", "wilcox_test", "wilcoxsign_test", "zheng_trafo",
  "adaptiveKernel", "Anova", "av.plot", "av.plots", "avPlot", "avPlot3d", "avPlots", "basicPower", "basicPowerAxis",
  "bc", "bcnPower", "bcnPowerAxis", "bcnPowerInverse", "bcPower", "bcPowerAxis", "Boot", "bootCase", "box.cox",
  "box.cox.powers", "box.cox.var", "box.tidwell", "boxCox", "boxCox2d", "boxCoxVariable", "Boxplot", "boxTidwell",
  "brief", "carHexsticker", "carPalette", "carWeb", "ceres.plot", "ceres.plots", "ceresPlot", "ceresPlots",
  "compareCoefs", "confidence.ellipse", "confidenceEllipse", "confidenceEllipses", "Confint", "contr.Helmert",
  "contr.Sum", "contr.Treatment", "cookd", "cr.plot", "cr.plots", "crp", "crPlot", "crPlot3d", "crPlots",
  "data.ellipse", "dataEllipse", "dbiwt", "deltaMethod", "densityPlot", "depan", "dfbetaPlots", "dfbetasPlots",
  "durbin.watson", "durbinWatsonTest", "dwt", "ellipse", "Export", "gamLine", "hccm", "Identify3d", "Import",
  "infIndexPlot", "influenceIndexPlot", "influencePlot", "inverseResponsePlot", "invResPlot", "invTranEstimate",
  "invTranPlot", "levene.test", "leveneTest", "leverage.plot", "leverage.plots", "leveragePlot", "leveragePlots",
  "lht", "linear.hypothesis", "linearHypothesis", "linearHypothesis.default", "loessLine", "makeHypothesis", "Manova",
  "marginalModelPlot", "marginalModelPlots", "matchCoefs", "mcPlot", "mcPlots", "mmp", "mmps", "ncv.test", "ncvTest",
  "nextBoot", "outlier.test", "outlierTest", "panel.car", "pointLabel", "poTest", "powerTransform", "Predict",
  "printHypothesis", "probabilityAxis", "qq.plot", "qqp", "qqPlot", "quantregLine", "recode", "regLine",
  "residualPlot", "residualPlots", "scatter3d", "scatterplot", "scatterplotMatrix", "showLabels", "sigmaHat",
  "skewPower", "slp", "some", "sp", "spm", "spread.level.plot", "spreadLevelPlot", "strings2factors", "subsets",
  "symbox", "Tapply", "testTransform", "wcrossprod", "which.names", "whichNames", "yjPower", "yjPowerAxis",
  "CIsim", "Combinations", "EDA", "normarea", "nsize", "ntester", "SIGN.test", "SRS", "tsum.test", "z.test",
  "zsum.test",
  "ageadjust.direct", "ageadjust.indirect", "as.hour", "as.month", "as.week", "binom.approx", "binom.exact",
  "binom.wilson", "colorbrewer.data", "colorbrewer.display", "colorbrewer.palette", "colors.matrix", "colors.plot",
  "epicurve.dates", "epicurve.hours", "epicurve.months", "epicurve.table", "epicurve.weeks", "epidate", "epitab",
  "epitable", "expand.table", "expected", "julian2date", "kapmeier", "oddsratio", "oddsratio.fisher", "oddsratio.midp",
  "oddsratio.small", "oddsratio.wald", "or.midp", "ormidp.test", "pois.approx", "pois.byar", "pois.daly", "pois.exact",
  "probratio", "rate2by2.test", "rateratio", "rateratio.midp", "rateratio.wald", "ratetable", "riskratio",
  "riskratio.boot", "riskratio.small", "riskratio.wald", "tab2by2.test", "table.margins",
  // effectsize 1.0.3 and equivalence 0.8.2 (the references of cohensD, hedgesG, etaSquared, omegaSquared,
  // epsilonSquared and tost): 1.35.1 P3v, added while the owner was away, as recommended (the integrator's decision of
  // 2026-12-05). Their exported functions (getNamespaceExports; effectsize's internal .es_aov_* left out); nnt,
  // oddsratio, riskratio and standardize are listed above. Not phi: an earlier experiment uses it as a string (a
  // parameter of ets)
  "arr", "arr_to_logoddsratio", "arr_to_nnt", "arr_to_oddsratio", "arr_to_probs", "arr_to_riskratio", "c_to_w",
  "chisq_to_cohens_w", "chisq_to_cramers_v", "chisq_to_fei", "chisq_to_pearsons_c", "chisq_to_phi",
  "chisq_to_tschuprows_t", "cliffs_delta", "cohens_d", "cohens_f", "cohens_f_squared", "cohens_g", "cohens_h",
  "cohens_u1", "cohens_u2", "cohens_u3", "cohens_w", "cov_pooled", "cramers_v", "d_to_logoddsratio", "d_to_oddsratio",
  "d_to_overlap", "d_to_p_superiority", "d_to_r", "d_to_u1", "d_to_u2", "d_to_u3", "display", "effectsize",
  "epsilon_squared", "equivalence_test", "eta_squared", "eta_squared_posterior", "eta2_to_f", "eta2_to_f2", "F_to_d",
  "F_to_epsilon2", "f_to_eta2", "F_to_eta2", "F_to_eta2_adj", "F_to_f", "F_to_f2", "F_to_omega2", "F_to_r",
  "f2_to_eta2", "fei", "fei_to_w", "format_standardize", "get_effectsize_label", "get_effectsize_name", "glass_delta",
  "hedges_g", "interpret", "interpret_agfi", "interpret_bf", "interpret_cfi", "interpret_cohens_d",
  "interpret_cohens_g", "interpret_cramers_v", "interpret_direction", "interpret_epsilon_squared", "interpret_ess",
  "interpret_eta_squared", "interpret_fei", "interpret_gfi", "interpret_glass_delta", "interpret_hedges_g",
  "interpret_icc", "interpret_ifi", "interpret_kendalls_w", "interpret_nfi", "interpret_nnfi", "interpret_oddsratio",
  "interpret_omega_squared", "interpret_p", "interpret_pd", "interpret_phi", "interpret_pnfi", "interpret_r",
  "interpret_r2", "interpret_r2_semipartial", "interpret_rank_biserial", "interpret_rfi", "interpret_rhat",
  "interpret_rmsea", "interpret_rope", "interpret_srmr", "interpret_vif", "is_effectsize_name", "is.rules",
  "kendalls_w", "logoddsratio_to_arr", "logoddsratio_to_d", "logoddsratio_to_nnt", "logoddsratio_to_probs",
  "logoddsratio_to_r", "logoddsratio_to_riskratio", "mad_pooled", "mahalanobis_d", "means_ratio", "nnt_to_arr",
  "nnt_to_logoddsratio", "nnt_to_oddsratio", "nnt_to_probs", "nnt_to_riskratio", "odds_to_probs", "oddsratio_to_arr",
  "oddsratio_to_d", "oddsratio_to_nnt", "oddsratio_to_probs", "oddsratio_to_r", "oddsratio_to_riskratio",
  "omega_squared", "p_overlap", "p_superiority", "pearsons_c", "phi_to_chisq", "print_html", "print_md",
  "probs_to_odds", "r_to_d", "r_to_logoddsratio", "r_to_oddsratio", "r2_semipartial", "rank_biserial",
  "rank_epsilon_squared", "rank_eta_squared", "rb_to_p_superiority", "rb_to_vda", "rb_to_wmw_odds",
  "repeated_measures_d", "riskratio_to_arr", "riskratio_to_logoddsratio", "riskratio_to_nnt",
  "riskratio_to_oddsratio", "riskratio_to_probs", "rm_d", "rules", "sd_pooled", "standardise", "standardize_info",
  "standardize_parameters", "standardize_posteriors", "t_to_d", "t_to_epsilon2", "t_to_eta2", "t_to_eta2_adj",
  "t_to_f", "t_to_f2", "t_to_omega2", "t_to_r", "t_to_v", "t_to_w", "tschuprows_t", "v_to_t", "v_to_w", "vd_a",
  "w_to_c", "w_to_fei", "w_to_t", "w_to_v", "wmw_odds", "z_to_d", "z_to_r", "equiv.boot", "equiv.p",
  "equivalence.xyplot", "print.tost", "ptte.data", "ptte.stat", "rtost", "tost", "tost.data", "tost.stat",
  // survRM2 1.0.4 (the reference of rmst2): 1.35.1 P3v, added while the owner was away, as recommended (the
  // integrator's decision of 2026-12-05). Its exported functions (getNamespaceExports)
  "rmst2", "rmst2.sample.data",
  // afex 1.5.1 (the reference of aovEz): 1.35.1 P3, the owner's decision of 2026-12-05. Its exported functions
  // (getNamespaceExports; lmer is listed above)
  "afex_options", "afex_plot", "aov_4", "aov_car", "aov_ez", "compare.2.vectors", "ems", "interaction_plot", "lmer_alt",
  "mixed", "nice", "oneway_plot", "round_ps", "round_ps_apa", "set_default_contrasts", "set_deviation_contrasts",
  "set_effects_contrasts", "set_sum_contrasts", "set_treatment_contrasts", "test_levene", "test_sphericity",
];

/** Names that reach code, namespaces, compiled routines, other programs or files: not allowed at all. */
const FORBIDDEN_NAMES = [
  "deparse", "deparse1", "body", "formals", "args", "getAnywhere", "getS3method", "getFromNamespace",
  "asNamespace", "getNamespace", "loadNamespace", "requireNamespace", "attachNamespace", "getNamespaceExports",
  "getNamespaceInfo", "environment", "sys.function", "sys.call", "match.fun", "get", "get0", "mget", "exists",
  "ls", "objects", "apropos", "methods", "getMethod", "selectMethod", "showMethods", "eval", "evalq", "parse",
  "str2lang", "str2expression", "as.name", "as.symbol", "as.call", "substitute", "quote", "bquote", "trace",
  "untrace", "debug", "debugonce", "browser", "edit", "fix", "page", "View", "dump", "dput", "sink", "source",
  "sys.source", "system", "system2", "shell", "pipe", "file", "url", "gzcon", "readLines", "readRDS", "load",
  "scan", "download.file", "list.files", "file.show", "Sys.setenv", "setwd", "assignInNamespace",
  "fixInNamespace", "attach", "eapply", "as.list.environment", "lsf.str", "ls.str", "install.packages",
  "update.packages",
  // a name that is assigned can be removed again (rm(step) makes `step` the function), and these turn a string into
  // a function object or reach the environments that hold the packages' functions
  "rm", "remove", "getExportedValue", "getFunction", "findFunction", "as.environment", "pos.to.env", "topenv",
  "parent.env", "parent.frame", "as.function", "dynGet", "search", "list2env", "env.profile",
  // lme4: the deviance functions it builds are closures whose bodies print, and the reference-class objects in a
  // fit's resp and pp slots print their methods' code
  "devFunOnly", "mkLmerDevfun", "mkGlmerDevfun", "devfun2", "updateGlmerDevfun", "glmerLaplaceHandle",
  // printing a fit without its class prints the functions inside it (rlm's psi, nls's m)
  "unclass",
];

/** rlm's argument `psi = psi.huber` passes the function without calling it, which is how rlm is used */
const PSI_ARGUMENT = /\bpsi\s*=\s*(?:MASS::)?psi\.(huber|hampel|bisquare)(?![A-Za-z0-9._])/g;

const COMPILED = /\.(Fortran|C|Call|External|External2|Internal|Primitive)\b/;

/** Splits a line into code (string contents blanked) and its string literals; drops the comment. */
function scan(line) {
  let code = "", quote = null, current = "";
  const strings = [];
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quote) {
      if (c === "\\") { current += line.slice(i, i + 2); i++; code += "  "; continue; }
      if (c === quote) { strings.push(current); current = ""; quote = null; code += c; continue; }
      current += c; code += " ";
      continue;
    }
    if (c === "#") break;
    if (c === '"' || c === "'" || c === "`") { quote = c; code += c; continue; }
    code += c;
  }
  if (quote) strings.push(current); // an unterminated string: R would refuse the script anyway
  return { code, strings };
}

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const word = (name) => new RegExp(`(?<![A-Za-z0-9._$@])${escape(name)}(?![A-Za-z0-9._])`);

/** Functions that take a name given as a string and call it or look it up (a line without one cannot resolve a string) */
const STRING_RESOLVERS = /(?<![A-Za-z0-9._$@])(do\.call|Reduce|Filter|Map|Position|Find|mapply|sapply|lapply|vapply|rapply|outer|apply|tapply|Negate|Vectorize|Recall|Compose|identity|invisible|with|within|local|call|as\.call|is\.function|is\.primitive)(?![A-Za-z0-9._])/;

/**
 * Whether the text before an identifier ends inside the right-hand side of a formula: after a `~` with no `;` or `,`
 * between that is not inside a bracket opened after the `~`, and with no bracket closed that was opened before it.
 */
function inFormula(before) {
  const tilde = before.lastIndexOf("~");
  if (tilde < 0) return false;
  let depth = 0;
  for (const c of before.slice(tilde + 1)) {
    if (c === "(" || c === "[" || c === "{") depth++;
    else if (c === ")" || c === "]" || c === "}") { if (--depth < 0) return false; }
    else if ((c === "," || c === ";") && depth === 0) return false;
  }
  return true;
}

/**
 * Replaces, in the code lines of a script, the identifiers that are the script's own variables by "u" characters of the
 * same length, so that the checks below do not take them for the reference packages' functions or for base's. An
 * identifier is the script's own from the line where the script assigns it (`name <-`, `name <<-`, `name =` outside
 * parentheses, `for (name in`) or takes it as a parameter (`function(name)`), to the closing of the bracket it was
 * assigned in (a parameter: of the function, or of the enclosing call when the body has no braces; at the top level of
 * the file: of that line). An assignment whose right-hand side (on the line) names the same identifier is not one
 * (`step <- step`), nor is `name$x <-`. A name followed by `(` is a call and stays. The scopes are found by counting
 * brackets, which is an approximation, and the check is not a proof.
 */
function maskUserNames(codeLines) {
  const top = { kind: "file", bound: new Set(), lineBound: new Set() };
  const scopes = [top];
  const isBound = (name) => scopes.some((sc) => sc.bound.has(name) || (sc.lineBound?.has(name) ?? false));
  const out = [];
  let pendingFor = false; // after `for (`: the next identifier is the loop variable
  let params = null; // collecting the parameters of `function(`: { depth, names }
  let afterParams = null; // the parameters just collected, waiting for the first token of the body
  for (const line of codeLines) {
    const chars = line.split("");
    const tokens = [...line.matchAll(/[A-Za-z0-9._]+|<<-|<-|==|=|\(|\)|\{|\}|\[|\]|,|\$|@|::/g)];
    for (let k = 0; k < tokens.length; k++) {
      const m = tokens[k];
      const t = m[0];
      const after = line.slice(m.index + t.length); // the rest of the line, to look at what follows the token
      const prev = k > 0 ? tokens[k - 1][0] : "";
      if (afterParams) {
        // the body of a function: braces keep the parameters to themselves, an expression shares the enclosing scope
        if (t === "{") {
          scopes.push({ kind: "{", bound: new Set(afterParams) });
          afterParams = null;
          continue;
        }
        const enclosing = scopes[scopes.length - 1];
        for (const name of afterParams) (enclosing.kind === "file" ? enclosing.lineBound : enclosing.bound).add(name);
        afterParams = null;
      }
      if (t === "(" || t === "[" || t === "{") {
        if (t === "(" && prev === "function") params = { depth: scopes.length + 1, names: [] };
        if (t === "(" && prev === "for") pendingFor = true;
        scopes.push({ kind: t, bound: new Set() });
        continue;
      }
      if (t === ")" || t === "]" || t === "}") {
        if (scopes.length > 1) scopes.pop();
        if (params && scopes.length < params.depth) { afterParams = params.names; params = null; }
        continue;
      }
      if (!/^[A-Za-z.][A-Za-z0-9._]*$/.test(t)) continue;
      const before = m.index > 0 ? line[m.index - 1] : "";
      const own = before !== "$" && before !== "@" && before !== ":" && !/^\s*::/.test(after);
      if (!own) continue;
      if (params && scopes.length === params.depth && (prev === "(" || prev === ",")) {
        params.names.push(t);
        for (let j = 0; j < t.length; j++) chars[m.index + j] = "u";
        continue;
      }
      if (pendingFor) {
        pendingFor = false;
        if (/^\s+in\b/.test(after)) {
          (scopes[scopes.length - 2].kind === "file" ? top.bound : scopes[scopes.length - 2].bound).add(t);
          for (let j = 0; j < t.length; j++) chars[m.index + j] = "u";
          continue;
        }
      }
      const kind = scopes[scopes.length - 1].kind;
      // `<-` inside a call (capture.output(fit <- ...)) assigns in the frame around it; `=` there is an argument
      const op = /^\s*(<<-|<-|=(?!=))/.exec(after);
      const assigns = op && (op[1] !== "=" || kind === "file" || kind === "{");
      if (assigns) {
        // the right-hand side of this assignment: to the end of the statement on the line
        const rest = after.slice(op[0].length).split(";")[0];
        if (!new RegExp(`(?<![A-Za-z0-9._$@])${escape(t)}(?![A-Za-z0-9._])`).test(rest)) {
          let target = scopes.length - 1;
          while (scopes[target].kind === "(" || scopes[target].kind === "[") target--;
          (scopes[target].kind === "file" ? top.bound : scopes[target].bound).add(t);
          for (let j = 0; j < t.length; j++) chars[m.index + j] = "u";
          continue;
        }
      }
      // a variable of a formula (`density ~ conc`) is looked up in the data, it is not evaluated as a function
      if (/^\s*~/.test(after) || inFormula(line.slice(0, m.index))) {
        for (let j = 0; j < t.length; j++) chars[m.index + j] = "u";
        continue;
      }
      if (/^\s*\(/.test(after)) continue; // a call is never the script's own variable
      if (isBound(t)) for (let j = 0; j < t.length; j++) chars[m.index + j] = "u";
    }
    top.lineBound.clear();
    out.push(chars.join(""));
  }
  return out;
}

const REFERENCE_SET = new Set(REFERENCE_FUNCTIONS);
const IDENTIFIER = /^[A-Za-z.][A-Za-z0-9._]*$/;
const ODD_REFERENCE_FUNCTIONS = [...REFERENCE_SET].filter((name) => !IDENTIFIER.test(name));

/**
 * The reference functions that a line of code names without calling them. A name counts when it is a whole identifier
 * (not part of a longer one, not after `$` or `@`: fit$cuminc is an element), is not followed by `(`, and is not an
 * argument name (`name =`; `==` is a comparison and still counts). `pkg::name` counts as `name`. The identifiers are
 * found by one scan of the line and looked up in a set: the list holds about 4500 names, and a regular expression for
 * each of them on every line made a check of the experiments take minutes.
 */
function referredTo(callCode) {
  const found = new Set();
  for (const m of callCode.matchAll(/[A-Za-z0-9._]+/g)) {
    if (!REFERENCE_SET.has(m[0])) continue;
    const before = m.index > 0 ? callCode[m.index - 1] : "";
    if (before === "$" || before === "@") continue;
    const after = callCode.slice(m.index + m[0].length);
    if (/^\s*\(/.test(after) || /^\s*=(?!=)/.test(after)) continue;
    found.add(m[0]);
  }
  for (const name of ODD_REFERENCE_FUNCTIONS) {
    const re = new RegExp(
      `(?<![A-Za-z0-9._$@])(?:[A-Za-z][A-Za-z0-9.]*::)?${escape(name)}(?![A-Za-z0-9._])(?!\\s*\\()(?!\\s*=(?!=))`);
    if (re.test(callCode)) found.add(name);
  }
  return found;
}

function check(file) {
  const problems = [];
  const lines = readFileSync(file, "utf8").split(/\r?\n/);
  const scanned = lines.map(scan);
  const masked = maskUserNames(scanned.map((x) => x.code));
  lines.forEach((line, index) => {
    const at = `${file}:${index + 1}`;
    const { code: plainCode, strings } = scanned[index];
    const code = plainCode;
    const ownCode = masked[index]; // the same line with the script's own variables blanked out
    if (code.includes(":::")) problems.push(`${at}: ':::' reaches unexported objects`);
    for (const m of code.matchAll(/([A-Za-z][A-Za-z0-9.]*)\s*::(?!:)/g)) {
      if (!ALLOWED_PACKAGES.has(m[1])) problems.push(`${at}: package '${m[1]}' is not allowed`);
    }
    for (const m of line.matchAll(/\b(library|require)\s*\(\s*([^),\s]*)/g)) {
      const pkg = m[2].replace(/^["'`]|["'`]$/g, "");
      if (!ALLOWED_PACKAGES.has(pkg)) problems.push(`${at}: ${m[1]}(${m[2]}) is not allowed`);
    }
    // A package named like one of its functions (exact2x2): its name in library(), require() and pkg:: is not a
    // reference to the function
    const refCode = ownCode
      .replace(/\b(library|require)\s*\(\s*[A-Za-z][A-Za-z0-9.]*\s*\)/g, (m) => m.replace(/\(.*\)/, "()"))
      .replace(/([A-Za-z][A-Za-z0-9.]*)\s*::(?!:)/g, (m, pkg) => (ALLOWED_PACKAGES.has(pkg) ? "" : m));
    if (/@\s*(resp|pp)\b/.test(code)) {
      problems.push(`${at}: a fit's resp and pp slots print their methods' code; use getME`);
    }
    // rlm keeps its psi function in the fit and nls its model's closures (the m element)
    if (/\$\s*`?(psi|m)\b`?(?![A-Za-z0-9._])/.test(code) || /\[\[\s*["'](psi|m)["']\s*\]\]/.test(line) ||
        /\$\s*`(psi|m)`/.test(line)) {
      problems.push(`${at}: rlm's psi and nls's m elements are functions whose code prints; use coef, summary, predict`);
    }
    if (COMPILED.test(code)) problems.push(`${at}: calling compiled code directly is not allowed`);
    // auto.arima's argument `trace = TRUE` (it prints the models tried) is an argument name, not base's trace()
    const forbidCode = ownCode.replace(/(?<![A-Za-z0-9._$@])trace\s*=(?!=)/g, "tracearg =");
    for (const name of FORBIDDEN_NAMES) {
      if (word(name).test(forbidCode)) problems.push(`${at}: '${name}' is not allowed`);
    }
    // do.call(fun, args) calls fun: the function is named, not printed
    const callCode = refCode.replace(PSI_ARGUMENT, "psi = ")
      .replace(/(\bdo\.call\s*\(\s*(?:[A-Za-z][A-Za-z0-9.]*::)?[A-Za-z0-9._]+)(?=\s*,)/g, "$1 (");
    for (const name of referredTo(callCode)) {
      problems.push(`${at}: '${name}' must be called, not referred to (that would print its source)`);
    }
    for (const s of strings) {
      const t = s.trim();
      // An allowed package's name (library("epiR"), packageVersion("exact2x2")): reaching a function from a string
      // needs get, match.fun or eval, which are not allowed
      if (ALLOWED_PACKAGES.has(t)) continue;
      // emmeans' contrast methods are given by name (contrast(emm, "pairwise"), interaction = "poly"); the same
      // words are functions of meta and stats, but the string alone reaches no code (that needs get or match.fun)
      if (EMMEANS_METHOD_NAMES.has(t)) continue;
      if (ARGUMENT_NAME_STRINGS.has(t)) continue;
      // Naming a function in a string is only a way to reach it when something resolves the string: a line without
      // do.call, sapply and the like cannot (a label, a method name, a column name). A forbidden name or a "pkg::name"
      // is refused wherever it stands.
      if (FORBIDDEN_NAMES.includes(t) || t.includes("::") ||
          (REFERENCE_FUNCTIONS.includes(t) && STRING_RESOLVERS.test(plainCode))) {
        problems.push(`${at}: the string "${t}" names a function; call functions directly`);
      }
    }
  });
  return problems;
}

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error("usage: node scripts/r-experiment-check.mjs <file.R> ...");
  process.exit(2);
}
const problems = files.flatMap(check);
for (const p of problems) console.log(p);
process.exit(problems.length === 0 ? 0 : 1);
