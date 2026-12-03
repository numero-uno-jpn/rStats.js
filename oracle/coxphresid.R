source("/oracle/_anova.R")
suppressPackageStartupMessages(library(survival))

# residuals(coxph fit, type = "score" | "dfbeta" | "dfbetas", weighted, collapse) (fixture coxphResid; 1.35.0,
# behaviour in oracle/coxph2-behaviour.md, section "1.35.0: the score and dfbeta residuals").
#   Arguments: formula (coxph's, as deparsed), data (columns; xTypes gives each column's type), and optionally weights
#   (a column name), ties, robust (TRUE/FALSE), init and iterMax (coxph.control(iter.max)); type, weighted (absent:
#   R's default, FALSE for "score" and TRUE for the others), collapse (TRUE, or an array of labels, one per row of the
#   data: R gets the labels of the rows used, or all of them with collapseAll).
#   Expected: residuals (one array per row; rows of the data used in input order, or one per collapsing label in the
#   order of first appearance) and rowNames (the labels, only when collapsed). Errors as {"error": message}.

cases <- list()
add <- function(...) cases[[length(cases) + 1]] <<- list(...)
types <- c("score", "dfbeta", "dfbetas")

ov <- ovarian[, c("futime", "fustat", "age", "ecog.ps", "rx")]
lu <- lung[1:90, c("time", "status", "age", "sex", "ph.ecog", "inst", "wt.loss")]   # with missing values
set.seed(20261203)
lu$w <- round(runif(nrow(lu), 0.4, 2.5), 3)
lu$wi <- sample(1:3, nrow(lu), replace = TRUE)
lu$grp <- c("p", "q", "r")[lu$inst %% 3 + 1]
he <- heart[1:120, c("start", "stop", "event", "age", "surgery", "transplant", "id")]

for (tp in types) {
  add(formula = "Surv(futime, fustat) ~ age + ecog.ps", data = ov, type = tp)
  add(formula = "Surv(futime, fustat) ~ age + ecog.ps", data = ov, ties = "breslow", type = tp)
  add(formula = "Surv(time, status) ~ age + sex + ph.ecog", data = lu, type = tp)
  add(formula = "Surv(time, status) ~ age + sex + ph.ecog", data = lu, weights = "w", type = tp)
  add(formula = "Surv(time, status) ~ age + sex + ph.ecog", data = lu, weights = "w", type = tp, weighted = !(tp == "score"))
  add(formula = "Surv(time, status) ~ age + sex + ph.ecog", data = lu, weights = "wi", type = tp)
  add(formula = "Surv(time, status) ~ age + ph.ecog + strata(sex)", data = lu, type = tp)
  add(formula = "Surv(time, status) ~ age + sex + cluster(inst)", data = lu, type = tp)
  add(formula = "Surv(time, status) ~ age + sex + cluster(inst)", data = lu, type = tp, collapse = TRUE)
  add(formula = "Surv(time, status) ~ age + factor(ph.ecog)", data = lu, type = tp, robust = TRUE)
  add(formula = "Surv(start, stop, event) ~ age + surgery + transplant", data = he, type = tp)
  add(formula = "Surv(start, stop, event) ~ age + surgery + transplant + cluster(id)", data = he, type = tp, collapse = TRUE)
  add(formula = "Surv(start, stop, event) ~ age + transplant + strata(surgery)", data = he, type = tp, ties = "breslow")
  add(formula = "Surv(futime, fustat) ~ age + ecog.ps + offset(rx / 2)", data = ov, type = tp)
  add(formula = "Surv(futime, fustat) ~ age + ecog.ps", data = ov, type = tp, init = c(0.05, 0.3), iterMax = 0)
}
# collapse by an arbitrary vector (labels in the order of first appearance), weighted or not
for (tp in types) {
  add(formula = "Surv(time, status) ~ age + sex", data = lu, type = tp, collapse = lu$grp)
  add(formula = "Surv(time, status) ~ age + sex", data = lu, type = tp, collapse = rev(lu$inst), weights = "w")
  add(formula = "Surv(time, status) ~ age + sex", data = lu, type = tp, collapse = lu$grp, weights = "w", weighted = TRUE)
}
# the collapsing vector of all rows of the data although rows were dropped
add(formula = "Surv(time, status) ~ age + ph.ecog", data = lu, type = "dfbeta", collapse = lu$grp, collapseAll = TRUE)
# an aliased column: its score residuals, dfbeta 0 and dfbetas NaN
lu2 <- lu; lu2$age2 <- lu2$age * 2
for (tp in types) add(formula = "Surv(time, status) ~ age + age2 + sex", data = lu2, type = tp)
# no events
ov0 <- ov; ov0$fustat <- 0
for (tp in types) add(formula = "Surv(futime, fustat) ~ age + ecog.ps", data = ov0, type = tp)
# one covariate (R returns a vector)
for (tp in types) add(formula = "Surv(futime, fustat) ~ age", data = ov, type = tp)

write_anova_fixture("coxphResid", cases, function(a) {
  d <- a$data
  args <- list(formula = as.formula(a$formula), data = d)
  if (!is.null(a$weights)) args$weights <- d[[a$weights]]
  if (!is.null(a$ties)) args$ties <- a$ties
  if (!is.null(a$robust)) args$robust <- a$robust
  if (!is.null(a$init)) args$init <- a$init
  if (!is.null(a$iterMax)) args$control <- coxph.control(iter.max = a$iterMax)
  fit <- do.call(coxph, args)
  r <- list(object = fit, type = a$type)
  if (!is.null(a$weighted)) r$weighted <- a$weighted
  if (!is.null(a$collapse)) {
    cl <- a$collapse
    if (!isTRUE(cl) && is.null(a$collapseAll)) {
      used <- if (is.null(fit$na.action)) seq_len(nrow(d)) else seq_len(nrow(d))[-fit$na.action]
      cl <- cl[used]
    }
    r$collapse <- cl
  }
  res <- do.call(residuals, r)
  m <- if (is.matrix(res)) res else matrix(res, ncol = 1, dimnames = list(names(res), NULL))
  out <- list(residuals = lapply(seq_len(nrow(m)), function(i) I(num2str(unname(m[i, ])))))
  if (!is.null(a$collapse)) out$rowNames <- I(rownames(m))
  out
})
