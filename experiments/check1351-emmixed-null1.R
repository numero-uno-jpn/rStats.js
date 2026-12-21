# check1351-emmixed-null1 (1.35.1 P1): the null column of summary(type = "response", bias.adjust = TRUE, infer = TRUE)
# for response transformations (fuzz1351-emmeans-new case 155: sqrt, sigma 0.4: rStats.js's null 0.16, R's 0.08).
# The bias-adjusted mean of each transformation at the given sigma, and the null shown for null = 0, 1 and 2 (link
# scale), against the estimates' own adjustment. Public calls only.
suppressPackageStartupMessages(library(emmeans))
d <- data.frame(A = rep(c("a1", "a2", "a3"), 4), y = c(1.2, 2.3, 3.1, 1.8, 2.9, 3.6, 1.1, 2.0, 3.3, 1.5, 2.6, 3.9))
show <- function(f, ...) {
  e <- emmeans(f, "A")
  s <- as.data.frame(summary(e, type = "response", bias.adjust = TRUE, infer = TRUE, ...))
  l <- as.data.frame(summary(e, infer = TRUE, ...))
  print(cbind(link = l$emmean, s[, intersect(names(s), c("response", "null", "SE"))]), digits = 15)
}
for (tr in c("sqrt", "log")) {
  f <- if (tr == "sqrt") lm(sqrt(y) ~ A, data = d) else lm(log(y) ~ A, data = d)
  for (nl in c(0, 1, 2)) {
    cat(tr, "null", nl, "sigma 0.4\n")
    show(f, sigma = 0.4, null = nl)
  }
  cat(tr, "null 1, sigma 0.8\n")
  show(f, sigma = 0.8, null = 1)
}
