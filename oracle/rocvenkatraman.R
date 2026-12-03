source("/oracle/_htest.R")
suppressPackageStartupMessages(library(pROC))

# Venkatraman's tests of roc.test (fixture rocVenkatraman; 1.35.0, oracle/roc-behaviour.md sections 6.3 and
# "1.35.0"): paired (directions, ties, a missing predictor value, curves from controls/cases) and unpaired (equal and
# unequal sizes, directions). set.seed(seed) right before roc.test; `next` = runif(1) after it.
# For the unpaired test pROC's pooled case proportion is (m1 + m2)/(2 N1) instead of (m1 + m2)/(N1 + N2); the
# reference holds the statistic and p-value with the right proportion, from this script's own implementation of the
# unpaired test (Venkatraman 2000, with pROC's draws: runif per curve, then sample() of the controls, then of the
# cases; the predictors as they are, whatever the directions, as pROC), which reproduces pROC's values with pROC's
# proportion (checked: refCheck, the largest difference).
#   Arguments: response, predictor1, predictor2 (paired) or controls1, cases1, controls2, cases2 (unpaired),
#   direction1, direction2, bootN, seed, paired.
#   Expected: the htest fields, next; reference (unpaired with N1 != N2): statistic, pValue, refCheck.

unpairedE <- function(r1, c1, r2, c2, mp) {
  pts <- function(r, cs) {
    o <- order(r); cs <- cs[o]; m <- sum(cs); n <- sum(!cs)
    f <- cumsum(cs) / m; g <- cumsum(!cs) / n
    list(p = mp * f + (1 - mp) * g, e = mp * f + (1 - mp) * (1 - g))
  }
  a <- pts(r1, c1); b <- pts(r2, c2)
  grid <- sort(unique(c(a$p, b$p)))
  ea <- suppressWarnings(approxfun(a$p, a$e)(grid)); eb <- suppressWarnings(approxfun(b$p, b$e)(grid))
  d <- abs(ea - eb)
  sum(diff(grid) * (d[-1] + d[-length(d)]) / 2, na.rm = TRUE)
}
unpairedTest <- function(x1, c1, x2, c2, bootN, mp) {
  r1 <- rank(x1, ties.method = "first"); r2 <- rank(x2, ties.method = "first")
  e <- unpairedE(r1, c1, r2, c2, mp)
  exceed <- 0
  for (b in seq_len(bootN)) {
    j1 <- r1 + runif(length(r1)) - 0.5; j2 <- r2 + runif(length(r2)) - 0.5
    ctrl <- sample(c(j1[!c1], j2[!c2])); cs <- sample(c(j1[c1], j2[c2]))
    j1[!c1] <- ctrl[seq_len(sum(!c1))]; j2[!c2] <- ctrl[sum(!c1) + seq_len(sum(!c2))]
    j1[c1] <- cs[seq_len(sum(c1))]; j2[c2] <- cs[sum(c1) + seq_len(sum(c2))]
    if (unpairedE(rank(j1, ties.method = "first"), c1, rank(j2, ties.method = "first"), c2, mp) >= e) exceed <- exceed + 1
  }
  c(e, exceed / bootN)
}

set.seed(20261203)
cases <- list()
add <- function(...) cases[[length(cases) + 1]] <<- list(...)
data(aSAH)
resp <- as.numeric(aSAH$outcome == "Poor")
y <- rep(0:1, c(30, 25)); x1 <- round(rnorm(55) + y, 1); x2 <- round(x1 + rnorm(55, 0, 0.8), 1)
for (seed in c(3, 11)) {
  add(response = resp, predictor1 = aSAH$s100b, predictor2 = -aSAH$ndka, bootN = 150, seed = seed)       # directions < and >
  add(response = y, predictor1 = round(x1), predictor2 = round(x2), bootN = 150, seed = seed)               # heavy ties
  add(response = y, predictor1 = x1, predictor2 = x2, direction1 = ">", direction2 = ">", bootN = 150, seed = seed)
}
x2m <- x2; x2m[c(4, 40)] <- NA
add(response = y, predictor1 = x1, predictor2 = x2m, bootN = 150, seed = 5)                                 # NA: paired rebuild
add(response = y, predictor1 = x1, predictor2 = x2, bootN = 1, seed = 5)
# unpaired
u <- list(controls1 = round(rnorm(20), 2), cases1 = round(rnorm(20, 1), 2), controls2 = round(rnorm(25), 2), cases2 = round(rnorm(15, 0.6), 2))
for (seed in c(3, 11)) {
  add(controls1 = u$controls1, cases1 = u$cases1, controls2 = u$controls2, cases2 = u$cases2, bootN = 150, seed = seed)  # N1 = N2
  add(controls1 = u$controls1[1:12], cases1 = u$cases1[1:9], controls2 = u$controls2, cases2 = u$cases2, bootN = 150, seed = seed)
  add(controls1 = u$controls2, cases1 = u$cases2, controls2 = u$controls1[1:12], cases2 = u$cases1[1:9], bootN = 150, seed = seed)
  add(controls1 = round(u$controls1), cases1 = round(u$cases1), controls2 = -u$controls2[1:10], cases2 = -u$cases2[1:10], bootN = 150, seed = seed)
}
add(response = y, predictor1 = x1, predictor2 = x2, bootN = 100, seed = 5, paired = FALSE)                  # paired data, unpaired test

curveOf <- function(a, k) {
  d <- a[[paste0("direction", k)]]
  if (!is.null(a$response)) call_with(roc, list(response = a$response, predictor = a[[paste0("predictor", k)]], direction = d, quiet = TRUE))
  else call_with(roc, list(controls = a[[paste0("controls", k)]], cases = a[[paste0("cases", k)]], direction = d, quiet = TRUE))
}
write_htest_fixture("rocVenkatraman", cases, function(a) {
  r1 <- curveOf(a, 1); r2 <- curveOf(a, 2)
  set.seed(a$seed)
  t <- call_with(roc.test, list(roc1 = r1, roc2 = r2, method = "venkatraman", boot.n = a$bootN, paired = a$paired))
  c(htest_fields(t), list(`next` = num2str(runif(1))))
}, ref = function(a) {
  if (is.null(a$controls1)) return(NULL)
  n1 <- length(a$controls1) + length(a$cases1); n2 <- length(a$controls2) + length(a$cases2)
  if (n1 == n2) return(NULL)
  r1 <- curveOf(a, 1); r2 <- curveOf(a, 2)
  x1 <- c(a$controls1, a$cases1); c1 <- rep(c(FALSE, TRUE), c(length(a$controls1), length(a$cases1)))
  x2 <- c(a$controls2, a$cases2); c2 <- rep(c(FALSE, TRUE), c(length(a$controls2), length(a$cases2)))
  m <- length(a$cases1) + length(a$cases2)
  set.seed(a$seed); mine <- unpairedTest(x1, c1, x2, c2, a$bootN, m / (2 * n1))
  set.seed(a$seed); t <- roc.test(r1, r2, method = "venkatraman", boot.n = a$bootN)
  set.seed(a$seed); right <- unpairedTest(x1, c1, x2, c2, a$bootN, m / (n1 + n2))
  list(statistic = num2str(right[1]), pValue = num2str(right[2]),
       refCheck = num2str(max(abs(mine - c(unname(t$statistic), t$p.value)))))
}, warnings = TRUE)
