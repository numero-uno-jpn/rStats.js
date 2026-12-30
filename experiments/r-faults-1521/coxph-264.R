# R133, R151, R152 after R-bug-report's corrections (claude-code-work #264)
suppressMessages(library(survival)); cat("survival", as.character(packageVersion("survival")), "\n")
t1 <- function(k, e) cat(sprintf("%-46s", k), tryCatch({ force(e); "ok" }, error = function(z) paste("ERROR:", conditionMessage(z))), "\n")
d <- data.frame(x = c(1.2, 0.4, 2.1, 1.7, 0.9, 1.5, 0.3, 2.4, 1.1, 0.8), g = rep(c("a", "b"), each = 5), s = rep(c("u", "v"), 5),
  time = c(2.4, 87.2, 8.9, 157.6, 18.3, 32.9, 250, 5.2, 9.9, 125.6), status = 0)
m <- d; m$x[3] <- NA
cat("== no events: survfit without and with newdata\n")
for (na in c("no missing", "x missing in 1 row")) for (rhs in c("x", "x + strata(s)", "g", "x + g")) {
  f <- suppressWarnings(coxph(as.formula(paste("Surv(time, status) ~", rhs)), data = if (na == "no missing") d else m))
  t1(paste(na, "|", rhs, "| survfit"), survfit(f))
  t1(paste(na, "|", rhs, "| survfit(newdata)"), survfit(f, newdata = data.frame(x = 1, g = "a", s = "u")))
}
cat("== R151: a level only in a row left out for a missing value\n")
set.seed(2); n <- 30
e <- data.frame(x = round(rnorm(n), 2), g = rep(c("a", "b", "c"), c(14, 15, 1)), time = round(rexp(n, 0.1), 1) + 0.1, status = 1); e$x[30] <- NA
f <- coxph(Surv(time, status) ~ x + g, data = e)
t1("survfit", survfit(f)); t1("cox.zph", cox.zph(f)); t1("residuals", residuals(f)); t1("residuals score", residuals(f, "score")); t1("basehaz", basehaz(f)); t1("model.matrix", model.matrix(f)); t1("predict", predict(f)); t1("predict newdata", predict(f, newdata = data.frame(x = 0, g = "a")))
