# 1.42.0 (glm.nb), probe 7: what R's survey::svyglm and geepack::geeglm do with the family negative.binomial(theta)
# (rStats.js's svyglm and geeglm refuse it: 1.42.0 added the family to glm and glmNb only). Public calls only.
suppressMessages({ library(MASS); library(survey); library(geepack) })
options(digits = 15, width = 200)
tryw <- function(label, expr) {
  ws <- character(0)
  r <- withCallingHandlers(tryCatch(expr, error = function(e) { cat(label, "ERROR:", conditionMessage(e), "\n"); NULL }),
    warning = function(w) { ws <<- c(ws, conditionMessage(w)); invokeRestart("muffleWarning") })
  for (w in unique(ws)) cat(label, "WARNING:", w, "\n")
  r
}
set.seed(1420701)
n <- 60
x <- round(rnorm(n), 3)
id <- rep(1:20, each = 3)
y <- rnbinom(n, size = 2, mu = exp(1 + 0.5 * x))
w <- round(runif(n, 0.5, 2), 3)
d <- data.frame(y = y, x = x, id = id, w = w)
g <- tryw("glm", glm(y ~ x, negative.binomial(2), d, weights = w))
if (!is.null(g)) cat("glm coef", coef(g), "\n")
des <- svydesign(ids = ~1, weights = ~w, data = d)
s <- tryw("svyglm", svyglm(y ~ x, des, family = negative.binomial(2)))
if (!is.null(s)) cat("svyglm coef", coef(s), "se", sqrt(diag(vcov(s))), "family", s$family$family, "\n")
ge <- tryw("geeglm", geeglm(y ~ x, family = negative.binomial(2), data = d, id = id, corstr = "exchangeable"))
if (!is.null(ge)) cat("geeglm coef", coef(ge), "se", sqrt(diag(vcov(ge))), "family", ge$family$family, "\n")
gi <- tryw("geeglm ind", geeglm(y ~ x, family = negative.binomial(2), data = d, id = id, corstr = "independence"))
if (!is.null(gi)) cat("geeglm ind coef", coef(gi), "se", sqrt(diag(vcov(gi))), "\n")
