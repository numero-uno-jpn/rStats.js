# 1.35.0 diagnosis, agreement and power, part 2 (experiments/feat135-diag2-log.md): mcr's LinReg, WLinReg, PaBaLarge,
# PBequi and TS with analytical intervals on small data; the slots of the results and mc.PBequi's extended output.
suppressPackageStartupMessages(library(mcr))
p <- function(...) cat(..., "\n")
f <- function(v) paste(sprintf("%.17g", v), collapse = " ")
x1 <- c(1.2, 2.3, 3.1, 4.8, 5.0, 6.7, 7.1, 8.4, 9.9, 10.5)
y1 <- c(1.0, 2.6, 3.0, 5.1, 4.7, 7.2, 6.9, 8.9, 10.1, 11.3)
x2 <- c(x1, 12.2)
y2 <- c(y1, 12.0)
for (d in list(list("d10", x1, y1), list("d11", x2, y2))) {
  for (m in c("LinReg", "WLinReg", "PaBaLarge", "PBequi", "TS")) {
    r <- mcreg(d[[2]], d[[3]], method.reg = m, method.ci = "analytical")
    p("==", d[[1]], m)
    p("para", f(r@para))
    p("xmean", f(r@xmean))
    p("weight", f(r@weight))
  }
  for (m in c("PBequi", "TS")) for (ml in c(TRUE, FALSE)) for (sm in c("radian", "tangent")) {
    e <- mc.PBequi(d[[2]], d[[3]], method.reg = m, extended.output = TRUE, methodlarge = ml, slope.measure = sm)
    p("== ext", d[[1]], m, ml, sm, paste(names(e), collapse = ","))
    for (nm in names(e)) p(nm, f(unlist(e[[nm]])))
  }
}
