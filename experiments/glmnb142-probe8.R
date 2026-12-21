# 1.42.0 (glm.nb), probe 8: checks of the outside reader's third answer (experiments/glmnb142-chatgpt-answer3.md):
# MASS's negative binomial deviance for responses between 0 and 1. Public calls only.
suppressMessages(library(MASS))
options(digits = 15, width = 200)
tryw <- function(label, expr) {
  ws <- character(0)
  r <- withCallingHandlers(tryCatch(expr, error = function(e) { cat(label, "ERROR:", conditionMessage(e), "\n"); NULL }),
    warning = function(w) { ws <<- c(ws, conditionMessage(w)); invokeRestart("muffleWarning") })
  for (w in unique(ws)) cat(label, "WARNING:", w, "\n")
  r
}
fam <- negative.binomial(2)
cat("unit deviance at mu = y:", fam$dev.resids(c(0.5, 0.2, 0.9, 1, 3, 2.5), c(0.5, 0.2, 0.9, 1, 3, 2.5), rep(1, 6)), "\n")
d <- data.frame(y = c(0.5, 1.5, 0.2, 2.5, 4.5, 0.5), x = 1:6)
sat <- tryw("saturated", glm(y ~ factor(seq_along(y)), negative.binomial(2), d))
if (!is.null(sat)) cat("saturated fit: deviance", deviance(sat), "fitted", fitted(sat), "\n")
g <- tryw("glm", glm(y ~ x, negative.binomial(2), d))
if (!is.null(g)) cat("glm y ~ x: deviance", deviance(g), "null deviance", g$null.deviance, "\n")
d2 <- data.frame(y = c(0.5, 0.5, 0.5, 0.5), x = c(1, 2, 3, 4))
g2 <- tryw("constant 0.5", glm(y ~ x, negative.binomial(2), d2))
if (!is.null(g2)) cat("constant 0.5: deviance", deviance(g2), "\n")
nb <- tryw("glm.nb", glm.nb(y ~ x, d))
if (!is.null(nb)) cat("glm.nb: theta", nb$theta, "deviance", deviance(nb), "\n")
cat("dnbinom(0.5):", tryw("dnbinom", dnbinom(0.5, size = 2, mu = 1)), "\n")
