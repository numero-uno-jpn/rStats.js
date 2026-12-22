# B3 item 1: lmerTest's ddf = "Kenward-Roger" for joint tests (3 levels: two rows), from public outputs only:
# whether its F value is the unscaled Wald F with pbkrtest's adjusted covariance, or that times KR's scaling
suppressPackageStartupMessages({ library(lme4); library(lmerTest); library(pbkrtest) })
set.seed(3)
d <- data.frame(g = rep(letters[1:6], each = 4), B = rep(c("u", "v", "w", "u"), 6), x = round(rnorm(24), 2))
d$y <- round(2 + 0.5 * d$x + c(u = 0, v = 0.4, w = -0.3)[d$B] + rep(rnorm(6, sd = 0.7), each = 4) + rnorm(24, sd = 0.5), 2)
p <- function(label, v) cat(label, paste(sprintf("%.15g", v), collapse = " "), "\n")
f <- lmerTest::lmer(y ~ x + B + (1 | g), d)
a <- anova(f, ddf = "Kenward-Roger"); print(a, digits = 15)
L <- matrix(0, 2, 4); L[1, 3] <- 1; L[2, 4] <- 1
V <- as.matrix(vcovAdj(f)); b <- fixef(f)
Fw <- drop(t(L %*% b) %*% solve(L %*% V %*% t(L)) %*% (L %*% b)) / 2
p("F.unscaled", Fw)
f0 <- lmerTest::lmer(y ~ x + (1 | g), d)
k <- KRmodcomp(f, f0); print(k$test, digits = 15); p("F.scaling", k$stats$F.scaling)
p("contest.KR", unlist(contest(f, L, ddf = "Kenward-Roger")))
p("contest.KR.t", unlist(contest(f, L, ddf = "Kenward-Roger", joint = FALSE)))
# an ML fit
fm <- lmerTest::lmer(y ~ x + B + (1 | g), d, REML = FALSE)
print(tryCatch(anova(fm, ddf = "Kenward-Roger"), error = function(e) conditionMessage(e)))
print(tryCatch(coef(summary(fm, ddf = "Kenward-Roger")), error = function(e) conditionMessage(e), warning = function(w) paste("W:", conditionMessage(w))))
print(tryCatch(contest(fm, L, ddf = "Kenward-Roger"), error = function(e) conditionMessage(e)))
# summary under KR of the REML fit
print(coef(summary(f, ddf = "Kenward-Roger")), digits = 15)
print(anova(f, ddf = "Kenward-Roger", type = 1), digits = 15)
