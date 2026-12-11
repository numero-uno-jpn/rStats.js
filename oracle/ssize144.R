# oracle-platform: amd64
# 1.44.0 (sample sizes and powers): TrialSize's two-sample comparison trials and McNemar.Test, WebPower's wp.rmanova and
# wp.correlation, and the randomized phase II selection design (no R function; an independent brute force) against
# src/htest/trialSize.ts, webPower.ts and selectionDesign.ts (fixture ssize144, test/ssize144.test.ts). The
# specification is oracle/ssize144-behaviour.md. TrialSize and WebPower are only in the amd64 image.
#
# Self-contained (no helper sourced, so that scripts/r-experiment-check.mjs passes it). Every case is
#   {"args": {"fn": R's function, its arguments by R's names}, "expected": {...}}
# with numbers as strings (%.17g; "NaN", "Inf"). expected:
#   TrialSize: value (R's), correct (the formula of the specification written here in base R, with the departures of
#     rStats.js: the limits of the survival variance at gamma = 0 and gamma = lambda, the upper-tail quantile for alpha
#     or beta below 1e-8; R itself takes |delta| in the proportion equivalence, the specification's Choice 3 was a
#     misreading of probe 2), departure (why R's value is not the reference, or
#     ""), nullSide (whether the true difference is on the null side: rStats.js warns, Choice 5)
#   wp.rmanova: R's fields but the link (its two values are in experiments/ssize144-probe3.txt); for a power, accurate (the power from a Poisson mixture of central F tails in base R: R's
#     noncentral pf is accurate to about 1e-9)
#   wp.correlation: R's fields but the link; for a power, formula (the outside reader's formula, specification section 2, here)
#   selection: probability (the brute force over every outcome), and for a target, n (the first n reaching it)
#   An input R rejects: {"error": message}; R's warnings in "warnings".
suppressPackageStartupMessages({
  library(TrialSize)
  library(WebPower)
  library(jsonlite)
})

num2str <- function(x) {
  vapply(x, function(v) {
    if (is.na(v) && !is.nan(v)) return("NA")
    if (is.nan(v)) return("NaN")
    if (is.infinite(v)) return(if (v > 0) "Inf" else "-Inf")
    sprintf("%.17g", v)
  }, character(1), USE.NAMES = FALSE)
}

# Runs f, keeping its value, its warnings (each once) and its printed output out of the way
run <- function(f) {
  w <- character(0)
  out <- tryCatch({
    v <- NULL
    capture.output(v <- withCallingHandlers(f(), warning = function(cnd) {
      w <<- c(w, conditionMessage(cnd))
      invokeRestart("muffleWarning")
    }))
    list(value = v, warnings = unique(w))
  }, error = function(e) list(error = conditionMessage(e)))
  out
}

# ---- the reference formulas (base R) ----

uz <- function(a) if (a < 1e-8) qnorm(a, lower.tail = FALSE) else qnorm(1 - a)

# The probability of observing the event (specification section 1, with the denominator (1 - e^(-gT0))(lambda - g);
# the help's formula as printed in the specification had an extra T0 there, see experiments/ssize144-log.md): the
# closed form with expm1, the two limits taken explicitly
p_event <- function(lam, T, T0, g) {
  a <- if (g == 0) 1 / T0 else g / -expm1(-g * T0)
  u <- lam - g
  b <- if (u == 0) -T0 * exp(-lam * T) else exp(-lam * T) * -expm1(u * T0) / u
  1 + a * b
}
# The same probability by numerical integration over the entry time (an independent check of the closed form)
p_event_int <- function(lam, T, T0, g) {
  dens <- if (g == 0) function(t) rep(1 / T0, length(t)) else function(t) g * exp(-g * t) / -expm1(-g * T0)
  integrate(function(t) dens(t) * -expm1(-lam * (T - t)), 0, T0, rel.tol = 1e-13)$value
}
surv_var <- function(l1, l2, k, T, T0, g, d) (l1 / d)^2 / (k * p_event(l1, T, T0, g)) + (l2 / d)^2 / p_event(l2, T, T0, g)

