# Kinds found by the run of 2027-01-01, continued
# classIntervals, style box: a fence on the smallest or the largest value
for (v in list(c(0, 4, 5, 6, 8), c(2, 4, 5, 6, 10), c(2, 4, 5, 6, 8), c(1, 4, 5, 6, 9), c(3, 4, 5, 6, 7)))
  cat("box", v, ":", classInt::classIntervals(v, style = "box", iqr_mult = 1)$brks, "\n")
# meta: the test between subgroups where one subgroup has the standard error 0 (equal effects, Hartung-Knapp)
n1 <- c(44, 109, 135, 94, 47, 94, 16, 109); n2 <- c(40, 128, 37, 98, 105, 19, 80, 148); m1 <- c(20, 5, 5, 5, 4, 5, 5, 5); one <- rep(1, 8); half <- rep(c("a", "b"), 4)
for (ci in c("HK", "classic")) { f <- meta::metacont(n1, m1, one, n2, rep(5, 8), one, sm = "MD", method.random.ci = ci, subgroup = half)
  cat("meta", ci, "TE", f$TE.random.w, "se", f$seTE.random.w, "Q", f$Q.b.random, "p", f$pval.Q.b.random, "\n") }
m3 <- c(9, 5, 8, 5, 10, 5, 9, 5); f <- meta::metacont(n1, m3, one, n2, rep(5, 8), one, sm = "MD", method.random.ci = "HK", subgroup = half)
cat("meta clear difference: TE", f$TE.random.w, "se", f$seTE.random.w, "Q", f$Q.b.random, "p", f$pval.Q.b.random, "\n")
# joint_tests: the covariate with a far value, as given and standardised
x <- c(110000000, 109000000, 129000000, 115000000, 136000000, 99000000, 131000000, 141000000, 95000000, 132000000, 101000000, 126000000, 118000000, 126000000, 133000000, 132000000, 118000000, 105000000, 121000000, 118000000, 10116000000, 141000000, 115000000, 117000000)
g <- rep(c("mid", "high", "control", "low"), c(8, 5, 5, 6)); h <- rep(c("drug", "placebo"), 12 * c(1, 1))
y <- c(325, 325, 234, 282, 25900, 445, 294, 275, 333, 326, 305, 304, 347, 261, 236, 193, 308, 226, 212, 182, 315, 159, 242, 300)
for (z in list(x, as.vector(scale(x)))) { fit <- lm(y ~ g * h + z); print(as.data.frame(emmeans::joint_tests(fit))) }
