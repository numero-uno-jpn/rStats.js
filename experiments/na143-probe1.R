# 1.43.0 stage 1, probe 1: R's na.action on the fitting functions that rStats.js has (experiments/na1422-log.md,
# section 1.43.0). Data of 12 rows with NA in the response (row 3) and in a covariate (row 6). For each fitter and
# na.action (default, na.omit, na.exclude, na.fail, na.pass): the error, or the lengths of the extractors (n = 12,
# n - k = 10), whether the printed summary mentions the deleted rows, and predict on 3 new rows (one with NA).
suppressPackageStartupMessages({
  library(MASS); library(survival); library(lme4); library(ordinal); library(nnet); library(betareg)
  library(AER); library(quantreg); library(geepack); library(coxme); library(e1071)
})
set.seed(1)
n <- 12
d <- data.frame(x = c(0.5, 1.1, 1.9, 2.4, 3.2, 3.8, 4.1, 5.0, 5.6, 6.3, 7.1, 7.7))
d$y <- c(1.2, 2.0, 3.1, 3.3, 4.9, 5.2, 6.1, 6.4, 8.0, 8.3, 9.9, 10.1)
d$k <- c(1, 2, 2, 3, 4, 4, 6, 7, 9, 10, 13, 15)
d$g <- rep(c("a", "b", "c"), 4)
d$s <- rep(c("p", "q", "r", "u"), each = 3)
d$t <- c(5, 8, 3, 9, 12, 4, 7, 10, 6, 11, 2, 13)
d$st <- c(1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0)
d$p <- c(0.1, 0.15, 0.2, 0.3, 0.35, 0.4, 0.5, 0.55, 0.6, 0.7, 0.8, 0.85)
d$o <- factor(c(1, 1, 2, 1, 2, 2, 3, 2, 3, 3, 3, 3), ordered = TRUE)
d$cat3 <- factor(c("u", "u", "v", "u", "w", "v", "v", "w", "w", "u", "w", "v"))
d$id <- rep(1:4, each = 3)
na <- d
for (v in c("y", "k", "t", "p", "o", "cat3")) na[[v]][3] <- NA
na$x[6] <- NA
nd <- data.frame(x = c(1, NA, 4), g = c("a", "b", "c"), s = c("p", "q", "r"))