correct_ts <- function(fn, a) {
  with(a, switch(fn,
    TwoSampleProportion.Equality = (uz(alpha / 2) + uz(beta))^2 * (p1 * (1 - p1) + k * p2 * (1 - p2)) / (p1 - p2)^2,
    TwoSampleProportion.Equivalence = (uz(alpha) + uz(beta / 2))^2 * (p1 * (1 - p1) + k * p2 * (1 - p2)) / (abs(delta) - margin)^2,
    TwoSampleProportion.NIS = (uz(alpha) + uz(beta))^2 * (p1 * (1 - p1) + k * p2 * (1 - p2)) / (delta - margin)^2,
    TwoSampleMean.Equality = (uz(alpha / 2) + uz(beta))^2 * sigma^2 * (1 + k) / margin^2,
    TwoSampleMean.Equivalence = (uz(alpha) + uz(beta / 2))^2 * sigma^2 * (1 + k) / (delta - abs(margin))^2,
    TwoSampleMean.NIS = (uz(alpha) + uz(beta))^2 * sigma^2 * (1 + k) / (margin - delta)^2,
    TwoSampleSurvival.Equality = (uz(alpha / 2) + uz(beta))^2 * surv_var(lam1, lam2, k, ttotal, taccrual, gamma, lam2 - lam1),
    TwoSampleSurvival.Equivalence = (uz(alpha) + uz(beta / 2))^2 * surv_var(lam1, lam2, k, ttotal, taccrual, gamma, margin - abs(lam1 - lam2)),
    TwoSampleSurvival.NIS = (uz(alpha) + uz(beta))^2 * surv_var(lam1, lam2, k, ttotal, taccrual, gamma, lam2 - lam1 - margin),
    Cox.Equality = (uz(alpha / 2) + uz(beta))^2 / (loghr^2 * p1 * (1 - p1) * d),
    Cox.Equivalence = (uz(alpha) + uz(beta / 2))^2 / ((delta - abs(loghr))^2 * p1 * (1 - p1) * d),
    Cox.NIS = (uz(alpha) + uz(beta))^2 / ((loghr - delta)^2 * p1 * (1 - p1) * d),
    McNemar.Test = (uz(alpha / 2) * (psai + 1) + uz(beta) * sqrt((psai + 1)^2 - (psai - 1)^2 * paid))^2 / ((psai - 1)^2 * paid)))
}
null_side <- function(fn, a) {
  with(a, switch(fn,
    TwoSampleProportion.Equivalence = abs(delta) >= margin,
    TwoSampleProportion.NIS = delta <= margin,
    TwoSampleMean.Equivalence = abs(margin) >= delta,
    TwoSampleMean.NIS = margin <= delta,
    TwoSampleSurvival.Equivalence = abs(lam1 - lam2) >= margin,
    TwoSampleSurvival.NIS = lam2 - lam1 <= margin,
    Cox.Equivalence = abs(loghr) >= delta,
    Cox.NIS = loghr <= delta,
    FALSE))
}
departure_ts <- function(fn, a) {
  if (startsWith(fn, "TwoSampleSurvival") && (a$gamma == 0 || a$gamma == a$lam1 || a$gamma == a$lam2)) return("gammaLimit")
  if (a$alpha < 2e-8 || a$beta < 2e-8) return("upperTail")
  ""
}

