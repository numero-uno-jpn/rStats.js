# 1.35.1 P3b (loglin/loglm): the degrees of freedom and fit of MASS's loglm and stats' loglin with a structural zero in
# start, a sampling zero, a zero margin and a missing count, on a 2 x 2 x 2 table (designed inputs; public calls only).
suppressPackageStartupMessages(library(MASS))
base <- array(c(5, 3, 8, 2, 6, 4, 7, 9), c(2, 2, 2), dimnames = list(A = c("a1", "a2"), B = c("b1", "b2"), C = c("c1", "c2")))
st <- array(1, c(2, 2, 2)); st[3] <- 0
zero <- base; zero[3] <- 0
margin0 <- base; margin0[c(1, 3)] <- 0
na1 <- base; na1[3] <- NA
show <- function(label, t, start = NULL) {
  l <- tryCatch(if (is.null(start)) loglin(t, list(c(1, 2), 3), fit = TRUE, print = FALSE) else loglin(t, list(c(1, 2), 3), start = start, fit = TRUE, print = FALSE), error = function(e) conditionMessage(e))
  m <- tryCatch(if (is.null(start)) loglm(~ A*B + C, data = t, fitted = TRUE) else loglm(~ A*B + C, data = t, start = start, fitted = TRUE), error = function(e) conditionMessage(e))
  cat(label, "\n loglin: ", if (is.character(l)) l else paste("df", l$df, "lrt", format(l$lrt, digits = 10), "fit", paste(format(as.vector(l$fit), digits = 6), collapse = " ")), "\n")
  cat(" loglm:  ", if (is.character(m)) m else paste("df", m$df, "lrt", format(m$lrt, digits = 10), "fit", paste(format(as.vector(fitted(m)), digits = 6), collapse = " ")), "\n")
}
show("plain", base)
show("start zero", base, st)
show("sampling zero", zero)
show("zero margin (A=a1,B=b1 in both C)", margin0)
show("missing count", na1)
# residuals with a missing count
m <- loglm(~ A*B + C, data = na1, fitted = TRUE)
print(tryCatch(residuals(m, type = "response"), error = function(e) conditionMessage(e)))
# a data frame with a missing frequency
d <- as.data.frame(as.table(base)); d$Freq[3] <- NA
print(tryCatch({ f <- loglm(Freq ~ A*B + C, data = d, fitted = TRUE); c(df = f$df, lrt = f$lrt) }, error = function(e) conditionMessage(e)))
print(help("loglm", package = "MASS", help_type = "text"))
