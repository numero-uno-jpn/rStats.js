R.version.string
x <- matrix(c(82, 177, 83, 260), 2)
fisher.test(x)$p.value

y <- array(c(15, 20, 41, 26,  10, 9, 26, 13), c(2, 2, 2))
mantelhaen.test(y, exact = TRUE)$p.value

binom.test(1174, 3446, p = 0.325)$p.value

poisson.test(96, r = 117.3427)$p.value

# The same sums from the densities, with a tolerance of 1e-10
p2 <- function(d, i) sum(d[d <= d[i] * (1 + 1e-10)])
p2(dhyper(0:165, 259, 343, 165), 82 + 1)
d1 <- dhyper(0:35, 56, 46, 35)
d2 <- dhyper(0:19, 36, 22, 19)
p2(as.vector(tapply(outer(d1, d2), outer(0:35, 0:19, "+"), sum)), 25 + 1)
p2(dbinom(0:3446, 3446, 0.325), 1174 + 1)
p2(dpois(0:1000, 117.3427), 96 + 1)

# The relative difference between the observed outcome and the one that is added
dhyper(60, 259, 343, 165) / dhyper(82, 259, 343, 165) - 1
dbinom(1066, 3446, 0.325) / dbinom(1174, 3446, 0.325) - 1
dpois(139, 117.3427) / dpois(96, 117.3427) - 1
# (in place of the test by formals(): the argument is given, and R without it says so)
tryCatch(binom.test(1174, 3446, p = 0.325, two.sided.method = "central")$p.value, error = function(e) conditionMessage(e))
tryCatch(fisher.test(x, two.sided.method = "central")$p.value, error = function(e) conditionMessage(e))
