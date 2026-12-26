suppressMessages(library(survival))
b <- data.frame(h = c("p","p","p","d","d","d"), status = c(1,1,1,0,0,1), time = c(1.4,3.4,38,70,32,140))
for (v in list(c(3,3,3,3,3,2), c(3,3,3,3,3,2)*0.1, c(.00003,.00003,.00003,.00003,.00003,.00002), c(0,0,0,0,0,-.1), c(5,5,5,5,5,5.1), c(5,5,5,5,5,5.3), c(7.1,7.1,7.1,7.1,7.1,2.3))) {
  b$x1 <- v
  f <- suppressWarnings(coxph(Surv(time, status) ~ x1 + strata(h), b))
  cat(format(v[6], digits = 17), "coef", coef(f), "se", sqrt(diag(f$var)), "curve se", survfit(f)$std.err, "\n")
}
