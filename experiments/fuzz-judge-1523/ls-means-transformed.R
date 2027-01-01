# lmerTest's ls_means where a covariate is transformed in the formula; emmeans' values for reference
suppressPackageStartupMessages({library(lmerTest); library(emmeans)}); options(digits = 8, width = 150)
set.seed(3); d <- data.frame(id = rep(paste0("s", 1:8), each = 5), g = factor(rep(c("a", "b", "c", "a", "b"), 8)), x = round(runif(40, 1, 9), 1))
d$y <- round(rnorm(8)[as.integer(factor(d$id))] + 0.3 * d$x + rnorm(40), 2); d$x2 <- d$x^2; d$lx <- log(d$x)
cat("x", paste(d$x, collapse = ","), "\ny", paste(d$y, collapse = ","), "\n")
for (rhs in c("log(x) + g", "lx + g", "poly(x, 2) + g", "scale(x) + g", "x + I(x^2) + g", "x + x2 + g")) {
  f <- suppressMessages(lmerTest::lmer(as.formula(paste("y ~", rhs, "+ (1 | id)")), data = d)); cat("==", rhs, "\n")
  t <- tryCatch(as.data.frame(ls_means(f)), error = function(e) conditionMessage(e)); print(if (is.character(t)) t else t[, c("Estimate", "Std. Error")])
  e <- as.data.frame(emmeans(f, "g", lmer.df = "satterthwaite")); cat("emmeans", format(e$emmean, digits = 8), "|", format(e$SE, digits = 8), "\n")
}