TS_ARGS <- list(
  TwoSampleProportion.Equality = c("alpha", "beta", "p1", "p2", "k"),
  TwoSampleProportion.Equivalence = c("alpha", "beta", "p1", "p2", "k", "delta", "margin"),
  TwoSampleProportion.NIS = c("alpha", "beta", "p1", "p2", "k", "delta", "margin"),
  TwoSampleMean.Equality = c("alpha", "beta", "sigma", "k", "margin"),
  TwoSampleMean.Equivalence = c("alpha", "beta", "sigma", "k", "delta", "margin"),
  TwoSampleMean.NIS = c("alpha", "beta", "sigma", "k", "delta", "margin"),
  TwoSampleSurvival.Equality = c("alpha", "beta", "lam1", "lam2", "k", "ttotal", "taccrual", "gamma"),
  TwoSampleSurvival.Equivalence = c("alpha", "beta", "lam1", "lam2", "k", "ttotal", "taccrual", "gamma", "margin"),
  TwoSampleSurvival.NIS = c("alpha", "beta", "lam1", "lam2", "k", "ttotal", "taccrual", "gamma", "margin"),
  Cox.Equality = c("alpha", "beta", "loghr", "p1", "d"),
  Cox.Equivalence = c("alpha", "beta", "loghr", "p1", "d", "delta"),
  Cox.NIS = c("alpha", "beta", "loghr", "p1", "d", "delta"),
  McNemar.Test = c("alpha", "beta", "psai", "paid"))

ts_call <- function(fn, v) {
  switch(fn,
    TwoSampleProportion.Equality = TwoSampleProportion.Equality(v[1], v[2], v[3], v[4], v[5]),
    TwoSampleProportion.Equivalence = TwoSampleProportion.Equivalence(v[1], v[2], v[3], v[4], v[5], v[6], v[7]),
    TwoSampleProportion.NIS = TwoSampleProportion.NIS(v[1], v[2], v[3], v[4], v[5], v[6], v[7]),
    TwoSampleMean.Equality = TwoSampleMean.Equality(v[1], v[2], v[3], v[4], v[5]),
    TwoSampleMean.Equivalence = TwoSampleMean.Equivalence(v[1], v[2], v[3], v[4], v[5], v[6]),
    TwoSampleMean.NIS = TwoSampleMean.NIS(v[1], v[2], v[3], v[4], v[5], v[6]),
    TwoSampleSurvival.Equality = TwoSampleSurvival.Equality(v[1], v[2], v[3], v[4], v[5], v[6], v[7], v[8]),
    TwoSampleSurvival.Equivalence = TwoSampleSurvival.Equivalence(v[1], v[2], v[3], v[4], v[5], v[6], v[7], v[8], v[9]),
    TwoSampleSurvival.NIS = TwoSampleSurvival.NIS(v[1], v[2], v[3], v[4], v[5], v[6], v[7], v[8], v[9]),
    Cox.Equality = Cox.Equality(v[1], v[2], v[3], v[4], v[5]),
    Cox.Equivalence = Cox.Equivalence(v[1], v[2], v[3], v[4], v[5], v[6]),
    Cox.NIS = Cox.NIS(v[1], v[2], v[3], v[4], v[5], v[6]),
    McNemar.Test = McNemar.Test(v[1], v[2], v[3], v[4]))
}

cases <- list()
add_case <- function(args, expected) cases[[length(cases) + 1]] <<- list(args = args, expected = expected)

ts_case <- function(fn, ...) {
  v <- c(...)
  a <- setNames(as.list(v), TS_ARGS[[fn]])
  r <- run(function() ts_call(fn, v))
  exp <- if (!is.null(r$error)) list(error = r$error) else {
    pe <- if (startsWith(fn, "TwoSampleSurvival")) {
      # the integral check of the closed form of the event probability, for both hazards
      x <- c(p_event(a$lam1, a$ttotal, a$taccrual, a$gamma) / p_event_int(a$lam1, a$ttotal, a$taccrual, a$gamma) - 1,
             p_event(a$lam2, a$ttotal, a$taccrual, a$gamma) / p_event_int(a$lam2, a$ttotal, a$taccrual, a$gamma) - 1)
      max(abs(x))
    } else NULL
    out <- list(value = num2str(r$value), correct = num2str(correct_ts(fn, a)), departure = departure_ts(fn, a),
                nullSide = null_side(fn, a), warnings = I(r$warnings))
    if (!is.null(pe)) out$integralCheck <- num2str(pe)
    out
  }
  add_case(c(list(fn = fn), lapply(a, num2str)), exp)
}

# ---- TrialSize ----

