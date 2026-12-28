# Rscript r.R <in.csv> <out.csv>: forecast's ets on the series of compare.ts (long form: id, model, damped, period, y)
suppressMessages(library(forecast))
a <- commandArgs(TRUE); out <- NULL
d <- read.csv(a[1])
for (i in unique(d$id)) {
  e <- d[d$id == i, ]
  y <- ts(e$y, frequency = e$period[1])
  t <- system.time(f <- tryCatch(suppressWarnings(ets(y, model = e$model[1], damped = e$damped[1] == 1, restrict = FALSE)), error = function(e) NULL))[[3]]
  out <- rbind(out, data.frame(id = i, loglik = if (is.null(f$loglik)) NA else as.numeric(f$loglik), least = if (is.null(f$loglik)) NA else min(fitted(f), na.rm = TRUE), sec = t))
}
write.csv(out, a[2], row.names = FALSE)
