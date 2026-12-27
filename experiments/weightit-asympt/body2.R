# weightit-asympt/r2.R: the estimating functions (sandwich's estfun and bread, public generics) of coxph_weightit and
# lm_weightit with and without the part of the weights, and the propensity score model's: what the cross term of "asympt"
# is for the Cox model. Public calls only; written by gen.py from body2.R. JSON on stdout.
library(jsonlite)
suppressPackageStartupMessages({ library(WeightIt); library(survival); library(sandwich) })
## DATA
f <- treat ~ age + sex + bmi + diabetes + systolic
d$m5 <- ceiling(d$months / 5)
# distinct times, and the same without censoring
d$u <- rank(d$months, ties.method = "first")
d$one <- 1
out <- list()
for (e in c("ATE", "ATT")) {
  w <- weightit(f, data = d, method = "glm", estimand = e)
  fits <- list(gaussian = lm_weightit(pressure ~ treat, data = d, weightit = w),
               cox = coxph_weightit(Surv(months, died) ~ treat, data = d, weightit = w),
               tied = coxph_weightit(Surv(m5, died) ~ treat, data = d, weightit = w),
               distinct = coxph_weightit(Surv(u, died) ~ treat, data = d, weightit = w),
               uncensored = coxph_weightit(Surv(u, one) ~ treat, data = d, weightit = w))
  for (k in names(fits)) out[[paste(e, k, sep = "_")]] <- list(
    coef = unname(coef(fits[[k]])), vcov = unname(vcov(fits[[k]])),
    asympt = unname(as.matrix(estfun(fits[[k]], asympt = TRUE))), fixed = unname(as.matrix(estfun(fits[[k]], asympt = FALSE))),
    bread = unname(as.matrix(bread(fits[[k]]))))
}
cat(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string"), "\n")
