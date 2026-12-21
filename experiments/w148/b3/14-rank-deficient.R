# B3 item 8 (experiments/w148/c/answer-b.md B3, an outside reader's account to be checked): with two non-estimable
# fixed-effect directions, which columns lme4 drops (said: pivoted LINPACK QR, tolerance 1e-7, the last p - r in pivot
# order) and lmerTest's df (said: Satterthwaite's on the kept coefficients, no subtraction). Public outputs only.
suppressPackageStartupMessages(library(lmerTest))
set.seed(148014)
d <- data.frame(g = rep(sprintf("g%d", 1:6), each = 5), a = round(rnorm(30), 2), b = round(rnorm(30), 2))
d$c <- d$a + d$b; d$e <- 2 * d$a
d$y <- round(1 + d$a - 0.5 * d$b + rep(rnorm(6), each = 5) + rnorm(30, sd = 0.5), 2)
d$c1000 <- 1000 * d$c
write.csv(d, stdout(), row.names = FALSE)
show <- function(label, f) {
  cs <- coef(summary(f))
  cat(label, "kept", rownames(cs), "\n  fixef", sprintf("%.10g", cs[, "Estimate"]), "\n  df", sprintf("%.10g", cs[, "df"]), "\n")
}
show("a b c e", lmer(y ~ a + b + c + e + (1 | g), d))
show("c e a b", lmer(y ~ c + e + a + b + (1 | g), d))
show("e c b a", lmer(y ~ e + c + b + a + (1 | g), d))
show("a b c1000 e", lmer(y ~ a + b + c1000 + e + (1 | g), d))
show("a b (no aliased columns)", lmer(y ~ a + b + (1 | g), d))
# (the first run gave contest a row of 4 for the 3 kept coefficients: lmerTest stops, "length(L) == length(model@beta)")
f <- lmer(y ~ c + e + a + b + (1 | g), d)
print(contest(f, c(0, 0.5, -1), joint = FALSE), digits = 12)
print(contest(lmer(y ~ a + b + (1 | g), d), c(0, 1, -1), joint = FALSE), digits = 12)
