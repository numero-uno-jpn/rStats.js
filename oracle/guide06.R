# issue: 578
# oracle-platform: amd64
# The R results of the analysis guide's sixth chapter, "Post-hoc tests after rank tests, agreement and diagnostic
# accuracy" (docs/guide/06-posthoc-agreement-diagnosis.md and docs/ja/guide/06-posthoc-agreement-diagnosis.md,
# 1.28.0), for test/fixtures/guide06.json: every number the chapter shows, which test/guide06.test.ts compares with
# rStats.js (the data are R's InsectSprays, PlantGrowth and RoundingTimes (friedman.test's help), Sachs's dose
# example (williamsTest's help), irr's anxiety, pROC's aSAH and qcc's pistonrings).
library(jsonlite)
suppressPackageStartupMessages({ library(PMCMRplus); library(irr); library(DescTools); library(pROC); library(qcc); library(BlandAltmanLeh) })
out <- list(R = R.version.string, arch = R.version$arch, PMCMRplus = as.character(packageVersion("PMCMRplus")), pROC = as.character(packageVersion("pROC")))
m <- function(x) unname(unclass(x))
# 1. Kruskal-Wallis and the comparisons of all pairs
ins <- InsectSprays
out$ins <- list(count = ins$count, spray = as.character(ins$spray))
k <- kruskal.test(count ~ spray, data = ins)
out$kw <- list(stat = unname(k$statistic), p = k$p.value)
out$conover <- m(kwAllPairsConoverTest(count ~ spray, data = ins)$p.value)
out$conoverHolm <- m(kwAllPairsConoverTest(count ~ spray, data = ins, p.adjust.method = "holm")$p.value)
out$nemenyi <- m(kwAllPairsNemenyiTest(count ~ spray, data = ins)$p.value)
out$dunn <- m(kwAllPairsDunnTest(count ~ spray, data = ins, p.adjust.method = "holm")$p.value)
out$conoverMO <- m(kwManyOneConoverTest(count ~ spray, data = ins, p.adjust.method = "holm")$p.value)
# 2. Friedman and the comparisons in blocks
RoundingTimes <- matrix(c(5.40, 5.50, 5.55, 5.85, 5.70, 5.75, 5.20, 5.60, 5.50, 5.55, 5.50, 5.40, 5.90, 5.85, 5.70, 5.45, 5.55, 5.60, 5.40, 5.40, 5.35,
  5.45, 5.50, 5.35, 5.25, 5.15, 5.00, 5.85, 5.80, 5.70, 5.25, 5.20, 5.10, 5.65, 5.55, 5.45, 5.60, 5.35, 5.45, 5.05, 5.00, 4.95, 5.50, 5.50, 5.40,
  5.45, 5.55, 5.50, 5.55, 5.55, 5.35, 5.45, 5.50, 5.55, 5.50, 5.45, 5.25, 5.65, 5.60, 5.40, 5.70, 5.65, 5.55, 6.30, 6.30, 6.25),
  nrow = 22, byrow = TRUE, dimnames = list(1:22, c("1", "2", "3")))
out$rt <- unname(RoundingTimes)
fr <- friedman.test(RoundingTimes)
out$fr <- list(stat = unname(fr$statistic), p = fr$p.value)
out$frdConover <- m(frdAllPairsConoverTest(RoundingTimes, p.adjust.method = "holm")$p.value)
out$frdNemenyi <- m(frdAllPairsNemenyiTest(RoundingTimes)$p.value)
# 3. dose and response
x <- c(106, 114, 116, 127, 145, 110, 125, 143, 148, 151, 136, 139, 149, 160, 174); g <- factor(rep(c("0", "I", "II"), each = 5))
out$dose <- list(x = x)
w <- williamsTest(x, g); out$williams <- list(stat = as.vector(w$statistic), crit = as.vector(w$crit.value))
s <- shirleyWilliamsTest(x, g, alternative = "greater"); out$shirley <- list(stat = as.vector(s$statistic), crit = as.vector(s$crit.value))
# 4. Scheffe
pg <- PlantGrowth
out$pg <- list(weight = pg$weight, group = as.character(pg$group))
out$scheffe <- m(scheffeTest(weight ~ group, data = pg)$p.value)
sc <- ScheffeTest(pg$weight, pg$group, contrasts = matrix(c(1, -0.5, -0.5, 0, 1, -1), ncol = 2))[[1]]
out$scheffeCon <- list(v = unname(sc), names = rownames(sc))
# 5. agreement
data(anxiety)
out$anxiety <- unname(as.matrix(anxiety))
kd <- kendall(anxiety, TRUE); out$kendall <- c(kd$value, kd$statistic, kd$p.value)
a <- c(10.1, 12.3, 9.8, 15.2, 11.1, 13.4, 14.8, 9.9, 12.0, 16.3, 13.1, 10.8); b2 <- c(10.6, 12.0, 10.4, 15.9, 11.0, 14.1, 15.3, 10.3, 12.9, 16.8, 13.0, 11.6)
out$ba <- list(a = a, b = b2)
st <- bland.altman.stats(a, b2); out$baStats <- c(st$lines, st$CI.lines)
# 6. diagnostic accuracy
data(aSAH)
out$asah <- list(outcome = as.character(aSAH$outcome), s100b = aSAH$s100b, ndka = aSAH$ndka)
r1 <- roc(aSAH$outcome, aSAH$s100b, quiet = TRUE); r2 <- roc(aSAH$outcome, aSAH$ndka, quiet = TRUE)
out$roc <- list(auc = c(as.numeric(r1$auc), as.numeric(r2$auc)), ci1 = as.vector(ci.auc(r1)), dir = c(r1$direction, r2$direction))
t <- roc.test(r1, r2); out$rocTest <- c(unname(t$statistic), t$p.value)
p1 <- roc(aSAH$outcome, aSAH$s100b, quiet = TRUE, partial.auc = c(1, 0.9), partial.auc.correct = TRUE)
set.seed(1); cp <- ci.auc(p1, boot.n = 500); out$pauc <- c(as.numeric(p1$auc), as.vector(cp))
set.seed(2); ts <- roc.test(r1, r2, method = "specificity", specificity = 0.9, boot.n = 500); out$spTest <- c(unname(ts$statistic), ts$p.value)
# (Obuchowski's variance: pROC's var, Obuchowski and McClish's equation 4 without the A-B covariance term, as rStats.js
# from 1.44.7; 1.28.0 to 1.44.6 added the term and compared with cov(r1, r1) here: experiments/r005-obuchowski-paper.md)
out$var <- c(var(r1), var(r1, method = "obuchowski"), cov(r1, r2))
out$power <- c(power.roc.test(r1, r2, power = 0.8)$ncases, power.roc.test(auc = 0.75, power = 0.9)$ncases, power.roc.test(r1)$power)
# 7. control charts
data(pistonrings)
d <- qcc.groups(pistonrings$diameter, pistonrings$sample)
out$piston <- list(diameter = pistonrings$diameter, sample = pistonrings$sample)
q <- qcc(d[1:25, ], type = "xbar", newdata = d[26:40, ], plot = FALSE)
out$qcc <- list(center = q$center, std = q$std.dev, limits = as.vector(q$limits), beyond = q$violations$beyond.limits, runs = q$violations$violating.runs)
e <- ewma(d[1:25, ], newdata = d[26:40, ], plot = FALSE)
out$ewma <- list(viol = e$violations, last = tail(e$y, 1))
writeLines(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string"), "/out/guide06.json")
