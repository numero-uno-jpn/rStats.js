# Issue 15, third round: R101, std.err and logse of a robust survfit for stype and ctype
suppressPackageStartupMessages(library(survival)); options(warn = 1, digits = 7)
cat(R.version.string, "survival", as.character(packageVersion("survival")), "\n")
d <- data.frame(t = c(3, 5, 5, 7, 8, 11, 12, 15, 20, 20), s = c(1, 1, 1, 0, 1, 1, 0, 1, 1, 0), w = c(1, 2, 1.5, .5, 1, 2.5, 1, .8, 1, 2))
for (r in c(FALSE, TRUE)) for (st in 1:2) for (ct in 1:2) {
  f <- survfit(Surv(t, s) ~ 1, d, weights = w, robust = r, stype = st, ctype = ct); u <- summary(f); i <- match(u$time, f$time)
  cat("robust", r, "stype", st, "ctype", ct, "logse", f$logse, "\n  surv           ", format(u$surv), "\n  f$std.err      ", format(f$std.err[i]), "\n  summary std.err", format(u$std.err), "\n  f$std.err*surv ", format(f$std.err[i] * u$surv), "\n  lower          ", format(u$lower), "\n")
}