# The help's examples
ts_case("TwoSampleProportion.Equality", 0.05, 0.2, 0.65, 0.85, 1)
ts_case("TwoSampleProportion.Equivalence", 0.05, 0.2, 0.75, 0.8, 1, 0.2, 0.05)
ts_case("TwoSampleProportion.NIS", 0.05, 0.2, 0.65, 0.85, 1, 0.2, 0.05)
ts_case("TwoSampleMean.Equality", 0.05, 0.2, 0.1, 1, 0.05)
ts_case("TwoSampleMean.Equivalence", 0.1, 0.1, 0.1, 1, 0.05, 0.01)
ts_case("TwoSampleMean.NIS", 0.05, 0.2, 0.1, 1, -0.05, 0)
ts_case("TwoSampleSurvival.Equality", 0.05, 0.2, 1, 2, 1, 3, 1, 0.00001)
ts_case("TwoSampleSurvival.Equivalence", 0.05, 0.2, 1, 1, 1, 3, 1, 0.00001, 0.5)
ts_case("TwoSampleSurvival.NIS", 0.05, 0.2, 1, 2, 1, 3, 1, 0.00001, 0.2)
ts_case("Cox.Equality", 0.05, 0.2, log(2), 0.5, 0.8)
ts_case("Cox.Equivalence", 0.05, 0.2, log(2), 0.5, 0.8, 0.5)
ts_case("Cox.NIS", 0.05, 0.2, log(2), 0.5, 0.8, 0.5)
ts_case("McNemar.Test", 0.05, 0.2, 0.2 / 0.5, 0.7)

