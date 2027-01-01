# lmerTest's ls_means with covariates of two values, transformed ones and products: at which values are they held?
suppressPackageStartupMessages(library(lmerTest)); options(digits = 10, width = 150)
set.seed(11); d <- data.frame(id = rep(paste0("s", 1:8), each = 5), g = rep(c("a", "b", "c", "a", "b"), 8))[1:38, ]
d$x <- round(runif(38, 1, 9), 1); d$z <- rep(c(0, 1, 0, 0), 10)[1:38]; d$w <- round(rnorm(38, 5), 1)
d$y <- round(rnorm(8)[as.integer(factor(d$id))] + 0.3 * d$x + 0.5 * d$z + 0.1 * d$x * d$w + rnorm(38), 2); d$x[3] <- NA
for (v in c("x", "z", "w", "y")) cat(v, paste(d[[v]], collapse = ","), "\n")
d$g <- factor(d$g)
for (rhs in c("z + g", "z * g", "log(x) + g", "x + I(x^2) + g", "x * w + g", "poly(w, 2) + g", "z * w * g")) {
  f <- suppressWarnings(suppressMessages(lmerTest::lmer(as.formula(paste("y ~", rhs, "+ (1 | id)")), data = d)))
  for (p in c(FALSE, TRUE)) { t <- tryCatch(as.data.frame(ls_means(f, pairwise = p)), error = function(e) conditionMessage(e)); if (is.character(t)) cat(rhs, "error:", t, "\n") else cat(rhs, "|", p, "|", paste(format(c(t$Estimate, t[["Std. Error"]]), digits = 10), collapse = " "), "\n") }
}
