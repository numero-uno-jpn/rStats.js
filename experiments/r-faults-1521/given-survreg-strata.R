# given#2400022996: survreg with strata() for the scale, ordinary data (35 rows)
library(survival)
d <- data.frame(
  x1 = c(121, 129, 95, 124, 121, 134, 124, 134, 113, 141, 111, 121, 112, 125, 99, 115, 105, 134, 107, 149, 117, 99, 130, 110, 125, 146, 139, 131, 122, 121, 115, 119, 107, 134, 129),
  x2 = c(4.68, 6.03, 4.4, 5.25, 5.14, 5.87, 6.11, 5.45, 5.92, 5.54, 4.46, 4.89, 3.38, 5.21, 4.37, 5.01, 4.49, 4.33, 3.32, 5.5, 4.8, 4.34, 5.99, 4.81, 5.75, 5.8, 6.89, 5.63, 4.45, 3.41, 5.94, 5.48, 4.31, 5.4, 5.52),
  g = c("placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug"),
  h = c("low", "control", "low", "low", "low", "low", "low", "low", "low", "control", "control", "control", "low", "low", "low", "low", "low", "control", "control", "control", "low", "low", "low", "low", "control", "control", "control", "control", "control", "low", "control", "low", "low", "control", "control"),
  id = c("s10", "s10", "s10", "s10", "s11", "s11", "s11", "s11", "s12", "s12", "s12", "s12", "s13", "s13", "s13", "s13", "s14", "s14", "s14", "s14", "s15", "s15", "s15", "s15", "s16", "s16", "s16", "s16", "s17", "s17", "s17", "s17", "s18", "s18", "s18"),
  o = c(-0.32, 0, -0.62, 0.14, -0.15, -0.02, 0.89, 0.8, 0.31, -0.17, -0.69, -0.26, 0.34, 0.13, -0.4, -0.09, -0.25, 0, -0.45, 0.39, 0.1, -0.12, 0.29, 0.18, 0.6, -0.74, 0.91, 0.35, 0.56, -0.18, 0.25, -0.37, 0.18, 0.49, 0.09),
  w = c(1, 2, 1, 2, 3, 1, 1, 2, 2, 2, 2, 3, 2, 1, 3, 3, 1, 2, 2, 1, 2, 2, 3, 2, 2, 2, 1, 3, 3, 2, 1, 2, 1, 1, 3),
  status = c(1, 0, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 1, 1, 0),
  time = c(2, 26, 11, 13, 4, 34, 56, 1, 53, 26, 9, 24, 3, 1, 5, 13, 2, 27, 13, 3, 6, 4, 4, 6, 13, 25, 21, 7, 7, 17, 5, 1, 33, 32, 29))
T <- function(n, e) { cat("\n###", n, "\n"); tryCatch(print(e, digits = 10), error = function(e) cat("ERROR", conditionMessage(e), "\n")) }
K <- function(f) list(loglik = f$loglik, coef = coef(f), scale = f$scale, iter = f$iter)
T("survreg", K(survreg(Surv(time, status) ~ x1 + strata(h), d)))
T("without strata", K(survreg(Surv(time, status) ~ x1, d)))
T("strata, without x1", K(survreg(Surv(time, status) ~ strata(h), d)))
T("strata, started at the maximum below", K(survreg(Surv(time, status) ~ x1 + strata(h), d, init = c(-1.1262295, 0.0343754651, log(0.291591712), log(1.15161596)))))
s <- as.integer(factor(d$h)); z <- (d$x1 - 120) / 10
g <- function(q) { e <- (log(d$time) - q[1] - q[2] * z) / exp(q[2 + s]); v <- -sum(d$status * (e - q[2 + s] - log(d$time)) - exp(e)); if (is.finite(v)) v else 1e10 }
b <- nlminb(c(3, 0, 0, 0), g, control = list(rel.tol = 1e-15, x.tol = 1e-13, eval.max = 9000, iter.max = 5000))
T("the likelihood written out: loglik, intercept, x1, scales", c(-b$objective, b$par[1] - 12 * b$par[2], b$par[2] / 10, exp(b$par[3:4])))
T("events in the group control: time, x1 (not on a line, so that the likelihood has no pole at scale 0)", d[d$h == "control" & d$status == 1, c("time", "x1")])
r <- survreg(Surv(time, status) ~ x1 + strata(h), d); m <- cbind(1, d$x1) %*% coef(r); sc <- r$scale[s]
ll <- d$status * ((log(d$time) - m) / sc - log(sc) - log(d$time)) - exp((log(d$time) - m) / sc)
T("the likelihood at survreg's estimates, by group", tapply(ll, d$h, sum))
T("each row at least -200", sum(pmax(ll, -200)))
for (dist in c("lognormal", "loglogistic")) { q <- survreg(Surv(time, status) ~ x1 + strata(h), d, dist = dist); T(dist, c(q$loglik, q$scale)) }