levels <- list(c(0.05, 0.2), c(0.01, 0.1), c(0.1, 0.5), c(0.025, 0.05), c(0.2, 0.01))
ks <- c(1, 2, 0.5, 3.7)
# proportions
for (ab in levels) for (k in ks) {
  for (pp in list(c(0.65, 0.85), c(0.85, 0.65), c(0.1, 0.12), c(0.5, 0.9), c(0.01, 0.02), c(0, 0.3), c(1, 0.6))) {
    ts_case("TwoSampleProportion.Equality", ab[1], ab[2], pp[1], pp[2], k)
  }
  for (dm in list(c(0.2, 0.05), c(0.01, 0.2), c(-0.03, 0.1), c(-0.2, 0.05), c(0.1, 0.1), c(0.05, 0.2))) {
    ts_case("TwoSampleProportion.Equivalence", ab[1], ab[2], 0.75, 0.8, k, dm[1], dm[2])
    ts_case("TwoSampleProportion.NIS", ab[1], ab[2], 0.65, 0.85, k, dm[1], dm[2])
  }
  ts_case("TwoSampleProportion.NIS", ab[1], ab[2], 0.3, 0.2, k, 0.1, -0.1)
}
# means
for (ab in levels) for (k in ks) for (sigma in c(0.1, 1, 25)) {
  ts_case("TwoSampleMean.Equality", ab[1], ab[2], sigma, k, 0.05 * sigma)
  ts_case("TwoSampleMean.Equality", ab[1], ab[2], sigma, k, -0.4 * sigma)
  for (dm in list(c(0.05, 0.01), c(0.05, -0.01), c(0.05, 0.08), c(0.3, -0.29), c(0.05, 0.05))) {
    ts_case("TwoSampleMean.Equivalence", ab[1], ab[2], sigma, k, dm[1] * sigma, dm[2] * sigma)
  }
  for (dm in list(c(-0.05, 0), c(0.05, 0), c(0.05, 0.2), c(-0.2, -0.1), c(0.1, 0.1))) {
    ts_case("TwoSampleMean.NIS", ab[1], ab[2], sigma, k, dm[1] * sigma, dm[2] * sigma)
  }
}
# survival: hazards, the trial's lengths, the entry parameter (0 and lambda: the departures; small: R's cancellation)
designs <- list(c(3, 1), c(3, 3), c(5, 2), c(2, 0.5), c(10, 4))
lams <- list(c(1, 2), c(2, 1), c(0.5, 0.8), c(1, 1.2), c(0.1, 0.05))
for (abk in list(c(0.05, 0.2, 1), c(0.01, 0.1, 2), c(0.1, 0.5, 0.5))) for (tt in designs) for (ll in lams) {
  ab <- abk[1:2]; k <- abk[3]
  gammas <- c(0.00001, 0.5, -0.5, 2, 0, ll[1], ll[2])
  if (tt[1] == 3 && tt[2] == 1) gammas <- c(gammas, 1e-8, 1e-12, ll[1] + 1e-7, ll[1] * (1 - 1e-12), -3)
  for (g in gammas) {
    ts_case("TwoSampleSurvival.Equality", ab[1], ab[2], ll[1], ll[2], k, tt[1], tt[2], g)
    ts_case("TwoSampleSurvival.Equivalence", ab[1], ab[2], ll[1], ll[2], k, tt[1], tt[2], g, 1.5 * abs(ll[1] - ll[2]))
    ts_case("TwoSampleSurvival.NIS", ab[1], ab[2], ll[1], ll[2], k, tt[1], tt[2], g, -0.2 * abs(ll[1] - ll[2]))
  }
  ts_case("TwoSampleSurvival.Equivalence", ab[1], ab[2], ll[1], ll[2], k, tt[1], tt[2], 0.5, 0.5 * abs(ll[1] - ll[2]))
  ts_case("TwoSampleSurvival.NIS", ab[1], ab[2], ll[1], ll[2], k, tt[1], tt[2], 0.5, (ll[2] - ll[1]) + 0.1)
}
# Cox
for (ab in levels) for (b in c(log(2), -log(2), 0.1, -0.3, log(1.25))) for (p1 in c(0.5, 0.3, 0.8)) for (d in c(0.8, 0.25, 1)) {
  ts_case("Cox.Equality", ab[1], ab[2], b, p1, d)
  ts_case("Cox.Equivalence", ab[1], ab[2], b, p1, d, 0.5)
  ts_case("Cox.NIS", ab[1], ab[2], b, p1, d, -0.2)
  ts_case("Cox.NIS", ab[1], ab[2], b, p1, d, 0.5)
}
# McNemar
for (ab in levels) for (psai in c(0.4, 2, 0.2, 5, 1.5, 0.9)) for (paid in c(0.7, 0.3, 0.1, 1)) {
  ts_case("McNemar.Test", ab[1], ab[2], psai, paid)
}
# alpha or beta far in the tail: R's qnorm(1 - alpha) loses the digits of alpha below 1e-8
ts_case("TwoSampleMean.Equality", 1e-10, 0.2, 1, 1, 0.5)
ts_case("TwoSampleMean.Equality", 0.05, 1e-12, 1, 1, 0.5)
ts_case("Cox.Equality", 1e-20, 0.2, log(2), 0.5, 0.8)
ts_case("McNemar.Test", 3e-9, 0.2, 2, 0.3)
ts_case("TwoSampleMean.Equality", 2e-8, 0.2, 1, 1, 0.5)
# equality with no difference (Inf)
ts_case("TwoSampleMean.Equality", 0.05, 0.2, 1, 1, 0)
ts_case("Cox.Equality", 0.05, 0.2, 0, 0.5, 0.8)
ts_case("McNemar.Test", 0.05, 0.2, 1, 0.3)
ts_case("TwoSampleProportion.Equality", 0.05, 0.2, 0.4, 0.4, 1)
# extreme scales
ts_case("TwoSampleMean.Equality", 0.05, 0.2, 1e-150, 1, 1e-151)
ts_case("TwoSampleMean.Equality", 0.05, 0.2, 1e150, 1, 1e149)
ts_case("TwoSampleMean.Equality", 0.05, 0.2, 1, 1e6, 0.5)
ts_case("TwoSampleMean.Equality", 0.05, 0.2, 1, 1e-6, 0.5)
ts_case("TwoSampleSurvival.Equality", 0.05, 0.2, 1e-3, 2e-3, 1, 3000, 1000, 1e-3)
ts_case("TwoSampleSurvival.Equality", 0.05, 0.2, 1e3, 2e3, 1, 3e-3, 1e-3, 1e3)
ts_case("Cox.Equality", 0.05, 0.2, 1e-8, 0.5, 0.8)
ts_case("McNemar.Test", 0.05, 0.2, 1e6, 0.3)
ts_case("McNemar.Test", 0.05, 0.2, 1 + 1e-6, 0.3)

