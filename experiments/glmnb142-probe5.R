# 1.42.0 (glm.nb), probe 5: what R accepts as the options of glm.nb, negative.binomial, theta.ml / theta.md / theta.mm
# and anova of negbin fits (links, offset, start, init.theta, maxit, an aliased column under a tight epsilon, missing
# values, small and constant data), to set the levels and the error levels of the covering arrays
# (experiments/fuzz1351-regression-glmnb.R). Public calls only.
suppressMessages(library(MASS))
options(digits = 12, width = 200)
tryw <- function(label, expr) {
  ws <- character(0)
  r <- withCallingHandlers(tryCatch(expr, error = function(e) { cat(label, "ERROR:", conditionMessage(e), "\n"); NULL }),
    warning = function(w) { ws <<- c(ws, conditionMessage(w)); invokeRestart("muffleWarning") })
  for (w in unique(ws)) cat(label, "WARNING:", w, "\n")
  r
}
set.seed(1)
n <- 40
x <- round(rnorm(n), 3)
g <- factor(sample(c("a", "b", "c"), n, TRUE))
y <- rnbinom(n, size = 2, mu = exp(1 + 0.5 * x))
d <- data.frame(y = y, x = x, x2 = 2 * x, g = g, w = sample(1:5, n, TRUE), lo = round(runif(n), 3))
show <- function(label, f) {
  if (!is.null(f)) cat(label, ": theta", f$theta, "SE", f$SE.theta, "coef", coef(f), "2ll", f$twologlik, "iter", f$iter, "conv", f$converged, "th.warn", f$th.warn, "\n")
}
cat("---- links of glm.nb\n")
show("default", tryw("default", glm.nb(y ~ x, d)))
show("log", tryw("log", glm.nb(y ~ x, d, link = log)))
show("sqrt", tryw("sqrt", glm.nb(y ~ x, d, link = sqrt)))
show("identity", tryw("identity", glm.nb(y ~ x, d, link = identity)))
show("logit", tryw("logit", glm.nb(y ~ x, d, link = "logit")))
show("inverse", tryw("inverse", glm.nb(y ~ x, d, link = inverse)))
show("power(0.5)", tryw("power(0.5)", glm.nb(y ~ x, d, link = power(0.5))))
show("string sqrt", tryw("string sqrt", glm.nb(y ~ x, d, link = "sqrt")))
cat("---- offset, weights, start, intercept, contrasts\n")
show("offset in formula", tryw("offset in formula", glm.nb(y ~ x + offset(lo), d)))
show("offset argument", tryw("offset argument", glm.nb(y ~ x, d, offset = lo)))
show("weights", tryw("weights", glm.nb(y ~ x, d, weights = w)))
show("start", tryw("start", glm.nb(y ~ x, d, start = c(1, 0.5))))
show("start of length 1", tryw("start of length 1", glm.nb(y ~ x, d, start = 1)))
show("start far", tryw("start far", glm.nb(y ~ x, d, start = c(5, -3))))
show("no intercept", tryw("no intercept", glm.nb(y ~ x - 1, d)))
show("0 + x + g", tryw("0 + x + g", glm.nb(y ~ 0 + x + g, d)))
show("contr.sum", tryw("contr.sum", glm.nb(y ~ x + g, d, contrasts = list(g = "contr.sum"))))
cat("---- init.theta\n")
for (t in c(-1, 0, 0.5, 2, 1e6, Inf, NA)) show(paste("init.theta", t), tryw(paste("init.theta", t), glm.nb(y ~ x, d, init.theta = t)))
cat("---- maxit (control)\n")
for (m in c(-1, 0, 0.5, 1, 2, 3, 200)) show(paste("maxit", m), tryw(paste("maxit", m), glm.nb(y ~ x, d, control = glm.control(maxit = m))))
cat("---- an aliased column under epsilon\n")
for (e in c(1e-8, 1e-10, 1e-11, 1e-12, 1e-13, 1e-14)) show(paste("alias, epsilon", e), tryw(paste("alias, epsilon", e), glm.nb(y ~ x + x2, d, control = glm.control(epsilon = e, maxit = 500))))
for (e in c(1e-8, 1e-11, 1e-14)) show(paste("epsilon", e), tryw(paste("epsilon", e), glm.nb(y ~ x + g, d, control = glm.control(epsilon = e, maxit = 500))))
cat("---- missing values, small and constant data\n")
dn <- d; dn$y[3] <- NA
show("NA in y", tryw("NA in y", glm.nb(y ~ x, dn)))
dn <- d; dn$x[3] <- NA
show("NA in x", tryw("NA in x", glm.nb(y ~ x, dn)))
dn <- d; dn$w[3] <- NA
show("NA in w", tryw("NA in w", glm.nb(y ~ x, dn, weights = w)))
dn <- d; dn$w[3] <- 0
show("0 in w", tryw("0 in w", glm.nb(y ~ x, dn, weights = w)))
dn <- d; dn$w[3] <- -1
show("negative w", tryw("negative w", glm.nb(y ~ x, dn, weights = w)))
dn <- d; dn$y <- 3
show("constant y", tryw("constant y", glm.nb(y ~ x, dn)))
show("n = 1", tryw("n = 1", glm.nb(y ~ 1, d[1, ])))
show("n = 2", tryw("n = 2", glm.nb(y ~ x, d[1:2, ])))
show("n = 3", tryw("n = 3", glm.nb(y ~ x, d[1:3, ])))
show("n = 5", tryw("n = 5", glm.nb(y ~ x + g, d[1:5, ])))
cat("---- the family under glm\n")
fam <- function(label, f) {
  if (!is.null(f)) cat(label, ": coef", coef(f), "dev", deviance(f), "aic", AIC(f), "dispersion", summary(f)$dispersion, "family", f$family$family, "link", f$family$link, "\n")
}
fam("nb(2)", tryw("nb(2)", glm(y ~ x, negative.binomial(2), d)))
fam("nb()", tryw("nb()", glm(y ~ x, negative.binomial(), d)))
for (t in c(-1, 0, 0.5, Inf, NA)) fam(paste("nb theta", t), tryw(paste("nb theta", t), glm(y ~ x, negative.binomial(t), d)))
for (l in c("log", "sqrt", "identity", "inverse", "logit", "probit", "cloglog", "cauchit", "1/mu^2")) fam(paste("nb link", l), tryw(paste("nb link", l), glm(y ~ x, negative.binomial(2, link = l), d)))
for (p in c(-1, 0, 0.5, 1, 2)) fam(paste("nb link power", p), tryw(paste("nb link power", p), glm(y ~ x, negative.binomial(2, link = power(p)), d)))
fam("nb(2) weights offset", tryw("nb(2) weights offset", glm(y ~ x + g, negative.binomial(2), d, weights = w, offset = lo)))
fam("nb(2) summary dispersion 1", tryw("nb(2) dispersion 1", glm(y ~ x, negative.binomial(2), d)))
print(coef(summary(glm(y ~ x, negative.binomial(2), d), dispersion = 1)))
cat("---- theta.ml, theta.md, theta.mm\n")
mu0 <- as.vector(fitted(glm(y ~ x, poisson, d)))
th <- function(label, t) {
  if (!is.null(t)) cat(label, ":", format(as.vector(t), digits = 15), "SE", format(attr(t, "SE"), digits = 12), "warn", attr(t, "warn"), "\n")
}
th("ml", tryw("ml", theta.ml(y, mu0)))
th("ml weights", tryw("ml weights", theta.ml(y, mu0, weights = d$w)))
th("md", tryw("md", theta.md(y, mu0, n - 2)))
th("md weights", tryw("md weights", theta.md(y, mu0, n - 2, weights = d$w)))
th("mm", tryw("mm", theta.mm(y, mu0, n - 2)))
th("mm weights", tryw("mm weights", theta.mm(y, mu0, n - 2, weights = d$w)))
gp <- glm(y ~ x, poisson, d)
th("ml fit", tryw("ml fit", theta.ml(gp)))
th("md fit", tryw("md fit", theta.md(gp)))
th("mm fit", tryw("mm fit", theta.mm(gp)))
gpw <- glm(y ~ x, poisson, d, weights = w)
th("ml weighted fit", tryw("ml weighted fit", theta.ml(gpw)))
th("md weighted fit", tryw("md weighted fit", theta.md(gpw)))
th("mm weighted fit", tryw("mm weighted fit", theta.mm(gpw)))
yn <- y; yn[3] <- NA
th("ml NA in y", tryw("ml NA in y", theta.ml(yn, mu0)))
th("md NA in y", tryw("md NA in y", theta.md(yn, mu0, n - 2)))
th("mm NA in y", tryw("mm NA in y", theta.mm(yn, mu0, n - 2)))
mn <- mu0; mn[3] <- NA
th("ml NA in mu", tryw("ml NA in mu", theta.ml(y, mn)))
w0 <- d$w; w0[3] <- 0
th("ml 0 in weights", tryw("ml 0 in weights", theta.ml(y, mu0, weights = w0)))
th("md 0 in weights", tryw("md 0 in weights", theta.md(y, mu0, n - 2, weights = w0)))
th("mm 0 in weights", tryw("mm 0 in weights", theta.mm(y, mu0, n - 2, weights = w0)))
wn <- d$w; wn[3] <- -1
th("ml negative weight", tryw("ml negative weight", theta.ml(y, mu0, weights = wn)))
wna <- d$w; wna[3] <- NA
th("ml NA weight", tryw("ml NA weight", theta.ml(y, mu0, weights = wna)))
for (k in c(0, -1, 0.5, 38.5, 1000)) {
  th(paste("md dfr", k), tryw(paste("md dfr", k), theta.md(y, mu0, k)))
  th(paste("mm dfr", k), tryw(paste("mm dfr", k), theta.mm(y, mu0, k)))
}
th("ml y of length 1", tryw("ml y of length 1", theta.ml(3, 2)))
th("md y of length 1", tryw("md y of length 1", theta.md(3, 2, 1)))
th("mm y of length 1", tryw("mm y of length 1", theta.mm(3, 2, 1)))
th("ml lengths differ", tryw("ml lengths differ", theta.ml(y, mu0[1:5])))
th("ml y not integer", tryw("ml y not integer", theta.ml(y + 0.5, mu0)))
th("ml mu 0", tryw("ml mu 0", theta.ml(y, replace(mu0, 3, 0))))
th("ml mu negative", tryw("ml mu negative", theta.ml(y, replace(mu0, 3, -1))))
cat("---- anova of negbin fits\n")
f0 <- glm.nb(y ~ 1, d); f1 <- glm.nb(y ~ x, d); f2 <- glm.nb(y ~ x + g, d)
print(tryw("anova 2", anova(f0, f1)))
print(tryw("anova 3", anova(f0, f1, f2)))
print(tryw("anova 3 unordered", anova(f2, f0, f1)))
print(tryw("anova same fit", anova(f1, f1)))
print(tryw("anova 1", anova(f1)))
print(tryw("anova with a glm", anova(f1, glm(y ~ x + g, poisson, d))))
print(tryw("anova rows differ", anova(f0, glm.nb(y ~ x, d[-1, ]))))
fs <- glm.nb(y ~ x, d, link = sqrt)
print(tryw("anova links differ", anova(f0, fs)))
