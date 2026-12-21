# 1.42.0 (glm.nb), probe 2: follow-ups of probe 1 through public calls only.
# (a) which residuals rstandard/rstudent/influence use on a negbin fit, (b) the profile log-likelihood in theta where
# glm.nb reports a huge theta, (c) step when steps are taken, (d) car's type II with theta, (e) theta.* on underdispersion.
suppressMessages({ library(MASS); library(car) })
options(digits = 17, width = 200)
p <- function(label, x) cat(label, ":", format(unname(x), digits = 17), "\n")
tryw <- function(label, expr) {
  ws <- character(0)
  r <- withCallingHandlers(tryCatch(expr, error = function(e) { cat(label, "ERROR:", conditionMessage(e), "\n"); NULL }),
    warning = function(w) { ws <<- c(ws, conditionMessage(w)); invokeRestart("muffleWarning") })
  for (w in unique(ws)) cat(label, "WARNING:", w, "\n")
  r
}
d <- quine
m <- glm.nb(Days ~ Sex + Age, data = d, control = glm.control(epsilon = 1e-14, maxit = 200))
gf <- glm(Days ~ Sex + Age, family = negative.binomial(m$theta), data = d, control = glm.control(epsilon = 1e-14, maxit = 200))
gp <- glm(Days ~ Sex + Age, family = poisson, data = d)
cat("== a. residuals in the influence functions ==\n")
for (f in list(list("negbin", m), list("glm fixed theta", gf), list("poisson", gp))) {
  o <- f[[2]]; i <- influence(o); cat("--", f[[1]], "\n"); print(names(i))
  p("resid dev", residuals(o, "deviance")[1:3]); p("resid pear", residuals(o, "pearson")[1:3])
  p("infl dev.res", i$dev.res[1:3]); p("infl pear.res", i$pear.res[1:3]); p("infl sigma", i$sigma[1:3]); p("hat", i$hat[1:3])
  p("rstandard", rstandard(o)[1:3]); p("rstandard dev", rstandard(o, type = "deviance")[1:3]); p("rstandard pear", rstandard(o, type = "pearson")[1:3])
  p("rstudent", rstudent(o)[1:3]); p("cooks", cooks.distance(o)[1:3]); p("dffits", dffits(o)[1:3]); p("covratio", covratio(o)[1:3]); p("dfbeta", dfbeta(o)[1, ]); p("dispersion", summary(o)$dispersion)
}
cat("== b. profile log-likelihood in theta ==\n")
prof <- function(y, x, ths) for (t in ths) { g <- tryw(paste("theta", t), glm(y ~ x, family = negative.binomial(t), control = glm.control(epsilon = 1e-12, maxit = 200))); if (!is.null(g)) p(paste("2ll at theta", t), c(2 * as.numeric(logLik(g)), coef(g))) }
yz <- c(0, 0, 0, 0, 0, 0, 0, 5, 0, 0, 12, 0, 0, 1, 0, 0, 30, 0, 0, 2); xz <- 1:20
prof(yz, xz, c(0.02, 0.05, 0.08, 0.1, 0.15, 0.2, 0.5, 1, 10, 1000, 344446))
for (it in c(0.1, 1)) { mz <- tryw(paste("zeros init", it), glm.nb(yz ~ xz, init.theta = it)); if (!is.null(mz)) p(paste("zeros init", it), c(mz$theta, mz$SE.theta, mz$twologlik, coef(mz))) }
gz <- glm(yz ~ xz, family = poisson); p("zeros poisson 2ll", 2 * as.numeric(logLik(gz))); p("zeros sum((y-mu)^2-y)", sum((yz - fitted(gz))^2 - yz))
for (f in c("ml", "md", "mm")) { t <- tryw(paste("zeros theta", f), switch(f, ml = theta.ml(yz, fitted(gz), 20), md = theta.md(yz, fitted(gz), 18), mm = theta.mm(yz, fitted(gz), 18))); if (!is.null(t)) p(paste("zeros theta", f), t) }
yu <- c(2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 3, 2); xu <- 1:12
prof(yu, xu, c(10, 1000, 1e5, 1e7, 1e9, 1e12))
gu <- glm(yu ~ xu, family = poisson); p("under sum((y-mu)^2-y)", sum((yu - fitted(gu))^2 - yu))
for (f in c("ml", "md", "mm")) { t <- tryw(paste("under theta", f), switch(f, ml = theta.ml(yu, fitted(gu), 12), md = theta.md(yu, fitted(gu), 10), mm = theta.mm(yu, fitted(gu), 10))); if (!is.null(t)) { p(paste("under theta", f), t); if (f == "ml") p("under SE", attr(t, "SE")) } }
t <- tryw("ml limit 100", theta.ml(yu, fitted(gu), 12, limit = 100)); p("under ml limit 100", t)
y3 <- c(1, 5, 20); x3 <- c(1, 2, 3); prof(y3, x3, c(1, 100, 1e4, 1e6, 1e9))
cat("== c. step with steps ==\n")
mf <- glm.nb(Days ~ Sex + Age + Eth + Lrn, data = d)
st <- tryw("step", step(mf, trace = 1)); print(formula(st)); p("step theta", st$theta); print(as.data.frame(st$anova)); p("step coef", coef(st)); print(class(st))
mr <- glm.nb(formula(st), data = d); p("refit theta", mr$theta); p("refit extractAIC", extractAIC(mr)); p("full extractAIC", extractAIC(mf)); p("full theta", mf$theta)
st2 <- tryw("step fwd", step(glm.nb(Days ~ 1, data = d), scope = ~ Sex + Age + Eth + Lrn, direction = "forward", trace = 0)); print(formula(st2)); print(as.data.frame(st2$anova)); p("fwd theta", st2$theta)
p("extractAIC k=log(n)", extractAIC(mf, k = log(146)))
cat("== d. car's Anova ==\n")
m2 <- glm.nb(Days ~ Sex * Age, data = d, control = glm.control(epsilon = 1e-14, maxit = 200))
print(as.data.frame(Anova(m2, type = 2)))
fx <- function(f) deviance(glm(f, family = negative.binomial(m2$theta), data = d, control = glm.control(epsilon = 1e-14, maxit = 200)))
p("fixed theta(m2): Age vs Sex+Age", fx(Days ~ Age) - fx(Days ~ Sex + Age)); p("fixed: Sex vs Sex+Age", fx(Days ~ Sex) - fx(Days ~ Sex + Age)); p("fixed: Sex+Age vs Sex*Age", fx(Days ~ Sex + Age) - fx(Days ~ Sex * Age))
print(as.data.frame(tryw("Anova F", Anova(m2, type = 2, test.statistic = "F"))))
cat("== e. misc ==\n")
p("theta.ml eps limit", tryw("eps", theta.ml(d$Days, fitted(gp), 146, limit = 3)))
p("anova order", as.data.frame(tryw("anova rev", anova(m2, m)))[[7]])
a <- tryw("anova same df", anova(glm.nb(Days ~ Sex, data = d), glm.nb(Days ~ Eth, data = d))); print(as.data.frame(a))
ml <- glm.nb(Days ~ Age, data = d, link = sqrt); a <- tryw("anova links", anova(ml, m)); if (!is.null(a)) print(as.data.frame(a))
pr <- predict(m, newdata = data.frame(Sex = "F", Age = "F2"), type = "response", se.fit = TRUE); p("pred", c(pr$fit, pr$se.fit))
p("m tight", c(coef(m), m$theta, m$SE.theta, m$twologlik, deviance(m), m$null.deviance, m$aic))
