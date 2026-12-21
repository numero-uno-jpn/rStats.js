# check134-final-clm.R (1.34.0 final, experiments/check134-final-log.md): what ordinal's clm gives when its Newton
# iterations stop at the iteration limit before convergence (X3b: rStats.js's code -1 had no warning). Ordinary data
# (no separation) fitted with clm.control(maxIter = 1, 2, 3, 5) and the default: the convergence code, its message,
# the warnings, the coefficients, the number of iterations and the largest absolute gradient.
# Output: JSON on stdout. Run on x86_64 R (rstats-oracle-amd64:4.6.2).
suppressPackageStartupMessages({ library(jsonlite); library(ordinal) })
num <- function(x) I(vapply(as.numeric(x), function(v) if (is.na(v)) "NA" else sprintf("%.17g", v), ""))
grab <- function(expr) {
  w <- character(0)
  r <- tryCatch(withCallingHandlers({ v <- expr; list(value = v) },
                                    warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") }),
                error = function(e) list(error = conditionMessage(e)))
  r$warnings <- I(w)
  r
}
d <- data.frame(y = factor(c("a", "b", "a", "c", "b", "c", "a", "b", "c", "b", "c", "a")),
                x = c(1.2, 2.5, 0.7, 2.9, 1.4, 2.1, 1.8, 2.2, 3.3, 1.1, 2.6, 0.9))
fitv <- function(ctl) {
  f <- if (is.null(ctl)) clm(y ~ x, data = d) else clm(y ~ x, data = d, control = ctl)
  list(code = num(f$convergence$code), messages = f$convergence$messages, alg.message = f$convergence$alg.message,
       niter = num(f$niter), maxGradient = num(f$maxGradient), coef = num(coef(f)))
}
res <- list(R = R.version.string, default = grab(fitv(NULL)))
for (m in c(1, 2, 3, 5)) res[[paste0("maxIter", m)]] <- grab(fitv(clm.control(maxIter = m)))
cat(toJSON(res, auto_unbox = TRUE, digits = NA, null = "null", force = TRUE))
