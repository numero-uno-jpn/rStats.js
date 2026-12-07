# 1.35.1 P3h: what geepack's geeglm accepts (options, families, links), public calls only
suppressPackageStartupMessages(library(geepack))
set.seed(1)
d <- data.frame(id = rep(1:6, each = 4), x1 = round(rnorm(24), 3), x2 = round(runif(24), 3))
d$y <- round(1 + d$x1 + rnorm(24), 3)
d$cnt <- rpois(24, exp(0.5 + 0.3 * d$x1))
d$b <- rbinom(24, 1, 0.5)
d$pos <- round(rgamma(24, 2, 1), 3) + 0.1
show <- function(label, expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") })
  cat(label, ": ")
  if (is.character(v)) cat(v) else cat(format(signif(coef(v), 8)), "| alpha", format(signif(unlist(summary(v)$corr[, 1]), 6)), "| scale", signif(summary(v)$dispersion[1, 1], 8))
  if (length(w)) cat(" | WARN:", paste(unique(w), collapse = " / "))
  cat("\n")
}
show("no id", geeglm(y ~ x1, data = d))
show("default", geeglm(y ~ x1 + x2, id = id, data = d))
show("id vector", geeglm(y ~ x1 + x2, id = d$id, data = d))
show("maxit 0", geeglm(y ~ x1 + x2, id = id, data = d, corstr = "exchangeable", control = geese.control(maxit = 0)))
show("maxit -1", geeglm(y ~ x1 + x2, id = id, data = d, corstr = "exchangeable", control = geese.control(maxit = -1)))
show("maxit 0.5", geeglm(y ~ x1 + x2, id = id, data = d, corstr = "exchangeable", control = geese.control(maxit = 0.5)))
show("maxit 2", geeglm(y ~ x1 + x2, id = id, data = d, corstr = "exchangeable", control = geese.control(maxit = 2)))
show("eps 0", geeglm(y ~ x1 + x2, id = id, data = d, corstr = "exchangeable", control = geese.control(epsilon = 0)))
show("eps -1", geeglm(y ~ x1 + x2, id = id, data = d, corstr = "exchangeable", control = geese.control(epsilon = -1)))
show("eps 1e-10", geeglm(y ~ x1 + x2, id = id, data = d, corstr = "exchangeable", control = geese.control(epsilon = 1e-10, maxit = 200)))
show("maxit arg", geeglm(y ~ x1 + x2, id = id, data = d, corstr = "exchangeable", maxit = 2))
show("epsilon arg", geeglm(y ~ x1 + x2, id = id, data = d, corstr = "exchangeable", epsilon = 1e-10))
show("scale.fix", geeglm(y ~ x1 + x2, id = id, data = d, scale.fix = TRUE))
show("scale.fix value 4", geeglm(y ~ x1 + x2, id = id, data = d, scale.fix = TRUE, scale.value = 4))
show("scale.value 4 no fix", geeglm(y ~ x1 + x2, id = id, data = d, scale.value = 4))
show("scale.fix false value 4", geeglm(y ~ x1 + x2, id = id, data = d, scale.fix = FALSE, scale.value = 4))
for (s in c("independence", "exchangeable", "ar1", "unstructured")) show(s, geeglm(y ~ x1 + x2, id = id, data = d, corstr = s))
show("std.err jack", geeglm(y ~ x1 + x2, id = id, data = d, std.err = "jack"))
show("std.err bad", geeglm(y ~ x1 + x2, id = id, data = d, std.err = "foo"))
show("corstr bad", geeglm(y ~ x1 + x2, id = id, data = d, corstr = "foo"))
z <- genZcor(clusz = rep(4, 6), waves = rep(1:4, 6), corstrv = 4)
show("userdefined zcor", geeglm(y ~ x1 + x2, id = id, data = d, corstr = "userdefined", zcor = z[, 1:2]))
show("userdefined no zcor", geeglm(y ~ x1 + x2, id = id, data = d, corstr = "userdefined"))
zf <- fixed2Zcor(matrix(0.3, 4, 4) + diag(0.7, 4), id = d$id, waves = rep(1:4, 6))
show("fixed", geeglm(y ~ x1 + x2, id = id, data = d, corstr = "fixed", zcor = zf))
show("weights", geeglm(y ~ x1 + x2, id = id, data = d, weights = rep(1:3, 8)))
w0 <- rep(1:3, 8); w0[5] <- 0
show("weights0", geeglm(y ~ x1 + x2, id = id, data = d, weights = w0))
show("offset", geeglm(y ~ x1 + x2, id = id, data = d, offset = x2))
dn <- d; dn$y[3] <- NA
show("na y", geeglm(y ~ x1 + x2, id = id, data = dn))
show("na y omit", geeglm(y ~ x1 + x2, id = id, data = na.omit(dn)))
fams <- list(gaussian = gaussian(), binomial = binomial(), poisson = poisson(), Gamma = Gamma(), inverse.gaussian = inverse.gaussian(),
  quasi = quasi(), quasibinomial = quasibinomial(), quasipoisson = quasipoisson(),
  "quasi mu" = quasi(variance = "mu", link = "log"), "quasi mu^2" = quasi(variance = "mu^2", link = "log"), "quasi mu(1-mu)" = quasi(variance = "mu(1-mu)", link = "logit"), "quasi mu^3" = quasi(variance = "mu^3", link = "log"))
resp <- c(gaussian = "y", binomial = "b", poisson = "cnt", Gamma = "pos", inverse.gaussian = "pos", quasi = "y", quasibinomial = "b", quasipoisson = "cnt", "quasi mu" = "pos", "quasi mu^2" = "pos", "quasi mu(1-mu)" = "b", "quasi mu^3" = "pos")
for (f in names(fams)) show(paste("family", f), geeglm(as.formula(paste(resp[[f]], "~ x1 + x2")), id = id, data = d, family = fams[[f]]))
for (f in c("gaussian", "poisson", "Gamma", "inverse.gaussian", "quasi", "quasipoisson", "binomial")) for (p in c(-1, 0, 0.5, 2)) {
  fam <- tryCatch(switch(f, gaussian = gaussian(link = power(p)), poisson = poisson(link = power(p)), Gamma = Gamma(link = power(p)),
    inverse.gaussian = inverse.gaussian(link = power(p)), quasi = quasi(link = power(p)), quasipoisson = quasipoisson(link = power(p)), binomial = binomial(link = power(p))), error = function(e) conditionMessage(e))
  if (is.character(fam)) { cat("family", f, "power", p, ": FAMILY ERROR:", fam, "\n"); next }
  r <- switch(f, gaussian = "pos", quasi = "pos", poisson = "cnt", quasipoisson = "cnt", binomial = "b", "pos")
  show(paste("family", f, "power", p), geeglm(as.formula(paste(r, "~ x1 + x2")), id = id, data = d, family = fam))
}
