source("/oracle/_anova.R")
suppressPackageStartupMessages(library(survival))

# survreg with cluster() and robust (fixture survregCluster; 1.48.0; experiments/w148/b4/06-survreg-cluster.txt): var,
# naive.var and the summary table.
cases <- list()
add <- function(...) cases[[length(cases) + 1]] <<- list(...)
lu <- na.omit(lung[1:100, c("time", "status", "age", "sex", "inst")])
set.seed(5); lu$w <- round(runif(nrow(lu), .5, 2.5), 2)
add(formula = "Surv(time, status) ~ age + sex + cluster(inst)", data = lu)
add(formula = "Surv(time, status) ~ age + sex", data = lu, robust = TRUE)
add(formula = "Surv(time, status) ~ age + sex", data = lu, robust = TRUE, weights = "w")
add(formula = "Surv(time, status) ~ age + strata(sex) + cluster(inst)", data = lu, dist = "lognormal")
add(formula = "Surv(time, status) ~ age + cluster(inst)", data = lu, dist = "exponential")
add(formula = "Surv(time, status) ~ age + cluster(inst)", data = lu, dist = "weibull", scale = 1)
add(formula = "Surv(time, status) ~ age + sex + cluster(inst)", data = lu, weights = "w", dist = "loglogistic")
add(formula = "Surv(time, status) ~ age + sex + cluster(inst)", data = lu, robust = FALSE)

write_anova_fixture("survregCluster", cases, function(a) {
  d <- a$data
  args <- list(as.formula(a$formula), data = d)
  if (!is.null(a$weights)) args$weights <- d[[a$weights]]
  if (!is.null(a$robust)) args$robust <- a$robust
  if (!is.null(a$dist)) args$dist <- a$dist
  if (!is.null(a$scale)) args$scale <- a$scale
  f <- do.call(survreg, args)
  tb <- summary(f)$table
  list(var = lapply(seq_len(nrow(f$var)), function(i) I(num2str(f$var[i, ]))),
       hasNaive = I(!is.null(f$naive.var)),
       table = lapply(seq_len(nrow(tb)), function(i) I(num2str(tb[i, ]))),
       loglik = I(num2str(f$loglik)))
})
