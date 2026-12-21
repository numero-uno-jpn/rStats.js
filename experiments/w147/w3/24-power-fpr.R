# W3 batch 2, UNRESOLVED-Croc-2: power.roc.test of binormal parameters (the list form) with some of FPR11, FPR12,
# FPR21, FPR22 missing: which complete specification gives R's power (designed: three parameter sets of the fuzz
# cases, every pattern of missing values, each missing value replaced by 0, 1, the other curve's value at the same
# place or the same curve's other value; also the full AUCs). Public calls only.
suppressPackageStartupMessages(library(pROC))
g <- function(x) sprintf("%.12g", x)
LIST_KEYS <- c("A1", "B1", "A2", "B2", "rn", "ra", "delta")
pw <- function(base, fpr) {
  pl <- c(base[LIST_KEYS], fpr)
  rest <- base[setdiff(names(base), LIST_KEYS)]
  tryCatch(do.call(function(...) power.roc.test(pl, ...), rest)$power, error = function(e) conditionMessage(e))
}
sets <- list(
  list(ncases = 30, ncontrols = 30, A1 = 1.5, B1 = 0.5, A2 = 0, B2 = 0.5, rn = 0.3, ra = 0, delta = 1.5, sig.level = 0.05),
  list(ncases = 30, ncontrols = 60, A1 = 0.5, B1 = 1.5, A2 = 0, B2 = 0.7, rn = 0.3, ra = 0.4, delta = 1.5, sig.level = 0.1),
  list(ncases = 30, ncontrols = 30, A1 = 1, B1 = 0.8, A2 = 0.5, B2 = 1.2, rn = 0.3, ra = -0.2, delta = 0.3, sig.level = 0.1))
full <- c(FPR11 = 0.1, FPR12 = 0.3, FPR21 = 0.05, FPR22 = 0.25)
other <- c(FPR11 = "FPR21", FPR12 = "FPR22", FPR21 = "FPR11", FPR22 = "FPR12")
same <- c(FPR11 = "FPR12", FPR12 = "FPR11", FPR21 = "FPR22", FPR22 = "FPR21")
for (si in seq_along(sets)) {
  base <- sets[[si]]
  cat("== set", si, ": full AUCs", g(pw(base, list())), " all four", g(pw(base, as.list(full))), "\n")
  for (mask in 1:14) {
    miss <- names(full)[bitwAnd(mask, c(1, 2, 4, 8)) > 0]
    given <- full[setdiff(names(full), miss)]
    target <- pw(base, as.list(given))
    if (is.character(target)) { cat("missing", paste(miss, collapse = ","), ": error", target, "\n"); next }
    # candidates: each missing value 0, 1, the other curve's (given) value, the same curve's other (given) value
    cand <- lapply(miss, function(m) c(zero = 0, one = 1, other = unname(if (other[[m]] %in% names(given)) given[[other[[m]]]] else NA), same = unname(if (same[[m]] %in% names(given)) given[[same[[m]]]] else NA)))
    grid <- expand.grid(lapply(cand, names), stringsAsFactors = FALSE)
    hits <- character(0)
    for (r in seq_len(nrow(grid))) {
      vals <- mapply(function(cs, nm) cs[[nm]], cand, unlist(grid[r, ]))
      if (any(is.na(vals))) next
      sp <- c(as.list(given), setNames(as.list(vals), miss))
      v <- pw(base, sp)
      if (is.numeric(v) && abs(v - target) < 1e-9) hits <- c(hits, paste(miss, unlist(grid[r, ]), sep = "=", collapse = ","))
    }
    fa <- pw(base, list())
    if (is.numeric(fa) && abs(fa - target) < 1e-9) hits <- c(hits, "full AUCs")
    cat("missing", paste(miss, collapse = ","), ": power", g(target), " matches:", if (length(hits)) paste(hits, collapse = " | ") else "none", "\n")
  }
}
