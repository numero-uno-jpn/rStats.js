# check135-emmixed-probe2: emmeans' weights = "proportional" when a covariate is given several values in `at`
# (experiments/check135-emmixed-log.md, section 3; probe 1 showed that weights(ref_grid) are the factor frequencies,
# repeated for each value of x, also for values not in the data). The data of case 25 of the first run (written in
# here). For each setting, R's emmean of each level of A against two candidate weightings of the reference grid's
# predictions (ref_grid's summary): "marginal" (the frequencies of B over all of A, as weights(ref_grid) summed over A)
# and "cells" (each level of A's own frequencies of B). Settings: x not in `at` (its mean), one value, two values,
# and the model without the interaction A:x (y ~ A + B + x).
suppressPackageStartupMessages({ library(jsonlite); library(emmeans) })
num <- function(v) I(sprintf("%.17g", as.vector(v)))
out <- list(R = R.version.string, emmeans = as.character(packageVersion("emmeans")))
# case 25: y ~ A + B + A:x
d25 <- data.frame(y = c(14.693, 9.842, 12.122, 14.917, 17.571, 16.379, 8.588, 8.988), A = c("a2", "a1", "a1", "a1", "a3", "a2", "a3", "a1"), B = c("b2", "b1", "b2", "b2", "b2", "b1", "b1", "b2"), x = c(5.668, 6.613, 4.174, 2.578, 5.257, 3.742, 3.72, 8.288), stringsAsFactors = FALSE)
cand <- function(f, at) {
  rg <- if (is.null(at)) ref_grid(f) else ref_grid(f, at = list(x = at))
  g <- summary(rg)
  w <- weights(rg)
  marg <- cells <- numeric(0)
  for (a in sort(unique(g$A))) {
    k <- g$A == a
    wb <- tapply(w, g$B, sum)[as.character(g$B[k])]
    marg <- c(marg, sum(g$prediction[k] * wb) / sum(wb))
    cells <- c(cells, sum(g$prediction[k] * w[k]) / sum(w[k]))
  }
  e <- if (is.null(at)) emmeans(f, ~ A, weights = "proportional") else emmeans(f, ~ A, weights = "proportional", at = list(x = at))
  list(emmean = num(summary(e)$emmean), marginal = num(marg), cells = num(cells), mesg = I(attr(summary(e), "mesg")))
}
fi <- lm(y ~ A + B + A:x, data = d25)
fa <- lm(y ~ A + B + x, data = d25)
out$interaction <- list(none = cand(fi, NULL), one = cand(fi, 4.174), two = cand(fi, c(4.174, 5.668)))
out$additive <- list(none = cand(fa, NULL), two = cand(fa, c(4.174, 5.668)))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, pretty = TRUE))
