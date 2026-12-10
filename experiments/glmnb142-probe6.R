# 1.42.0 (glm.nb), probe 6: checks of the outside reader's account of theta.ml / theta.md with a glm fit and at their
# ends (experiments/glmnb142-chatgpt-request2.md and -answer2.md), and of the rank tolerance of glm.nb found by the
# covering arrays (test/fuzz1351-regression-glmnb.test.ts, NEW-nb-12). Public calls only.
#   A: theta.* of a weighted glm fit use the fit's responses and means with every weight 1; glm.nb's own theta uses
#      the prior weights.
#   B: theta.md where the deviance stays below dfr up to the Poisson limit (no root): its path, limit = 1, 2, ...
#   C: theta.ml of a fit whose likelihood has its maximum near 0.9: its path, limit = 1, 2, ...
#   D: case 23 of the arrays (x = 1e8 + x in units of 1e-300, a weight of 1e8): is x aliased under the default control
#      (QR tolerance min(1e-7, 1e-8/1000) = 1e-11) and kept under epsilon 1e-12 (1e-15)?
suppressMessages(library(MASS))
options(digits = 17, width = 200)
tryw <- function(label, expr) {
  ws <- character(0)
  r <- withCallingHandlers(tryCatch(expr, error = function(e) { cat(label, "ERROR:", conditionMessage(e), "\n"); NULL }),
    warning = function(w) { ws <<- c(ws, conditionMessage(w)); invokeRestart("muffleWarning") })
  for (w in unique(ws)) cat(label, "WARNING:", w, "\n")
  r
}

cat("---- A: a weighted glm fit\n")
set.seed(1420601)
n <- 40
x <- round(rnorm(n), 3)
y <- rnbinom(n, size = 0.3, mu = exp(1 + 0.5 * x))
w <- round(runif(n, 0.2, 3), 3)
fw <- glm(y ~ x, poisson, weights = w, control = glm.control(epsilon = 1e-12, maxit = 500))
mu <- fitted(fw)
cat("ml(fit)", theta.ml(fw, limit = 100, eps = 1e-12), "\n")
cat("ml(y, mu) weights 1", theta.ml(y, mu, limit = 100, eps = 1e-12), "\n")
cat("ml(y, mu, weights = w)", theta.ml(y, mu, sum(w), w, limit = 100, eps = 1e-12), "\n")
cat("md(fit)", theta.md(fw, limit = 100, eps = 1e-12), "md(y, mu, dfr) weights 1", theta.md(y, mu, fw$df.residual, limit = 100, eps = 1e-12),
  "md weights w", theta.md(y, mu, fw$df.residual, w, limit = 100, eps = 1e-12), "\n")
cat("mm(fit)", theta.mm(fw, limit = 100, eps = 1e-12), "mm(y, mu, dfr) weights 1", theta.mm(y, mu, fw$df.residual, limit = 100, eps = 1e-12),
  "mm weights w", theta.mm(y, mu, fw$df.residual, w, limit = 100, eps = 1e-12), "\n")
nb <- tryw("glm.nb w", glm.nb(y ~ x, weights = w, control = glm.control(epsilon = 1e-12, maxit = 500)))
cat("glm.nb theta", nb$theta, "ml at its fit, weights w", theta.ml(y, fitted(nb), sum(w), w, limit = 100, eps = 1e-12),
  "weights 1", theta.ml(y, fitted(nb), limit = 100, eps = 1e-12), "ml(nb)", theta.ml(nb, limit = 100, eps = 1e-12), "\n")

cat("---- B: theta.md with no root (all responses 3, dfr 38)\n")
mu717 <- c(2.6845147892720704, 3.5395514143288733, 2.5408533775074909, 4.5176863801545881, 2.6644562419294169, 1.2642764724357725, 1.3191663710349588, 2.6858573822869891, 1.3112750703845879, 2.3431589556231334, 0.98412732005528514, 2.7662704360706747, 4.3297075529539972, 4.3863612019911633, 2.1032841413904415, 1.7860384307500734, 3.43322481916654, 4.0857283047617488, 3.3905766155134955, 2.6872006467662679, 2.3291420945232524, 5.4086525754599908, 4.5676552552977681, 4.0714532516105439, 2.7360082086681219, 4.8210897899195242, 2.218874310633741, 1.9699339218909295, 1.5550380270084494, 2.7982661689305695, 1.4347634608785558, 1.0554846021550801, 3.3334239868128988, 3.5590725811067383, 1.5234842784087539, 1.2147034828850434, 6.3186147562705104, 1.7289252972275475, 2.977249834268501, 0.87765649294873849)
y717 <- rep(3, 40)
pd <- 2 * sum(y717 * log(y717 / mu717) - (y717 - mu717))
cat("Poisson deviance", pd, "dfr 38\n")
for (k in 1:25) {
  t <- tryw(paste("md limit", k), theta.md(y717, mu717, 38, limit = k, eps = 1e-12))
  cat("md limit", k, ":", t, "\n")
}

cat("---- C: theta.ml of the 4-row fit\n")
dc <- data.frame(y = c(1, NA, 0, 3, 14), x = c(1.519, -0.933, 0.44, 1.394, 0.27))
fc <- glm(y ~ x, poisson, dc, control = glm.control(epsilon = 1e-12, maxit = 500))
cat("mu", fitted(fc), "\n")
for (k in 1:25) {
  t <- tryw(paste("ml limit", k), theta.ml(fc, limit = k, eps = 1e-12))
  cat("ml limit", k, ":", t, "SE", attr(t, "SE"), "\n")
}

cat("---- D: case 23 (the rank tolerance)\n")
d23 <- data.frame(y = c(2, 15, 102), x = c(9.9999999000000002e-293, 1.0000000000000001e-292, 1.0000000100000001e-292),
  g = factor(c("b", "a", "a"), levels = c("c", "a", "b")), w = c(3, 100000000, 4), lo = c(-0.30299999999999999, 0.154, -0.14199999999999999))
for (eps in c(1e-8, 1e-10, 1e-12)) {
  f <- tryw(paste("glm.nb eps", eps), glm.nb(y ~ x + g + offset(lo), d23, weights = w, contrasts = list(g = "contr.sum"), link = identity,
    control = glm.control(epsilon = eps, maxit = 500)))
  if (!is.null(f)) cat("glm.nb eps", eps, ": coef", coef(f), "theta", f$theta, "2ll", f$twologlik, "df.residual", f$df.residual, "\n")
}
