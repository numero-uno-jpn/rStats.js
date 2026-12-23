# Block J8, htest5 H5-1, H5-2, H5-3: mcr for the same data in tenths and as whole numbers
options(digits = 15)
suppressMessages(library(mcr))
run <- function(x, y, m, sm = "radian") {
  f <- suppressMessages(mcreg(x, y, method.reg = m, method.ci = "analytical", slope.measure = sm))
  p <- getCoefficients(f)
  cat(m, sm, "slope", p["Slope", ], "\n   intercept", p["Intercept", ], "\n")
  if (m == "PaBa") { u <- calcCUSUM(f); cat("   cusum", u$nPos, u$nNeg, u$max.cusum, "\n") }
}
both <- function(x, y, m, ...) { cat("tenths: "); run(x / 10, y / 10, m, ...); cat("whole:  "); run(x, y, m, ...) }
cat("## H5-1\n"); both(c(88,67,38,37,66,28,85,73), c(92,68,36,37,58,27,80,72), "PaBa")
cat("## H5-1, fixture mcreg #55\n")
both(c(23,81,66,261,48,18,103,41,41,138,126,287,76,52,21,103,139,65,51,90), c(22,73,66,275,44,16,112,42,43,148,118,352,81,53,28,86,168,67,56,93), "PaBa")
cat("## H5-2\n")
x <- c(47,29,40,63,29,54,73,40); y <- c(43,29,34,65,31,53,71,36)
for (sm in c("radian", "tangent")) both(x, y, "TS", sm)
x <- c(56,32,50,24,56,55,54,34); y <- c(53,30,46,27,58,57,55,40)
for (sm in c("radian", "tangent")) both(x, y, "PBequi", sm)
cat("## H5-3\n"); both(c(49,31,46,30,88,62,52,55), c(44,34,43,38,91,65,52,60), "PaBa")
cat("## H5-12\n"); both(c(21,26,26,28,24), c(23,27,22,26,24), "PaBa")
