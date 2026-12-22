library(emmeans)
d <- expand.grid(A=factor(c("a1","a2","a3")), B=factor(c("b1","b2")), rep=1:3)
d$y <- round(sin(1:nrow(d) * 1.7) * 2 + as.integer(d$A), 4)
m <- lm(y ~ A + B, d)
e <- emmeans(m, ~ A)
e2 <- e; e2@dffun <- function(k, dfargs) c(NA_real_)
cat("--- all NA df\n"); print(summary(e2, infer = c(TRUE, TRUE)))
e3 <- e; e3@dffun <- function(k, dfargs) if (k[2] > 0.5) NA_real_ else 10
cat("--- some NA df\n"); print(summary(e3, infer = c(TRUE, TRUE)))

