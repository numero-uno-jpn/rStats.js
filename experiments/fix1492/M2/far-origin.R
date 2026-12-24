# survreg, coxph and clm(m) of x * z with a far origin of x: what R gives
suppressPackageStartupMessages({ library(survival); library(ordinal) }); options(warn = 1)
set.seed(4); n <- 80; x <- round(runif(n, 0, 30), 1); z <- rbinom(n, 1, .5); t <- round(exp(1 + .02 * x + .3 * z - .03 * x * z + .5 * rnorm(n)), 2); e <- rbinom(n, 1, .8)
o <- factor(cut(.05 * x + .5 * z + rnorm(n), c(-Inf, .3, 1.2, Inf), labels = FALSE), ordered = TRUE); g <- factor(rep(1:16, 5))
f <- function(label, fit) { r <- tryCatch(fit(), error = function(c) paste("error:", conditionMessage(c))); cat(label, ":", if (is.numeric(r)) format(r, digits = 7) else r, "\n") }
for (k in c(0, 2000, 45000, 2.46e6)) { d <- data.frame(t, e, x = x + k, z, o, g); cat("## x +", k, "\n")
  f("survreg loglik, slope, product", function() { m <- survreg(Surv(t, e) ~ x * z, d); c(m$loglik[2], coef(m)[c("x", "x:z")]) })
  f("coxph loglik, slope, product", function() { m <- coxph(Surv(t, e) ~ x * z, d); c(m$loglik[2], coef(m)[c("x", "x:z")]) })
  f("clm loglik, slope, product", function() { m <- clm(o ~ x * z, data = d); c(m$logLik, coef(m)[c("x", "x:z")]) })
  f("clmm loglik, slope, product", function() { m <- clmm(o ~ x * z + (1 | g), data = d); c(m$logLik, coef(m)[c("x", "x:z")]) })
  f("clm scale loglik", function() { m <- clm(o ~ z, scale = ~ x, data = d); c(m$logLik, coef(m)["x"]) })
}
cat("DATA", jsonlite::toJSON(list(t = t, e = e, x = x, z = z, o = as.character(o), g = as.character(g))), "\n")
