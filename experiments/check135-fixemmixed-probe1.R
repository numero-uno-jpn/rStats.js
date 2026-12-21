# check135-fixemmixed-probe1: questions of the fixes of 1.34.1 (experiments/check135-fixemmixed-log.md, section 2).
#  1. emtrends with max.degree > 1: the points of the divided differences (forward x, x + h, x + 2h, ... or centred) and
#     whether the trends of degrees above the model's are exactly 0: a cubic model and a linear one at a given x with a
#     given delta.var, the estimates and the rows of the linear functions.
#  2. glmer on separated data (a level of A with every response 0): binomial probit, logit and cloglog.
#  3. regrid = "response" of a Gamma fit with the inverse link whose predictions are negative in cells without data
#     (case 263 of fuzz135-emmixed): the regridded reference grid, and emmeans with weights "flat".
#  4. joint_tests of terms whose complement is not a term of the model: y ~ x + A:x, y ~ A:x, y ~ B + A:B.
# Public calls only.
suppressPackageStartupMessages({ library(jsonlite); library(lme4); library(emmeans) })
num <- function(v) I(sprintf("%.17g", as.vector(v)))
run <- function(expr) {
  w <- character(0)
  r <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))),
    warning = function(w0) { w <<- c(w, conditionMessage(w0)); invokeRestart("muffleWarning") })
  c(r, list(warnings = I(unique(w))))
}
out <- list(R = R.version.string, emmeans = as.character(packageVersion("emmeans")), lme4 = as.character(packageVersion("lme4")))
# 1
set.seed(1)
x <- c(1.3, 2.1, 2.9, 4.2, 5.0, 5.8, 7.1, 8.3, 9.0, 10.4, 11.2, 12.5)
y <- round(2 + 0.5 * x - 0.3 * x^2 + 0.02 * x^3 + rnorm(12), 3)
A <- rep(c("a1", "a2"), 6)
d1 <- data.frame(y = y, x = x, A = A, stringsAsFactors = FALSE)
f3 <- lm(y ~ x + I(x^2) + I(x^3), data = d1)
f1 <- lm(y ~ A * x, data = d1)
deg <- function(f, at, h, md) {
  et <- emtrends(f, ~ 1, var = "x", max.degree = md, delta.var = h, at = list(x = at))
  s <- summary(et)
  list(trend = num(s$x.trend), SE = num(s$SE), degree = I(as.character(s$degree)), linfct = num(t(et@linfct)), ncol = ncol(et@linfct))
}
out$deg <- list(coef3 = num(coef(f3)), coef1 = num(coef(f1)),
  cubic = deg(f3, 5, 0.1, 4), cubicSmall = deg(f3, 5, 0.001, 3), cubicFar = deg(f3, 1000.5, 0.01, 3),
  linear = deg(f1, 5, 0.1, 3), linearFar = deg(f1, 0.00004, 3.3e-7, 3))
# 2
set.seed(2)
A2 <- rep(c("a1", "a2", "a3"), length.out = 40)
S2 <- sprintf("s%d", sample(0:4, 40, replace = TRUE))
y2 <- ifelse(A2 == "a3", 0, rbinom(40, 1, 0.5))
d2 <- data.frame(y = y2, A = A2, S = S2, stringsAsFactors = FALSE)
out$sep <- list(data = list(y = num(y2), A = I(A2), S = I(S2)))
for (lk in c("probit", "logit", "cloglog")) {
  out$sep[[lk]] <- run({
    g <- glmer(y ~ A + (1 | S), data = d2, family = binomial(link = lk))
    list(fixef = num(fixef(g)), se = num(sqrt(diag(as.matrix(vcov(g))))), theta = num(getME(g, "theta")), logLik = num(logLik(g)))
  })
}
# 3
d263 <- data.frame(yg = c(1.481, 3.195, 2.001, 2.087, 3.139, 2.756, 4.826, 0.385, 4.009, 6.148), A = c("a3", "a1", "a1", "a1", "a2", "a1", "a2", "a1", "a1", "a3"), B = c("b1", "b1", "b2", "b1", "b2", "b1", "b1", "b2", "b2", "b2"), C = c("c1", "c2", "c1", "c2", "c1", "c2", "c2", "c1", "c1", "c1"), stringsAsFactors = FALSE)
f263 <- glm(yg ~ A + B + C, data = d263, family = Gamma)
rg <- summary(ref_grid(f263, regrid = "response"))
rg0 <- summary(ref_grid(f263), type = "response")
e263 <- summary(emmeans(f263, "A", weights = "flat", regrid = "response"))
e263eq <- summary(emmeans(f263, "A", regrid = "response"))
out$neg <- list(regrid = num(rg$response), regridSE = num(rg$SE), back = num(rg0$response), wgt = num(ref_grid(f263)@grid$.wgt.),
  flat = num(e263$response), flatSE = num(e263$SE), equal = num(e263eq$response), equalSE = num(e263eq$SE))
# 4
set.seed(4)
d4 <- data.frame(y = round(rnorm(18, 10), 3), x = round(runif(18, 0, 4), 3), A = rep(c("a1", "a2", "a3"), 6),
  B = rep(c("b1", "b2"), each = 9), stringsAsFactors = FALSE)
jt <- function(fm) run({
  j <- joint_tests(lm(fm, data = d4))
  list(term = I(as.character(j$`model term`)), df1 = num(j$df1), F = num(j$F.ratio))
})
out$joint <- list(data = list(y = num(d4$y), x = num(d4$x), A = I(d4$A), B = I(d4$B)),
  xAx = jt(y ~ x + A:x), Ax = jt(y ~ A:x), BAB = jt(y ~ B + A:B), ABAx = jt(y ~ A + B + A:x))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, pretty = TRUE))
