# 1.33.0 experiment 6a: exploring free1way (R 4.6): the object's components, print and summary texts, on the help
# page's examples (Kruskal-Wallis on airquality, Friedman, McNemar as a 2 x 2 x n table, Mantel-Haenszel).
suppressPackageStartupMessages(library(jsonlite))
run <- function(expr) {
  warns <- character()
  val <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))),
                             warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") })
  list(val = val, warnings = warns)
}
out <- list(version = R.version.string)
aq <- data.frame(oz = airquality$Ozone, mo = factor(airquality$Month))
kt <- free1way(oz ~ mo, data = aq)
out$kt_class <- class(kt)
out$kt_names <- names(kt)
out$kt_print <- capture.output(print(kt))
out$kt_coef <- coef(kt)
out$kt_vcov <- as.vector(vcov(kt))
out$kt_logLik <- as.vector(logLik(kt))
out$kt_logLik_attr <- c(attr(logLik(kt), "df"), attr(logLik(kt), "nobs"))
sm <- summary(kt)
out$sm_class <- class(sm)
out$sm_names <- names(sm)
out$sm_print <- capture.output(print(sm))
out$sm_perm <- capture.output(print(summary(kt, test = "Permutation")))
out$sm_lrt <- capture.output(print(summary(kt, test = "LRT")))
out$sm_rao <- capture.output(print(summary(kt, test = "Rao")))
out$kruskal <- unlist(kruskal.test(oz ~ mo, data = aq)[c("statistic", "parameter", "p.value")])
out$confint_wald <- as.vector(confint(kt, test = "Wald"))
out$confint_wald_dim <- dim(confint(kt, test = "Wald"))
out$confint_wald_dimnames <- dimnames(confint(kt, test = "Wald"))
out$confint_perm <- run(as.vector(confint(kt)))$val
out$confint_lrt <- run(as.vector(confint(kt, test = "LRT")))$val
out$confint_rao <- run(as.vector(confint(kt, test = "Rao")))$val
# the 2-sample case against wilcox.test
x <- c(1.1, 2.3, 2.9, 3.4, 4.8, 5.2, 6.7, 7.1)
y <- c(2.2, 3.8, 5.9, 6.4, 8.0, 8.8, 9.5)
d <- data.frame(v = c(x, y), g = factor(rep(c("a", "b"), c(8, 7))))
f2 <- free1way(v ~ g, data = d)
out$two_print <- capture.output(print(f2))
out$two_names <- names(f2)
out$two_coef <- coef(f2)
out$two_summary <- capture.output(print(summary(f2)))
s2 <- summary(f2)
out$two_summary_fields <- lapply(names(s2), function(nm) { v <- s2[[nm]]; if (is.numeric(v) || is.character(v)) as.vector(v) else class(v) })
names(out$two_summary_fields) <- names(s2)
out$two_wilcox <- unlist(wilcox.test(v ~ g, data = d, exact = FALSE, correct = FALSE)[c("statistic", "p.value")])
out$two_what <- lapply(c("shift", "PI", "AU", "OVL"), function(w) coef(f2, what = w))
out$two_confint_what <- lapply(c("shift", "PI", "AU", "OVL"), function(w) as.vector(confint(f2, what = w)))
out$two_confint_what_wald <- lapply(c("shift", "PI", "AU", "OVL"), function(w) as.vector(confint(f2, test = "Wald", what = w)))
for (lk in c("logit", "probit", "cloglog", "loglog")) {
  r <- run({ f <- free1way(v ~ g, data = d, link = lk); list(coef = as.vector(coef(f)), logLik = as.vector(logLik(f)), vcov = as.vector(vcov(f)), print = capture.output(print(f)), summ = capture.output(print(summary(f)))) })
  out[[paste0("link_", lk)]] <- r$val
}
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
