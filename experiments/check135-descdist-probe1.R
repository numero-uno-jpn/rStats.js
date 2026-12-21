# 1.35.0 descdist probe 1 (experiments/check135-descdist-log.md): designed inputs for the differences of
# experiments/fuzz135-descdist.R. Public functions only. The noncentral distributions are recomputed from their
# definitions with R's central functions (accurate there): the chi-squared and beta as Poisson mixtures summed on the log
# scale, the t by integrating over the chi-squared variable; the studentized range by a double integral. One JSON
# document on stdout.
suppressPackageStartupMessages(library(jsonlite))
num <- function(v) I(ifelse(is.na(v) & !is.nan(v), "NA", ifelse(is.nan(v), "NaN", ifelse(is.infinite(v), ifelse(v > 0, "Inf", "-Inf"), sprintf("%.17g", v)))))
lse <- function(l) { m <- max(l); if (!is.finite(m)) return(m); m + log(sum(exp(l - m))) }
out <- list()

# 1. noncentral chi-squared: log density and log tails as Poisson mixtures of central chi-squared (terms j = 0..J)
mixJ <- function(ncp) { lo <- max(0, floor(ncp / 2 - 40 * sqrt(ncp / 2 + 1) - 50)); hi <- ceiling(ncp / 2 + 40 * sqrt(ncp / 2 + 1) + 50); lo:hi }
chi <- list(c(9217.8165131682, 10000, 100), c(5688.902523727233, 10000, 100), c(2335.168263065886, 2, 0.5),
  c(7865.890426201934, 30, 10000), c(27709.42944606249, 30, 10000), c(3498.434774494376, 2, 1000),
  c(5541.368082503441, 1, 1000), c(107.10848740114986, 1, 1000), c(11035.986015113793, 10000, 100),
  c(12253.991992607522, 10000, 100), c(11005.12499218873, 5, 10000), c(639.0322370829481, 2, 1000))
out$chisq <- lapply(chi, function(a) {
  j <- mixJ(a[3]); w <- dpois(j, a[3] / 2, log = TRUE)
  list(x = num(a[1]), df = num(a[2]), ncp = num(a[3]),
    logd = num(lse(w + dchisq(a[1], a[2] + 2 * j, log = TRUE))),
    loglower = num(lse(w + pchisq(a[1], a[2] + 2 * j, log.p = TRUE))),
    logupper = num(lse(w + pchisq(a[1], a[2] + 2 * j, lower.tail = FALSE, log.p = TRUE))),
    R = num(c(dchisq(a[1], a[2], ncp = a[3], log = TRUE), pchisq(a[1], a[2], ncp = a[3], log.p = TRUE),
      pchisq(a[1], a[2], ncp = a[3], lower.tail = FALSE, log.p = TRUE))))
})

# 2. noncentral beta lower tails (and F through x' = d1 x / (d1 x + d2), shapes d1 / 2, d2 / 2)
bet <- list(c(0.9616271130866543, 10, 0.5, 1000), c(0.13369401760527932, 10, 0.5, 1000), c(0.9565375219500463, 0.1, 1, 1000),
  c(0.5594309469309386, 0.1, 1, 1000), c(0.4929052375137173, 1e5, 1e5, 1))
fs <- list(c(7.158655803067615, 3, 10, 200), c(0.005030160332868212, 3, 10, 200), c(0.0560994125906924, 100, 3, 10))
nbeta <- function(x, a, b, ncp, d = FALSE) {
  j <- mixJ(ncp); w <- dpois(j, ncp / 2, log = TRUE)
  if (d) lse(w + dbeta(x, a + j, b, log = TRUE)) else lse(w + pbeta(x, a + j, b, log.p = TRUE))
}
out$beta <- lapply(bet, function(a) list(x = num(a[1]), a = num(a[2]), b = num(a[3]), ncp = num(a[4]),
  loglower = num(nbeta(a[1], a[2], a[3], a[4])), R = num(pbeta(a[1], a[2], a[3], ncp = a[4], log.p = TRUE))))
