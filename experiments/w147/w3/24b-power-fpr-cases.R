# W3 batch 2, UNRESOLVED-Croc-2: the fuzz cases of power.roc.test (list form) with some of FPR11, FPR12, FPR21, FPR22
# missing: R's result against complete specifications (each missing value 0, 1, the other curve's value at the same
# place, the same curve's other value), the full AUCs, and each curve's partial AUC dropped where its pair is
# incomplete. Public calls only.
suppressPackageStartupMessages(library(pROC))
CASES <- list(
  "444" = list("ncases" = 0.5, "kappa" = 2, "alternative" = "one.sided", "A1" = 0, "B1" = 1.5, "A2" = 1.5, "B2" = -0.3, "rn" = -0.2, "ra" = -0.2, "delta" = 0.5, "FPR12" = 0.2, "FPR21" = 0, "sig.level" = 0.1),
  "451" = list("ncases" = 0.5, "A1" = 1.5, "B1" = 0.5, "A2" = 0, "B2" = 0.5, "rn" = 0.3, "ra" = 0, "delta" = 1.5, "FPR12" = 0, "FPR21" = 0, "FPR22" = 0.2),
  "499" = list("ncontrols" = 40, "kappa" = 2, "A1" = 1.5, "B1" = -0.3, "A2" = -0.3, "B2" = -0.3, "rn" = 0, "ra" = 0, "delta" = 0, "FPR11" = 0, "FPR12" = 0, "FPR21" = 0, "sig.level" = 0.1),
  "521" = list("ncontrols" = 0.5, "kappa" = 2, "A1" = 0.5, "B1" = 1.5, "A2" = 0, "B2" = -0.3, "rn" = 0.3, "ra" = 0.4, "delta" = 1.5, "FPR11" = 0, "FPR21" = 0, "FPR22" = 0.2, "sig.level" = 0.1),
  "529" = list("power" = 0.8, "kappa" = 2, "alternative" = "one.sided", "A1" = 0.5, "B1" = 1.5, "A2" = -0.3, "B2" = 0.5, "rn" = 0, "ra" = 0.4, "delta" = -0.3, "FPR12" = 0, "FPR21" = 0, "FPR22" = 0.2),
  "567" = list("ncases" = 0.5, "kappa" = 0.5, "alternative" = "two.sided", "A1" = -0.3, "B1" = 0.5, "A2" = 0, "B2" = 0.5, "rn" = 0, "ra" = 0, "delta" = 1.5, "FPR21" = 0.2, "sig.level" = 0.1),
  "578" = list("ncontrols" = 40, "ncases" = 30, "power" = 0.8, "kappa" = 2, "A1" = 0, "B1" = 0, "A2" = 0, "B2" = -0.3, "rn" = 0.3, "ra" = 0, "delta" = 1.5, "FPR11" = 0, "FPR21" = 0.2, "FPR22" = 0.2, "sig.level" = NULL),
  "579" = list("ncontrols" = 40, "ncases" = 0.5, "kappa" = 0.5, "alternative" = "one.sided", "A1" = 0.5, "B1" = 1.5, "A2" = 0.5, "B2" = 0, "rn" = -0.2, "ra" = 0, "delta" = 0, "FPR21" = 0, "sig.level" = 0.1),
  "622" = list("ncases" = 0.5, "kappa" = 2, "alternative" = "two.sided", "A1" = 0, "B1" = 1.5, "A2" = -0.3, "B2" = 0, "rn" = -0.2, "ra" = 0, "delta" = 0.5, "FPR11" = 0, "FPR12" = 0.2, "FPR21" = 0, "sig.level" = 0.1),
  "630" = list("ncases" = 0.5, "alternative" = "two.sided", "A1" = 0.5, "B1" = -0.3, "A2" = 0.5, "B2" = -0.3, "rn" = 0.3, "ra" = 0, "delta" = -0.3, "FPR11" = 0.2, "FPR12" = 0, "FPR22" = 0.2, "sig.level" = 0.1),
  "638" = list("ncontrols" = 0.5, "ncases" = 0.5, "alternative" = "two.sided", "A1" = 0, "B1" = 0, "A2" = 0, "B2" = 1.5, "rn" = 0.3, "ra" = -0.2, "delta" = -0.3, "FPR11" = 0.2, "FPR21" = 0.2, "FPR22" = 0.2, "sig.level" = 0.1),
  "650" = list("ncontrols" = 40, "ncases" = 0.5, "power" = 0.8, "A1" = 0, "B1" = 0, "A2" = 0, "B2" = 1.5, "rn" = 0, "ra" = 0.4, "delta" = 1.5, "FPR12" = 0, "FPR21" = 0.2, "FPR22" = 0.2, "sig.level" = NULL),
  "703" = list("ncontrols" = 0.5, "alternative" = "two.sided", "A1" = 0.5, "B1" = 0.5, "A2" = 1.5, "B2" = -0.3, "rn" = 0, "ra" = 0.4, "delta" = 1.5, "FPR12" = 0.2, "FPR22" = 0.2),
  "707" = list("ncontrols" = 0.5, "ncases" = 30, "power" = 0.8, "alternative" = "one.sided", "A1" = -0.3, "B1" = 0, "A2" = 0.5, "B2" = 0.5, "rn" = 0, "ra" = 0.4, "delta" = 0.5, "FPR11" = 0.2, "FPR21" = 0.2, "sig.level" = NULL),
  "781" = list("ncontrols" = 40, "ncases" = 0.5, "kappa" = 2, "A1" = 0.5, "B1" = 0, "A2" = -0.3, "B2" = 0.5, "rn" = -0.2, "ra" = -0.2, "delta" = 0, "FPR12" = 0.2, "FPR21" = 0.2, "FPR22" = 0.2)
)
LIST_KEYS <- c("A1", "B1", "A2", "B2", "rn", "ra", "delta")
FPRS <- c("FPR11", "FPR12", "FPR21", "FPR22")
OUT <- c("power", "ncases", "ncontrols", "sig.level")
res <- function(base, fpr) {
  pl <- c(base[LIST_KEYS], fpr)
  rest <- base[setdiff(names(base), c(LIST_KEYS, FPRS))]
  r <- tryCatch(suppressWarnings(do.call(function(...) power.roc.test(pl, ...), rest)), error = function(e) NULL)
  if (is.null(r)) return(NULL)
  unlist(r[OUT])
}
same_res <- function(a, b) !is.null(a) && !is.null(b) && length(a) == length(b) && isTRUE(all(ifelse(is.na(a) | is.na(b), is.na(a) & is.na(b), abs(a - b) <= 1e-9 * pmax(1, abs(b)))))
other <- c(FPR11 = "FPR21", FPR12 = "FPR22", FPR21 = "FPR11", FPR22 = "FPR12")
pair <- c(FPR11 = "FPR12", FPR12 = "FPR11", FPR21 = "FPR22", FPR22 = "FPR21")
for (nm in names(CASES)) {
  base <- CASES[[nm]]
  given <- unlist(base[intersect(FPRS, names(base))])
  miss <- setdiff(FPRS, names(given))
  target <- res(base, as.list(given))
  if (is.null(target)) { cat(nm, ": R errors\n"); next }
  cand <- lapply(miss, function(m) c(zero = 0, one = 1, other = unname(if (other[[m]] %in% names(given)) given[[other[[m]]]] else NA), same = unname(if (pair[[m]] %in% names(given)) given[[pair[[m]]]] else NA)))
  grid <- expand.grid(lapply(cand, names), stringsAsFactors = FALSE)
  hits <- character(0)
  for (r in seq_len(nrow(grid))) {
    vals <- mapply(function(cs, k) cs[[k]], cand, unlist(grid[r, ]))
    if (any(is.na(vals))) next
    if (same_res(res(base, c(as.list(given), setNames(as.list(vals), miss))), target)) hits <- c(hits, paste(miss, unlist(grid[r, ]), sep = "=", collapse = ","))
  }
  if (same_res(res(base, list()), target)) hits <- c(hits, "full AUCs")
  keep <- given[sapply(names(given), function(k) pair[[k]] %in% names(given))]
  if (same_res(res(base, as.list(keep)), target)) hits <- c(hits, "incomplete pairs dropped")
  cat(nm, ": given", paste(names(given), given, sep = "=", collapse = ","), " R", sprintf("%.10g", target), " matches:", if (length(hits)) paste(hits, collapse = " | ") else "none", "\n")
}
