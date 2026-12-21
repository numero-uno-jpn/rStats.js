# R045 on R-devel r91121 (CRAN snapshot 2026-12-19, built natively on arm64, session 89): the reproduction code of differences/reports.json
y <- c(2.1, 3.9, 6.2, 7.8, 10.1, 12.2, 13.8, 16.1, 18.3, 30)
g <- factor(c("a", "a", "a", "b", "b", "b", "c", "c", "c", "d"))
fit <- lm(y ~ g)
lm.influence(fit)$hat[10]
lm.influence(fit)$sigma[10]
summary(fit)$sigma
summary(lm(y ~ g, subset = -10))$sigma
