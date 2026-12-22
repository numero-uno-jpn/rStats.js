source("/oracle/_anova.R")
suppressPackageStartupMessages(library(survival))

# survfit(coxph(...), newdata) with strata() terms and counting-process data (fixture survfitCoxStrata, 1.48.0 B10b):
# the rows of the curves (strata stacked, time, n.risk, n.event, n.censor, surv, std.err, lower, upper, cumhaz per curve),
# the table (median, limits per curve and stratum), summary(fit, times), and the stratum summary.
#   Arguments: formula (coxph's), data, newdata, ties, weights (a column of data), conf.type, conf.int, times.

set.seed(20261222)
cases <- list()
add <- function(...) cases[[length(cases) + 1]] <<- list(...)

d0 <- data.frame(t = c(5,3,8,1,9,4,7,2,6,10,3,5), s = c(1,1,0,1,0,1,1,1,0,1,1,0),
  x = c(0,1,0,1,0,1,1,0,1,0,1,0), g = rep(c("a","b","c"), 4))
add(formula = "Surv(t, s) ~ x + strata(g)", data = d0, newdata = data.frame(x = 1))
add(formula = "Surv(t, s) ~ x + strata(g)", data = d0, newdata = data.frame(x = c(0, 1)), ties = "breslow")
add(formula = "Surv(t, s) ~ x + strata(g)", data = d0)
add(formula = "Surv(t, s) ~ x + strata(g)", data = d0, newdata = data.frame(x = c(0, 1)), times = I(c(0.5, 2, 3.5, 6, 20)))
add(formula = "Surv(t, s) ~ x + strata(g)", data = d0, newdata = data.frame(x = 1), conf.type = "log-log", conf.int = 0.9)
add(formula = "Surv(t, s) ~ x + strata(g)", data = d0, newdata = data.frame(x = 1), conf.type = "plain")

n <- 60
d1 <- data.frame(t = round(rexp(n, 0.1), 1) + 0.1, s = rbinom(n, 1, 0.7), x1 = round(rnorm(n), 2), x2 = rbinom(n, 1, 0.5),
  g = sample(c("u", "v", "w"), n, TRUE), h = sample(1:2, n, TRUE), w = round(runif(n, 0.5, 2), 2))
nd1 <- data.frame(x1 = c(-1, 0.5, 1), x2 = c(0, 1, 1))
add(formula = "Surv(t, s) ~ x1 + x2 + strata(g)", data = d1, newdata = nd1)
add(formula = "Surv(t, s) ~ x1 + x2 + strata(g)", data = d1, newdata = nd1, ties = "breslow")
add(formula = "Surv(t, s) ~ x1 + x2 + strata(g, h)", data = d1, newdata = nd1)
add(formula = "Surv(t, s) ~ x1 + x2 + strata(g)", data = d1, newdata = nd1, weights = "w")
add(formula = "Surv(t, s) ~ x1 + strata(g)", data = d1, newdata = data.frame(x1 = 0), times = I(c(1, 5, 10, 30)), weights = "w", ties = "breslow")
# a stratum without events
d2 <- d1; d2$s[d2$g == "w"] <- 0
add(formula = "Surv(t, s) ~ x1 + x2 + strata(g)", data = d2, newdata = nd1)

# counting process
cp <- data.frame(start = c(0,0,3,3,5,1,2,0,4,6), stop = c(4,6,7,9,8,2,4,3,6,10), s = c(1,0,1,1,0,1,1,0,1,1),
  x = c(1,0,1,0,1,0,1,0,1,1), g = rep(c("a","b"), 5))
