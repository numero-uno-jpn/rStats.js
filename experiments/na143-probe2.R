# 1.43.0 stage 1, probe 2: the rest of probe 1 (which stopped in coxme with na.pass, left out here): polr on data
# where it starts, survfit, manova and the formula tests, each with na.omit, na.exclude, na.fail and na.pass.
suppressPackageStartupMessages({ library(MASS); library(survival) })
d <- data.frame(x = c(0.5, 1.1, 1.9, 2.4, 3.2, 3.8, 4.1, 5.0, 5.6, 6.3, 7.1, 7.7, 2.2, 6.0, 4.4))
d$o <- factor(c(1, 2, 1, 1, 2, 3, 2, 2, 3, 3, 2, 3, 1, 3, 1), ordered = TRUE)
d$y <- c(1.2, 2.0, 3.1, 3.3, 4.9, 5.2, 6.1, 6.4, 8.0, 8.3, 9.9, 10.1, 2.9, 8.8, 5.5)
d$p <- d$y / 12 + c(0.1, -0.05, 0.02, 0, 0.04, -0.03, 0.01, 0.05, -0.02, 0, 0.03, -0.01, 0.02, -0.04, 0.01)
d$g <- rep(c("a", "b", "c"), 5)
d$t <- c(5, 8, 3, 9, 12, 4, 7, 10, 6, 11, 2, 13, 8, 4, 9)
d$st <- c(1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0)
na <- d
na$o[3] <- NA; na$y[3] <- NA; na$t[3] <- NA; na$x[6] <- NA
acts <- list(omit = na.omit, exclude = na.exclude, fail = na.fail, pass = na.pass)
L <- function(expr) tryCatch(NROW(expr), error = function(e) "E")
show <- function(label, expr) cat(label, ":", tryCatch(expr, error = function(e) paste("ERROR:", substr(conditionMessage(e), 1, 90))), "\n")
for (a in names(acts)) {
  show(paste("polr", a), { f <- polr(o ~ x, na, na.action = acts[[a]], Hess = TRUE)
    s <- capture.output(print(summary(f)))
    paste("fit=", L(fitted(f)), "pred=", L(predict(f)), "probs=", L(predict(f, type = "probs")), "res=", L(residuals(f)),
      "summ=", length(grep("delet", s)) > 0) })
  show(paste("survfit", a), { f <- survfit(Surv(t, st) ~ 1, na, na.action = acts[[a]]); paste("n=", f$n, "times=", length(f$time)) })
  show(paste("manova", a), { f <- manova(cbind(y, p) ~ g, na, na.action = acts[[a]])
    paste("res=", L(residuals(f)), "fit=", L(fitted(f)), "summ=", length(grep("delet", capture.output(print(summary(f))))) > 0) })
  show(paste("t.test formula", a), format(t.test(y ~ g, data = subset(na, g != "c"), na.action = acts[[a]])$statistic))
  show(paste("kruskal formula", a), format(kruskal.test(y ~ g, data = na, na.action = acts[[a]])$statistic))
  show(paste("lm newdata NA", a), { f <- lm(y ~ x, na, na.action = acts[[a]]); paste(format(predict(f, newdata = data.frame(x = c(1, NA)))), collapse = " ") })
}
