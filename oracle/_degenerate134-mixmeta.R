# 1.34.0 X3 (experiments/check134-X3-log.md): mixed models and meta-analysis on degenerate data: lmer with one group,
# groups of one, no between-group variance, a constant response; glmer with a group without events and with
# separation; rma with one and two studies, a variance of 0, equal effects, all-equal variances (DL, REML, HE, PM);
# metabin with no events anywhere, metaprop with 0 and all events, metacor with r = 1. Each call records R's value, its
# warnings, or its error (time limit 60 s; printed output to stderr). One JSON document on stdout.
suppressPackageStartupMessages({ library(jsonlite); library(lme4); library(metafor); library(meta) })
num <- function(x) I(vapply(as.numeric(x), function(v) {
  if (is.nan(v)) "NaN" else if (is.na(v)) "NA" else if (is.infinite(v)) (if (v > 0) "Inf" else "-Inf") else sprintf("%.17g", v)
}, ""))
enc <- function(v) if (is.null(v)) NULL else if (is.list(v)) lapply(v, enc) else if (is.numeric(v)) num(v) else v
run <- function(expr) {
  w <- character(0)
  setTimeLimit(elapsed = 60, transient = TRUE)
  on.exit(setTimeLimit(elapsed = Inf))
  printed <- capture.output(v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "x3err")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") }))
  if (length(printed) > 0) message(paste(printed, collapse = "\n"))
  if (inherits(v, "x3err")) list(error = v[[1]], warnings = I(unique(w))) else list(value = enc(v), warnings = I(unique(w)))
}
x <- c(1, 2, 3, 4, 5, 6, 7, 8)
y <- c(1.2, 1.9, 3.5, 3.8, 5.1, 6.6, 6.8, 8.4)
g <- c("a", "a", "b", "b", "c", "c", "d", "d")
lv <- function(f) list(fixef = unname(fixef(f)), theta = unname(getME(f, "theta")), sigma = sigma(f), logLik = as.numeric(logLik(f)))
out <- list(version = R.version.string)
out$lmer <- list(
  one_group = run(lv(lmer(y ~ x + (1 | g), data.frame(y = y, x = x, g = "a")))),
  singletons = run(lv(lmer(y ~ x + (1 | g), data.frame(y = y, x = x, g = letters[1:8])))),
  no_between = run(lv(lmer(y ~ x + (1 | g), data.frame(y = c(1, 2, 3, 4, 5, 6, 7, 8) + c(0.1, -0.1, 0.1, -0.1, 0.1, -0.1, 0.1, -0.1), x = x, g = g)))),
  const_y = run(lv(lmer(y ~ 1 + (1 | g), data.frame(y = rep(2, 8), g = g)))),
  two_groups = run(lv(lmer(y ~ x + (1 | g), data.frame(y = y, x = x, g = rep(c("a", "b"), 4))))))
gv <- function(f) list(fixef = unname(fixef(f)), theta = unname(getME(f, "theta")), logLik = as.numeric(logLik(f)))
yb <- c(0, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1)
gb <- rep(c("a", "b", "c", "d"), each = 3)
out$glmer <- list(
  group_no_events = run(gv(glmer(y ~ 1 + (1 | g), data.frame(y = replace(yb, 1:3, 0), g = gb), family = binomial))),
  separation = run(gv(glmer(y ~ x + (1 | g), data.frame(y = c(0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1), x = 1:12, g = gb), family = binomial))),
  all_zero = run(gv(glmer(y ~ 1 + (1 | g), data.frame(y = rep(0, 12), g = gb), family = poisson))))
rv <- function(f) list(beta = as.vector(f$beta), se = f$se, tau2 = f$tau2, QE = f$QE, ci = c(f$ci.lb, f$ci.ub), k = f$k)
yi <- c(0.3, 0.5, 0.1, 0.4, 0.25)
vi <- c(0.01, 0.02, 0.015, 0.012, 0.03)
rm <- list()
for (m in c("REML", "DL", "HE", "PM")) {
  rm[[paste("one", m)]] <- run(rv(rma(0.3, 0.01, method = m)))
  rm[[paste("two", m)]] <- run(rv(rma(yi[1:2], vi[1:2], method = m)))
  rm[[paste("vi0", m)]] <- run(rv(rma(yi, replace(vi, 2, 0), method = m)))
  rm[[paste("equal_yi", m)]] <- run(rv(rma(rep(0.3, 5), vi, method = m)))
  rm[[paste("equal_vi", m)]] <- run(rv(rma(yi, rep(0.02, 5), method = m)))
}
out$rma <- rm
mv <- function(m) list(TE.common = m$TE.common, seTE.common = m$seTE.common, TE.random = m$TE.random, tau2 = m$tau2, k = m$k)
out$meta <- list(
  metabin_no_events = run(mv(metabin(c(0, 0, 0), c(10, 12, 9), c(0, 0, 0), c(11, 10, 10)))),
  metabin_no_events_mh_rd = run(mv(metabin(c(0, 0, 0), c(10, 12, 9), c(0, 0, 0), c(11, 10, 10), sm = "RD"))),
  metaprop_zero = run(mv(metaprop(c(0, 0, 0), c(10, 12, 9)))),
  metaprop_all = run(mv(metaprop(c(10, 12, 9), c(10, 12, 9)))),
  metaprop_zero_raw = run(mv(metaprop(c(0, 0, 0), c(10, 12, 9), sm = "PRAW"))),
  metacor_one = run(mv(metacor(c(1, 0.5, 0.3), c(20, 25, 30)))),
  metacor_n3 = run(mv(metacor(c(0.4, 0.5, 0.3), c(3, 25, 30)))))
cat(toJSON(out, auto_unbox = TRUE, null = "null", digits = NA), "\n")
