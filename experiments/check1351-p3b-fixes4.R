# 1.35.1 P3b (continued, P4): R's values for the regression tests of BUG-reg-2 (loglm with a table and a structural
# zero in start: R deducts a degree of freedom) and BUG-reg-3 (loglm with a data frame with a missing frequency: R
# leaves the row out); and loglin's Pearson statistic and parameters with a structural zero (for the known
# differences). Public calls only.
suppressPackageStartupMessages({ library(MASS); library(jsonlite) })
num <- function(v) ifelse(is.na(v) & !is.nan(v), "NA", ifelse(is.nan(v), "NaN", ifelse(is.infinite(v), ifelse(v > 0, "Inf", "-Inf"), sprintf("%.17g", v))))
base <- array(c(5, 3, 8, 2, 6, 4, 7, 9), c(2, 2, 2), dimnames = list(A = c("a1", "a2"), B = c("b1", "b2"), C = c("c1", "c2")))
st <- array(1, c(2, 2, 2)); st[3] <- 0
fs <- loglm(~ A*B + C, data = base, start = st, fitted = TRUE)
d <- as.data.frame(as.table(base), stringsAsFactors = FALSE); d$Freq[3] <- NA
fd <- loglm(Freq ~ A*B + C, data = d, fitted = TRUE)
ls <- loglin(base, list(c(1, 2), 3), start = st, fit = TRUE, param = TRUE, print = FALSE)
out <- list(counts = num(as.vector(base)), start = num(as.vector(st)),
  startZero = list(df = fs$df, lrt = num(fs$lrt), pearson = num(fs$pearson), fit = num(as.vector(fitted(fs)))),
  frameNa = list(df = fd$df, lrt = num(fd$lrt), pearson = num(fd$pearson), fit = num(as.vector(fitted(fd)))),
  loglinStartZero = list(df = ls$df, lrt = num(ls$lrt), pearson = num(ls$pearson), param = num(unlist(lapply(ls$param, as.vector), use.names = FALSE))))
cat(toJSON(out, auto_unbox = TRUE, digits = NA))
