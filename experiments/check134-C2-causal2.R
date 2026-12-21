# check134-C2-causal2.R: follow-up of check134-C2-causal.R: when Match (replace = FALSE) warns that one group is
# larger than the other: ATC with more treated, equal groups for each estimand, M = 2 with fewer controls than 2 per
# treated, and the order of that warning and the one of no valid matches (a caliper that drops everyone).
# Output: JSON on stdout. Run on x86_64 R (rstats-oracle-amd64:4.6.2).
library(jsonlite)
suppressPackageStartupMessages(library(Matching))
grab <- function(expr) {
  w <- character(0)
  r <- tryCatch(withCallingHandlers({ expr; list(ok = TRUE) },
                                    warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") }),
                error = function(e) list(error = conditionMessage(e)))
  r$warnings <- I(w)
  r
}
res <- list(R = R.version.string)
tr2 <- c(1, 1, 1, 0, 1, 1, 0, 1)
x2 <- c(0.1, 0.5, 0.9, 0.4, 1.2, 0.3, 0.8, 1.5)
tre <- c(1, 0, 1, 0, 1, 0)
xe <- c(0.1, 0.2, 0.5, 0.7, 0.9, 1.4)
set.seed(1)
for (est in c("ATT", "ATE", "ATC")) {
  res[[paste0("more_treated_", est)]] <- grab(Match(Tr = tr2, X = x2, estimand = est, ties = FALSE, replace = FALSE))
  res[[paste0("more_controls_", est)]] <- grab(Match(Tr = 1 - tr2, X = x2, estimand = est, ties = FALSE, replace = FALSE))
  res[[paste0("equal_", est)]] <- grab(Match(Tr = tre, X = xe, estimand = est, ties = FALSE, replace = FALSE))
  res[[paste0("more_treated_caliper_", est)]] <- grab(Match(Tr = tr2, X = x2, estimand = est, caliper = 1e-6, ties = FALSE, replace = FALSE))
  res[[paste0("more_controls_caliper_", est)]] <- grab(Match(Tr = 1 - tr2, X = x2, estimand = est, caliper = 1e-6, ties = FALSE, replace = FALSE))
}
res$m2_few_controls <- grab(Match(Tr = c(1, 1, 0, 0, 0, 1), X = c(0.1, 0.2, 0.3, 0.4, 0.5, 0.6), M = 2, ties = FALSE, replace = FALSE))
res$m2_equal <- grab(Match(Tr = tre, X = xe, M = 2, ties = FALSE, replace = FALSE))
res$logical_tr <- grab(Match(Tr = tr2 == 1, X = x2, ties = FALSE, replace = FALSE))
cat(toJSON(res, auto_unbox = TRUE, digits = NA, null = "null"))
