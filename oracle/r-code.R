# The R code that rCode writes (oracle/_r-code-cases.R, from scripts/r-code-cases.mjs), run as it is: the values it
# gives, for test/rCode.test.ts, with the MD5 of the cases run (the test compares it with that of today's code).
source("/oracle/_common.R")
source("/oracle/_r-code-cases.R")

vec <- function(x) I(num2str(as.vector(x)))
glm_values <- function(fit) {
  s <- summary(fit)
  list(
    names = I(names(coef(fit))),
    coefficients = vec(coef(fit)),
    stdError = vec(coef(s)[, 2]),
    deviance = num2str(fit$deviance),
    nullDeviance = num2str(fit$null.deviance),
    aic = num2str(fit$aic),
    dfResidual = num2str(fit$df.residual),
    fitted = vec(fitted(fit))
  )
}
# the meta-analyses (metafor, meta): numbers in the order of META_VALUES in test/rCode.test.ts
of <- function(x, names) vec(unlist(lapply(names, function(n) as.numeric(unlist(x[[n]])))))
meta_values <- function(x) {
  if (inherits(x, "escalc")) return(of(x, c("yi", "vi")))
  if (inherits(x, c("rma.mh", "rma.peto"))) return(of(x, c("beta", "se", "zval", "pval", "ci.lb", "ci.ub", "QE", "QEp", "I2", "H2")))
  if (inherits(x, "rma")) return(of(x, c("beta", "se", "zval", "pval", "ci.lb", "ci.ub", "tau2", "se.tau2", "QE", "QEp", "QM", "QMp", "I2", "H2")))
  if (inherits(x, "confint.rma")) return(vec(x$random))
  if (inherits(x, "predict.rma")) return(of(x, c("pred", "se", "ci.lb", "ci.ub", "pi.lb", "pi.ub")))
  if (inherits(x, "regtest")) return(of(x, c("zval", "pval", "est", "ci.lb", "ci.ub")))
  if (inherits(x, "ranktest")) return(of(x, c("tau", "pval")))
  if (inherits(x, "metabias")) return(of(x, c("statistic", "pval")))
  # (behind the steps come rows for the pooled values)
  if (inherits(x, c("metainf", "metacum"))) return(vec(unlist(lapply(c("TE", "seTE", "lower", "upper", "pval", "tau2", "I2"), function(n) as.numeric(x[[n]])[seq_along(x$TE)]))))
  # (not the limits of tau2 and tau: a note says that they differ)
  if (inherits(x, "meta")) return(of(x, c(
    "TE", "seTE", "TE.common", "seTE.common", "lower.common", "upper.common", "statistic.common", "pval.common", "TE.random", "seTE.random",
    "lower.random", "upper.random", "statistic.random", "pval.random", "lower.predict", "upper.predict", "Q", "df.Q", "pval.Q", "tau2",
    "H", "lower.H", "upper.H", "I2", "lower.I2", "upper.I2"
  )))
  if (is.data.frame(x) && all(c("studlab", "x", "y") %in% names(x))) return(of(x, c("x", "y")))
  NULL
}
# the estimated marginal means (emmeans): the columns of numbers of the table; the parts of a list one after the other
emm_values <- function(x) {
  if (inherits(x, "emm_list")) return(list(parts = lapply(seq_along(x), function(i) emm_values(x[[i]]))))
  if (inherits(x, "emmGrid")) x <- summary(x)
  if (!inherits(x, "summary_emm")) return(NULL)
  x <- as.data.frame(x)
  x <- x[vapply(x, is.numeric, TRUE)]
  list(columns = I(names(x)), table = lapply(seq_len(ncol(x)), function(j) vec(x[[j]])))
}
table_values <- function(x) list(names = I(rownames(x)), columns = I(colnames(x)), table = lapply(seq_len(ncol(x)), function(j) vec(x[, j])))
# what a call returns, by its class: a fit, its summary, the table of anova, a prediction, limits (a matrix), an effect size or residuals
values <- function(x) {
  if (inherits(x, "glm")) return(glm_values(x))
  # the mixed models: a fit, its summary, lmerTest's step (the two tables)
  if (inherits(x, "merMod")) return(list(names = I(names(lme4::fixef(x))), coefficients = vec(lme4::fixef(x)), stdError = vec(sqrt(diag(as.matrix(vcov(x))))),
    theta = vec(lme4::getME(x, "theta")), sigma = num2str(sigma(x)), logLik = num2str(as.numeric(logLik(x)))))
  if (inherits(x, "summary.merMod")) return(table_values(coef(x)))
  if (inherits(x, "step_list")) return(list(parts = list(table_values(as.data.frame(x$random)), table_values(as.data.frame(x$fixed)))))
  if (inherits(x, "ls_means")) x <- as.data.frame(x)[c("Estimate", "Std. Error", "df", "t value", "lower", "upper", "Pr(>|t|)")]
  numbers <- emm_values(x)
  if (!is.null(numbers)) return(numbers)
  numbers <- meta_values(x)
  if (!is.null(numbers)) return(list(values = numbers))
  if (inherits(x, "summary.glm")) return(list(names = I(rownames(coef(x))), table = lapply(seq_len(ncol(coef(x))), function(j) vec(coef(x)[, j])), dispersion = num2str(x$dispersion)))
  # the effect sizes of tables (epitools, epiR, irr): all the numbers rStats.js gives as well
  if (inherits(x, "irrlist")) return(list(values = vec(c(x$value, x$statistic, x$p.value))))
  if (inherits(x, "epi.tests")) {
    which <- c("se", "sp", "pv.pos", "pv.neg", "lr.pos", "lr.neg", "diag.ac", "diag.or", "tp", "ap", "youden", "nndx")
    return(list(values = vec(t(as.matrix(x$detail[match(which, x$detail$statistic), c("est", "lower", "upper")])))))
  }
  if (is.list(x) && !is.null(x$measure)) return(list(values = vec(c(x$measure[2, ], x$p.value[2, ]))))
  # (DescTools: the estimate and its limits, a matrix of one row that may have no name)
  if (is.matrix(x) && identical(colnames(x)[1], "est")) return(list(values = vec(x)))
  if (is.data.frame(x)) return(list(names = I(rownames(x)), columns = I(colnames(x)), table = lapply(seq_len(ncol(x)), function(j) vec(x[[j]]))))
  if (is.list(x)) return(list(fit = vec(x$fit), seFit = vec(x$se.fit)))
  if (is.matrix(x)) return(list(names = I(rownames(x)), columns = I(colnames(x)), table = lapply(seq_len(ncol(x)), function(j) vec(x[, j]))))
  list(values = vec(x))
}

