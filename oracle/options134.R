# oracle-platform: amd64
# oracle-image: rstats-oracle-amd64:4.6.2-w147b
# (forecast 9.1.0 since 1.48.0, experiments/w148/a1/log.md)
# The options that no comparison with R used before 1.34.0 (briefs/check-2026-12/2-tests.ja.md section 1c), each
# with values where it changes the result, for test/fixtures/options134.json (test/options134.test.ts; the trial and
# error is in experiments/check134-X2-log.md). x86_64 R because rfree1way and forecast's simulated intervals draw
# random numbers. Every case is a call of an exported function with the option set; where R draws the values without
# returning them (plot.lm's labels and contours, a funnel plot's contours) the reference is computed in R from the
# documented definition and R's own diagnostics.
suppressPackageStartupMessages({
  library(jsonlite); library(numDeriv); library(mvtnorm); library(irr); library(nortest); library(metafor)
  library(netmeta); library(ordinal); library(stats4); library(forecast); library(splines)
})
out <- list()
# value, warnings and error of a call: the warnings each once in R's order
cap <- function(expr) {
  warns <- character(0)
  val <- withCallingHandlers(
    tryCatch(expr, error = function(e) structure(list(message = conditionMessage(e)), class = "caught")),
    warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") })
  if (inherits(val, "caught")) list(error = val$message, warnings = I(unique(warns)))
  else list(value = val, warnings = I(unique(warns)))
}

message(sprintf("[%6.1f s] %s", proc.time()[[3]], "numDeriv: zero.tol (coordinates with |x|"))
# ---- numDeriv: zero.tol (coordinates with |x| below it get the step eps instead of d |x|) ----
fg <- function(x) exp(3 * x[1]) + x[1] * x[2]^2 + sin(x[2])
fj <- function(x) c(exp(3 * x[1]) * x[2], x[1]^3 + cos(x[2]), log(1 + x[1]^2 + x[2]^2))
x0 <- c(1e-6, 2)
deriv_case <- function(margs) list(opts = margs,
  grad = cap(grad(fg, x0, method.args = margs)), jacobian = cap(unname(jacobian(fj, x0, method.args = margs))),
  hessian = cap(unname(hessian(fg, x0, method.args = margs))))
out$deriv <- list(x = x0, cases = list(
  deriv_case(list()),
  deriv_case(list(zero.tol = 1e-8)),
  deriv_case(list(zero.tol = 1e-3)),
  deriv_case(list(zero.tol = 1e-8, eps = 1e-3, d = 0.05, r = 3)),
  deriv_case(list(zero.tol = 3, d = 1e-2))))

message(sprintf("[%6.1f s] %s", proc.time()[[3]], "nlm: steptol, fscale, ndigit"))
# ---- nlm: steptol, fscale, ndigit ----
rosen <- function(p) 100 * (p[2] - p[1]^2)^2 + (1 - p[1])^2
nlm_case <- function(...) { r <- cap(nlm(rosen, c(-1.2, 1), ...)); if (!is.null(r$value)) r$value <- r$value[c("minimum", "estimate", "gradient", "code", "iterations")]; c(list(opts = list(...)), r) }
out$nlm <- list(
  nlm_case(),
  nlm_case(steptol = 1e-2),
  nlm_case(steptol = 0.3),
  nlm_case(fscale = 100),
  nlm_case(ndigit = 4),
  nlm_case(steptol = 1e-10, gradtol = 1e-12))

message(sprintf("[%6.1f s] %s", proc.time()[[3]], "uniroot: f.lower, f.upper (used instead "))
# ---- uniroot: f.lower, f.upper (used instead of f(lower), f(upper)) ----
fu <- function(x) x^3 - 2 * x - 5
ur_case <- function(...) { r <- cap(uniroot(fu, c(1, 3), ...)); if (!is.null(r$value)) r$value <- r$value[c("root", "f.root", "iter", "init.it", "estim.prec")]; c(list(opts = list(...)), r) }
out$uniroot <- list(
  ur_case(),
  ur_case(f.lower = fu(1), f.upper = fu(3)),
  ur_case(f.lower = -1, f.upper = 20),
  ur_case(f.lower = -50, f.upper = 1),
  ur_case(f.lower = -6, f.upper = 16, tol = 1e-12),
  ur_case(f.lower = 1, f.upper = 2))

message(sprintf("[%6.1f s] %s", proc.time()[[3]], "integrate: abs.tol"))
# ---- integrate: abs.tol ----
fi <- function(x) sin(30 * x) * exp(-x)
in_case <- function(...) { r <- cap(integrate(fi, 0, 10, ...)); if (!is.null(r$value)) r$value <- list(value = r$value$value, abs.error = r$value$abs.error, subdivisions = r$value$subdivisions, message = r$value$message); c(list(opts = list(...)), r) }
out$integrate <- list(
  in_case(),
  in_case(abs.tol = 1e-2), in_case(abs.tol = 1e-4),
  in_case(abs.tol = 1e-3, rel.tol = 1e-2),
  in_case(abs.tol = 1e-14, rel.tol = 1e-14),
  in_case(abs.tol = 0, rel.tol = 1e-10))

message(sprintf("[%6.1f s] %s", proc.time()[[3]], "mvtnorm abseps"))
# ---- mvtnorm: abseps and maxpts (R's lattice rule is randomised: the value with its error estimate) ----
cr <- matrix(c(1, 0.5, 0.3, 0.5, 1, 0.4, 0.3, 0.4, 1), 3)
mv_case <- function(fun, df, ...) {
  set.seed(1)
  r <- cap(if (is.null(df)) pmvnorm(lower = c(-1, -Inf, -2), upper = c(1, 0.5, 2), corr = cr, ...)
           else pmvt(lower = c(-1, -Inf, -2), upper = c(1, 0.5, 2), corr = cr, df = df, ...))
  if (!is.null(r$value)) r$value <- list(value = as.numeric(r$value), error = attr(r$value, "error"))
  c(list(fun = fun, df = df, opts = list(...)), r)
}
out$mvt <- list(lower = c(-1, -Inf, -2), upper = c(1, 0.5, 2), corr = cr, cases = list(
  mv_case("pmvnorm", NULL, abseps = 1e-2), mv_case("pmvnorm", NULL, abseps = 1e-6), mv_case("pmvnorm", NULL, abseps = 1e-7, maxpts = 1e5),
  mv_case("pmvnorm", NULL, maxpts = 100, abseps = 1e-12),
  mv_case("pmvt", 4, abseps = 1e-2), mv_case("pmvt", 4, abseps = 1e-6), mv_case("pmvt", 4, abseps = 1e-5, maxpts = 1e5)))
qmv_case <- function(fun, df, ...) {
  set.seed(2)
  r <- cap(if (is.null(df)) qmvnorm(0.9, corr = cr, tail = "both.tails", ...) else qmvt(0.9, corr = cr, df = df, tail = "both.tails", ...))
  if (!is.null(r$value)) r$value <- list(quantile = r$value$quantile, f.quantile = r$value$f.quantile, estim.prec = attr(r$value$quantile, "estim.prec"))
  c(list(fun = fun, df = df, opts = list(...)), r)
}
out$qmvt <- list(
  qmv_case("qmvnorm", NULL, abseps = 1e-2), qmv_case("qmvnorm", NULL, abseps = 1e-4),
  qmv_case("qmvt", 6, abseps = 1e-2), qmv_case("qmvt", 6, abseps = 1e-4))

message(sprintf("[%6.1f s] %s", proc.time()[[3]], "icc r0"))
# ---- irr::icc: r0 ----
data("anxiety", package = "irr")
an <- as.matrix(anxiety)
icc_case <- function(...) { r <- cap(icc(an, ...)); if (!is.null(r$value)) r$value <- r$value[c("value", "Fvalue", "df1", "df2", "p.value", "lbound", "ubound", "r0")]; c(list(opts = list(...)), r) }
out$icc <- list(ratings = unname(an), cases = list(
  icc_case(model = "oneway", r0 = 0.3),
  icc_case(model = "twoway", type = "agreement", r0 = 0.2),
  icc_case(model = "twoway", type = "consistency", unit = "average", r0 = 0.5),
  icc_case(model = "twoway", type = "agreement", unit = "average", r0 = -0.2),
  icc_case(model = "oneway", unit = "average", r0 = 0.9)))

message(sprintf("[%6.1f s] %s", proc.time()[[3]], "pearson n.classes"))
# ---- nortest::pearson.test: n.classes ----
set.seed(11)
xp <- round(rnorm(60, 10, 2), 2)
pt_case <- function(...) { r <- cap(pearson.test(xp, ...)); if (!is.null(r$value)) r$value <- list(statistic = unname(r$value$statistic), p.value = r$value$p.value, n.classes = unname(r$value$n.classes), df = unname(r$value$df)); c(list(opts = list(...)), r) }
out$pearson <- list(x = xp, cases = list(pt_case(), pt_case(n.classes = 4), pt_case(n.classes = 7, adjust = FALSE), pt_case(n.classes = 20), pt_case(n.classes = 3)))

message(sprintf("[%6.1f s] %s", proc.time()[[3]], "metafor: predict(rma.mv, gamma2.levels),"))
# ---- metafor: predict(rma.mv, gamma2.levels), regtest(ret.fit) ----
a <- dat.assink2016
pmv <- function(p) as.list(as.data.frame(p))
g2 <- rma.mv(yi, vi, mods = ~ deltype, random = list(~ deltype | study, ~ deltype | esid), struct = c("CS", "HCS"),
  tau2 = 0.05, rho = 0.4, gamma2 = c(0.1, 0.2, 0.3), phi = 0.2, data = a)
nm3 <- rbind(c(0, 0), c(1, 0), c(0, 1))
out$predmv <- list(data = list(study = a$study, esid = a$esid, yi = a$yi, vi = a$vi, deltype = as.character(a$deltype)),
  levels = levels(factor(a$deltype)), beta = as.vector(g2$beta),
  noLevels = cap(pmv(predict(g2, newmods = nm3))),
  numeric = cap(pmv(predict(g2, newmods = nm3, gamma2.levels = c(1, 2, 3)))),
  named = cap(pmv(predict(g2, newmods = nm3, gamma2.levels = c("overt", "covert", "general")))),
  unknown = cap(pmv(predict(g2, newmods = nm3, gamma2.levels = c("severe", "overt", "general")))),
  both = cap(pmv(predict(g2, newmods = nm3, tau2.levels = c(1, 1, 1), gamma2.levels = c(3, 3, 1)))))
e <- escalc(measure = "RR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = dat.bcg)
rfit <- function(f) list(beta = as.vector(f$beta), se = f$se, tau2 = f$tau2, zval = f$zval, pval = f$pval, QE = f$QE, QM = f$QM, method = f$method)
rt <- function(...) { r <- cap(regtest(...)); if (!is.null(r$value)) r$value <- list(zval = r$value$zval, pval = r$value$pval, est = r$value$est, ci.lb = r$value$ci.lb, ci.ub = r$value$ci.ub,
  dfs = r$value$dfs, fit = if (inherits(r$value$fit, "rma")) rfit(r$value$fit) else if (inherits(r$value$fit, "lm")) list(lm = as.vector(coef(r$value$fit))) else NULL); r }
ni <- with(dat.bcg, tpos + tneg + cpos + cneg)
out$regtest <- list(yi = as.vector(e$yi), vi = as.vector(e$vi), ni = ni,
  reml = rt(rma(yi, vi, data = e), ret.fit = TRUE),
  vi_pred = rt(rma(yi, vi, data = e), predictor = "vi", ret.fit = TRUE),
  vectors = rt(e$yi, e$vi, ret.fit = TRUE),
  noFit = rt(rma(yi, vi, data = e), ret.fit = FALSE),
  dl = rt(rma(yi, vi, data = e, method = "DL"), ret.fit = TRUE),
  lm = rt(rma(yi, vi, data = e), model = "lm", ret.fit = TRUE),
  knha = rt(rma(yi, vi, data = e, test = "knha"), ret.fit = TRUE),
  ninv_plain = rt(as.vector(e$yi), as.vector(e$vi), predictor = "ninv"),
  ninv = rt(as.vector(e$yi), as.vector(e$vi), ni = ni, predictor = "ninv", ret.fit = TRUE),
  ninv_fit = rt(rma(yi, vi, data = e), predictor = "ninv"),
  vi_lm = rt(rma(yi, vi, data = e), model = "lm", predictor = "vi"),
  ninv_lm = rt(as.vector(e$yi), as.vector(e$vi), ni = ni, predictor = "ninv", model = "lm"))

message(sprintf("[%6.1f s] %s", proc.time()[[3]], "rfree1way: strata_ratio (random: x86_64)"))
# ---- rfree1way: strata_ratio (random: x86_64) ----
rf_case <- function(seed, ...) { set.seed(seed); r <- cap(rfree1way(...)); if (!is.null(r$value)) r$value <- lapply(as.list(r$value), function(v) if (is.factor(v)) as.character(v) else v); c(list(seed = seed, opts = list(...)), r) }
out$rfree1way <- list(
  rf_case(1, n = 3, blocks = 2, strata_ratio = 2),
  rf_case(2, n = 2, blocks = 3, strata_ratio = c(2, 3), delta = 0.5),
  rf_case(3, n = 2, blocks = 3, strata_ratio = 2, alloc_ratio = 2, delta = c(0.5, 1)))

message(sprintf("[%6.1f s] %s", proc.time()[[3]], "netleague: bracket, separator (the data "))
# ---- netleague: bracket, separator (the data of test/fixtures/netmeta.json) ----
nd <- fromJSON("/out/netmeta.json")$net1$data
nm1 <- netmeta(as.numeric(nd$TE), as.numeric(nd$seTE), nd$t1, nd$t2, nd$stud, reference.group = "A")
nl <- function(...) { r <- netleague(nm1, ...); list(random = unname(as.matrix(r$random)), common = unname(as.matrix(r$common))) }
out$netleague <- list(
  list(opts = list(digits = 2, bracket = "["), value = nl(digits = 2, bracket = "[")),
  list(opts = list(digits = 3, separator = "; "), value = nl(digits = 3, separator = "; ")),
  list(opts = list(digits = 2, bracket = "[", separator = ", "), value = nl(digits = 2, bracket = "[", separator = ", ")))

message(sprintf("[%6.1f s] %s", proc.time()[[3]], "pretty: shrink.sml (a range that is smal"))
# ---- pretty: shrink.sml (a range that is small relative to the values) ----
pr_case <- function(x, ...) list(x = x, opts = list(...), value = pretty(x, ...))
out$pretty <- list(
  pr_case(c(1, 1 + 1e-9)), pr_case(c(1, 1 + 1e-9), shrink.sml = 0.1), pr_case(c(1, 1 + 1e-9), shrink.sml = 4),
  pr_case(c(100, 100)), pr_case(c(100, 100), shrink.sml = 0.2), pr_case(c(100, 100), shrink.sml = 2),
  pr_case(c(0, 0)), pr_case(c(0, 0), shrink.sml = 0.5), pr_case(c(-3e-7, 2e-7), n = 3, shrink.sml = 0.3))

message(sprintf("[%6.1f s] %s", proc.time()[[3]], "dummy.coef: use.na (aliased coefficients"))
# ---- dummy.coef: use.na (aliased coefficients NA instead of 0) ----
dc <- function(fit, ...) { v <- dummy.coef(fit, ...); lapply(v, function(t) list(names = names(t), values = unname(as.vector(t)))) }
ec <- data.frame(y = c(1, 2, 4, 3, 5, 7, 6, 9), A = c("a", "a", "b", "b", "a", "a", "c", "c"), B = c("u", "v", "u", "v", "u", "v", "u", "u"))
out$dummyCoef <- list(data = ec,
  treatment = dc(lm(y ~ A * B, ec)), treatment_na = dc(lm(y ~ A * B, ec), use.na = TRUE),
  npk_na = { op <- options(contrasts = c("contr.helmert", "contr.poly")); v <- dc(aov(yield ~ block + N * P * K, npk), use.na = TRUE); options(op); v },
  npk = list(yield = npk$yield, block = as.character(npk$block), N = as.character(npk$N), P = as.character(npk$P), K = as.character(npk$K)))

message(sprintf("[%6.1f s] %s", proc.time()[[3]], "ordinal: nominal_test / scale_test scope"))
# ---- ordinal: nominal_test / scale_test scope; clmm conditional predictions (computed from R's fit) ----
w <- wine
fm <- clm(rating ~ temp + contact, data = w)
tt <- function(x) list(rows = rownames(x), values = unname(as.matrix(x)))
out$clmTest <- list(
  data = list(rating = as.character(w$rating), temp = as.character(w$temp), contact = as.character(w$contact), judge = as.character(w$judge)),
  nominal_all = tt(nominal_test(fm)), nominal_contact = tt(nominal_test(fm, scope = ~ contact)),
  scale_all = tt(scale_test(fm)), scale_temp = tt(scale_test(fm, scope = ~ temp)))
fmm <- clmm(rating ~ temp + contact + (1 | judge), data = w)
re <- ranef(fmm)$judge
ndc <- data.frame(temp = c("cold", "warm", "warm", "cold"), contact = c("no", "yes", "no", "yes"), judge = c("1", "3", "9", "7"))
X <- cbind(ndc$temp == "warm", ndc$contact == "yes") * 1
eta <- as.vector(X %*% fmm$beta) + re[ndc$judge, 1]
cum <- plogis(outer(eta, fmm$alpha, function(e, a) a - e))
out$clmmConditional <- list(newdata = ndc, alpha = unname(fmm$alpha), beta = unname(fmm$beta), ranef = setNames(re[, 1], rownames(re)), logLik = as.numeric(logLik(fmm)),
  conditional = unname(t(apply(cbind(0, cum, 1), 1, diff))),
  population = unname(t(apply(cbind(0, plogis(outer(as.vector(X %*% fmm$beta), fmm$alpha, function(e, a) a - e)), 1), 1, diff))))

message(sprintf("[%6.1f s] %s", proc.time()[[3]], "stats4 profile: which, maxsteps"))
# ---- stats4 profile: which, maxsteps ----
ec50 <- data.frame(x = 0:10, y = c(26, 17, 13, 12, 20, 5, 9, 8, 5, 4, 8))
mll1 <- function(ymax = 15, xhalf = 6) { if (ymax > 0 && xhalf > 0) with(ec50, -sum(stats::dpois(y, lambda = ymax / (1 + x / xhalf), log = TRUE))) else NA }
mfit <- mle(mll1)
prof <- function(...) { p <- profile(mfit, ...); lapply(p@profile, function(d) list(z = d$z, par = unname(as.matrix(d$par.vals)))) }
out$mleProfile <- list(coef = as.list(coef(mfit)),
  which2 = list(opts = list(which = 2), value = cap(prof(which = 2))),
  ymax3 = list(opts = list(which = "ymax", maxsteps = 3), value = cap(prof(which = "ymax", maxsteps = 3))),
  all2 = list(opts = list(maxsteps = 2, del = 0.5), value = cap(prof(maxsteps = 2, del = 0.5))))

message(sprintf("[%6.1f s] %s", proc.time()[[3]], "forecast"))
# ---- forecast: ets npaths (simulated intervals, x86_64 random numbers), ndiffs max.d, nsdiffs max.D, stlm etsmodel,
# tsoutliers / tsclean iterate and replace.missing ----
set.seed(21)
ym <- as.numeric(100 * exp(cumsum(rnorm(40, 0.02, 0.03))))
fe <- ets(ym, model = "MMN")
fcs <- function(n, seed) { set.seed(seed); f <- forecast(fe, h = 5, npaths = n, level = c(80, 95)); list(npaths = n, seed = seed, mean = as.numeric(f$mean), lower = unname(as.matrix(f$lower)), upper = unname(as.matrix(f$upper))) }
out$etsSim <- list(y = ym, par = as.list(fe$par), method = fe$method, sigma2 = fe$sigma2, loglik = fe$loglik,
  cases = list(fcs(100, 1), fcs(1000, 2), fcs(5000, 3)))
message(sprintf("[%6.1f s] %s", proc.time()[[3]], "ndiffs"))
set.seed(22)
i2 <- cumsum(cumsum(rnorm(80)))
i1 <- cumsum(rnorm(80))
sea <- as.numeric(rep(c(5, -2, 1, -4), 20) * (1 + 0:79 / 10) + cumsum(rnorm(80)))
out$ndiffs <- list(i2 = i2, i1 = i1, sea = sea,
  i2_default = ndiffs(i2), i2_max1 = ndiffs(i2, max.d = 1), i2_max0 = cap(ndiffs(i2, max.d = 0)), i2_adf_max1 = ndiffs(i2, test = "adf", max.d = 1), i1_max3 = ndiffs(i1, max.d = 3),
  sea_default = nsdiffs(ts(sea, frequency = 4)), sea_max0 = cap(nsdiffs(ts(sea, frequency = 4), max.D = 0)), sea_max2 = nsdiffs(ts(sea, frequency = 4), max.D = 2),
  sea_ocsb_max2 = nsdiffs(ts(sea, frequency = 4), test = "ocsb", max.D = 2))
message(sprintf("[%6.1f s] %s", proc.time()[[3]], "stlm"))
uk <- as.numeric(UKgas)
st <- function(em) { f <- stlm(ts(uk, frequency = 4), etsmodel = em); list(etsmodel = em, method = f$model$method, loglik = f$model$loglik, fitted = as.numeric(fitted(f)), mean = as.numeric(forecast(f, h = 4)$mean)) }
# a four-letter (damped) model: forecast 9.0.2 warned and fitted ETS(M,A,N); 9.1.0 stops ("`model` must be a
# three-character string ...", experiments/w148/a1/05-stlm-etsmodel.txt): its error is recorded
stErr <- function(em) tryCatch(st(em), error = function(e) list(etsmodel = em, error = conditionMessage(e)))
out$stlm <- list(y = uk, cases = list(st("ZZN"), st("ANN"), st("AAN"), stErr("MAdN")))
message(sprintf("[%6.1f s] %s", proc.time()[[3]], "tsoutliers"))
ol <- as.numeric(USAccDeaths); ol[c(10, 40, 41)] <- ol[c(10, 40, 41)] * c(1.6, 0.5, 0.55)
on <- as.numeric(Nile); on[c(20, 60, 61, 62)] <- c(2500, 200, 250, 2400)
tso <- function(x, m, ...) { o <- tsoutliers(ts(x, frequency = m), ...); list(index = as.numeric(o$index), replacements = as.numeric(o$replacements)) }
olna <- ol; olna[c(30, 31)] <- NA
onna <- on; onna[c(5, 90)] <- NA
out$tsoutliers <- list(ol = ol, on = on, olna = olna, onna = onna,
  ol_it1 = tso(ol, 12, iterate = 1), ol_it3 = tso(ol, 12, iterate = 3), on_it1 = tso(on, 1, iterate = 1), on_it2 = tso(on, 1), on_it4 = tso(on, 1, iterate = 4),
  clean_olna_norepl = as.numeric(tsclean(ts(olna, frequency = 12), replace.missing = FALSE)),
  clean_onna_norepl = as.numeric(tsclean(ts(onna), replace.missing = FALSE)),
  clean_onna_it1 = as.numeric(tsclean(ts(onna), iterate = 1)),
  clean_onna_it1_norepl = as.numeric(tsclean(ts(onna), iterate = 1, replace.missing = FALSE)))

message(sprintf("[%6.1f s] %s", proc.time()[[3]], "bs warn.outside"))
# ---- splines::bs: warn.outside ----
xb <- c(-1, 0, 0.5, 1.5, 2.5, 3, 4.5)
bsc <- function(...) { r <- cap(bs(xb, ...)); if (!is.null(r$value)) r$value <- matrix(as.numeric(r$value), nrow(r$value)); attr(r$value, "knots") <- NULL; r }
out$bs <- list(x = xb,
  warn = bsc(df = 4, Boundary.knots = c(0, 3)),
  nowarn = bsc(df = 4, Boundary.knots = c(0, 3), warn.outside = FALSE),
  inside_nowarn = bsc(knots = 1.5, Boundary.knots = c(-1, 4.5), warn.outside = FALSE))

message(sprintf("[%6.1f s] %s", proc.time()[[3]], "plot data"))
# ---- plot data: boxplot.stats do.conf / do.out; labbe plim; plot.lm's id.n and cook.levels (from R's diagnostics);
# a funnel plot's contours around refline (from the definition, as R draws them without returning); biplot's names ----
xbx <- c(1, 2, 3, 4, 5, 6, 7, 8, 30, -12)
out$boxplot <- list(x = xbx, default = boxplot.stats(xbx), noconf = boxplot.stats(xbx, do.conf = FALSE), noout = boxplot.stats(xbx, do.out = FALSE),
  neither = boxplot.stats(xbx, do.conf = FALSE, do.out = FALSE))
pdf(NULL)
lab <- function(...) { l <- labbe(rma.mh(ai = tpos, bi = tneg, ci = cpos, di = cneg, data = dat.bcg, measure = "OR"), ...); list(x = l$x, y = l$y, cex = l$cex) }
out$labbe <- list(bcg = list(ai = dat.bcg$tpos, bi = dat.bcg$tneg, ci = dat.bcg$cpos, di = dat.bcg$cneg),
  default = lab(), plim15 = lab(plim = c(1, 5)), plim22 = lab(plim = c(2, 2)), plim01 = lab(plim = c(0.1, 0.4)))
invisible(dev.off())
cars2 <- cars
lf <- lm(dist ~ speed, cars2)
top <- function(v, n) sort(order(-v)[seq_len(n)])
h <- hatvalues(lf); p <- lf$rank
out$lmDiag <- list(speed = cars2$speed, dist = cars2$dist, rank = p, hat = unname(h),
  idn = lapply(c(0, 1, 5), function(n) list(n = n, resid = top(abs(residuals(lf)), n), rstd = top(abs(rstandard(lf)), n), cook = top(cooks.distance(lf), n))),
  cookLevels = c(0.2, 0.8),
  contour = lapply(c(0.2, 0.8), function(lv) { hh <- seq(min(h), max(h), length.out = 5); list(level = lv, h = hh, r = sqrt(lv * p * (1 - hh) / hh)) }))
mg <- e$yi; sg <- sqrt(e$vi)
out$funnel <- list(yi = as.vector(mg), sei = as.vector(sg), centre = 0.3, levels = c(0.9, 0.99),
  zq = qnorm(1 - (1 - c(0.9, 0.99)) / 2), maxse = max(sg))
pc <- prcomp(USArrests, scale. = TRUE)
out$biplot <- list(x = unname(as.matrix(USArrests)), names = rownames(pc$rotation), rotation = unname(pc$rotation))

message(sprintf("[%6.1f s] %s", proc.time()[[3]], "write"))
out$packages <- lapply(c(numDeriv = "numDeriv", mvtnorm = "mvtnorm", irr = "irr", nortest = "nortest", metafor = "metafor", netmeta = "netmeta",
  ordinal = "ordinal", forecast = "forecast"), function(p) as.character(packageVersion(p)))
out$r_version <- R.version.string
out$arch <- R.version$arch
out$generated <- format(Sys.time(), "%Y-%m-%dT%H:%M:%S%z")
writeLines(toJSON(out, auto_unbox = TRUE, null = "null", na = "string", digits = I(17)), "/out/options134.json")
cat(sprintf("options134: %s -> /out/options134.json (%s)\n", paste(names(out), collapse = ", "), R.version.string))
