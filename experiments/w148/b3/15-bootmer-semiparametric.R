# B3 item 7: lme4's bootMer(type = "semiparametric"): which responses it refits (public outputs and help only). The
# statistic returns the refit's response, so that the resampled responses themselves are seen.
suppressPackageStartupMessages(library(lme4))
d <- data.frame(y = c(9.8, 10.4, 10.1, 12.3, 12.9, 12.0, 8.1, 7.6, 8.4, 11.0, 11.6, 10.2),
  x = c(1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3), g = rep(c("a", "b", "c", "d"), each = 3))
f <- lmer(y ~ x + (1 | g), d)
p <- function(label, v) cat(label, paste(sprintf("%.12g", v), collapse = " "), "\n")
p("fitted", fitted(f)); p("resid", residuals(f)); p("fixed part", predict(f, re.form = NA))
p("ranef", unlist(ranef(f)))
for (useu in c(TRUE, FALSE)) {
  r <- tryCatch({
    b <- bootMer(f, function(m) getME(m, "y"), nsim = 2, seed = 7, type = "semiparametric", use.u = useu)
    p(paste("semi use.u", useu, "rep1"), b$t[1, ]); p(paste("semi use.u", useu, "rep2"), b$t[2, ])
  }, error = function(e) cat("semi use.u", useu, "ERROR:", conditionMessage(e), "\n"),
  warning = function(w) cat("semi use.u", useu, "WARNING:", conditionMessage(w), "\n"))
}
# the random stream: sample() of the residuals' indices with seed 7, and of the random effects' indices
set.seed(7); p("sample 12", sample(12, replace = TRUE)); p("sample 12 again", sample(12, replace = TRUE))
set.seed(7); p("sample 4", sample(4, replace = TRUE))
b <- bootMer(f, function(m) fixef(m), nsim = 3, seed = 7, type = "semiparametric", use.u = TRUE)
p("fixef t", b$t)
# a weighted fit
fw <- lmer(y ~ x + (1 | g), d, weights = rep(c(1, 2, 0.5), 4))
r <- tryCatch({ b <- bootMer(fw, function(m) getME(m, "y"), nsim = 1, seed = 7, type = "semiparametric", use.u = TRUE); p("weighted rep1", b$t[1, ]) },
  error = function(e) cat("weighted ERROR:", conditionMessage(e), "\n"))
p("weighted fitted", fitted(fw)); p("weighted resid", residuals(fw))
# glmer
dg <- data.frame(k = c(0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 1), x = d$x, g = d$g)
gf <- glmer(k ~ x + (1 | g), dg, family = binomial)
r <- tryCatch({ b <- bootMer(gf, function(m) fixef(m), nsim = 1, seed = 7, type = "semiparametric", use.u = TRUE); p("glmer", b$t) },
  error = function(e) cat("glmer ERROR:", conditionMessage(e), "\n"))
