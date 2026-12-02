# 1.34.0, fixes of group B's findings (experiments/check134-fix-log.md, experiment 1): R's output for
#   (a) forecast's ocsb.test critical value on a grid of seasonal periods (beyond the table of rStats.js, and
#       non-integer frequencies), to identify the smooth function of m that the help page describes;
#   (b) meta's H and I2 intervals with two studies (Q above and below k), metabin with two studies, and netmeta with
#       one degree of freedom for Q;
#   (c) min(Mod(polyroot())) and the roots at double, near-double and triple roots;
#   (d) qcc's violations of a chart with runs on both sides of the center.
# One JSON document per line.
suppressPackageStartupMessages({ library(forecast); library(meta); library(netmeta); library(qcc); library(jsonlite) })
s17 <- function(x) sprintf("%.17g", x)
out <- function(x) cat(toJSON(x, auto_unbox = TRUE, digits = NA), "\n", sep = "")

# (a) ocsb.test's critical value
set.seed(1)
ms <- c(401, 402, 450, 499, 501, 600, 731, 999, 1001, 1500, 2000, 3000, 5000, 8765, 8767, 10000, 20000, 50000,
  7.5, 52.18, 365.25, 2.5)
crit <- lapply(ms, function(m) {
  n <- ceiling(2 * m) + 60
  x <- ts(cumsum(rnorm(n)), frequency = m)
  r <- tryCatch(ocsb.test(x)$critical, error = function(e) conditionMessage(e))
  list(m = s17(m), critical = if (is.character(r)) r else s17(r))
})
out(list(part = "ocsb", cases = crit))

# (b) H and I2 with two studies: TE = (0, d), seTE = (s1, s2): Q = d^2 / (s1^2 + s2^2)
het <- function(TE, seTE, level) {
  f <- metagen(TE, seTE, level.hetstat = level)
  list(TE = s17(TE), seTE = s17(seTE), level = s17(level), k = f$k, Q = s17(f$Q), H = s17(f$H),
    lowerH = s17(f$lower.H), upperH = s17(f$upper.H), I2 = s17(f$I2), lowerI2 = s17(f$lower.I2),
    upperI2 = s17(f$upper.I2))
}
hcases <- list(
  het(c(0.1, 0.9), c(0.1, 0.2), 0.95),
  het(c(0, 1), c(1, 1), 0.95),          # Q = 0.5
  het(c(0, sqrt(2)), c(1, 0), 0.95),      # placeholder replaced below
  het(c(0, 2), c(1, 1), 0.95),            # Q = 2 = k
  het(c(0, 2.0001), c(1, 1), 0.95),       # Q just above... (Q = 2.0002)
  het(c(0, sqrt(2 * 2.0000001)), c(1, 1), 0.9),  # Q just above 2 (k)
  het(c(0, 2.1), c(1, 1), 0.95),          # Q = 2.205
  het(c(0, 3), c(1, 1), 0.8),             # Q = 4.5
  het(c(0, 10), c(1, 1), 0.99),           # Q = 50
  het(c(0, 1.7), c(1, 1), 0.95)           # Q = 1.445 (between 1 and 2)
)
hcases[[3]] <- het(c(0, 1.5), c(1, 0.5), 0.95)  # Q = 1.8
out(list(part = "het2", cases = hcases))

# metabin with two studies (the H and I2 of a binary meta-analysis)
mb <- metabin(c(5, 30), c(50, 60), c(15, 10), c(50, 60), sm = "OR")
out(list(part = "metabin2", Q = s17(mb$Q), k = mb$k, H = s17(mb$H), lowerH = s17(mb$lower.H), upperH = s17(mb$upper.H),
  I2 = s17(mb$I2), lowerI2 = s17(mb$lower.I2), upperI2 = s17(mb$upper.I2)))

# netmeta with one degree of freedom (three studies on a triangle)
nm <- netmeta(TE = c(0.2, 1.5, -0.4), seTE = c(0.2, 0.25, 0.3), treat1 = c("A", "B", "A"), treat2 = c("B", "C", "C"),
  studlab = c("s1", "s2", "s3"), sm = "MD")
out(list(part = "netmeta1", Q = s17(nm$Q), df = nm$df.Q, H = s17(nm$H), lowerH = s17(nm$lower.H),
  upperH = s17(nm$upper.H), I2 = s17(nm$I2), lowerI2 = s17(nm$lower.I2), upperI2 = s17(nm$upper.I2)))

# (c) polyroot at multiple roots: coefficients of 1 + c1 z + ... (the AR form)
pr <- function(cf) {
  z <- polyroot(c(1, cf))
  list(c = s17(cf), modulus = s17(min(Mod(z))), re = s17(Re(z)), im = s17(Im(z)))
}
prc <- list(
  pr(c(-1.8, 0.81)),                                   # (1 - 0.9 z)^2
  pr(c(-2 / 1.1, 1 / 1.21)),                           # (1 - z / 1.1)^2
  pr(c(-1, 0.25)),                                     # (1 - 0.5 z)^2, exact coefficients
  pr(c(1.4, 0.49)),                                    # (1 + 0.7 z)^2
  pr(c(-1.2, 0.36)),                                   # (1 - 0.6 z)^2
  pr(c(-0.7, -0.08, 0.12)),                            # (1 - 0.5 z)^2 (1 + 0.3 z)... expanded below
  pr(c(-2.7, 2.43, -0.729)),                           # (1 - 0.9 z)^3
  pr(c(-(0.9 + 0.9000001), 0.9 * 0.9000001)),          # two real roots 1e-7 apart (relative)
  pr(c(-(0.9 + 0.900001), 0.9 * 0.900001)),            # 1e-6 apart
  pr(c(-1.8, 0.8100001)),                              # a complex pair with a small imaginary part
  pr(c(-1.8, 0.8099999)),                              # two real roots about 3e-4 apart
  pr(c(0.5, -1.8, 0.81))                               # a double pair inside a cubic... (not exact)
)
# (1 - 0.5 z)^2 (1 + 0.3 z) = (1 - z + 0.25 z^2)(1 + 0.3 z) = 1 - 0.7 z - 0.05 z^2 + 0.075 z^3
prc[[6]] <- pr(c(-0.7, -0.05, 0.075))
# (1 - 0.9 z)^2 (1 - 0.5 z) = (1 - 1.8 z + 0.81 z^2)(1 - 0.5 z) = 1 - 2.3 z + 1.71 z^2 - 0.405 z^3
prc[[12]] <- pr(c(-2.3, 1.71, -0.405))
out(list(part = "polyroot", cases = prc))

# (d) qcc's violations with runs on both sides (xbar.one, the default run.length and 4)
xq <- c(5, rep(6, 7), 5, rep(4, 8), 5, rep(6, 7), 20, 5)
q <- qcc(xq, type = "xbar.one", center = 5, std.dev = 2, plot = FALSE)
v4 <- shewhart.rules(q, run.length = 4)
out(list(part = "qcc", x = xq, beyond = q$violations$beyond.limits, runs = q$violations$violating.runs,
  beyond4 = v4$beyond.limits, runs4 = v4$violating.runs))