out$f <- lapply(fs, function(a) {
  xb <- a[2] * a[1] / (a[2] * a[1] + a[3])
  list(x = num(a[1]), df1 = num(a[2]), df2 = num(a[3]), ncp = num(a[4]), loglower = num(nbeta(xb, a[2] / 2, a[3] / 2, a[4])),
    R = num(pf(a[1], a[2], a[3], ncp = a[4], log.p = TRUE)))
})

# 3. noncentral t: P(T <= t) = E Phi(t sqrt(V / df) - ncp) and the density E phi(t sqrt(V / df) - ncp) sqrt(V / df),
# V ~ chi-squared(df), integrated over u = log V
tcases <- list(c(2051562953997.5825, 0.1, 37), c(1832460.806195681, 0.1, 37), c(89.21770644346623, 1, 100),
  c(105.26315789473841, 5, 100), c(7.36134185514274, 1e8, 1), c(4.393392995548695, 1000, -2),
  c(270828261273.24347, 0.1, 10), c(-127.99961057756065, 0.1, 10), c(-7.460592605089204, 30, 1))
out$t <- lapply(tcases, function(a) {
  tt <- a[1]; df <- a[2]; d <- a[3]
  g <- function(u, dens) {
    v <- exp(u); s <- sqrt(v / df)
    if (dens) exp(dnorm(tt * s - d, log = TRUE) + log(s) + dchisq(v, df, log = TRUE) + u)
    else exp(pnorm(tt * s - d, log.p = TRUE) + dchisq(v, df, log = TRUE) + u)
  }
  gu <- function(u) { v <- exp(u); exp(pnorm(tt * sqrt(v / df) - d, lower.tail = FALSE, log.p = TRUE) + dchisq(v, df, log = TRUE) + u) }
  # the bulk of log V: chi-squared(df) on the log scale
  c0 <- log(qchisq(c(1e-12, 1 - 1e-12), df))
  lims <- c(max(c0[1] - 5, -700), c0[2] + 5)
  I <- function(f) integrate(function(u) { r <- f(u); r[!is.finite(r)] <- 0; r }, lims[1], lims[2], rel.tol = 1e-12, subdivisions = 5000L, stop.on.error = FALSE)$value
  list(x = num(tt), df = num(df), ncp = num(d),
    lower = num(I(function(u) g(u, FALSE))), upper = num(I(gu)), density = num(I(function(u) g(u, TRUE))),
    R = num(c(pt(tt, df, d), pt(tt, df, d, lower.tail = FALSE), dt(tt, df, d))))
})

# 4. the studentized range: P(W <= q) = int [P(range of k normals <= q s)]^r f(s) ds, s = sqrt(chi-squared(df) / df)
range1 <- function(w, k) integrate(function(z) k * dnorm(z) * pmax(pnorm(z) - pnorm(z - w), 0)^(k - 1), -Inf, Inf,
  rel.tol = 1e-12, subdivisions = 2000L)$value
tuk <- list(c(21.181758918781092, 50, 2, 2), c(66.4352435430547, 20, 2, 1), c(5.909663248561702, 3, 3, 1), c(30.921115717326135, 5, 3, 1))
out$tukey <- lapply(tuk, function(a) {
  q <- a[1]; k <- a[2]; df <- a[3]; r <- a[4]
  fsd <- function(s) dchisq(df * s^2, df) * 2 * df * s
  up <- integrate(function(s) vapply(s, function(si) (1 - range1(q * si, k)^r) * fsd(si), 0), 0, Inf, rel.tol = 1e-10,
    subdivisions = 2000L)$value
  list(q = num(q), nmeans = num(k), df = num(df), nranges = num(r), upper = num(up),
    R = num(c(ptukey(q, k, df, r), ptukey(q, k, df, r, lower.tail = FALSE))))
})

# 5. small central F quantiles: R's pf at R's and at rStats.js's answers (rStats.js's values as found)
qfc <- list(list(p = 1e-30, df1 = 3, df2 = 10, lower = TRUE, js = 7.690668093501075e-21),
  list(p = 0.001, df1 = 0.5, df2 = 1e5, lower = TRUE, js = 2.699899406449513e-12),
  list(p = 0.999, df1 = 0.5, df2 = 3, lower = FALSE, js = 3.5013466690627592e-12),
  list(p = 0.999, df1 = 0.5, df2 = 100, lower = FALSE, js = 2.720238120866714e-12))