L <- function(expr) {
  v <- tryCatch(expr, error = function(e) "E", warning = function(w) suppressWarnings(expr))
  if (identical(v, "E")) "E" else if (is.null(v)) "-" else if (is.matrix(v) || is.data.frame(v)) NROW(v) else length(v)
}
ext <- function(f) {
  rt <- paste(sapply(c("pearson", "deviance", "working", "response"), function(tp) L(residuals(f, type = tp))), collapse = "/")
  im <- L(tryCatch(influence.measures(f)$infmat, error = function(e) stop(e)))
  s <- tryCatch(capture.output(print(summary(f))), error = function(e) character(0))
  del <- grep("delet|missing|omitted", s, value = TRUE)
  paste0("res=", L(residuals(f)), " rtypes=", rt, " fit=", L(fitted(f)), " pred=", L(predict(f)),
    " rsta=", L(rstandard(f)), " rstu=", L(rstudent(f)), " hat=", L(hatvalues(f)), " cook=", L(cooks.distance(f)),
    " dfb=", L(dfbeta(f)), " dfbs=", L(dfbetas(f)), " dffits=", L(dffits(f)), " covr=", L(covratio(f)),
    " infl=", im, " w=", L(weights(f)), " mf=", L(model.frame(f)), " nobs=", tryCatch(nobs(f), error = function(e) "E"),
    " naact=", L(naresid(f$na.action, 1:10)), " newd=", L(predict(f, newdata = nd)),
    " summ=", if (length(del)) substr(trimws(del[1]), 1, 60) else "(none)")
}
acts <- list(default = NULL, omit = na.omit, exclude = na.exclude, fail = na.fail, pass = na.pass)
run <- function(name, fitter) {
  for (a in names(acts)) {
    msg <- tryCatch({
      f <- suppressWarnings(suppressMessages(if (is.null(acts[[a]])) fitter(NULL) else fitter(acts[[a]])))
      ext(f)
    }, error = function(e) paste("ERROR:", substr(conditionMessage(e), 1, 90)))
    cat(name, a, ":", msg, "\n")
  }
}
run("lm", function(a) if (is.null(a)) lm(y ~ x + g, na) else lm(y ~ x + g, na, na.action = a))
run("glm", function(a) if (is.null(a)) glm(k ~ x, poisson, na) else glm(k ~ x, poisson, na, na.action = a))
run("aov", function(a) if (is.null(a)) aov(y ~ g + x, na) else aov(y ~ g + x, na, na.action = a))
run("glm.nb", function(a) if (is.null(a)) glm.nb(k ~ x, na) else glm.nb(k ~ x, na, na.action = a))
run("rlm", function(a) if (is.null(a)) rlm(y ~ x, na) else rlm(y ~ x, na, na.action = a))
run("nls", function(a) if (is.null(a)) nls(y ~ b0 + b1 * x, na, start = list(b0 = 0, b1 = 1)) else nls(y ~ b0 + b1 * x, na, start = list(b0 = 0, b1 = 1), na.action = a))
run("loess", function(a) if (is.null(a)) loess(y ~ x, na, span = 0.9) else loess(y ~ x, na, span = 0.9, na.action = a))
run("rq", function(a) if (is.null(a)) rq(y ~ x, data = na) else rq(y ~ x, data = na, na.action = a))
run("betareg", function(a) if (is.null(a)) betareg(p ~ x, na) else betareg(p ~ x, na, na.action = a))
run("tobit", function(a) if (is.null(a)) tobit(y ~ x, data = na) else tobit(y ~ x, data = na, na.action = a))
run("survreg", function(a) if (is.null(a)) survreg(Surv(t, st) ~ x, na) else survreg(Surv(t, st) ~ x, na, na.action = a))
run("coxph", function(a) if (is.null(a)) coxph(Surv(t, st) ~ x, na) else coxph(Surv(t, st) ~ x, na, na.action = a))
run("polr", function(a) if (is.null(a)) polr(o ~ x, na) else polr(o ~ x, na, na.action = a))
run("clm", function(a) if (is.null(a)) clm(o ~ x, data = na) else clm(o ~ x, data = na, na.action = a))
run("multinom", function(a) if (is.null(a)) multinom(cat3 ~ x, na, trace = FALSE) else multinom(cat3 ~ x, na, trace = FALSE, na.action = a))
run("lda", function(a) if (is.null(a)) lda(cat3 ~ x, na) else lda(cat3 ~ x, na, na.action = a))
run("naiveBayes", function(a) if (is.null(a)) naiveBayes(cat3 ~ x, na) else naiveBayes(cat3 ~ x, na, na.action = a))
run("lmer", function(a) if (is.null(a)) lmer(y ~ x + (1 | s), na) else lmer(y ~ x + (1 | s), na, na.action = a))
run("glmer", function(a) if (is.null(a)) glmer(k ~ x + (1 | s), na, poisson) else glmer(k ~ x + (1 | s), na, poisson, na.action = a))
run("clmm", function(a) if (is.null(a)) clmm(o ~ x + (1 | s), data = na) else clmm(o ~ x + (1 | s), data = na, na.action = a))
run("geeglm", function(a) if (is.null(a)) geeglm(k ~ x, id = id, data = na, family = poisson) else geeglm(k ~ x, id = id, data = na, family = poisson, na.action = a))
run("coxme", function(a) if (is.null(a)) coxme(Surv(t, st) ~ x + (1 | s), na) else coxme(Surv(t, st) ~ x + (1 | s), na, na.action = a))
run("survfit", function(a) if (is.null(a)) survfit(Surv(t, st) ~ 1, na) else survfit(Surv(t, st) ~ 1, na, na.action = a))
run("manova", function(a) if (is.null(a)) manova(cbind(y, p) ~ g, na) else manova(cbind(y, p) ~ g, na, na.action = a))
## the formula tests: na.action only decides whether the call fails
for (a in names(acts)[-1]) {
  r <- tryCatch(t.test(y ~ g, data = subset(na, g != "c"), na.action = acts[[a]])$statistic, error = function(e) paste("ERROR:", conditionMessage(e)))
  cat("t.test formula", a, ":", format(r), "\n")
  r <- tryCatch(kruskal.test(y ~ g, data = na, na.action = acts[[a]])$statistic, error = function(e) paste("ERROR:", conditionMessage(e)))
  cat("kruskal formula", a, ":", format(r), "\n")
}
