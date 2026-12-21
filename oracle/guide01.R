# issue: 572
# oracle-platform: amd64
# The R results of the analysis guide's first chapter, "Comparing groups" (docs/guide/01-comparing-groups.md and
# docs/ja/guide/01-comparing-groups.md, 1.22.0), for test/fixtures/guide01.json: the data (ToothGrowth and mtcars
# from R's datasets) and every number the chapter shows, which test/guide01.test.ts compares with rStats.js.
library(jsonlite)
out <- list(R = R.version.string, arch = R.version$arch)
tg <- ToothGrowth
tg$supp <- as.character(tg$supp)
out$toothgrowth <- tg
mt <- mtcars[, c("mpg", "am", "wt", "hp")]
rownames(mt) <- NULL
out$mtcars <- mt
r <- list()
r$means <- tapply(tg$len, tg$supp, mean)
r$sds <- tapply(tg$len, tg$supp, sd)
tt <- t.test(len ~ supp, data = tg)
r$welch <- list(statistic = unname(tt$statistic), df = unname(tt$parameter), p = tt$p.value, conf = as.numeric(tt$conf.int))
ts <- t.test(len ~ supp, data = tg, var.equal = TRUE)
r$student <- list(statistic = unname(ts$statistic), df = unname(ts$parameter), p = ts$p.value)
wt <- suppressWarnings(wilcox.test(len ~ supp, data = tg, exact = FALSE))
r$wilcox <- list(statistic = unname(wt$statistic), p = wt$p.value)
bt <- bartlett.test(len ~ factor(dose), data = tg)
r$bartlett <- list(statistic = unname(bt$statistic), p = bt$p.value)
a1 <- aov(len ~ factor(dose), data = tg)
s1 <- summary(a1)[[1]]
r$oneway <- list(df = unname(s1$Df), ss = unname(s1$`Sum Sq`), f = unname(s1$`F value`)[1], p = unname(s1$`Pr(>F)`)[1])
tk <- TukeyHSD(a1)[[1]]
r$tukey <- list(names = rownames(tk), diff = unname(tk[, "diff"]), lwr = unname(tk[, "lwr"]), upr = unname(tk[, "upr"]), p = unname(tk[, "p adj"]))
kt <- kruskal.test(len ~ factor(dose), data = tg)
r$kruskal <- list(statistic = unname(kt$statistic), p = kt$p.value)
a2 <- aov(len ~ supp * factor(dose), data = tg)
s2 <- summary(a2)[[1]]
r$twoway <- list(rows = trimws(rownames(s2)), df = unname(s2$Df), f = unname(s2$`F value`), p = unname(s2$`Pr(>F)`))
f1 <- lm(mpg ~ factor(am), data = mt)
f2 <- lm(mpg ~ factor(am) + wt, data = mt)
s <- summary(f2)$coefficients
r$ancova <- list(unadjusted = unname(coef(f1)), names = rownames(s), coef = unname(s[, 1]), se = unname(s[, 2]), p = unname(s[, 4]),
                 confint = unname(confint(f2)))
an <- anova(f1, f2)
r$compare <- list(f = an$F[2], p = an$`Pr(>F)`[2])
f3 <- lm(log(mpg) ~ factor(am) + poly(wt, 2), data = mt)
nd <- data.frame(am = c(0, 1), wt = c(3, 3))
r$transformed <- list(names = names(coef(f3)), coef = unname(coef(f3)), pred = unname(exp(predict(f3, newdata = nd))))
out$results <- r
writeLines(toJSON(out, digits = I(17), auto_unbox = TRUE, null = "null", na = "null", pretty = FALSE, dataframe = "columns"), file.path("/out", "guide01.json"))
