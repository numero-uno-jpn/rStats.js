# levels 1.46.0 probe 2: the binary inputs given by labels in R (factor(y, levels = ...) or y == "<1>"): glm, svyglm,
# glmnet (binomial, and the multinomial class order), geeglm, clogit
suppressPackageStartupMessages({ library(survival); library(glmnet); library(geepack); library(survey) })
options(digits = 15)
run <- function(label, expr) {
  w <- character(0)
  r <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(m) { w <<- c(w, conditionMessage(m)); invokeRestart("muffleWarning") })
  cat(sprintf("%-30s %s%s\n", label, if (is.character(r)) paste(r, collapse = " ") else paste(sprintf("%.15g", r), collapse = " "),
    if (length(w)) paste0("  [W] ", paste(unique(w), collapse = " | ")) else ""))
}
x1 <- c(0.5, 1.2, -0.3, 0.8, 1.5, -1, 0.2, 0.9, -0.5, 1.1, 0.3, -0.8, 1.4, 0, -0.2, 0.6, 0.7, -0.4, 1, 0.1)
x2 <- c(3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9, 3, 2, 3, 8, 4)
y <- c("no", "yes", "no", "yes", "yes", "no", "no", "yes", "no", "yes", "no", "no", "yes", "no", "yes", "yes", "no", "no", "yes", "no")
id <- rep(1:5, each = 4)
# glm with factor(y, levels = c("no", "yes")) and the reversed order
run("glm no/yes", coef(glm(factor(y, levels = c("no", "yes")) ~ x1, family = binomial)))
run("glm yes/no", { f <- glm(factor(y, levels = c("yes", "no")) ~ x1, family = binomial); c(coef(f), deviance(f)) })
run("glm quasi yes/no", { f <- glm(factor(y, levels = c("yes", "no")) ~ x1, family = quasibinomial); c(coef(f), summary(f)$dispersion) })
# svyglm with the response as a factor
w <- c(1, 2, 1, 3, 1, 2, 2, 1, 1, 3, 1, 2, 1, 1, 2, 3, 1, 2, 1, 1)
run("svyglm yes/no", { d <- data.frame(y = factor(y, levels = c("yes", "no")), x1, w); des <- svydesign(ids = ~1, weights = ~w, data = d)
  f <- svyglm(y ~ x1, design = des, family = quasibinomial()); c(coef(f), sqrt(diag(vcov(f)))) })
# glmnet binomial with a factor y and the multinomial class order
X <- cbind(x1, x2)
run("glmnet binomial yes/no", { f <- glmnet(X, factor(y, levels = c("yes", "no")), family = "binomial", lambda = 0.05); c(f$a0, as.numeric(f$beta), f$classnames) })
g3 <- rep(c("lo", "mid", "hi", "mid", "lo"), 4)
run("glmnet multinomial order", { f <- glmnet(X, factor(g3, levels = c("mid", "hi", "lo")), family = "multinomial", lambda = 0.05); names(f$beta) })
run("glmnet multinomial a0", { f <- glmnet(X, factor(g3, levels = c("mid", "hi", "lo")), family = "multinomial", lambda = 0.05); as.numeric(f$a0) })
run("glmnet multinomial a0 sorted", { f <- glmnet(X, factor(g3), family = "multinomial", lambda = 0.05); as.numeric(f$a0) })
# geeglm with a factor response (R stops: NA/NaN/Inf in 'y'), and with the response recoded to 0/1 (no = 1)
run("geeglm factor", { d <- data.frame(y = factor(y, levels = c("yes", "no")), x1, id); f <- geeglm(y ~ x1, id = id, data = d, family = binomial, corstr = "exchangeable"); coef(f) })
run("geeglm 0/1 no=1", { d <- data.frame(y = as.numeric(y == "no"), x1, id); f <- geeglm(y ~ x1, id = id, data = d, family = binomial, corstr = "exchangeable"); c(coef(f), sqrt(diag(vcov(f)))) })
# clogit with the case given by a label
st <- rep(1:5, each = 4)
case <- c("ctl", "case", "ctl", "ctl", "case", "ctl", "ctl", "ctl", "ctl", "ctl", "case", "ctl", "ctl", "ctl", "ctl", "case", "case", "ctl", "ctl", "ctl")
run("clogit case", { f <- clogit(case == "case" ~ x1 + strata(st)); c(coef(f), f$loglik) })
