# 1.44.3 review of the tests, third part (V1-V6 of experiments/review1443-tests3.md): R's values and errors for the fixes.
suppressMessages({library(survival); library(PMCMRplus); library(outliers); library(irr); library(dunn.test)})
options(digits = 15)
w <- function(expr) tryCatch(suppressWarnings(expr), error = function(e) paste("ERROR:", conditionMessage(e)))
s <- function(f) if (is.character(f)) f else paste(format(c(coef(f), logLik(f)), digits = 15), collapse = " ")
y <- c(1.2,3.4,2.2,2.1,4.5,3.3,1.9,3.1,4.8,2.5,2.6,3.9)
g <- factor(c(1,1,1,1,2,2,2,2,3,3,3,3))
b <- factor(c(1,2,1,2,1,2,1,2,1,2,1,2))
ev <- c(TRUE,TRUE,FALSE,TRUE,TRUE,TRUE,FALSE,TRUE,TRUE,TRUE,TRUE,FALSE)
wt <- c(1,2,1,1,2,1,1,1,2,1,1,1)
# V1: a missing group
gN <- g; gN[1] <- NA
cat("V1 NA group:", s(w(free1way(y ~ gN))), "\n")
gL <- factor(c("a","a","a","a","b","b","b","b","c","c","c",NA))
cat("V1 NA last letter group:", s(w(free1way(y ~ gL))), "\n")
# V2: missing blocks (rows 2, 5, 10; the second coefficient is the separated case) and two missing (rows 2, 7)
bN <- b; bN[c(2,5,10)] <- NA
cat("V2 3 NA blocks:", s(w(free1way(y ~ g | bN))), "\n")
bN2 <- b; bN2[c(2,7)] <- NA
cat("V2 2 NA blocks:", s(w(free1way(y ~ g | bN2))), "\n")
# V3: a missing event
evN <- ev; evN[5] <- NA
cat("V3 NA event@5:", s(w(free1way(Surv(y, evN) ~ g))), "\n")
# V4: a missing weight, with and without nbins
wN <- wt; wN[5] <- NA
cat("V4 NA weight:", s(w(free1way(y ~ g, weights = wN))), "\n")
cat("V4 NA weight@9 nbins 2:", s(w({wN9 <- wt; wN9[9] <- NA; free1way(y ~ g, weights = wN9, nbins = 2)})), "\n")
# V5: nbins with a missing group, a missing block
gq <- g; gq[9] <- NA
cat("V5 nbins NA group:", s(w(free1way(y ~ gq, nbins = 2))), "\n")
bq <- b; bq[9] <- NA
cat("V5 nbins NA block:", s(w(free1way(y ~ g | bq, nbins = 2))), "\n")
cat("V5 nbins 3 NA group@1,9:", s(w({gq2 <- g; gq2[c(1, 9)] <- NA; free1way(y ~ gq2, nbins = 3)})), "\n")
# V6: NA in the options
cat("V6 p.adjust n NA:", w(p.adjust(c(0.01,0.02,0.03), n = NA)), "\n")
cat("V6 p.adjust method NA:", w(p.adjust(c(0.01,0.02,0.03), method = NA)), "\n")
cat("V6 free1way mu NA:", s(w(free1way(y ~ g, mu = NA))), "\n")
cat("V6 free1way mu c(NA, 0):", s(w(free1way(y ~ g, mu = c(NA, 0)))), "\n")
cat("V6 free1way B NA:", w(free1way(y ~ g, B = NA)$perm$p.value), "\n")
cat("V6 free1way link NA:", s(w(free1way(y ~ g, link = NA))), "\n")
y8 <- y[1:8]; g8 <- droplevels(g[1:8])
cat("V6 free1way exact NA:", s(w(free1way(y8 ~ g8, exact = NA))), "\n")
cat("V6 free1way exact FALSE:", s(w(free1way(y8 ~ g8, exact = FALSE))), "\n")
cat("V6 free1way MPL_Jeffreys NA:", s(w(free1way(y ~ g, MPL_Jeffreys = NA))), "\n")
x <- c(106,114,116,127,145,110,125,143,148,151,136,139,149,160,174)
gw <- factor(rep(c("0","1","2"), each = 5))
pv <- function(r) if (is.character(r)) r else paste(format(as.vector(r$p.value), digits = 15), collapse = " ")
set.seed(1)
cat("V6 shirleyWilliams nperm NA:", pv(w(shirleyWilliamsTest(x, gw, method = "boot", nperm = NA))), "\n")
cat("V6 pairwise.t.test pool.sd NA:", pv(w(pairwise.t.test(x, gw, pool.sd = NA))), "\n")
cat("V6 pairwise.t.test paired NA:", pv(w(pairwise.t.test(x, gw, paired = NA))), "\n")
cat("V6 pairwise.t.test p.adjust.method NA:", pv(w(pairwise.t.test(x, gw, p.adjust.method = NA))), "\n")
cat("V6 pairwise.wilcox.test p.adjust.method NA:", pv(w(pairwise.wilcox.test(x, gw, p.adjust.method = NA))), "\n")
cat("V6 pairwise.wilcox.test paired NA:", pv(w(pairwise.wilcox.test(x, gw, paired = NA))), "\n")
cat("V6 pairwise.prop.test p.adjust.method NA:", pv(w(pairwise.prop.test(c(10,20,30), c(40,40,40), p.adjust.method = NA))), "\n")
cat("V6 pairwise.prop.test correct NA:", pv(w(pairwise.prop.test(c(10,20,30), c(40,40,40), correct = NA))), "\n")
cat("V6 kwAllPairsDunnTest p.adjust.method NA:", pv(w(kwAllPairsDunnTest(x, gw, p.adjust.method = NA))), "\n")
cat("V6 kwManyOneDunnTest p.adjust.method NA:", pv(w(kwManyOneDunnTest(x, gw, p.adjust.method = NA))), "\n")
cat("V6 manyOneUTest p.adjust.method NA:", pv(w(manyOneUTest(x, gw, p.adjust.method = NA))), "\n")
cat("V6 kwAllPairsConoverTest p.adjust.method NA:", pv(w(kwAllPairsConoverTest(x, gw, p.adjust.method = NA))), "\n")
cat("V6 tamhaneT2Test welch NA:", pv(w(tamhaneT2Test(x, gw, welch = NA))), "\n")
cat("V6 dunn.test method NA:", w(paste(dunn.test(x, gw, method = NA, kw = FALSE, table = FALSE)$P.adjusted, collapse = " ")), "\n")
cat("V6 dunn.test altp NA:", w(paste(dunn.test(x, gw, altp = NA, kw = FALSE, table = FALSE)$P, collapse = " ")), "\n")
R <- cbind(c(1,2,3,4), c(2,1,3,4), c(3,3,1,2))
cat("V6 kendall correct NA:", w(kendall(R, correct = NA)$value), "\n")
xo <- c(1,2,3,4,10)
cat("V6 grubbs two.sided NA:", w(grubbs.test(xo, two.sided = NA)$p.value), "\n")
cat("V6 grubbs opposite NA:", w(grubbs.test(xo, opposite = NA)$p.value), "\n")
cat("V6 grubbs type NA:", w(grubbs.test(xo, type = NA)$p.value), "\n")
