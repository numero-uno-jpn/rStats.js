source("/oracle/_anova.R")
suppressPackageStartupMessages(library(survival))

# coxph with ties = "exact" (fixture coxphExact; 1.48.0): coefficients, variance, loglik, score test, iter, martingale residuals,
# survfit of the fit (experiments/w148/b4/03-exact.txt)
cases <- list()
add <- function(...) cases[[length(cases) + 1]] <<- list(...)
lu <- na.omit(lung[1:80, c("time", "status", "age", "sex", "ph.ecog", "inst")])
lu$time <- round(lu$time / 40)   # many ties
lu$s <- pmax(0, lu$time - 3)
lu$f <- factor(lu$ph.ecog)
ov <- ovarian[, c("futime", "fustat", "age", "ecog.ps")]
he <- heart[1:100, c("start", "stop", "event", "age", "surgery", "transplant")]
add(formula = "Surv(time, status) ~ age + sex", data = lu)
add(formula = "Surv(time, status) ~ age + sex + ph.ecog", data = lu)
add(formula = "Surv(time, status) ~ age + f", data = lu)
add(formula = "Surv(time, status) ~ age + strata(sex)", data = lu)
add(formula = "Surv(time, status) ~ age + sex + offset(ph.ecog / 10)", data = lu)
add(formula = "Surv(futime, fustat) ~ age + ecog.ps", data = ov)
add(formula = "Surv(time, status) ~ age", data = lu, init = 0.5)
add(formula = "Surv(start, stop, event) ~ age + surgery + transplant", data = he)
add(formula = "Surv(s, time, status) ~ age + sex", data = lu[lu$time > lu$s, ])
add(formula = "Surv(time, status) ~ age + sex", data = lu, weights = "age")
add(formula = "Surv(time, status) ~ age + sex", data = lu, robust = TRUE)
add(formula = "Surv(time, status) ~ age + sex + cluster(inst)", data = lu)

write_anova_fixture("coxphExact", cases, function(a) {
  d <- a$data
  args <- list(formula = as.formula(a$formula), data = d, ties = "exact")
  if (!is.null(a$weights)) args$weights <- d[[a$weights]]
  if (!is.null(a$robust)) args$robust <- a$robust
  if (!is.null(a$init)) args$init <- a$init
  if (!is.null(a$iterMax)) args$control <- coxph.control(iter.max = a$iterMax)
  fit <- do.call(coxph, args)
  nd <- d[1, , drop = FALSE]
  nd$age <- 60; nd$sex <- 1; nd$ph.ecog <- 1; nd$f <- factor(1, levels = levels(d$f)); nd$ecog.ps <- 1; nd$surgery <- 0; nd$transplant <- 0
  sf <- try(survfit(fit, newdata = nd), silent = TRUE)
  list(coef = I(num2str(unname(coef(fit)))), var = lapply(seq_len(nrow(fit$var)), function(i) I(num2str(fit$var[i, ]))),
       loglik = I(num2str(fit$loglik)), score = I(num2str(fit$score)), iter = I(num2str(fit$iter)), wald = I(num2str(fit$wald.test)),
       martingale = I(num2str(unname(residuals(fit, type = "martingale")))),
       surv = if (inherits(sf, "try-error") || !is.null(a$strata)) I(character(0)) else I(num2str(sf$surv)), time = if (inherits(sf, "try-error")) I(character(0)) else I(num2str(sf$time)))
})
