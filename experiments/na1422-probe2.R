# 1.42.2 survey, probe 2: missing values in groups, weights, strata, clusters, newdata, a factor column, and in
# time series and meta-analysis (experiments/na1422-log.md). One line per call.
suppressPackageStartupMessages({ library(lme4); library(survival); library(geepack); library(metafor) })
pr <- function(label, expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(conditionMessage(e), class = "err")),
    warning = function(m) { w <<- c(w, conditionMessage(m)); invokeRestart("muffleWarning") })
  u <- unlist(v)
  s <- if (inherits(v, "err")) paste("ERROR:", v) else paste(if (is.numeric(u)) format(signif(u, 7)) else u, collapse = " ")
  if (length(w)) s <- paste0(s, "  [warn: ", paste(substr(w, 1, 60), collapse = " | "), "]")
  cat(label, ":", s, "\n")
}
x <- c(1.2, 2.5, 3.1, 4.8, 5.0, 6.3, 7.7, 8.1)
y <- c(2.1, 3.9, 6.2, 8.1, 9.8, 12.5, 13.9, 16.4)
g <- c("a", "a", "b", "b", "c", "c", "a", "b")
k <- c(2, 4, 6, 8, 10, 12, 14, 16)
gNA <- replace(g, 2, NA)
d <- data.frame(x = x, y = y, g = g, k = k)

## groups
pr("g1 kruskal formula g NA", kruskal.test(x ~ g, data = transform(d, g = gNA))$statistic)
pr("g2 aov vector-like g NA", summary(aov(x ~ factor(gNA)))[[1]][1, "F value"])
pr("g3 pairwise.t.test g NA", as.vector(pairwise.t.test(x, gNA)$p.value))
pr("g4 t.test formula g NA", { dd <- transform(d, g = replace(ifelse(g == "a", "a", "b"), 2, NA)); t.test(x ~ g, data = dd)$statistic })
pr("g5 chisq x,y factors NA", { a <- factor(c("u", "v", "u", "v", NA, "u", "v", "u")); b <- factor(c("p", "p", "q", "q", "p", "q", NA, "p")); chisq.test(a, b, correct = FALSE)$statistic })
pr("g6 xtabs g NA", as.vector(xtabs(~ g, data = transform(d, g = gNA))))
pr("g7 xtabs g NA addNA", as.vector(xtabs(~ g, data = transform(d, g = gNA), addNA = TRUE)))
pr("g8 lm factor all one level after NA", coef(lm(y ~ g, data = transform(d, g = c("a", NA, NA, NA, NA, NA, "a", NA)))))
pr("g9 empty string level", coef(lm(y ~ g, data = transform(d, g = replace(g, 1, "")))))
## weights and offsets
pr("w1 glm weights NA", coef(glm(k ~ x, data = d, family = poisson, weights = replace(rep(1, 8), 4, NA))))
pr("w2 glm offset NA", coef(glm(k ~ x, data = d, family = poisson, offset = replace(rep(0, 8), 3, NA))))
pr("w3 glm x NA", coef(glm(k ~ x, data = transform(d, x = replace(x, 3, NA)), family = poisson)))
pr("w4 weighted lm all weights NA", coef(lm(y ~ x, data = d, weights = rep(NA_real_, 8))))
## newdata
f <- glm(k ~ x, data = d, family = poisson)
pr("nd1 glm predict newdata NA", predict(f, newdata = data.frame(x = c(2, NA)), type = "response"))
dl <- data.frame(y = c(y, y + 1, y - 1), x = rep(x, 3), s = rep(c("p", "q", "r", "s"), 6))
fl <- lmer(y ~ x + (1 | s), data = dl)
pr("nd2 lmer predict x NA", predict(fl, newdata = data.frame(x = c(2, NA), s = c("p", "q"))))
pr("nd3 lmer predict s NA", predict(fl, newdata = data.frame(x = c(2, 3), s = c("p", NA))))
## survival: time, status, covariate, strata
ds <- data.frame(t = c(5, 8, 3, 9, 12, 4, 7, 10), st = c(1, 0, 1, 1, 0, 1, 1, 0), x = x, z = c(1, 1, 2, 2, 1, 2, 1, 2))
pr("s1 coxph time NA", coef(coxph(Surv(t, st) ~ x, data = transform(ds, t = replace(t, 2, NA)))))
pr("s2 coxph status NA", coef(coxph(Surv(t, st) ~ x, data = transform(ds, st = replace(st, 3, NA)))))
pr("s3 coxph strata NA", coef(coxph(Surv(t, st) ~ x + strata(z), data = transform(ds, z = replace(z, 4, NA)))))
pr("s4 survfit time NA n", survfit(Surv(t, st) ~ 1, data = transform(ds, t = replace(t, 2, NA)))$n)
## clusters
dg <- data.frame(y = c(k, k + 2), x = c(x, x), id = rep(1:4, each = 4))
pr("c1 geeglm id NA", coef(geeglm(y ~ x, id = id, data = transform(dg, id = replace(id, 5, NA)), family = poisson)))
pr("c2 geeglm y NA", coef(geeglm(y ~ x, id = id, data = transform(dg, y = replace(y, 5, NA)), family = poisson)))
## meta-analysis
pr("r1 rma yi NA", { r <- rma(yi = c(0.1, 0.3, NA, 0.5, 0.2), vi = c(0.02, 0.03, 0.01, 0.04, 0.02)); c(r$b, r$tau2, r$k) })
pr("r2 rma vi NA", { r <- rma(yi = c(0.1, 0.3, 0.4, 0.5, 0.2), vi = c(0.02, NA, 0.01, 0.04, 0.02)); c(r$b, r$k) })
## time series
z <- c(1.2, 0.8, 1.9, 2.4, 1.7, 2.9, 3.1, 2.6, 3.8, 4.1, 3.5, 4.6, 5.0, 4.4, 5.6, 5.9)
pr("ts1 arima NA", { r <- arima(replace(z, 6, NA), order = c(1, 0, 0)); c(r$coef, r$loglik) })
pr("ts2 arima many NA", { r <- arima(replace(z, c(3, 6, 9, 12), NA), order = c(1, 0, 0)); c(r$coef) })
pr("ts3 ar NA", ar(replace(z, 6, NA))$order)
pr("ts4 Box.test NA", Box.test(replace(z, 6, NA))$statistic)
pr("ts5 diff NA", diff(replace(z, 6, NA))[4:7])
pr("ts6 cor pairwise", cor(cbind(replace(x, 1, NA), replace(y, 2, NA), k), use = "pairwise.complete.obs")[1, 2])
