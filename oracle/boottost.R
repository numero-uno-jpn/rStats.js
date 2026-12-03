# oracle-memory: 1g
# oracle-platform: amd64
source("/oracle/_htest.R")

# TOSTER's boot_t_TOST (fixture bootTTOST, 1.35.0). See oracle/methodcomparison-behaviour.md, section 4.6 (1.35.0),
# and experiments/feat135-boottost-log.md. Written from TOSTER's help pages, its output and the steps described in
# words by an outside reader of its source (experiments/feat135-boottost-chatgpt-answer.md); no R or package code was
# read by the writer of this file or of rStats.js.
#
# Arguments (R's names in camelCase): x, y (absent for one sample), seed (set.seed before the call), R, bootCi and,
# where given, paired, varEqual, eqb, lowEqbound, highEqbound, eqboundType, hypothesis, alpha, mu, biasCorrection,
# rmCorrection, glass.
# Expected:
#   TOST     rows "t-test", "TOST Lower", "TOST Upper": [t, SE, df, p.value]
#   eqb      [type, low_eq, high_eq] for the raw bounds and the SMD's
#   effsize  rows "Raw" and the SMD's label: [estimate, SE, lower.ci, upper.ci, conf.level]; labels: the row names
#   method, hypothesis, messages (TOSTER's notes)
#   boot     raw and SMD: the replicates (boot$raw, boot$SMD)
#   own      p-values computed here from the same resamples (drawn again after set.seed(seed) in the order of
#            experiments/feat135-diag2-log.md 10: matrix(sample(x, n R, TRUE), nrow = R) then the same for y, or one
#            sample.int(n, n, TRUE) per replicate for paired samples), each [two-sided, lower, upper]:
#            toster: the statistic identified in experiments/feat135-boottost-log.md (each resample's variance about its
#              mean shifted to the null, pooled with varEqual, the bounds not shifted by mu); should equal TOST's
#              p.value column
#            et:     Efron and Tibshirani's (1993, algorithm 16.2) studentized statistic (each resample's own variance;
#              pooled with varEqual) with rStats.js's bounds (difference minus mu against [low, high]): rStats.js's
#              p-values
# Errors as {"error": message}.

suppressPackageStartupMessages(library(TOSTER))

set.seed(20261203)
cases <- list()
add <- function(...) cases[[length(cases) + 1]] <<- list(...)

x8 <- c(5.1, 4.9, 5.6, 5.8, 6.0, 5.4, 5.2, 6.1)
y9 <- c(5.3, 5.0, 5.5, 5.7, 5.9, 5.2, 4.8, 5.6, 5.0)
x5 <- c(1.2, 2.9, 4.1, 3.3, 0.7)
y6 <- c(0.4, 3.1, 5.6, 2.2, 1.9, 2.8)
a30 <- round(rnorm(30, 10, 2), 2); b25 <- round(rexp(25, 1 / 2) + 8.5, 2)
pre <- round(rnorm(15, 50, 8), 1); post <- round(pre + rnorm(15, 0.5, 2), 1)

