# R's printed text of the hypothesis tests (print.htest, print.pairwise.htest, print.power.htest) for test/fixtures/
# print-htest.json: the fixtures of a future R-like `format` of rStats.js's results (ROADMAP, the user's decision of
# 2026-12-08). Each case: R's function, the rStats.js export, the arguments (numbers as %.17g strings), and R's output
# of print() line by line (capture.output), its warnings, or its error. The data are built here (set.seed, rounded);
# the cases vary what changes the printed text: the alternative, conf.level, mu, paired, var.equal, exact, correct,
# p-values from moderate to below 2.2e-16, large and small statistics, NA, the names of estimates and parameters. The
# data are passed by the name of their argument (x, y, g, ...), so R's "data:" line names them as in t.test(x, y).
# Black box: public calls only (the printed text is R's output). Written for rStats.js (no ported code).
source("/oracle/_common.R")
suppressMessages({
  library(jsonlite); library(nortest); library(tseries); library(pwr); library(BSDA); library(outliers); library(lawstat)
})
cases <- list()
enc <- function(v) {
  if (is.null(v)) return(NULL)
  if (is.function(v)) return("<function>")
  if (inherits(v, "formula")) return(list(formula = format(v)))
  if (is.list(v)) return(lapply(v, enc))
  if (is.matrix(v)) return(list(matrix = num2str(as.vector(t(v))), nrow = nrow(v), ncol = ncol(v), dimnames = dimnames(v)))
  if (is.factor(v)) return(list(factor = as.character(v), levels = levels(v)))
  if (is.numeric(v)) return(num2str(v))
  v
}
case <- function(fname, export, f, args, id = NULL) {
  w <- character(0)
  # the data go in by name (as in t.test(x, y): "data:  x and y"), the options by value
  env <- new.env()
  call_args <- args
  for (k in names(args)) {
    v <- args[[k]]
    if ((is.numeric(v) && length(v) > 1) || is.matrix(v) || is.factor(v) || is.array(v) || is.data.frame(v)) {
      assign(k, v, envir = env)
      call_args[[k]] <- as.name(k)
    }
  }
  out <- tryCatch(withCallingHandlers(capture.output(print(do.call(f, call_args, envir = env))),
    warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") }),
    error = function(e) structure(conditionMessage(e), class = "err"))
  r <- list(fn = fname, export = export, id = if (is.null(id)) paste0(fname, "#", length(cases) + 1) else id,
    args = lapply(args, enc))
  if (inherits(out, "err")) r$error <- unclass(out) else r$lines <- I(out)
  r$warnings <- I(unique(w))
  cases[[length(cases) + 1]] <<- r
}
r3 <- function(x) round(x, 3)

# ---- one and two samples
set.seed(1); a <- r3(rnorm(12, 10, 2)); b <- r3(rnorm(15, 11.5, 3)); p <- r3(a + rnorm(12, 0.4, 0.5))
far <- r3(rnorm(40, 50, 1)); near <- r3(rnorm(40, 0, 1))
for (alt in c("two.sided", "less", "greater")) {
  case("t.test", "tTest", t.test, list(x = a, alternative = alt))
  case("t.test", "tTest", t.test, list(x = a, y = b, alternative = alt))
  case("wilcox.test", "wilcoxTest", wilcox.test, list(x = a, y = b, alternative = alt))
}
case("t.test", "tTest", t.test, list(x = a, mu = 9.5, conf.level = 0.99))
case("t.test", "tTest", t.test, list(x = a, y = b, var.equal = TRUE))
case("t.test", "tTest", t.test, list(x = a, y = p, paired = TRUE))
case("t.test", "tTest", t.test, list(x = far, y = near))
case("t.test", "tTest", t.test, list(x = c(1e-8, 2e-8, 4e-8, 3e-8)))
case("t.test", "tTest", t.test, list(x = c(1e8, 1e8 + 3, 1e8 + 1, 1e8 + 7), mu = 1e8))
case("t.test", "tTest", t.test, list(x = a, conf.level = 0.9, alternative = "greater", mu = 12))
case("wilcox.test", "wilcoxTest", wilcox.test, list(x = a, mu = 10, conf.int = TRUE))
case("wilcox.test", "wilcoxTest", wilcox.test, list(x = a, y = b, conf.int = TRUE, conf.level = 0.9))
case("wilcox.test", "wilcoxTest", wilcox.test, list(x = a, y = p, paired = TRUE))
case("wilcox.test", "wilcoxTest", wilcox.test, list(x = c(1, 2, 2, 3, 5, 5, 8), y = c(2, 4, 4, 6, 9, 9), exact = FALSE, correct = FALSE))
case("wilcox.test", "wilcoxTest", wilcox.test, list(x = c(1, 2, 2, 3, 5, 5, 8), y = c(2, 4, 4, 6, 9, 9)))
case("wilcox.test", "wilcoxTest", wilcox.test, list(x = far, y = near))
case("var.test", "varTest", var.test, list(x = a, y = b))
case("var.test", "varTest", var.test, list(x = a, y = b, ratio = 2, alternative = "less", conf.level = 0.9))
case("ansari.test", "ansariTest", ansari.test, list(x = a, y = b))
case("ansari.test", "ansariTest", ansari.test, list(x = a, y = b, exact = FALSE, conf.int = TRUE))
case("mood.test", "moodTest", mood.test, list(x = a, y = b))
case("ks.test", "ksTest", ks.test, list(x = a, y = b))
case("ks.test", "ksTest", ks.test, list(x = a, y = "pnorm", 10, 2))
case("ks.test", "ksTest", ks.test, list(x = far, y = near))
case("shapiro.test", "shapiroTest", shapiro.test, list(x = a))
case("shapiro.test", "shapiroTest", shapiro.test, list(x = c(near, 30)))
case("binom.test", "binomTest", binom.test, list(x = 7, n = 20))
case("binom.test", "binomTest", binom.test, list(x = 7, n = 20, p = 0.2, alternative = "greater", conf.level = 0.9))
case("binom.test", "binomTest", binom.test, list(x = 980, n = 1000))
case("poisson.test", "poissonTest", poisson.test, list(x = 10, T = 2, r = 3))
case("poisson.test", "poissonTest", poisson.test, list(x = c(10, 20), T = c(2, 3)))
case("prop.test", "propTest", prop.test, list(x = 15, n = 40))
case("prop.test", "propTest", prop.test, list(x = c(15, 25), n = c(40, 45)))
case("prop.test", "propTest", prop.test, list(x = c(15, 25), n = c(40, 45), correct = FALSE, alternative = "less"))
case("prop.test", "propTest", prop.test, list(x = c(15, 25, 30), n = c(40, 45, 50)))
case("prop.trend.test", "propTrendTest", prop.trend.test, list(x = c(15, 25, 30), n = c(40, 45, 50)))
case("cor.test", "corTest", cor.test, list(x = a, y = p))
case("cor.test", "corTest", cor.test, list(x = a, y = p, method = "kendall"))
case("cor.test", "corTest", cor.test, list(x = a, y = p, method = "spearman"))
case("cor.test", "corTest", cor.test, list(x = a, y = rev(p), alternative = "less", conf.level = 0.9))
case("cor.test", "corTest", cor.test, list(x = c(1, 2, 2, 3, 4), y = c(2, 3, 3, 5, 4), method = "spearman"))

# ---- tables
tab <- matrix(c(12, 5, 7, 14), 2, dimnames = list(c("a", "b"), c("x", "y")))
tab3 <- matrix(c(20, 15, 10, 12, 18, 25), 2)
case("chisq.test", "chisqTest", chisq.test, list(x = tab))
case("chisq.test", "chisqTest", chisq.test, list(x = tab, correct = FALSE))
case("chisq.test", "chisqTest", chisq.test, list(x = tab3))
case("chisq.test", "chisqTest", chisq.test, list(x = c(20, 30, 50), p = c(0.25, 0.25, 0.5)))
case("chisq.test", "chisqTest", chisq.test, list(x = matrix(c(2, 1, 3, 4), 2)))
case("chisq.test", "chisqTest", chisq.test, list(x = matrix(c(500, 10, 20, 480), 2)))
case("fisher.test", "fisherTest", fisher.test, list(x = tab))
case("fisher.test", "fisherTest", fisher.test, list(x = tab, alternative = "greater", conf.level = 0.9))
case("fisher.test", "fisherTest", fisher.test, list(x = tab3))
case("mcnemar.test", "mcnemarTest", mcnemar.test, list(x = tab))
case("mcnemar.test", "mcnemarTest", mcnemar.test, list(x = tab, correct = FALSE))
mh <- array(c(10, 5, 3, 12, 8, 6, 4, 9, 7, 4, 5, 11), dim = c(2, 2, 3))
case("mantelhaen.test", "mantelhaenTest", mantelhaen.test, list(x = mh))
case("mantelhaen.test", "mantelhaenTest", mantelhaen.test, list(x = mh, exact = TRUE))

# ---- k samples
set.seed(2); g <- factor(rep(c("A", "B", "C"), c(8, 9, 7))); yk <- r3(rnorm(24, c(10, 12, 11)[as.integer(g)], 2))
case("kruskal.test", "kruskalTest", kruskal.test, list(x = yk, g = g))
case("bartlett.test", "bartlettTest", bartlett.test, list(x = yk, g = g))
case("fligner.test", "flignerTest", fligner.test, list(x = yk, g = g))
case("oneway.test", "onewayTest", oneway.test, list(formula = y ~ g, data = data.frame(y = yk, g = g)))
case("oneway.test", "onewayTest", oneway.test, list(formula = y ~ g, data = data.frame(y = yk, g = g), var.equal = TRUE))
rb <- matrix(r3(rnorm(18, rep(c(5, 6, 8), each = 6), 1)), 6)
case("friedman.test", "friedmanTest", friedman.test, list(y = rb))
case("quade.test", "quadeTest", quade.test, list(y = rb))

# ---- pairwise
case("pairwise.t.test", "pairwiseTTest", pairwise.t.test, list(x = yk, g = g))
case("pairwise.t.test", "pairwiseTTest", pairwise.t.test, list(x = yk, g = g, p.adjust.method = "bonferroni", pool.sd = FALSE))
case("pairwise.wilcox.test", "pairwiseWilcoxTest", pairwise.wilcox.test, list(x = yk, g = g))
case("pairwise.prop.test", "pairwisePropTest", pairwise.prop.test, list(x = c(15, 25, 30), n = c(40, 45, 50)))

# ---- power
case("power.t.test", "powerTTest", power.t.test, list(n = 20, delta = 1))
case("power.t.test", "powerTTest", power.t.test, list(power = 0.9, delta = 1, sd = 1.5, type = "paired", alternative = "one.sided"))
case("power.t.test", "powerTTest", power.t.test, list(n = 20, delta = 1, type = "one.sample"))
case("power.prop.test", "powerPropTest", power.prop.test, list(p1 = 0.5, p2 = 0.75, power = 0.9))
case("power.prop.test", "powerPropTest", power.prop.test, list(n = 50, p1 = 0.5, p2 = 0.75))
case("power.anova.test", "powerAnovaTest", power.anova.test, list(groups = 4, between.var = 1, within.var = 3, power = 0.8))
case("pwr.t.test", "pwrTTest", pwr.t.test, list(d = 0.5, power = 0.8))
case("pwr.2p.test", "pwr2pTest", pwr.2p.test, list(h = 0.3, n = 80))
case("pwr.r.test", "pwrRTest", pwr.r.test, list(r = 0.3, power = 0.8))
case("pwr.chisq.test", "pwrChisqTest", pwr.chisq.test, list(w = 0.3, df = 2, power = 0.8))

# ---- other packages with print.htest
case("ad.test", "adTest", nortest::ad.test, list(x = a))
case("cvm.test", "cvmTest", nortest::cvm.test, list(x = a))
case("lillie.test", "lillieTest", nortest::lillie.test, list(x = a))
case("pearson.test", "pearsonTest", nortest::pearson.test, list(x = a))
case("sf.test", "sfTest", nortest::sf.test, list(x = a))
case("jarque.bera.test", "jarqueBeraTest", tseries::jarque.bera.test, list(x = c(near, far)))
case("runs.test", "runsTest", tseries::runs.test, list(x = factor(near > 0)))
set.seed(3); ts1 <- r3(cumsum(rnorm(60)))
case("adf.test", "adfTest", tseries::adf.test, list(x = ts1))
case("kpss.test", "kpssTest", tseries::kpss.test, list(x = ts1))
case("Box.test", "boxTest", Box.test, list(x = ts1, lag = 5))
case("Box.test", "boxTest", Box.test, list(x = ts1, lag = 5, type = "Ljung-Box", fitdf = 1))
case("grubbs.test", "grubbsTest", outliers::grubbs.test, list(x = c(a, 25)))
case("z.test", "zTest", BSDA::z.test, list(x = a, sigma.x = 2, mu = 9))
case("brunner.munzel.test", "brunnerMunzelTest", lawstat::brunner.munzel.test, list(x = a, y = b))

writeLines(toJSON(list(R = R.version.string, cases = cases), auto_unbox = TRUE, null = "null", digits = NA, pretty = FALSE), "/out/print-htest.json")
cat(length(cases), "cases\n")