# ---- WebPower: wp.rmanova ----

# The accurate power: P(F' > q) = sum_j Pois(j; ncp/2) I_{1-x}(n/2, m/2 + j), x = m q / (m q + n), every term
# positive (base R's dpois and pbeta, summed in double precision)
acc_pnf_upper <- function(q, m, n, ncp) {
  l <- ncp / 2
  j <- max(0, floor(l - 40 * sqrt(l) - 40)):ceiling(l + 40 * sqrt(l) + 200)
  xc <- n / (m * q + n)
  sum(dpois(j, l) * pbeta(xc, n / 2, m / 2 + j))
}
rm_power <- function(n, ng, nm, f, ns, type, alpha) {
  if (type == 0) { df1 <- ng - 1; df2 <- n - ng }
  else if (type == 1) { df1 <- (nm - 1) * ns; df2 <- (n - ng) * (nm - 1) * ns }
  else { df1 <- (ng - 1) * (nm - 1) * ns; df2 <- (n - ng) * (nm - 1) * ns }
  acc_pnf_upper(qf(alpha, df1, df2, lower.tail = FALSE), df1, df2, f^2 * n * ns)
}
rm_case <- function(n = NULL, ng, nm, f = NULL, nscor = 1, alpha = 0.05, power = NULL, type = 0) {
  r <- run(function() wp.rmanova(n = n, ng = ng, nm = nm, f = f, nscor = nscor, alpha = alpha, power = power, type = type))
  args <- list(fn = "wp.rmanova", n = if (is.null(n)) "NULL" else num2str(n), ng = num2str(ng), nm = num2str(nm),
               f = if (is.null(f)) "NULL" else num2str(f), nscor = num2str(nscor), alpha = num2str(alpha),
               power = if (is.null(power)) "NULL" else num2str(power), type = num2str(type))
  exp <- if (!is.null(r$error)) list(error = r$error) else {
    v <- r$value
    out <- list(n = num2str(v$n), f = num2str(v$f), ng = num2str(v$ng), nm = num2str(v$nm), nscor = num2str(v$nscor),
                alpha = num2str(v$alpha), power = num2str(v$power), note = v$note, method = v$method)
    out$warnings <- I(r$warnings)
    if (is.null(power) && is.finite(v$power) && ng >= (if (type == 1) 1 else 2)) out$accurate <- num2str(rm_power(n, ng, nm, f, nscor, type, alpha))
    out
  }
  add_case(args, exp)
}
rm_case(n = 30, ng = 3, nm = 4, f = 0.36, nscor = 0.7)
rm_case(n = NULL, ng = 3, nm = 4, f = 0.36, power = 0.8, nscor = 0.7)
rm_case(n = 30, ng = 3, nm = 4, f = NULL, power = 0.8, nscor = 0.7)
for (n in c(30, 150)) rm_case(n = n, ng = 3, nm = 4, f = 0.36, nscor = 0.7)
for (type in 0:2) for (nm in c(2, 3, 4, 6)) for (ng in c(1, 2, 3, 5)) for (ns in unique(c(1, 0.7, 1 / (nm - 1)))) {
  if (ns < 1 / (nm - 1)) next
  for (alpha in c(0.05, 0.01)) {
    rm_case(n = 40, ng = ng, nm = nm, f = 0.25, nscor = ns, alpha = alpha, type = type)
    rm_case(n = 100, ng = ng, nm = nm, f = 0.1, nscor = ns, alpha = alpha, type = type)
  }
  if (ng >= 2 || type == 1) {
    rm_case(n = NULL, ng = ng, nm = nm, f = 0.25, nscor = ns, power = 0.8, type = type)
    rm_case(n = NULL, ng = ng, nm = nm, f = 0.1, nscor = ns, power = 0.9, alpha = 0.01, type = type)
    rm_case(n = 60, ng = ng, nm = nm, f = NULL, nscor = ns, power = 0.8, type = type)
  }
}
rm_case(n = 4, ng = 3, nm = 3, f = 0.5, type = 0)
rm_case(n = 1000, ng = 3, nm = 3, f = 0.05, type = 2)
rm_case(n = 30, ng = 2, nm = 3, f = 0, type = 1)

