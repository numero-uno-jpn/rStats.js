# The series of again.ts by stats::arima (default method): the log-likelihood and the convergence code
d <- read.csv("/w/data.csv")
out <- do.call(rbind, lapply(split(d, d$id), function(s) {
  fit <- tryCatch(suppressWarnings(arima(s$y, order = c(s$p[1], 0, s$q[1]), include.mean = s$mean[1] == 1)), error = function(e) conditionMessage(e))
  if (is.character(fit)) data.frame(id = s$id[1], loglik = NA, code = NA, error = fit) else data.frame(id = s$id[1], loglik = as.numeric(logLik(fit)), code = fit$code, error = "")
}))
out$loglik <- formatC(out$loglik, digits = 15, format = "g")
write.csv(out, "/w/out.csv", row.names = FALSE)
cat(R.version.string, nrow(out), "\n")
