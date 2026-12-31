# Games-Howell differences and simultaneous intervals from the formula, with t.test's standard errors and degrees of
# freedom and qtukey, and PMCMRplus's p-values (R 4.6.2)
options(digits = 17, width = 200)
library(PMCMRplus)
set.seed(272)
cases <- list(
  doc = data.frame(x = c(1.2, 2.3, 1.8, 2.9, 3.1, 3.6, 4.0, 4.4, 5.2), g = rep(c("a", "b", "c"), each = 3)),
  unequal = data.frame(x = c(12.1, 14.3, 11.8, 15.2, 13.3, 18.4, 25.1, 9.9, 30.2, 22.7, 16.5, 13.9, 14.1, 14.0, 21.3, 19.8, 28.4, 35.1, 24.4), g = rep(c("a", "b", "c", "d"), c(5, 6, 3, 5))),
  two = data.frame(x = c(3.1, 4.5, 2.2, 5.9, 6.1, 8.8, 7.0), g = rep(c("a", "b"), c(4, 3))))
cases$many <- data.frame(x = round(rnorm(60, rep(c(10, 11, 13, 10, 15, 12), each = 10), rep(c(1, 2, 4, 1, 3, 6), each = 10)), 2), g = rep(letters[1:6], each = 10))
row <- function(name, v) cat(name, paste(v, collapse = " "), "\n")
for (n in names(cases)) {
  d <- cases[[n]]; d$g <- factor(d$g); lv <- levels(d$g); k <- length(lv)
  row("CASE", n); row("x", format(d$x)); row("g", as.character(d$g))
  P <- suppressWarnings(gamesHowellTest(x ~ g, data = d))$p.value
  row("pmcmr", P[lower.tri(P, diag = TRUE)])
  for (cl in c(0.95, 0.99, 0.5)) {
    o <- NULL
    for (b in 1:(k - 1)) for (a in (b + 1):k) {
      u <- d$x[d$g == lv[a]]; v <- d$x[d$g == lv[b]]
      tt <- t.test(u, v); df <- unname(tt$parameter); se <- unname(tt$stderr); dif <- mean(u) - mean(v)
      m <- qtukey(cl, k, df) * se / sqrt(2)
      o <- rbind(o, c(dif, dif - m, dif + m, df))
    }
    row("LEVEL", cl); row("diff", o[, 1]); row("lwr", o[, 2]); row("upr", o[, 3]); row("df", o[, 4])
  }
}