# ---- WebPower: wp.correlation ----

cor_formula <- function(n, r, p, rho0, alpha, alt) {
  m <- n - 1 - p; d <- n - 3 - p
  mu <- sqrt(d) * (atanh(r) + r / (2 * m) * (1 + (5 + r^2) / (4 * m) + (11 + 2 * r^2 + 3 * r^4) / (8 * m^2)) -
    atanh(rho0) - rho0 / (2 * m))
  s <- sqrt(d / m * (1 + (4 - r^2) / (2 * m) + (22 - 6 * r^2 - 3 * r^4) / (6 * m^2)))
  if (alt == "greater") pnorm((mu - uz(alpha)) / s)
  else if (alt == "less") pnorm((-mu - uz(alpha)) / s)
  else pnorm((mu - uz(alpha / 2)) / s) + pnorm((-mu - uz(alpha / 2)) / s)
}
cor_case <- function(n = NULL, r = NULL, power = NULL, p = 0, rho0 = 0, alpha = 0.05, alternative = "two.sided") {
  r0 <- run(function() wp.correlation(n = n, r = r, power = power, p = p, rho0 = rho0, alpha = alpha, alternative = alternative))
  nul <- function(x) if (is.null(x)) "NULL" else num2str(x)
  args <- list(fn = "wp.correlation", n = nul(n), r = nul(r), power = nul(power), p = num2str(p), rho0 = num2str(rho0),
               alpha = nul(alpha), alternative = alternative)
  exp <- if (!is.null(r0$error)) list(error = r0$error) else {
    v <- r0$value
    out <- list(n = num2str(v$n), r = num2str(v$r), alpha = num2str(v$alpha), power = num2str(v$power),
                alternative = v$alternative, method = v$method)
    out$warnings <- I(r0$warnings)
    if (is.null(power)) {
      out$formula <- num2str(cor_formula(n, if (alternative == "two.sided") abs(r) else r, p, rho0, alpha, alternative))
      # the formula with the signed r (to see whether WebPower takes |r| two-sided)
      out$formulaSigned <- num2str(cor_formula(n, r, p, rho0, alpha, alternative))
    }
    out
  }
  add_case(args, exp)
}
cor_case(n = 50, r = 0.3)
cor_case(n = NULL, r = 0.3, power = 0.8)
cor_case(n = 50, r = NULL, power = 0.8)
for (alt in c("two.sided", "less", "greater")) for (n in c(10, 50, 200)) for (r in c(0.3, -0.3, 0.6, 0.05)) for (rho0 in c(0, 0.1, -0.2, 0.5)) for (p in c(0, 2)) {
  cor_case(n = n, r = r, p = p, rho0 = rho0, alternative = alt)
}
for (alt in c("two.sided", "less", "greater")) for (rho0 in c(0, 0.2)) for (p in c(0, 3)) {
  rr <- if (alt == "less") -0.3 else 0.3
  cor_case(n = NULL, r = rr, power = 0.8, p = p, rho0 = rho0, alternative = alt)
  cor_case(n = NULL, r = rr, power = 0.9, p = p, rho0 = rho0, alpha = 0.01, alternative = alt)
  cor_case(n = 80, r = NULL, power = 0.8, p = p, rho0 = rho0, alternative = alt)
  cor_case(n = 80, r = rr, power = 0.8, p = p, rho0 = rho0, alpha = NULL, alternative = alt)
}
cor_case(n = 50, r = 0.3, alpha = 0.01)
cor_case(n = 50, r = 0, rho0 = 0)
cor_case(n = 5, r = 0)
cor_case(n = 1000, r = 0.5, rho0 = 0.5)
cor_case(n = 1e6, r = 0.01)
cor_case(n = 30, r = 0.999)
cor_case(n = 30, r = -0.999, alternative = "less")
cor_case(n = 30, r = 0.5, rho0 = 0.99, alternative = "greater")
cor_case(n = 30, r = -0.4, rho0 = 0.1)
cor_case(n = 4.5, r = 0.5)
cor_case(n = 3, r = 0.5)
cor_case(n = 3.5, r = 0.5)
cor_case(n = 5, r = 0.3, p = 2)
cor_case(n = 4, r = 0.3, p = 2)
cor_case(n = 50, r = 1)

