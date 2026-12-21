# oracle-platform: amd64
# The R results of the analysis guide's eleventh chapter, "Splines, ANOVA tables, free1way and resistant methods"
# (docs/guide/11-splines-anova-free1way.md and its Japanese version, 1.33.0), for test/fixtures/guide11.json: every
# number the chapter shows, which test/guide11.test.ts compares with rStats.js (the data are R's women, npk, cars and
# the deaths table of medpolish's help, and the examples of free1way's help).
library(jsonlite); suppressPackageStartupMessages(library(splines))
out <- list(R = R.version.string, arch = R.version$arch)
m <- function(x) unname(as.vector(x))
# 1. splines
out$women <- list(height = women$height, weight = women$weight)
fit <- lm(weight ~ ns(height, df = 3), data = women)
out$nsfit <- list(coef = m(coef(fit)), sigma = summary(fit)$sigma, pred = m(predict(fit, data.frame(height = c(60.5, 75)))))
isp <- interpSpline(women$height, women$weight)
out$isp <- m(predict(isp, c(60.5, 66.25))$y)
bsp <- backSpline(isp)
out$bsp <- m(predict(bsp, c(120, 150))$y)
out$nsknots <- m(attr(ns(women$height, df = 3), "knots"))
# 2. ANOVA tables
out$npk <- list(block = as.character(npk$block), N = as.character(npk$N), P = as.character(npk$P), K = as.character(npk$K), yield = npk$yield)
fa <- aov(yield ~ block + N * P * K, npk)
mt <- model.tables(fa, "means", se = TRUE)
out$means <- list(N = m(mt$tables$N), NP = m(mt$tables$`N:P`), seN = m(mt$se$N), seNP = m(mt$se$`N:P`))
out$secN <- se.contrast(fa, list(npk$N == "0", npk$N == "1"))
fe <- aov(yield ~ N * P * K + Error(block), npk)
me <- model.tables(fe, "effects", se = TRUE)
out$strata <- list(effN = m(me$tables$N), seN = m(me$se$N), seNPK = m(me$se$`N:P:K`))
out$replications <- m(replications(~ . - yield, npk))
# 3. free1way
set.seed(29)
x <- rfree1way(n = 15, delta = log(3), alloc_ratio = 2)
out$rf <- list(y = x$y, groups = as.character(x$groups))
fw <- free1way(y ~ groups, data = x)
out$fw <- list(coef = m(coef(fw)), perm = summary(fw, test = "Permutation")$p.value,
  wilcox = wilcox.test(y ~ groups, data = x, exact = FALSE, correct = FALSE)$p.value, wald = m(confint(fw, test = "Wald")))
out$power <- power.free1way.test(n = 15, delta = log(3), alloc_ratio = 2, nsim = 3000, seed = 1)$power
out$powerN <- power.free1way.test(power = 0.8, delta = log(3), nsim = 300, seed = 4)$n
# 4. resistant methods
deaths <- rbind(c(14, 15, 14), c(7, 4, 7), c(8, 2, 10), c(15, 9, 10), c(0, 2, 0))
mp <- medpolish(deaths, trace.iter = FALSE)
out$medpolish <- list(overall = mp$overall, row = m(mp$row), col = m(mp$col))
out$cars <- list(speed = cars$speed, dist = cars$dist)
out$line <- m(coef(line(cars$speed, cars$dist)))
out$lm <- m(coef(lm(dist ~ speed, cars)))
# 5. ppr
i <- 1:80; xx <- cbind(sin(i), cos(1.7 * i)); yy <- (xx[, 1] + xx[, 2])^2 + 0.5 * sin(3 * (xx[, 1] - xx[, 2]))
pf <- ppr(xx, yy, nterms = 2, max.terms = 3)
out$ppr <- list(gof = pf$gof, gofn = m(pf$gofn), alpha = m(pf$alpha), yb = pf$yb, ys = pf$ys)
writeLines(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string"), "/out/guide11.json")
