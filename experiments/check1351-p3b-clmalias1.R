# 1.35.1 P3b (p3g): predict.clm's intervals (type cum.prob) from a fit with an aliased column (x1 constant) against the
# fit without it (the fuzz: R's lower limits below 0 there only). Public calls only.
suppressPackageStartupMessages(library(ordinal))
set.seed(4)
n <- 30
d <- data.frame(y = factor(sample(c("y1", "y2", "y3"), n, TRUE)), g = factor(sample(c("a", "b", "c"), n, TRUE)), x1 = 1)
fa <- clm(y ~ x1 + g, data = d)
fb <- clm(y ~ g, data = d)
for (ty in c("cum.prob", "prob")) {
  pa <- suppressWarnings(predict(fa, type = ty, interval = TRUE, se.fit = TRUE))
  pb <- predict(fb, type = ty, interval = TRUE, se.fit = TRUE)
  cat(ty, "\n aliased fit lwr:", format(head(as.vector(pa$lwr1 %||% pa$lwr), 6), digits = 6), "\n plain fit   lwr:", format(head(as.vector(pb$lwr1 %||% pb$lwr), 6), digits = 6), "\n")
  cat(" fit equal:", isTRUE(all.equal(pa[[1]], pb[[1]])), " se equal:", isTRUE(all.equal(pa[[if (ty == "prob") "se.fit" else "se.cprob1"]], pb[[if (ty == "prob") "se.fit" else "se.cprob1"]])), "\n")
  cat(" aliased fit: lwr = fit - z se?", isTRUE(all.equal(as.vector(pa[[if (ty == "prob") "lwr" else "lwr1"]]), as.vector(pa[[1]] - qnorm(0.975) * pa[[if (ty == "prob") "se.fit" else "se.cprob1"]]))), "\n")
}
