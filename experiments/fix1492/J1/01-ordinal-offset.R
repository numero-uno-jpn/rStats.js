suppressMessages({library(emmeans); library(ordinal); library(MASS)})
n <- 48
d <- data.frame(A = factor(paste0("a", (0:(n-1)) %% 3 + 1)), B = factor(ifelse(floor((0:(n-1)) / 3) %% 2 == 1, "v", "u")))
d$off <- (((0:(n-1)) * 3) %% 5) / 4
d$o <- factor(c("lo","mid","hi")[((0:(n-1)) * 7 + ((0:(n-1)) %% 5)) %% 3 + 1], levels = c("lo","mid","hi"), ordered = TRUE)
m <- mean(d$off); cat("mean off", m, "\n")
f <- clm(o ~ A + offset(off), data = d)
p <- polr(o ~ A, data = d, Hess = TRUE)
for (mode in c("linear.predictor", "latent")) {
  spec <- if (mode == "latent") ~A else ~cut|A
  cat("==== clm", mode, "\n")
  print(summary(emmeans(f, spec, mode = mode)))
  print(summary(emmeans(f, spec, mode = mode, offset = 2)))
  print(summary(emmeans(f, spec, mode = mode, at = list(off = 2))))
}
