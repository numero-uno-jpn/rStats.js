# 1.29.0 experiment 1: R's influence diagnostics of lm and glm (dfbeta, dfbetas, dffits, covratio, lm.influence,
# influence.measures and its flags, rstudent of glm) on ordinary and edge data: weights with zeros, an aliased
# column, no intercept, a row with hat value 1, glm families. Public functions only (log: experiments/core129-log.md).
suppressPackageStartupMessages(library(jsonlite))
num <- function(x) unname(as.vector(x))
im <- function(fit) {
  m <- influence.measures(fit)
  list(infmat = unname(m$infmat), colnames = colnames(m$infmat), is_inf = unname(m$is.inf) * 1)
}
diag_lm <- function(fit) {
  li <- lm.influence(fit)
  list(
    dfbeta = unname(dfbeta(fit)), dfbetas = unname(dfbetas(fit)), dffits = num(dffits(fit)), covratio = num(covratio(fit)),
    hat = num(li$hat), sigma = num(li$sigma), coefficients = unname(li$coefficients), wt_res = num(li$wt.res),
    rstudent = num(rstudent(fit)), cooks = num(cooks.distance(fit)), im = im(fit)
  )
}
out <- list()
x <- c(1, 2, 3, 4, 5, 6, 7, 8, 9, 10)
y <- c(2.1, 3.9, 6.2, 7.8, 10.1, 12.2, 13.8, 16.1, 18.3, 30)
z <- c(0.5, 1.7, 0.2, 2.2, 1.1, 0.9, 3.1, 0.4, 1.6, 2.5)
out$lm_basic <- diag_lm(lm(y ~ x + z))
out$lm_weights <- diag_lm(lm(y ~ x + z, weights = c(1, 2, 1, 0.5, 3, 1, 2, 1, 1, 4)))
out$lm_zero_weight <- diag_lm(lm(y ~ x, weights = c(1, 1, 1, 0, 1, 1, 1, 1, 1, 1)))
out$lm_aliased <- diag_lm(lm(y ~ x + I(2 * x) + z))
out$lm_no_intercept <- diag_lm(lm(y ~ 0 + x + z))
# a row with hat value 1: a factor level with one observation
g <- factor(c("a", "a", "a", "b", "b", "b", "c", "c", "c", "d"))
out$lm_hat_one <- diag_lm(lm(y ~ g))
# n = p + 1
out$lm_small <- diag_lm(lm(c(1, 3, 2, 5) ~ c(1, 2, 3, 4) + c(0, 1, 0, 2)))
# glm families
yb <- c(0, 0, 1, 0, 1, 1, 0, 1, 1, 1)
out$glm_binomial <- diag_lm(glm(yb ~ x, family = binomial))
yc <- c(2, 3, 6, 7, 8, 9, 10, 12, 15, 20)
out$glm_poisson <- diag_lm(glm(yc ~ x + z, family = poisson))
out$glm_gamma <- diag_lm(glm(y ~ x, family = Gamma(link = "log")))
out$glm_binomial_rstandard <- list(dev = num(rstandard(glm(yb ~ x, family = binomial))), pearson = num(rstandard(glm(yb ~ x, family = binomial), type = "pearson")))
out$glm_rstudent_types <- num(rstudent(glm(yc ~ x + z, family = poisson)))
out$version <- R.version.string
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
