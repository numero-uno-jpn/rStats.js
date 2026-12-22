# B3 item 2: lmer's and glmer's subset (public outputs only): what the fit is, the rows it reports, and na.exclude
suppressPackageStartupMessages(library(lme4))
d <- data.frame(
  y = c(9.8, 10.4, 10.1, 12.3, 12.9, 12.0, 8.1, 7.6, 8.4, 11.0, 11.6, 10.2, 9.1, 9.9, 10.8, 12.2),
  x = c(1, 2, 3, 1, 2, 3, 1, 2, 3, 1, NA, 3, 4, 4, 4, 4),
  A = c("p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "q", "r"),
  w = c(1, 2, 0.5, 1, 3, 1, 2, 1, 1, 0.25, 1, 4, 2, 1, 1, 0.5),
  k = c(0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1, 0),
  g = c(rep(c("a", "b", "c", "d"), each = 3), "a", "b", "c", "e")
)
p <- function(label, v) cat(label, paste(sprintf("%.12g", v), collapse = " "), "\n")
keep <- c(rep(TRUE, 14), NA, FALSE)
f1 <- lmer(y ~ x + A + (1 | g), d, subset = keep, weights = w, na.action = na.exclude)
p("fixef", fixef(f1)); p("theta", getME(f1, "theta")); p("nobs", nobs(f1)); cat("ngrps", ngrps(f1), "\n")
cat("names(fitted)", names(fitted(f1)), "\n"); p("resid", residuals(f1)); cat("levels A", colnames(getME(f1, "X")), "\n")
f2 <- lmer(y ~ x + A + (1 | g), d[which(keep), ], weights = w, na.action = na.exclude)
p("fixef.prefiltered", fixef(f2)); p("resid.prefiltered", residuals(f2))
# an index subset (in a new order, with a repeat)
f3 <- lmer(y ~ x + (1 | g), d, subset = c(3, 1, 2, 4:9, 9, 12:14))
p("fixef.index", fixef(f3)); cat("names(fitted).index", names(fitted(f3)), "\n"); p("nobs.index", nobs(f3))
f4 <- lmer(y ~ x + (1 | g), d, subset = c(1:9, 12:14))
p("fixef.index.sorted", fixef(f4))
# a subset expression evaluated in the data
f5 <- lmer(y ~ x + (1 | g), d, subset = w > 0.5)
p("fixef.expr", fixef(f5)); p("nobs.expr", nobs(f5))
# glmer
g1 <- glmer(k ~ x + (1 | g), d, family = binomial, subset = A != "r")
p("glmer.fixef", fixef(g1)); p("glmer.nobs", nobs(g1))
g2 <- glmer(k ~ x + (1 | g), d[d$A != "r", ], family = binomial)
p("glmer.fixef.prefiltered", fixef(g2))
# anova of two fits with the same subset
f6 <- lmer(y ~ 1 + (1 | g), d, subset = w > 0.5)
print(anova(f6, f5))
