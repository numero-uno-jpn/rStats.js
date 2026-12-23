suppressMessages(library(lmerTest))
q <- 0:47
d <- data.frame(g = factor(paste0("g", q %/% 6)), x = q %% 6, z = q %% 7 + 1,
  A = factor(ifelse(q %% 2 == 1, "u", "v")), B = factor(c("p", "q", "r")[q %% 3 + 1]))
d$y <- 3 + 0.6 * d$x + q %% 2 + 1.3 * sin(2.1 * (q %/% 6) + 1) + sin(13 * q + 2)
for (f in list(y ~ B + x:z + (1 | g), y ~ A:x + B + (1 | g), y ~ x:z + B + A + (1 | g))) {
  fit <- lmer(f, d)
  print(f)
  for (type in 1:3) { cat("type", type, "\n"); print(anova(fit, type = type), digits = 10) }
}
