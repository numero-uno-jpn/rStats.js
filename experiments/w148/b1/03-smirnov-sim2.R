# 03: the tolerance of the simulated tail and the structure of qsmirnov(simulate = TRUE)
p <- function(...) cat(..., "\n")
sz <- c(5, 7); mn <- 35
set.seed(1); st <- rsmirnov(200, sizes = sz)
k <- round(st * mn); p("max |st*mn - k|", sprintf("%.3g", max(abs(st * mn - k))))
p("count of st at 7/35", sum(k == 7), " at 14/35", sum(k == 14))
for (kk in c(7, 14)) for (d in c(-1e-6, -1e-7, -5e-8, -1e-8, -1e-10, 0, 1e-10, 1e-8, 5e-8, 1e-7, 1e-6)) {
  set.seed(1); a <- psmirnov((kk + d) / mn, sizes = sz, simulate = TRUE, B = 200)
  set.seed(1); b <- psmirnov((kk + d) / mn, sizes = sz, simulate = TRUE, B = 200, lower.tail = FALSE)
  p("k", kk, "delta*", d, "lower", a, "upper", b, " counts: <", sum(k < kk), " <=", sum(k <= kk))
}
# structure of qsmirnov(simulate = TRUE)
vals <- sort(unique(c(0, abs(outer(0:5 / 5, 0:7 / 7, "-")))))
pp <- c(0.05, 0.3, 0.5, 0.8, 0.95)
for (s in c(11, 12)) {
  set.seed(s); a <- qsmirnov(pp, sizes = sz, simulate = TRUE, B = 20)
  set.seed(s); prb <- psmirnov(vals, sizes = sz, simulate = TRUE, B = 20)
  b <- sapply(pp, function(u) min(vals[prb >= u]))
  p("q sim", sprintf("%.10g", a), "| manual", sprintf("%.10g", b))
}
set.seed(13); a <- qsmirnov(pp, sizes = sz, alternative = "greater", simulate = TRUE, B = 20)
vals1 <- sort(unique(c(0, outer(0:5 / 5, 0:7 / 7, "-"))))
set.seed(13); prb <- psmirnov(vals1, sizes = sz, alternative = "greater", simulate = TRUE, B = 20)
p("q sim greater", sprintf("%.10g", a), "| manual (values > 0)", sprintf("%.10g", sapply(pp, function(u) min(vals1[vals1 > 0 & prb >= u]))), "| incl neg", sprintf("%.10g", sapply(pp, function(u) min(vals1[prb >= u]))))
p("next runif after qsim")
set.seed(14); invisible(qsmirnov(0.5, sizes = sz, simulate = TRUE, B = 20)); u1 <- runif(1)
set.seed(14); invisible(rsmirnov(20, sizes = sz)); u2 <- runif(1); p(u1, u2)
