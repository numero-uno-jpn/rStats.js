# check134-C2-misc3.R: follow-up of check134-C2-misc2.R: the count in uniroot's "_NOT_ converged" warning when the
# interval was extended first (extendInt "upX" and "yes", Brent's iterations limited by a tiny tol).
# Output: JSON on stdout. Run on x86_64 R (rstats-oracle-amd64:4.6.2).
library(jsonlite)
grab <- function(expr) {
  w <- character(0)
  r <- tryCatch(withCallingHandlers({ v <- expr; list(ok = TRUE, value = v) },
                                    warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") }),
                error = function(e) list(error = conditionMessage(e)))
  r$warnings <- I(w)
  r
}
ur <- function(...) { u <- uniroot(...); list(root = u$root, iter = u$iter, init.it = u$init.it, estim.prec = u$estim.prec) }
res <- list(R = R.version.string)
cub <- function(x) x^3 - 1000
for (m in c(9, 10, 11, 12)) res[[paste0("up_tiny_", m)]] <- grab(ur(cub, c(0, 2), extendInt = "upX", maxiter = m, tol = 1e-300))
lin <- function(x) x^3 - 10
for (m in c(4, 5, 6)) res[[paste0("yes_tiny_", m)]] <- grab(ur(lin, c(0, 2), extendInt = "yes", maxiter = m, tol = 1e-300))
cat(toJSON(res, auto_unbox = TRUE, digits = NA, null = "null", force = TRUE))