# as a script runs it, at the top level (metareg looks for the variables of its formula there), and without what it made
run <- function(id) {
  before <- ls(globalenv(), all.names = TRUE)
  on.exit(rm(list = setdiff(ls(globalenv(), all.names = TRUE), before), envir = globalenv()))
  values(eval(body(cases[[id]]), globalenv()))
}

results <- lapply(names(cases), function(id) {
  got <- tryCatch(with_warnings(function() run(id)), error = function(e) stop(id, ": ", conditionMessage(e)))
  list(id = id, warnings = got$warnings, value = got$value)
})

tj <- function(x) jsonlite::toJSON(x, auto_unbox = TRUE, digits = NA)
lines <- c(
  "{",
  '  "function": "rCode",',
  sprintf('  "r_version": %s,', tj(R.version.string)),
  sprintf('  "cases_md5": %s,', tj(cases_md5)),
  # the numbers, and the bytes of the strings, as R read them
  sprintf('  "round_trip": %s,', tj(list(
    numbers = I(sprintf("%.17g", round_trip$numbers)),
    strings = I(vapply(round_trip$strings, function(s) paste(as.character(charToRaw(enc2utf8(s))), collapse = ""), "", USE.NAMES = FALSE))
  ))),
  '  "cases": [',
  paste0("    ", vapply(results, tj, character(1)), c(rep(",", length(results) - 1), "")),
  "  ]",
  "}"
)
writeLines(lines, "/out/r-code.json", useBytes = TRUE)
cat("r-code:", length(results), "cases\n")
