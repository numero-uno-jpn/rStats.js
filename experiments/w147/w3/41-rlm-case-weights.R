# W3 batch 4, reg-1: MASS's rlm with case weights (wt.method = "case") against the same rows replicated (the help: "a
# weight of 2 means there are two of these"), the MAD and proposal 2 scales, huber and bisquare; and the final scale
# against the median of |residuals| unweighted (over the rows) and weighted (over the replicated rows). Designed data:
# 5 and 6 rows, one outlier, integer weights; one weight 0 against the row left out. Public calls only.
suppressPackageStartupMessages(library(MASS))
options(digits = 15, width = 200)
med <- function(r, w) { o <- order(abs(r)); a <- abs(r)[o]; cw <- cumsum(w[o]); t <- sum(w) / 2; i <- which(cw >= t)[1]; if (cw[i] == t) (a[i] + a[i + 1]) / 2 else a[i] }
show <- function(lab, f, w = NULL) {
  r <- residuals(f)
  cat(sprintf("%-34s coef %s | s %.15g | conv %s it %d\n", lab, paste(sprintf("%.12g", coef(f)), collapse = " "), f$s, f$converged, length(f$conv)))
  if (!is.null(w)) cat(sprintf("%-34s s*0.6745 %.15g | median|r| rows %.15g | weighted median %.15g\n", "", f$s * 0.6745, median(abs(r)), med(r, w)))
}
d5 <- data.frame(x = c(1, 2, 3, 4, 5), y = c(1.2, 1.9, 3.4, 3.8, 9.0)); w5 <- c(2, 1, 3, 1, 2)
d6 <- data.frame(x = c(1, 2, 3, 4, 5, 6), y = c(0.8, 2.3, 2.9, 4.4, 4.7, 12.0)); w6 <- c(1, 4, 1, 2, 1, 3)
rep_of <- function(d, w) d[rep(seq_len(nrow(d)), w), ]
fit <- function(d, w, sc, ps) tryCatch(if (ps == "huber") {
    if (is.null(w)) rlm(y ~ x, d, scale.est = sc, psi = psi.huber, maxit = 200) else rlm(y ~ x, d, weights = w, wt.method = "case", scale.est = sc, psi = psi.huber, maxit = 200)
  } else {
    if (is.null(w)) rlm(y ~ x, d, scale.est = sc, psi = psi.bisquare, maxit = 200) else rlm(y ~ x, d, weights = w, wt.method = "case", scale.est = sc, psi = psi.bisquare, maxit = 200)
  }, error = function(e) conditionMessage(e))
for (nm in c("d5", "d6")) {
  d <- list(d5 = d5, d6 = d6)[[nm]]; w <- if (nm == "d5") w5 else w6
  for (sc in c("MAD", "proposal 2")) for (ps in c("huber", "bisquare")) {
    a <- fit(d, w, sc, ps)
    b <- fit(rep_of(d, w), NULL, sc, ps)
    cat("==", nm, sc, ps, "\n")
    if (is.character(a)) cat("case weights: ERROR", a, "\n") else show("case weights", a, w)
    if (is.character(b)) cat("replicated: ERROR", b, "\n") else show("replicated", b, rep(1, nrow(rep_of(d, w))))
  }
}
cat("== weight 0 against the row left out (d5, MAD, huber)\n")
w0 <- c(2, 1, 0, 1, 2)
show("case weights with a 0", rlm(y ~ x, d5, weights = w0, wt.method = "case", maxit = 200), w0)
show("replicated (row 3 left out)", rlm(y ~ x, rep_of(d5, w0), maxit = 200), rep(1, sum(w0)))
cat("== fractional case weights (d5, MAD, huber): 0.5 1 1.5 1 2\n")
wf <- c(0.5, 1, 1.5, 1, 2)
show("case weights fractional", rlm(y ~ x, d5, weights = wf, wt.method = "case", maxit = 200), wf)
