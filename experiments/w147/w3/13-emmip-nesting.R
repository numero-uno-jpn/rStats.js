# UNRESOLVED-plot-1: nesting "B %in% A" on crossed factors A, B: emmeans and emmip (plotit = FALSE), and nesting on
# data where B is nested in A. Public calls only.
suppressPackageStartupMessages(library(emmeans))
set.seed(3)
d <- data.frame(A = factor(rep(c("a1", "a2", "a3"), 8)), B = factor(rep(rep(c("b1", "b2"), each = 3), 4)))
d$x <- round(runif(24, 0, 10), 3); d$y <- round(rnorm(24, 3, 2), 3)
fit <- lm(y ~ A * B + x, d)
e <- function(expr) tryCatch(expr, error = function(err) paste("ERROR", conditionMessage(err)))
show <- function(lab, v) { cat(lab, "\n"); print(v) }
show("emmeans crossed, nesting B %in% A:", e(summary(emmeans(fit, ~ B | A, nesting = "B %in% A"))))
show("emmip crossed, nesting B %in% A:", e(emmip(fit, A ~ B, plotit = FALSE, nesting = "B %in% A")))
show("emmip crossed, nesting list:", e(emmip(fit, A ~ B, plotit = FALSE, nesting = list(B = "A"))))
show("emmip crossed, no nesting:", e(emmip(fit, A ~ B, plotit = FALSE)))
show("emmip ~ B | A, nesting:", e(emmip(fit, ~ B | A, plotit = FALSE, nesting = "B %in% A")))
# B nested in A (its levels distinct per A)
d2 <- d; d2$B <- factor(paste0(d$A, d$B)); fit2 <- lm(y ~ A + B + x, d2)
show("emmip nested data, auto:", e(emmip(fit2, A ~ B, plotit = FALSE)))
show("emmip nested data, nesting given:", e(emmip(fit2, A ~ B, plotit = FALSE, nesting = "B %in% A")))
