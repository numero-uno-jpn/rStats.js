# X1: type I with a far origin; X3: type I with weights and theta = 0, rows of weight 0; X5: joint F with units far apart
suppressMessages(library(lmerTest))
set.seed(11)
g <- factor(rep(1:12, each = 5)); year <- rep(2018:2022, 12); dose <- year - 2020 + rnorm(60); b <- rnorm(12, 0, 0.7)
y <- 2 + 0.5 * (year - 2020) + 0.6 * dose + b[g] + rnorm(60)
for (o in c(0, 2000, 2020)) {
  d <- data.frame(y, year = year - o, dose, g)
  m <- suppressMessages(suppressWarnings(lmer(y ~ year + dose + (1 | g), d)))
  for (t in 1:2) cat("X1 origin", o, "type", t, "F", format(anova(m, type = t)[["F value"]], digits = 7), "\n")
}
set.seed(4)
x <- rnorm(48); a <- factor(rep(c("p", "q"), 24)); g <- factor(rep(1:6, each = 8)); w <- rep(c(0.2, 1, 8), 16)
z <- x + 0.4 * (a == "q") + rnorm(48) / sqrt(w); z <- z - ave(z, g)
d <- data.frame(z, x, a, g, w)
m <- suppressMessages(lmer(z ~ x + a + (1 | g), d, weights = w))
cat("X3 theta", getME(m, "theta"), "type1", format(anova(m, type = 1)[["F value"]], digits = 7), "lm", format(anova(lm(z ~ x + a, d, weights = w))[["F value"]], digits = 7), "\n")
cat("X3 type2", format(anova(m, type = 2)[["F value"]], digits = 7), "\n")
print(show_tests(anova(m, type = 1), fractions = FALSE))
cat("dput:", "x <-", format(x, digits = 15), "\nz <-", format(z, digits = 15), "\n")
x2 <- rnorm(48) * 50000; q <- x + x2 / 50000 + rnorm(6)[g] + rnorm(48)
for (k in c(1, 50000)) {
  m <- suppressWarnings(lmer(q ~ x + I(x2 / k) + (1 | g)))
  L <- rbind(c(0, 1, 0), c(0, 0, 1))
  cat("X5 unit", k, "\n"); print(contest(m, L)); print(contest(m, L, ddf = "Kenward-Roger"))
}
