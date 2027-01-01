# Two factors that are the same column (or nested so that one is redundant): lmerTest's anova, drop1 and step; estimability in other units
suppressPackageStartupMessages({library(lmerTest); library(emmeans)})
options(width = 180)
set.seed(4)
d <- data.frame(id = rep(paste0("s", 1:10), each = 6), x = rep(1:6, 10), g = rep(c("a", "b", "b"), 20))
d$h <- ifelse(d$g == "a", "p", "q"); d$k <- rep(c("u", "v", "w"), each = 2, 10)
d$y <- round(rnorm(10)[as.integer(factor(d$id))] + 0.1 * d$x + 0.3 * (d$g == "b") + rnorm(60), 3)
cat("y", paste(d$y, collapse = ","), "\n")
show <- function(name, e) { cat("==", name, "\n"); t <- tryCatch(suppressMessages(suppressWarnings(e)), error = function(e) e$message); if (is.character(t)) cat(t, "\n") else print(as.data.frame(t), digits = 8) }
f <- suppressMessages(lmer(y ~ x + g + h + (1 | id), data = d))
show("anova type 3", anova(f)); show("anova type 2", anova(f, type = 2)); show("drop1", drop1(f)); show("step fixed", step(f, reduce.random = FALSE)$fixed)
f2 <- lmer(y ~ x + g + (1 | id), data = d)
show("without h: anova", anova(f2)); show("without h: step", step(f2, reduce.random = FALSE)$fixed)
b <- data.frame(x1 = c(150, 9300, 120), g = c("yes", "unknown", "yes"), h = c("A", "B", "B"), y = c(1, 2, 3))
for (k in c(1, 1e-3, 1e-4)) { z <- transform(b, x1 = x1 * k); cat("== estimable, x1 times", k, "\n"); s <- as.data.frame(summary(ref_grid(lm(y ~ g * h + x1, data = z), cov.reduce = range))); print(s[, c("g", "h", "x1", "prediction")]) }