# the designs and interval types (the data of experiments/feat135-diag2-toster4.R and diag3-boot1.R)
for (ci in c("stud", "basic", "perc")) for (B in c(19, 50)) {
  add(x = x8, y = y9, seed = 11, R = B, bootCi = ci, eqb = 0.5)
  add(x = x8, y = y9[1:8], seed = 11, R = B, bootCi = ci, paired = TRUE, eqb = 0.5)
  add(x = x8, seed = 11, R = B, bootCi = ci, eqb = c(5, 6))
}
add(x = x8, y = y9, seed = 3, R = 50, bootCi = "stud", varEqual = TRUE, eqb = 0.5)
add(x = x8, y = y9, seed = 3, R = 50, bootCi = "basic", varEqual = TRUE, eqb = 0.5)
add(x = x8, y = y9, seed = 4, R = 50, bootCi = "stud", hypothesis = "MET", eqb = 0.2)
add(x = x8, y = y9[1:8], seed = 4, R = 50, bootCi = "stud", paired = TRUE, hypothesis = "MET", eqb = 0.1)
add(x = x8, seed = 4, R = 50, bootCi = "stud", hypothesis = "MET", eqb = c(5.4, 5.45))
# mu: TOSTER tests the bounds on the difference itself; rStats.js on the difference minus mu (own$et), so the second
# case of each pair (bounds moved by mu) has TOSTER's bound tests equal to rStats.js's of the first
add(x = x8, y = y9, seed = 5, R = 50, bootCi = "stud", eqb = 0.5, mu = 0.1)
add(x = x8, y = y9, seed = 5, R = 50, bootCi = "stud", eqb = c(-0.4, 0.6), mu = 0.1)
add(x = x8, y = y9[1:8], seed = 5, R = 50, bootCi = "stud", paired = TRUE, eqb = 0.5, mu = 0.1)
add(x = x8, seed = 5, R = 50, bootCi = "stud", eqb = 0.5, mu = 5.5)
# alpha, the bounds' forms and types, the SMD's options
add(x = x8, y = y9, seed = 6, R = 50, bootCi = "stud", eqb = 0.5, alpha = 0.1)
add(x = x8, seed = 6, R = 199, bootCi = "basic", eqb = c(5, 6), alpha = 0.01)
add(x = x8, y = y9, seed = 6, R = 50, bootCi = "perc", eqb = 0.5, alpha = 0.2)
add(x = x8, y = y9, seed = 7, R = 50, bootCi = "stud", eqb = -0.5)
add(x = x8, y = y9, seed = 7, R = 50, bootCi = "stud", eqb = c(0.6, -0.4))
add(x = x8, y = y9, seed = 7, R = 50, bootCi = "stud", lowEqbound = -0.4, highEqbound = 0.6)
add(x = x8, y = y9, seed = 8, R = 50, bootCi = "stud", eqb = 0.5, eqboundType = "SMD")
add(x = x8, y = y9, seed = 8, R = 50, bootCi = "stud", eqb = 0.5, biasCorrection = FALSE)
add(x = x8, y = y9, seed = 8, R = 50, bootCi = "stud", eqb = 0.5, glass = "glass1")
add(x = x8, y = y9, seed = 8, R = 50, bootCi = "perc", eqb = 0.5, glass = "glass2")
add(x = x8, y = y9[1:8], seed = 8, R = 50, bootCi = "stud", paired = TRUE, eqb = 0.5, rmCorrection = TRUE)
add(x = x8, y = y9[1:8], seed = 8, R = 50, bootCi = "stud", paired = TRUE, eqb = 0.5, glass = "glass1")
add(x = x8, y = y9[1:8], seed = 8, R = 50, bootCi = "basic", paired = TRUE, eqb = 0.5, eqboundType = "SMD")
add(x = x8, seed = 8, R = 50, bootCi = "stud", eqb = c(5, 6), biasCorrection = FALSE)
# larger samples and the default R
add(x = a30, y = b25, seed = 2026, R = 1999, bootCi = "stud", eqb = 1)
add(x = pre, y = post, seed = 2026, R = 1999, bootCi = "stud", paired = TRUE, eqb = 2)
add(x = a30, seed = 2026, R = 499, bootCi = "basic", eqb = c(9, 11))
add(x = a30, y = b25, seed = 9, R = 499, bootCi = "perc", eqb = 1, varEqual = TRUE)
# the data of experiments/feat135-diag3-boot1.R; one sample shifted by 10 with its bounds (TOSTER's statistic is not
# shift invariant: experiments/feat135-boottost-log.md)
add(x = x5, y = y6, seed = 1, R = 19, bootCi = "stud", eqb = 1)
add(x = x5, seed = 1, R = 19, bootCi = "stud", eqb = c(2, 3))
add(x = x8, seed = 12, R = 50, bootCi = "stud", eqb = c(5, 6))
add(x = x8 + 10, seed = 12, R = 50, bootCi = "stud", eqb = c(15, 16))
add(x = x8 - 5.5, seed = 12, R = 50, bootCi = "stud", eqb = c(-0.5, 0.5))
# errors and missing values
add(x = c(x8, NA), y = y9, seed = 1, R = 19, bootCi = "stud", eqb = 0.5)
add(x = x8, y = y9, seed = 1, R = 3, bootCi = "stud", eqb = 0.5)
add(x = x8, y = y9, seed = 1, R = 2, bootCi = "stud", eqb = 0.5)

# TOSTER's call with the given arguments (the defaults of its help page otherwise)
run_toster <- function(a) {
  dflt <- function(v, d) if (is.null(v)) d else v
  common <- list(hypothesis = dflt(a$hypothesis, "EQU"), paired = dflt(a$paired, FALSE),
    var.equal = dflt(a$varEqual, FALSE), eqbound_type = dflt(a$eqboundType, "raw"), alpha = dflt(a$alpha, 0.05),
    bias_correction = dflt(a$biasCorrection, TRUE), rm_correction = dflt(a$rmCorrection, FALSE), mu = dflt(a$mu, 0),
    R = a$R, boot_ci = a$bootCi)
  set.seed(a$seed)
  if (is.null(a$eqb)) {
    boot_t_TOST(x = a$x, y = a$y, low_eqbound = a$lowEqbound, high_eqbound = a$highEqbound,
      hypothesis = common$hypothesis, paired = common$paired, var.equal = common$var.equal,
      eqbound_type = common$eqbound_type, alpha = common$alpha, bias_correction = common$bias_correction,
      rm_correction = common$rm_correction, glass = a$glass, mu = common$mu, R = common$R, boot_ci = common$boot_ci)
  } else {
    boot_t_TOST(x = a$x, y = a$y, eqb = a$eqb,
      hypothesis = common$hypothesis, paired = common$paired, var.equal = common$var.equal,
      eqbound_type = common$eqbound_type, alpha = common$alpha, bias_correction = common$bias_correction,
      rm_correction = common$rm_correction, glass = a$glass, mu = common$mu, R = common$R, boot_ci = common$boot_ci)
  }
}

