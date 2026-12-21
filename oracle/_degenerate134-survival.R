# 1.34.0 X3 (experiments/check134-X3-log.md): survival fits on degenerate data: coxph (efron, breslow, exact), survfit,
# survdiff, survreg and cox.zph with no events, one event, all times tied, a constant covariate, monotone likelihood (a
# covariate that orders the events, a group without events), two observations, a last time with an event. Each call
# records R's value, its warnings, or its error. One JSON document on stdout.
suppressPackageStartupMessages({ library(jsonlite); library(survival) })
num <- function(x) I(vapply(as.numeric(x), function(v) {
  if (is.nan(v)) "NaN" else if (is.na(v)) "NA" else if (is.infinite(v)) (if (v > 0) "Inf" else "-Inf") else sprintf("%.17g", v)
}, ""))
enc <- function(v) if (is.null(v)) NULL else if (is.list(v)) lapply(v, enc) else if (is.numeric(v)) num(v) else v
run <- function(expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "x3err")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") })
  if (inherits(v, "x3err")) list(error = v[[1]], warnings = I(unique(w))) else list(value = enc(v), warnings = I(unique(w)))
}
tt <- c(2, 3, 5, 7, 8, 10, 12, 15)
st <- c(1, 0, 1, 1, 0, 1, 1, 0)
xx <- c(0.5, 1.2, -0.3, 0.8, 2.1, -1, 0.4, 1.5)
gg <- c("a", "b", "a", "b", "a", "b", "a", "b")
data <- list(
  ordinary = list(t = tt, s = st, x = xx),
  no_events = list(t = tt, s = rep(0, 8), x = xx),
  one_event = list(t = tt, s = c(0, 0, 1, 0, 0, 0, 0, 0), x = xx),
  all_tied = list(t = rep(5, 8), s = rep(1, 8), x = xx),
  const_x = list(t = tt, s = st, x = rep(1, 8)),
  monotone = list(t = tt, s = rep(1, 8), x = c(8, 7, 6, 5, 4, 3, 2, 1)),
  group_no_events = list(t = tt, s = c(1, 0, 1, 0, 1, 0, 1, 0), x = c(0, 1, 0, 1, 0, 1, 0, 1)),
  two = list(t = c(3, 5), s = c(1, 1), x = c(0, 1)))
coxv <- function(f) list(coef = unname(coef(f)), se = unname(sqrt(diag(f$var))), loglik = f$loglik, score = unname(f$score),
  wald = unname(f$wald.test), iter = f$iter, n = f$n, nevent = f$nevent)
out <- list(version = R.version.string)
co <- list()
for (nm in names(data)) {
  d <- as.data.frame(data[[nm]])
  for (ties in c("efron", "breslow", "exact")) co[[paste(nm, ties, sep = "_")]] <- run(coxv(coxph(Surv(t, s) ~ x, data = d, ties = ties)))
}
out$coxph <- co
zp <- list()
for (nm in c("ordinary", "one_event", "all_tied", "monotone", "two")) {
  d <- as.data.frame(data[[nm]])
  zp[[nm]] <- run({ z <- cox.zph(suppressWarnings(coxph(Surv(t, s) ~ x, data = d))); list(chisq = unname(z$table[, 1]), df = unname(z$table[, 2]), p = unname(z$table[, 3])) })
}
out$coxzph <- zp
sfv <- function(f) list(time = f$time, n.risk = f$n.risk, n.event = f$n.event, surv = f$surv, std.err = f$std.err,
  lower = f$lower, upper = f$upper, cumhaz = f$cumhaz)
out$survfit <- list(
  no_events = run(sfv(survfit(Surv(tt, rep(0, 8)) ~ 1))),
  one = run(sfv(survfit(Surv(4, 1) ~ 1))),
  one_censored = run(sfv(survfit(Surv(4, 0) ~ 1))),
  all_tied = run(sfv(survfit(Surv(rep(5, 8), rep(1, 8)) ~ 1))),
  last_event = run(sfv(survfit(Surv(tt, c(st[1:7], 1)) ~ 1))),
  last_event_plain = run(sfv(survfit(Surv(tt, c(st[1:7], 1)) ~ 1, conf.type = "plain"))),
  last_event_loglog = run(sfv(survfit(Surv(tt, c(st[1:7], 1)) ~ 1, conf.type = "log-log"))),
  all_events = run(sfv(survfit(Surv(tt, rep(1, 8)) ~ 1))))
sdv <- function(f) list(obs = unname(f$obs), exp = unname(f$exp), chisq = f$chisq)
out$survdiff <- list(
  no_events = run(sdv(survdiff(Surv(tt, rep(0, 8)) ~ gg))),
  group_no_events = run(sdv(survdiff(Surv(tt, c(1, 0, 1, 0, 1, 0, 1, 0)) ~ gg))),
  all_tied = run(sdv(survdiff(Surv(rep(5, 8), rep(1, 8)) ~ gg))),
  single = run(sdv(survdiff(Surv(tt, st) ~ c("a", "a", "a", "a", "a", "a", "a", "b")))),
  one_group = run(sdv(survdiff(Surv(tt, st) ~ rep("a", 8)))),
  one_event = run(sdv(survdiff(Surv(tt, c(0, 0, 1, 0, 0, 0, 0, 0)) ~ gg))))
srv <- function(f) list(coef = unname(coef(f)), scale = unname(f$scale), loglik = f$loglik, se = unname(sqrt(diag(f$var))))
sr <- list()
for (dist in c("weibull", "exponential", "lognormal")) {
  sr[[paste("no_events", dist)]] <- run(srv(survreg(Surv(t, s) ~ x, data = as.data.frame(data$no_events), dist = dist)))
  sr[[paste("one_event", dist)]] <- run(srv(survreg(Surv(t, s) ~ x, data = as.data.frame(data$one_event), dist = dist)))
  sr[[paste("all_tied", dist)]] <- run(srv(survreg(Surv(t, s) ~ x, data = as.data.frame(data$all_tied), dist = dist)))
  sr[[paste("const_x", dist)]] <- run(srv(survreg(Surv(t, s) ~ x, data = as.data.frame(data$const_x), dist = dist)))
  sr[[paste("two", dist)]] <- run(srv(survreg(Surv(t, s) ~ 1, data = as.data.frame(data$two), dist = dist)))
}
out$survreg <- sr
cat(toJSON(out, auto_unbox = TRUE, null = "null", digits = NA), "\n")
