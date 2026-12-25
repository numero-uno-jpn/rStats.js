# weightit-asympt/r1.R: lm_weightit, glm_weightit and coxph_weightit with vcov "asympt" and "HC0" (WeightIt 2.1.0), public
# calls only; the data are the synthetic 240 rows of data.csv. Written by gen.py from body1.R.
# Output: JSON on stdout, 17 significant digits. Run on x86_64 R (rstats-oracle-amd64:4.6.2).
library(jsonlite)
suppressPackageStartupMessages({ library(WeightIt); library(survival) })
run <- function(expr) {
  warns <- character(0); msgs <- character(0)
  value <- withCallingHandlers(
    tryCatch(expr, error = function(e) structure(list(message = conditionMessage(e)), class = "caught")),
    warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") },
    message = function(m) { msgs <<- c(msgs, conditionMessage(m)); invokeRestart("muffleMessage") })
  if (inherits(value, "caught")) return(list(error = value$message, warnings = warns, messages = msgs))
  list(value = value, warnings = warns, messages = msgs)
}
## DATA
f <- treat ~ age + sex + bmi + diabetes + systolic
res <- function(fit) {
  s <- summary(fit, ci = TRUE)$coefficients
  list(type = fit$vcov_type, coef = unname(coef(fit)), names = names(coef(fit)), vcov = unname(vcov(fit)),
       table = unname(s), columns = colnames(s))
}
out <- list(R = R.version.string, versions = sapply(c("WeightIt", "survival"), function(p) as.character(packageVersion(p))))
w <- list()
cases <- list(c("glm", "ATE"), c("glm", "ATT"), c("glm", "ATC"), c("glm", "ATO"), c("cbps", "ATE"), c("cbps", "ATT"),
              c("cbps", "ATC"), c("cbps", "ATO"), c("ipt", "ATE"), c("ipt", "ATT"), c("ipt", "ATC"), c("ebal", "ATE"),
              c("ebal", "ATT"), c("ebal", "ATC"))
for (k in cases) {
  id <- paste(k, collapse = "_")
  w <- weightit(f, data = d, method = k[1], estimand = k[2])
  for (v in c("asympt", "HC0")) {
    # the treatment alone, and with covariates in the outcome model
    out[[paste(id, "gaussian", v, sep = "_")]] <- run(res(lm_weightit(pressure ~ treat, data = d, weightit = w, vcov = v)))
    out[[paste(id, "gaussian3", v, sep = "_")]] <- run(res(lm_weightit(pressure ~ treat + age + bmi, data = d, weightit = w, vcov = v)))
    out[[paste(id, "binomial", v, sep = "_")]] <- run(res(glm_weightit(relapse ~ treat, data = d, weightit = w, family = binomial, vcov = v)))
    out[[paste(id, "binomial3", v, sep = "_")]] <- run(res(glm_weightit(relapse ~ treat + age + bmi, data = d, weightit = w, family = binomial, vcov = v)))
    out[[paste(id, "quasipoisson", v, sep = "_")]] <- run(res(glm_weightit(relapse ~ treat, data = d, weightit = w, family = quasipoisson, vcov = v)))
    out[[paste(id, "quasipoisson3", v, sep = "_")]] <- run(res(glm_weightit(relapse ~ treat + age + bmi, data = d, weightit = w, family = quasipoisson, vcov = v)))
    out[[paste(id, "cox", v, sep = "_")]] <- run(res(coxph_weightit(Surv(months, died) ~ treat, data = d, weightit = w, vcov = v)))
    out[[paste(id, "cox3", v, sep = "_")]] <- run(res(coxph_weightit(Surv(months, died) ~ treat + age + bmi, data = d, weightit = w, vcov = v)))
    # many tied deaths
    d$m5 <- ceiling(d$months / 5)
    out[[paste(id, "coxtied", v, sep = "_")]] <- run(res(coxph_weightit(Surv(m5, died) ~ treat, data = d, weightit = w, vcov = v)))
    out[[paste(id, "coxtiedbreslow", v, sep = "_")]] <- run(res(coxph_weightit(Surv(m5, died) ~ treat, data = d, weightit = w, vcov = v, ties = "breslow")))
  }
}
# stabilised weights
w <- weightit(f, data = d, method = "glm", estimand = "ATE", stabilize = TRUE)
for (v in c("asympt", "HC0")) {
  out[[paste("stab_gaussian", v, sep = "_")]] <- run(res(lm_weightit(pressure ~ treat, data = d, weightit = w, vcov = v)))
  out[[paste("stab_gaussian3", v, sep = "_")]] <- run(res(lm_weightit(pressure ~ treat + age + bmi, data = d, weightit = w, vcov = v)))
  out[[paste("stab_cox", v, sep = "_")]] <- run(res(coxph_weightit(Surv(months, died) ~ treat, data = d, weightit = w, vcov = v)))
}
# trimmed weights: asympt, and the default
w0 <- weightit(f, data = d, method = "glm", estimand = "ATE")
wt <- suppressMessages(trim(w0, at = 0.95))
out$trim_asympt <- run(res(lm_weightit(pressure ~ treat, data = d, weightit = wt, vcov = "asympt")))
out$trim_default <- run(res(lm_weightit(pressure ~ treat, data = d, weightit = wt)))
out$trim_HC0 <- run(res(lm_weightit(pressure ~ treat, data = d, weightit = wt, vcov = "HC0")))
# missing outcomes
dm <- d; dm$pressure[c(3, 40, 77, 120)] <- NA; dm$relapse[c(3, 40, 77, 120)] <- NA; dm$months[c(3, 40, 77, 120)] <- NA
for (v in c("asympt", "HC0")) {
  out[[paste("miss_gaussian", v, sep = "_")]] <- run(res(lm_weightit(pressure ~ treat, data = dm, weightit = w0, vcov = v)))
  out[[paste("miss_binomial", v, sep = "_")]] <- run(res(glm_weightit(relapse ~ treat, data = dm, weightit = w0, family = binomial, vcov = v)))
  out[[paste("miss_cox", v, sep = "_")]] <- run(res(coxph_weightit(Surv(months, died) ~ treat, data = dm, weightit = w0, vcov = v)))
}
# an aliased covariate in the outcome model; no event in one group; no event at all; one outcome value in one group
d$age2 <- 2 * d$age
out$alias <- run(res(lm_weightit(pressure ~ treat + age + age2, data = d, weightit = w0, vcov = "asympt")))
d$dz <- ifelse(d$treat == 1, 0, d$died)
out$cox_onegroup <- run(res(coxph_weightit(Surv(months, dz) ~ treat, data = d, weightit = w0, vcov = "asympt")))
d$d0 <- 0
out$cox_none <- run(res(coxph_weightit(Surv(months, d0) ~ treat, data = d, weightit = w0, vcov = "asympt")))
d$rz <- ifelse(d$treat == 1, 0, d$relapse)
out$binomial_sep <- run(res(glm_weightit(rz ~ treat, data = d, weightit = w0, family = binomial, vcov = "asympt")))
# a propensity score model that separates the groups
d$sep <- d$treat * 10 + d$age / 100
ws <- run(weightit(treat ~ sep, data = d, method = "glm", estimand = "ATE"))
out$ps_sep_warnings <- ws$warnings
out$ps_sep <- run(res(lm_weightit(pressure ~ treat, data = d, weightit = ws$value, vcov = "asympt")))
cat(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string"), "\n")
