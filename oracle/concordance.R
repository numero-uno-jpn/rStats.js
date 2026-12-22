source("/oracle/_anova.R")
suppressPackageStartupMessages(library(survival))

# concordance(Surv(time, status) ~ x), with reverse, weights and strata, and concordance(coxph fit) (fixture concordance;
# 1.48.0; experiments/w148/b4/04-conc.txt): the counts, the concordance and its variance.
cases <- list()
add <- function(...) cases[[length(cases) + 1]] <<- list(...)
d <- data.frame(t = c(1,2,2,3,3,4,5,6), s = c(1,1,0,1,1,0,1,1), x = c(5,3,3,4,6,2,2,1), w = c(1,2,1,3,1,2,1,2), g = c(1,1,1,1,2,2,2,2))
lu <- na.omit(lung[1:90, c("time", "status", "age", "sex", "ph.ecog", "inst")])
lu$tm <- round(lu$time / 20)
lu$w <- round(seq(0.5, 2.5, length.out = nrow(lu)), 2)[order(lu$age)]
add(kind = "formula", data = d, rhs = "x")
add(kind = "formula", data = d, rhs = "x", reverse = TRUE)
add(kind = "formula", data = d, rhs = "x", weights = "w")
add(kind = "formula", data = d, rhs = "x + strata(g)")
add(kind = "formula", data = lu, rhs = "age", yt = "tm")
add(kind = "formula", data = lu, rhs = "age", yt = "time", weights = "w")
add(kind = "formula", data = lu, rhs = "ph.ecog + strata(sex)", yt = "tm", reverse = TRUE)
add(kind = "fit", data = lu, formula = "Surv(tm, status) ~ age + sex")
add(kind = "fit", data = lu, formula = "Surv(time, status) ~ age + sex + ph.ecog", ties = "breslow")
add(kind = "fit", data = lu, formula = "Surv(tm, status) ~ age + strata(sex)")
add(kind = "fit", data = lu, formula = "Surv(tm, status) ~ age + sex", weights = "w")

write_anova_fixture("concordance", cases, function(a) {
  dd <- a$data
  yt <- if (is.null(a$yt)) "t" else a$yt
  if (a$kind == "formula") {
    st <- if (is.null(a$yt)) "s" else "status"
    f <- as.formula(paste0("Surv(", yt, ", ", st, ") ~ ", a$rhs))
    args <- list(f, data = dd)
    if (!is.null(a$weights)) args$weights <- dd[[a$weights]]
    if (!is.null(a$reverse)) args$reverse <- a$reverse
    cc <- do.call(concordance, args)
  } else {
    args <- list(as.formula(a$formula), data = dd)
    if (!is.null(a$weights)) args$weights <- dd[[a$weights]]
    if (!is.null(a$ties)) args$ties <- a$ties
    cc <- concordance(do.call(coxph, args))
  }
  list(count = I(num2str(unname(cc$count))), concordance = I(num2str(cc$concordance)), var = I(num2str(cc$var)))
})
