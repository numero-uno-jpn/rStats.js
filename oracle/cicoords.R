source("/oracle/_anova.R")
suppressPackageStartupMessages(library(pROC))

# ci.coords with input = "threshold" (fixture ciCoords; 1.35.0, oracle/roc-behaviour.md sections 4, 5 and
# "1.35.0"): the stratified and non-stratified bootstrap of the coordinates at given thresholds or at the best
# threshold, with best.policy. set.seed(seed) right before ci.coords; `next` = runif(1) after it.
#   Arguments: controls, cases, direction, x (numbers, or "best"), ret (R's names), bestMethod, bestWeights,
#   bestPolicy, confLevel, bootN, bootStratified, seed.
#   Expected: ci (for each ret, in its order: one array per x of [lower, median, upper]), next, warnings. Errors as
#   {"error": message}.
#   reference (x = "best" with best.policy "omit" or "random", Youden's criterion with r = 1, stratified): the
#   interval with the ties of the best threshold found exactly (pROC compares rounded sums and can miss a tie, Easy to
#   get wrong 5) and, for "omit", the replicate left out (pROC's "omit" misaligns the replicates' columns: the
#   warning "'drop' argument will be ignored" and specificities above 1). From this script's own bootstrap (pROC's
#   draws: sample() of the controls, then of the cases; the curve's midpoint thresholds; the counts as integers);
#   refCheck: the largest difference of the same code from pROC where pROC finds the same ties (case "random" of the
#   eight-point data, whose ties are exact in floating point).

set.seed(20261203)
cases <- list()
add <- function(...) cases[[length(cases) + 1]] <<- list(...)
d1 <- list(controls = round(rnorm(40), 2), cases = round(rnorm(30, 1.2, 1.3), 2))
d2 <- list(controls = c(1, 2, 2, 3, 5, 7, 4, 3), cases = c(2, 4, 5, 5, 8, 9, 10, 6))
d3 <- list(controls = round(rnorm(25), 1), cases = round(rnorm(12, 0.8), 1))
allret <- c("threshold", "specificity", "sensitivity", "accuracy", "tn", "tp", "fn", "fp", "npv", "ppv", "fpr", "youden", "closest.topleft")
add(controls = d1$controls, cases = d1$cases, x = c(0, 0.5, 1), bootN = 100, seed = 1)
add(controls = d1$controls, cases = d1$cases, x = c(0, 0.5, 1), ret = allret, bootN = 100, seed = 2)
add(controls = d1$controls, cases = d1$cases, x = 0.4, bootN = 100, bootStratified = FALSE, seed = 3)
add(controls = d1$controls, cases = d1$cases, x = 0.4, bootN = 100, confLevel = 0.8, seed = 4)
add(controls = -d1$controls, cases = -d1$cases, x = c(-1, -0.2), bootN = 100, seed = 5)            # direction ">"
add(controls = d1$controls, cases = d1$cases, x = c(-10, 10), bootN = 50, seed = 6)                 # beyond the data
add(controls = d1$controls, cases = d1$cases, x = "best", bootN = 100, bestPolicy = "omit", seed = 7)
add(controls = d1$controls, cases = d1$cases, x = "best", bootN = 100, bestPolicy = "random", seed = 8)
add(controls = d1$controls, cases = d1$cases, x = "best", bootN = 100, seed = 9)                     # stop
add(controls = d1$controls, cases = d1$cases, x = "best", bootN = 100, bestPolicy = "omit", bestMethod = "closest.topleft", seed = 10)
add(controls = d1$controls, cases = d1$cases, x = "best", bootN = 100, bestPolicy = "omit", bestWeights = c(2, 0.3), ret = c("youden", "sensitivity"), seed = 11)
add(controls = d2$controls, cases = d2$cases, x = "best", bootN = 200, bestPolicy = "omit", seed = 12)
add(controls = d2$controls, cases = d2$cases, x = "best", bootN = 200, bestPolicy = "random", seed = 12)
add(controls = d2$controls, cases = d2$cases, x = c(3.5, 4.5), bootN = 200, bootStratified = FALSE, seed = 13)
add(controls = d3$controls, cases = d3$cases, x = "best", bootN = 150, bestPolicy = "random", bootStratified = FALSE, seed = 14)
add(controls = c(1, 2, 3), cases = c(2, 4), x = 2.5, bootN = 100, bootStratified = FALSE, seed = 15)   # replicates without a class

ref_best <- function(controls, cases, bootN, seed, policy, conf = 0.95) {
  set.seed(seed)
  N <- length(controls); P <- length(cases)
  vals <- matrix(NA_real_, bootN, 3)
  for (b in seq_len(bootN)) {
    cs <- sample(controls, replace = TRUE); ks <- sample(cases, replace = TRUE)
    u <- sort(unique(c(cs, ks))); th <- c(-Inf, (head(u, -1) + tail(u, -1)) / 2, Inf)
    tp <- sapply(th, function(t) sum(ks >= t)); tn <- sapply(th, function(t) sum(cs < t))
    crit <- tp * N + tn * P
    rows <- which(crit == max(crit))
    if (length(rows) > 1) { if (policy == "omit") next; rows <- rows[sample.int(length(rows), 1)] }
    vals[b, ] <- c(th[rows], tn[rows] / N, tp[rows] / P)
  }
  q <- function(v) unname(quantile(v, c((1 - conf) / 2, 0.5, 1 - (1 - conf) / 2), na.rm = TRUE))
  list(threshold = q(vals[, 1]), specificity = q(vals[, 2]), sensitivity = q(vals[, 3]))
}
refCheck <- local({
  d <- d2; r <- roc(controls = d$controls, cases = d$cases, quiet = TRUE)
  set.seed(12); ci <- ci.coords(r, x = "best", input = "threshold", best.policy = "random", boot.n = 200)
  mine <- ref_best(d$controls, d$cases, 200, 12, "random")
  max(abs(unlist(lapply(names(mine), function(k) mine[[k]] - ci[[k]][1, ]))))
})
cat("refCheck", refCheck, "\n")
write_htest_fixture("ciCoords", cases, function(a) {
  r <- call_with(roc, list(controls = a$controls, cases = a$cases, direction = a$direction, quiet = TRUE))
  set.seed(a$seed)
  x <- if (is.character(a$x)) a$x else unclass(a$x)
  ci <- call_with(ci.coords, list(roc = r, x = x, input = "threshold", ret = a$ret, best.method = a$bestMethod,
                                  best.weights = a$bestWeights, best.policy = a$bestPolicy, conf.level = a$confLevel,
                                  boot.n = a$bootN, boot.stratified = a$bootStratified))
  nxt <- runif(1)
  list(ret = I(names(ci)), ci = lapply(ci, function(m) lapply(seq_len(nrow(m)), function(i) I(num2str(unname(m[i, ]))))),
       `next` = num2str(nxt))
}, ref = function(a) {
  if (!identical(a$x, "best") || is.null(a$bestPolicy) || a$bestPolicy == "stop" || !is.null(a$bestMethod) ||
      !is.null(a$bestWeights) || isFALSE(a$bootStratified)) return(NULL)
  m <- ref_best(unclass(a$controls), unclass(a$cases), a$bootN, a$seed, a$bestPolicy)
  list(ci = lapply(m, function(v) list(I(num2str(v)))), refCheck = num2str(refCheck))
}, warnings = TRUE)
