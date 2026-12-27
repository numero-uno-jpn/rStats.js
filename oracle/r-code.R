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
# what a call returns, by its class: a fit, its summary, the table of anova, a prediction, limits (a matrix), an effect size or residuals
values <- function(x) {
  if (inherits(x, "glm")) return(glm_values(x))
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

results <- lapply(names(cases), function(id) {
  got <- tryCatch(with_warnings(function() values(cases[[id]]())), error = function(e) stop(id, ": ", conditionMessage(e)))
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
