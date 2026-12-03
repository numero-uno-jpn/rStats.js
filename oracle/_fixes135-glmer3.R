# 1.35.0 fixes, experiment 3 (BUG-emmixed-14 of 1.34.1): glmer on separated data, every response of level a3 of A
# 0: the binomial data of experiments/check135-fixemmixed-probe1.R (written in) with the probit, logit and cloglog
# links at nAGQ 0 and 1 and logit at nAGQ 5, and poisson counts with the same A and S (level a3 all 0) at nAGQ 0 and 1:
# R's estimates, standard errors, theta, logLik and warnings (for the finite coefficients, which do not depend on
# where the iterations stopped). Public calls only.
suppressPackageStartupMessages({ library(jsonlite); library(lme4) })
num <- function(v) I(sprintf("%.17g", as.vector(v)))
run <- function(expr) {
  w <- character(0)
  r <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))),
    warning = function(w0) { w <<- c(w, conditionMessage(w0)); invokeRestart("muffleWarning") })
  c(r, list(warnings = I(unique(w))))
}
d <- data.frame(y = c(0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0), yc = c(2, 0, 0, 1, 4, 0, 1, 5, 0, 2, 2, 0, 3, 1, 0, 2, 1, 0, 0, 2, 0, 0, 3, 0, 4, 2, 0, 5, 0, 0, 2, 0, 0, 1, 4, 0, 1, 5, 0, 2), A = c("a1", "a2", "a3", "a1", "a2", "a3", "a1", "a2", "a3", "a1", "a2", "a3", "a1", "a2", "a3", "a1", "a2", "a3", "a1", "a2", "a3", "a1", "a2", "a3", "a1", "a2", "a3", "a1", "a2", "a3", "a1", "a2", "a3", "a1", "a2", "a3", "a1", "a2", "a3", "a1"), S = c("s4", "s0", "s4", "s0", "s3", "s4", "s0", "s1", "s2", "s0", "s2", "s1", "s2", "s0", "s0", "s3", "s2", "s0", "s4", "s2", "s0", "s4", "s4", "s1", "s1", "s2", "s3", "s2", "s0", "s0", "s4", "s0", "s1", "s3", "s4", "s4", "s3", "s1", "s4", "s4"), stringsAsFactors = FALSE)
info <- function(g) list(fixef = num(fixef(g)), se = num(sqrt(diag(as.matrix(vcov(g))))), theta = num(getME(g, "theta")), logLik = num(logLik(g)))
out <- list(R = R.version.string, lme4 = as.character(packageVersion("lme4")), data = list(y = num(d$y), yc = num(d$yc), A = I(d$A), S = I(d$S)))
for (lk in c("probit", "logit", "cloglog")) for (q in c(0, 1)) out[[paste0(lk, q)]] <- run(info(glmer(y ~ A + (1 | S), data = d, family = binomial(link = lk), nAGQ = q)))
out$logit5 <- run(info(glmer(y ~ A + (1 | S), data = d, family = binomial, nAGQ = 5)))
for (q in c(0, 1)) out[[paste0("poisson", q)]] <- run(info(glmer(yc ~ A + (1 | S), data = d, family = poisson, nAGQ = q)))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, pretty = TRUE, null = "null"))
