suppressMessages({library(ordinal); library(emmeans)}); set.seed(1)
d <- data.frame(x = rep(1:10, 6), B = gl(2, 30)); d$y <- factor(pmin(4, pmax(1, round(1 + d$x * .2 + (d$B == 2) * .5 + rnorm(60)))))
for (f in c("y ~ x + B", "y ~ x * B", "y ~ B * x")) { m <- clm(as.formula(f), data = d); cat(f, "\n"); print(as.data.frame(emtrends(m, ~ B, var = "x", mode = "mean.class"))[, 1:3])
 g <- function(v) summary(emmeans(m, ~ B, at = list(x = v), mode = "mean.class"))$mean.class; h <- .001; print((g(mean(d$x) + h) - g(mean(d$x) - h)) / (2 * h)) }
write.csv(d, stdout(), row.names = FALSE)
cat("jtools", sapply(c(.5, 1, 10), function(k) jtools::wtd.sd(c(1, 2, 4, 7), c(1, 3, 1, 3) * k)), "\n")
