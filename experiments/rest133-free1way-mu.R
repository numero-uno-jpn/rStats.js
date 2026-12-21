# 1.33.0 experiment (implementation time): how free1way's permutation statistic uses mu. Output only: the components
# of the fitted object (perm: Statistic, Expectation, Covariance; negresiduals) for mu = 0, 0.5, 2 on the two-sample
# data of experiment 6b.
suppressPackageStartupMessages(library(jsonlite))
x <- c(1.1, 2.3, 2.9, 3.4, 4.8, 5.2, 6.7, 7.1); y <- c(2.2, 3.8, 5.9, 6.4, 8.0, 8.8, 9.5)
d <- data.frame(v = c(x, y), g = factor(rep(c("a", "b"), c(8, 7))))
out <- list()
for (m in c(0, 0.5, 2)) {
  f <- free1way(v ~ g, data = d, mu = m)
  out[[paste0("mu", m)]] <- list(statistic = as.vector(f$perm$Statistic), expectation = as.vector(f$perm$Expectation), covariance = as.vector(f$perm$Covariance),
    negres = as.vector(f$negresiduals), negscaleres = as.vector(f$negscaleresiduals), negscore = as.vector(f$negscore), coef = as.vector(coef(f)), par = as.vector(f$par),
    z = as.vector(summary(f, test = "Permutation")$statistic))
}
cat(toJSON(out, digits = NA))