add(formula = "Surv(start, stop, s) ~ x", data = cp, newdata = data.frame(x = c(0, 1)))
add(formula = "Surv(start, stop, s) ~ x", data = cp, newdata = data.frame(x = c(0, 1)), ties = "breslow")
add(formula = "Surv(start, stop, s) ~ x", data = cp, newdata = data.frame(x = c(0, 1)), times = I(c(1, 2, 5, 20)))
add(formula = "Surv(start, stop, s) ~ x", data = cp)
sp <- survSplit(Surv(t, s) ~ ., d1, cut = c(2, 5, 10), id = "id")
sp$z <- sp$x1 * (sp$tstart + 1) / 5
add(formula = "Surv(tstart, t, s) ~ x1 + z", data = sp[, c("tstart", "t", "s", "x1", "z")], newdata = data.frame(x1 = c(0, 1), z = c(0, 0.5)))
add(formula = "Surv(tstart, t, s) ~ x1 + z + strata(g)", data = sp[, c("tstart", "t", "s", "x1", "z", "g")], newdata = data.frame(x1 = c(0, 1), z = c(0, 0.5)))
add(formula = "Surv(tstart, t, s) ~ x1 + z + strata(g)", data = sp[, c("tstart", "t", "s", "x1", "z", "g")], newdata = data.frame(x1 = 0, z = 0),
  ties = "breslow", times = I(c(1, 3, 8, 25)))
add(formula = "Surv(tstart, t, s) ~ x1 + z + strata(g)", data = sp[, c("tstart", "t", "s", "x1", "z", "g", "w")], newdata = data.frame(x1 = 1, z = 1),
  weights = "w")
# the heart transplant data
hd <- heart[, c("start", "stop", "event", "age", "surgery", "transplant")]
add(formula = "Surv(start, stop, event) ~ age + surgery + transplant", data = hd, newdata = data.frame(age = c(0, 5), surgery = c(0, 1), transplant = c(0, 1)))
add(formula = "Surv(start, stop, event) ~ age + transplant + strata(surgery)", data = hd, newdata = data.frame(age = c(0, 5), transplant = c(0, 1)))

write_anova_fixture("survfitCoxStrata", cases, function(a) {
  r <- tryCatch(with_warnings(function() {
    args <- list(as.formula(a$formula), data = a$data, ties = if (is.null(a$ties)) "efron" else a$ties)
    if (!is.null(a$weights)) args$weights <- a$data[[a$weights]]
    fit <- do.call(coxph, args)
    sa <- list(fit, conf.type = if (is.null(a$conf.type)) "log" else a$conf.type, conf.int = if (is.null(a$conf.int)) 0.95 else a$conf.int)
    if (!is.null(a$newdata)) sa$newdata <- a$newdata
    sf <- do.call(survfit, sa)
    cols <- function(m) { m <- as.matrix(m); lapply(seq_len(ncol(m)), function(j) I(num2str(m[, j]))) }
    strata <- if (is.null(sf$strata)) rep("all", length(sf$time)) else rep(names(sf$strata), sf$strata)
    tab <- summary(sf)$table; if (is.null(dim(tab))) tab <- t(as.matrix(tab))
    out <- list(strata = I(strata), time = I(num2str(sf$time)), n.risk = I(num2str(sf$n.risk)), n.event = I(num2str(sf$n.event)),
      n.censor = I(num2str(sf$n.censor)), surv = cols(sf$surv), std.err = cols(sf$std.err), lower = cols(sf$lower), upper = cols(sf$upper),
      cumhaz = cols(sf$cumhaz),
      median = lapply(seq_len(nrow(tab)), function(i) I(num2str(tab[i, c("median", grep("LCL$", colnames(tab), value = TRUE), grep("UCL$", colnames(tab), value = TRUE))]))),
      table = lapply(seq_len(nrow(tab)), function(i) I(num2str(tab[i, c("records", "n.max", "n.start", "events")]))))
    if (!is.null(a$times)) {
      s <- summary(sf, times = a$times)
      out$at <- list(strata = I(if (is.null(s$strata)) rep("all", length(s$time)) else as.character(s$strata)), time = I(num2str(s$time)),
        n.risk = I(num2str(s$n.risk)), n.event = I(num2str(s$n.event)), surv = cols(s$surv), std.err = cols(s$std.err),
        lower = cols(s$lower), upper = cols(s$upper))
    }
    out
  }), error = function(e) list(value = list(error = conditionMessage(e)), warnings = I(character(0))))
  c(r$value, list(warnings = r$warnings))
})