out$qf <- lapply(qfc, function(a) {
  rq <- qf(a$p, a$df1, a$df2, lower.tail = a$lower)
  list(p = num(a$p), df1 = num(a$df1), df2 = num(a$df2), lower = a$lower, Rq = num(rq), jsq = num(a$js),
    pR = num(pf(rq, a$df1, a$df2, lower.tail = !a$lower)), pjs = num(pf(a$js, a$df1, a$df2, lower.tail = !a$lower)),
    pRsame = num(pf(rq, a$df1, a$df2, lower.tail = a$lower)), pjssame = num(pf(a$js, a$df1, a$df2, lower.tail = a$lower)))
})

# 6. discrete densities at x within R's integer fuzz of a half-integer (x - 0.5 and x + 0.5 integers)
out$halfint <- list(
  dpois = num(suppressWarnings(dpois(c(9999363872.5, 9999363873.5, 9999363872, 9999363873, 9999363874), 1e10))),
  dbinom = num(suppressWarnings(dbinom(c(25000000.5, 25000001.5, 25000000, 25000001, 25000002), 1e8, 0.25))),
  dnbinom = num(suppressWarnings(dnbinom(c(100000000.5, 100000001.5, 100000000, 100000001, 100000002), 10, mu = 1e8))),
  dgeom = num(suppressWarnings(dgeom(c(100000000.5, 100000001.5, 100000000, 100000001, 100000002), 1e-8))))

# 7. lowess of data that a local line fits exactly (the residuals are rounding residues)
lw <- list(list(x = c(4.807, 5.816, 1.83), y = c(3.62, 2.548, 4.998), f = 1),
  list(x = 1:10, y = 2 * (1:10) + 1, f = 0.5), list(x = c(1, 2, 3, 4, 5), y = c(0.1, 0.2, 0.3, 0.4, 0.5), f = 2 / 3),
  list(x = c(0.3, 1.7, 2.2, 5.1), y = c(1.3, 0.1, 7.7, 2.9), f = 0.5))
out$lowess <- lapply(lw, function(a) list(x = num(a$x), y = num(a$y), f = num(a$f),
  fits = lapply(0:3, function(it) num(lowess(a$x, a$y, f = a$f, iter = it)$y))))

# 8. hist with one value, or constant values, and the rules of Scott and Freedman-Diaconis
hrun <- function(x, br) tryCatch(list(breaks = num(hist(x, breaks = br, plot = FALSE)$breaks)), error = function(e) list(error = conditionMessage(e)))
out$hist <- list(one_scott = hrun(4, "Scott"), one_fd = hrun(4, "FD"), one_sturges = hrun(4, "Sturges"),
  const_scott = hrun(c(5, 5, 5), "Scott"), const_fd = hrun(c(5, 5, 5), "FD"), two_fd = hrun(c(1, 2), "FD"),
  ties_fd = hrun(c(1, 1, 1, 1, 2), "FD"))

# 9. psmirnov(exact = FALSE) near and beyond the largest value of the support (1)
qq <- c(0.9, 0.99, 1, 1.0001, 1.5, 3)
out$psmirnov <- lapply(list(c(1, 9), c(3, 4), c(20, 4)), function(s) list(sizes = num(s), q = num(qq),
  lower = num(psmirnov(qq, s, exact = FALSE)), upper = num(psmirnov(qq, s, exact = FALSE, lower.tail = FALSE)),
  exact_lower = num(psmirnov(qq, s))))

# 10. qsmirnov with ties: the quantiles and the distribution function on the lattice i / m - j / n
z <- c(1, 0, 0, 0, 1)
out$qsmirnov <- list(z = num(z), q = num(c(0, 0.25, 0.5, 0.75, 1)),
  p = num(psmirnov(c(0, 0.25, 0.5, 0.75, 1), c(1, 4), z = z, alternative = "greater")),
  quantiles = num(qsmirnov(c(0.01, 0.3, 0.4, 0.41, 0.5, 0.99), c(1, 4), z = z, alternative = "greater")))

cat(toJSON(list(R = R.version.string, probe = out), auto_unbox = TRUE, digits = NA, null = "null", na = "string"))