# the p-values from the resamples drawn again (see the header); low and high are the raw bounds
own_p <- function(a, low, high) {
  met <- identical(a$hypothesis, "MET")
  mu <- if (is.null(a$mu)) 0 else a$mu
  B <- a$R
  # missing values dropped (complete pairs), as TOSTER's t tests and rStats.js
  if (isTRUE(a$paired)) { ok <- !is.na(a$x) & !is.na(a$y); a$x <- a$x[ok]; a$y <- a$y[ok] }
  else { a$x <- a$x[!is.na(a$x)]; if (!is.null(a$y)) a$y <- a$y[!is.na(a$y)] }
  set.seed(a$seed)
  if (is.null(a$y)) {
    v <- a$x; n <- length(v)
    Z <- matrix(sample(v, n * B, replace = TRUE), nrow = B)
  } else if (isTRUE(a$paired)) {
    v <- a$x - a$y; n <- length(v)
    Z <- t(vapply(seq_len(B), function(b) v[sample.int(n, n, replace = TRUE)], numeric(n)))
  } else {
    x <- a$x; y <- a$y; nx <- length(x); ny <- length(y)
    X <- matrix(sample(x, nx * B, replace = TRUE), nrow = B)
    Y <- matrix(sample(y, ny * B, replace = TRUE), nrow = B)
  }
  if (is.null(a$y) || isTRUE(a$paired)) {
    m0 <- mean(v); se0 <- sd(v) / sqrt(n); d <- m0
    M <- rowMeans(Z) - m0
    tToster <- M / sqrt(rowSums((Z - M)^2) / (n - 1) / n)
    tEt <- M / sqrt(apply(Z, 1, var) / n)
  } else {
    mx <- mean(x); my <- mean(y); z <- (nx * mx + ny * my) / (nx + ny); d <- mx - my
    se0 <- if (isTRUE(a$varEqual)) sqrt(((nx - 1) * var(x) + (ny - 1) * var(y)) / (nx + ny - 2) * (1 / nx + 1 / ny))
           else sqrt(var(x) / nx + var(y) / ny)
    xc <- rowMeans(X) - mx + z; yc <- rowMeans(Y) - my + z
    wX <- rowSums((X - xc)^2) / (nx - 1); wY <- rowSums((Y - yc)^2) / (ny - 1)
    pooled <- function(u, v) sqrt(((nx - 1) * u + (ny - 1) * v) / (nx + ny - 2) * (1 / nx + 1 / ny))
    tToster <- (xc - yc) / if (isTRUE(a$varEqual)) pooled(wX, wY) else sqrt(wX / nx + wY / ny)
    vX <- apply(X, 1, var); vY <- apply(Y, 1, var)
    # (with varEqual the pooled SE, the same form as the observed t)
    tEt <- (xc - yc) / if (isTRUE(a$varEqual)) pooled(vX, vY) else sqrt(vX / nx + vY / ny)
  }
  counts <- function(s, t0, tl, tu) {
    p0 <- 2 * min(sum(s <= t0), sum(s > t0)) / B
    if (met) c(p0, sum(s < tl) / B, sum(s > tu) / B) else c(p0, sum(s > tl) / B, sum(s < tu) / B)
  }
  list(toster = I(num2str(counts(tToster, (d - mu) / se0, (d - low) / se0, (d - high) / se0))),
       et = I(num2str(counts(tEt, (d - mu) / se0, (d - mu - low) / se0, (d - mu - high) / se0))))
}

write_htest_fixture("bootTTOST", cases, function(a) {
  msgs <- character(0)
  r <- withCallingHandlers(run_toster(a),
    message = function(m) { msgs <<- c(msgs, sub("\n$", "", conditionMessage(m))); invokeRestart("muffleMessage") })
  T <- r$TOST; E <- r$effsize; Q <- r$eqb
  list(
    TOST = setNames(lapply(rownames(T), function(nm) I(num2str(unlist(T[nm, ])))), rownames(T)),
    eqb = lapply(seq_len(nrow(Q)), function(i) I(c(Q$type[i], num2str(c(Q$low_eq[i], Q$high_eq[i]))))),
    effsize = lapply(rownames(E), function(nm) I(num2str(unlist(E[nm, ])))),
    labels = I(rownames(E)),
    method = r$method, hypothesis = r$hypothesis,
    messages = I(unique(msgs)),
    boot = list(raw = I(num2str(r$boot$raw)), SMD = I(num2str(r$boot$SMD))),
    own = own_p(a, Q$low_eq[1], Q$high_eq[1]))
}, warnings = TRUE)