# ---- the selection design (no R function): the brute force over every outcome ----

# P(correct selection): arm 1 has rate p + D, the other k - 1 rate p; the arm with the most responses is selected, a
# tie broken at random (arm 1 then chosen with probability 1 / (number of tied arms)), including the tie at 0
sel_brute <- function(n, p, D, k) {
  g <- as.matrix(expand.grid(rep(list(0:n), k)))
  w <- dbinom(g[, 1], n, p + D)
  for (j in 2:k) w <- w * dbinom(g[, j], n, p)
  mx <- apply(g, 1, max)
  ties <- rowSums(g == mx)
  sum(w * (g[, 1] == mx) / ties)
}
sel_case <- function(p, D, k, n = NULL, probability = NULL, nmax = 60) {
  args <- list(fn = "selection", p = num2str(p), D = num2str(D), k = num2str(k))
  if (!is.null(n)) {
    args$n <- num2str(n)
    add_case(args, list(probability = num2str(sel_brute(n, p, D, k))))
  } else {
    target <- if (is.null(probability)) 0.9 else probability
    if (!is.null(probability)) args$probability <- num2str(probability)
    for (m in 1:nmax) {
      pr <- sel_brute(m, p, D, k)
      if (pr >= target) { add_case(args, list(n = num2str(m), probability = num2str(pr))); return(invisible()) }
    }
    stop("no n found by the brute force: ", paste(p, D, k, target))
  }
}
for (k in 2:4) {
  nn <- if (k == 2) c(1, 2, 5, 10, 30, 60) else if (k == 3) c(1, 2, 5, 10, 25) else c(1, 2, 5, 10, 15)
  for (n in nn) for (pd in list(c(0.2, 0.15), c(0, 0.1), c(0.5, 0.2), c(0.05, 0.05), c(0.7, 0.3), c(0, 1))) {
    sel_case(pd[1], pd[2], k, n = n)
  }
}
sel_case(0.2, 0.2, 2)
sel_case(0.2, 0.2, 2, probability = 0.8)
sel_case(0.5, 0.2, 2, probability = 0.95)
sel_case(0.05, 0.2, 2)
sel_case(0, 0.15, 2)
sel_case(0.3, 0.25, 3, nmax = 40)
sel_case(0.2, 0.15, 3, probability = 0.8, nmax = 40)
sel_case(0, 0.2, 3, nmax = 40)
sel_case(0.2, 0.3, 4, nmax = 20)
sel_case(0.1, 0.4, 4, probability = 0.95, nmax = 20)
sel_case(0.5, 0.5, 4, probability = 0.99, nmax = 20)

# ---- write ----

tj <- function(x) toJSON(x, auto_unbox = TRUE, digits = NA)
lines <- vapply(cases, tj, character(1))
out <- c("{", sprintf('  "function": %s,', tj("ssize144")), sprintf('  "r_version": %s,', tj(R.version.string)),
         sprintf('  "packages": %s,', tj(list(TrialSize = as.character(packageVersion("TrialSize")),
                                               WebPower = as.character(packageVersion("WebPower"))))),
         sprintf('  "generated": %s,', tj(format(Sys.time(), "%Y-%m-%dT%H:%M:%S%z"))), '  "cases": [',
         paste0("    ", lines, c(rep(",", length(lines) - 1), "")), "  ]", "}")
writeLines(out, "/out/ssize144.json")
cat(sprintf("ssize144: %d cases (%d errors) -> /out/ssize144.json (%s)\n", length(lines),
            sum(grepl('"expected":\\{"error"', lines)), R.version.string))
