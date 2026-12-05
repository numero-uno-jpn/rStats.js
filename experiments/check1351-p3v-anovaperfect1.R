# 1.35.1 P3v: when does anova(lm) warn "ANOVA F-tests on an essentially perfect fit are unreliable"? One-way fits with
# a group difference of 1, noise of size s and a common offset c (experiments/check1351-p3v-log.md). Records the
# residual sum of squares, the sum of squares of the term, the uncentred sum of squares of the fitted values and
# whether anova warned. Run: Rscript --vanilla - < experiments/check1351-p3v-anovaperfect1.R
suppressPackageStartupMessages(library(jsonlite))
g <- rep(c("a", "b"), each = 5)
e <- c(0.3, -0.1, -0.2, 0.25, -0.25, 0.1, -0.3, 0.2, 0.15, -0.15)
out <- list()
for (cc in c(0, 1e4, 1e8)) for (s in 10^-(2:8)) {
  y <- cc + (g == "b") + s * e
  w <- character(0)
  fit <- lm(y ~ g)
  tab <- withCallingHandlers(anova(fit), warning = function(x) { w <<- c(w, conditionMessage(x)); invokeRestart("muffleWarning") })
  out[[length(out) + 1]] <- list(offset = cc, s = s, y = sprintf("%.17g", y), rss = tab[["Sum Sq"]][2], ssTerm = tab[["Sum Sq"]][1],
    fss = sum(fitted(fit)^2), warned = length(w) > 0)
}
cat(toJSON(out, auto_unbox = TRUE, digits = NA))
