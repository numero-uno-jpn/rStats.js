# tau2 by ML with metafor's and meta's own settings (no control argument): the estimate against the log-likelihood on a grid
library(metafor)
ll <- function(q, y, v) { w <- 1 / (v + q); m <- sum(w * y) / sum(w); sum(dnorm(y, m, sqrt(v + q), log = TRUE)) }
show <- function(name, y, v, method = "ML") {
  warned <- character()
  f <- withCallingHandlers(tryCatch(rma(y, v, method = method), error = function(e) conditionMessage(e)),
    warning = function(w) { warned <<- c(warned, conditionMessage(w)); invokeRestart("muffleWarning") })
  g <- c(0, max(v, (y - y[1])^2) * 10^seq(-8, 1, length.out = 4000))
  l <- vapply(g, ll, 0, y = y, v = v)
  cat("==", name, "\n")
  if (is.character(f)) cat("   error:", f, "\n")
  else cat("   metafor tau2", format(f$tau2, digits = 6), "estimate", format(f$beta[1], digits = 6), "ll", format(ll(f$tau2, y, v), digits = 9), "\n")
  cat("   best on the grid: tau2", format(g[which.max(l)], digits = 6), "ll", format(max(l), digits = 9), "\n")
  if (length(warned)) cat("   warning:", warned, "\n")
}
ird <- function(e1, t1, e2, t2) list(y = e1 / t1 - e2 / t2, v = e1 / t1^2 + e2 / t2^2)
a <- ird(c(8, 17, 21, 35, 27, 3, 59), c(110, 430, 26, 620, 450, 47, 270), c(45, 17, 22, 36, 9, 34, 4), c(200, 260, 440, 510, 92, 230, 15))
show("IRD, 7 studies", a$y, a$v)
e <- c(17, 20, 11, 15, 63, 46, 38, 25, 69); t <- c(140, 160, 130, 110, 520, 53, 320, 230, 380)
show("rates, 9 studies", e / t, e / t^2)
e <- c(10, 61, 82, 13, 53, 31, 36); t <- c(1000, 4300, 6100, 1400, 2600, 240, 1500)
show("rates, 7 studies", e / t, e / t^2)
cat("== betareg: the standard error of the slope, x about 1e6 and centred\n")
d <- data.frame(x1 = c(.83, 1.15, .8, 1.02, .83, .91, .84, 1.2, 1.28, .97, .71, .62, .52, .6, 1.09, .74, .85),
  g = c("A", "B", "B", "A", "B", "C", "A", "A", "B", "A", "B", "C", "A", "C", "A", "C", "C"),
  y = c(.251, .259, .642, .336, .7, .523, .517, .456, .463, .349, .776, .399, .649, .471, .223, .394, .266))
for (o in c(0, 1e6)) { m <- betareg::betareg(y ~ x1 + g, data = transform(d, x1 = x1 + o)); cat("   origin", o, "se", format(sqrt(vcov(m)["x1", "x1"]), digits = 8), "converged", m$converged, "\n") }
