suppressMessages({library(meta); library(metafor)})
set.seed(1)
size <- c(20, 35, 50, 80, 120, 40, 60, 25)
spread <- c(2, 3, 2.5, 2.2, 3.1, 2.8, 2.4, 2)
err <- spread / sqrt(size)
avg <- round(10 + rnorm(8, 0, 0.6) + err * rnorm(8), 1)
tight <- list(threshold = 1e-12, maxiter = 10000)
for (mt in c("ML", "REML")) {
  a <- metamean(size, avg, spread, method.tau = mt)
  b <- metamean(size, avg, spread, method.tau = mt, control = tight)
  cat(mt, "tau2 default", format(a$tau2, digits = 12), "tight", format(b$tau2, digits = 12), "\n")
  cat(" cum default", format(metacum(a, pooled = "random")$tau2, digits = 10), "\n cum tight  ", format(metacum(b, pooled = "random")$tau2, digits = 10), "\n")
  cat(" rma tight  ", format(sapply(2:8, function(k) rma(avg[1:k], sei = err[1:k], method = mt, control = tight)$tau2), digits = 10), "\n")
  cat(" inf default", format(metainf(a, pooled = "random")$tau2, digits = 10), "\n inf tight  ", format(metainf(b, pooled = "random")$tau2, digits = 10), "\n")
  cat(" rma tight  ", format(sapply(1:8, function(k) rma(avg[-k], sei = err[-k], method = mt, control = tight)$tau2), digits = 10), "\n")
  for (x in list(a, b)) { u <- metabias(x, method.bias = "Thompson", k.min = 3); cat(" Thompson", format(c(u$statistic, u$p.value), digits = 10), "\n") }
  for (x in list(list(), tight)) { r <- rma(avg, sei = err, mods = ~err, method = mt, test = "t", control = x); cat(" rma ~ err", format(c(r$zval[2], r$pval[2], r$tau2), digits = 10), "\n") }
}
