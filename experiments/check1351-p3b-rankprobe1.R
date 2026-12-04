# 1.35.1 P3b (p3g): which columns R's polr, clm and multinom keep when x1 is nearly in the span of the constant
# (x1 = c + x, c from 0 to 1e14; x1 = 1 + s x with s small; x1 constant) or nearly aliased with another column
# (x3 = 2 x1 + s z). Public calls only; the output is read, not the source.
suppressPackageStartupMessages({ library(MASS); library(ordinal); library(nnet) })
set.seed(1)
n <- 40
x <- round(rnorm(n), 3)
z <- round(rnorm(n), 3)
g <- factor(sample(c("a", "b", "c"), n, TRUE))
y <- factor(as.character(cut(1.2 * x + c(a = 0, b = 0.8, c = -0.6)[as.character(g)] + rlogis(n), c(-Inf, -1.2, 0, 1.2, Inf), labels = c("y1", "y2", "y3", "y4"))))
show <- function(label, d, rhs) {
  f <- as.formula(paste("y ~", rhs))
  cat("==", label, "\n")
  for (fn in c("polr", "clm", "multinom")) {
    w <- character(0)
    msg <- character(0)
    r <- withCallingHandlers(tryCatch({
      m <- if (fn == "polr") polr(f, data = d, Hess = TRUE) else if (fn == "clm") clm(f, data = d) else multinom(f, data = d, trace = FALSE, maxit = 1000)
      cf <- coef(m)
      if (fn == "multinom") cf <- cf[1, ]
      if (fn == "clm") cf <- cf[!grepl("\\|", names(cf))]
      dev <- if (fn == "clm") -2 * as.numeric(logLik(m)) else deviance(m)
      paste(sprintf("%s=%.6g", names(cf), cf), collapse = " ") |> paste(sprintf("dev=%.10g", dev))
    }, error = function(e) paste("ERROR", conditionMessage(e))),
    warning = function(cw) { w <<- c(w, conditionMessage(cw)); invokeRestart("muffleWarning") },
    message = function(cm) { msg <<- c(msg, trimws(conditionMessage(cm))); invokeRestart("muffleMessage") })
    cat(sprintf("  %-8s %s | warn: %s | msg: %s\n", fn, r, paste(w, collapse = "; "), paste(msg, collapse = "; ")))
  }
}
for (c0 in c(0, 1e4, 1e6, 1e7, 1e8, 1e9, 1e10, 1e12, 1e14)) show(sprintf("x1 = %g + x", c0), data.frame(y, g, x1 = c0 + x), "x1 + g")
for (s in c(1e-4, 1e-6, 1e-7, 1e-8, 1e-10)) show(sprintf("x1 = 1 + %g x", s), data.frame(y, g, x1 = 1 + s * x), "x1 + g")
show("x1 constant 3", data.frame(y, g, x1 = rep(3, n)), "x1 + g")
show("x1 constant 1e8 + 0.5", data.frame(y, g, x1 = rep(1e8 + 0.5, n)), "x1 + g")
for (s in c(0, 1e-6, 1e-8, 1e-10)) show(sprintf("x3 = 2 x1 + %g z", s), data.frame(y, g, x1 = x, x3 = 2 * x + s * z), "x1 + g + x3")
for (s in c(0, 1e-8)) show(sprintf("x1 = 1e8 + x, x3 = 2 x1 + %g z", s), data.frame(y, g, x1 = 1e8 + x, x3 = 2 * (1e8 + x) + s * z), "x1 + g + x3")
show("x1 = 1e8 + x, no g", data.frame(y, g, x1 = 1e8 + x), "x1")
