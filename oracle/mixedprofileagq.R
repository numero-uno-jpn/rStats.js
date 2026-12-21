# Fixture generator for the profile intervals of glmer fits with nAGQ > 1 (1.35.0; public API only:
# lme4::glmer and stats::confint, oracle/mixedconfint-behaviour.md "1.35.0"). The default profile (maxpts = 100)
# is recorded, with R's estimates so that the test can centre the profile at R's fit.
num2str <- function(x) vapply(x, function(v) {
  if (is.na(v) && !is.nan(v)) return("NA")
  if (is.nan(v)) return("NaN")
  if (is.infinite(v)) return(if (v > 0) "Inf" else "-Inf")
  sprintf("%.17g", v)
}, character(1), USE.NAMES = FALSE)
suppressPackageStartupMessages({library(lme4); library(jsonlite)})

capture <- function(f) {
  warnings <- character(0); messages <- character(0)
  value <- tryCatch(withCallingHandlers(f(),
    warning=function(cnd) { warnings <<- c(warnings, conditionMessage(cnd)); invokeRestart("muffleWarning") },
    message=function(cnd) { messages <<- c(messages, sub("\\n$", "", conditionMessage(cnd))); invokeRestart("muffleMessage") }),
    error=function(cnd) structure(list(message=conditionMessage(cnd)), class="oracle_error"))
  if (inherits(value, "oracle_error")) return(list(error=value$message, warnings=I(unique(warnings)), messages=I(unique(messages))))
  list(value=value, warnings=I(unique(warnings)), messages=I(unique(messages)))
}
matrix_record <- function(m) list(rowNames=I(rownames(m)), lower=I(num2str(m[, 1])), upper=I(num2str(m[, 2])))

cb <- as.data.frame(cbpp)
cb$herd <- as.character(cb$herd)
cb$failures <- cb$size - cb$incidence
set.seed(1351)
pois <- data.frame(g=rep(paste0("g", 1:8), each=6), x=round(rep(seq(-1, 1, length.out=6), 8), 3))
u <- rnorm(8, 0, 0.6)
pois$y <- rpois(48, exp(0.4 + 0.5 * pois$x + u[as.integer(factor(pois$g))]))
bern <- data.frame(g=rep(paste0("h", 1:15), each=5), x=round(rnorm(75), 3))
v <- rnorm(15, 0, 1.2)
bern$y <- rbinom(75, 1, plogis(-0.3 + 0.8 * bern$x + v[as.integer(factor(bern$g))]))

cases <- list(
  list(id="cbpp-laplace", data=cb, formula="cbind(incidence, failures) ~ period + (1 | herd)", family="binomial", nAGQ=1L,
       calls=list(list(), list(level=0.9, parm="theta_"))),
  list(id="cbpp-agq5", data=cb, formula="cbind(incidence, failures) ~ period + (1 | herd)", family="binomial", nAGQ=5L,
       calls=list(list(), list(level=0.8), list(parm="beta_", signames=FALSE))),
  list(id="cbpp-agq25", data=cb, formula="cbind(incidence, failures) ~ period + (1 | herd)", family="binomial", nAGQ=25L,
       calls=list(list())),
  list(id="poisson-agq7", data=pois, formula="y ~ x + (1 | g)", family="poisson", nAGQ=7L,
       calls=list(list(), list(parm=c(1L, 3L), level=0.99))),
  list(id="bernoulli-agq3", data=bern, formula="y ~ x + (1 | g)", family="binomial", nAGQ=3L,
       calls=list(list()))
)

rows <- lapply(cases, function(case) {
  fam <- if (case$family == "binomial") binomial() else poisson()
  fit <- lme4::glmer(as.formula(case$formula), data=case$data, family=fam, nAGQ=case$nAGQ)
  calls <- lapply(case$calls, function(a) {
    r <- capture(function() do.call(function(...) stats::confint(fit, ...), a))
    out <- list(opts=a, warnings=r$warnings, messages=r$messages)
    if (!is.null(r$error)) out$error <- r$error else out$value <- matrix_record(r$value)
    out
  })
  list(id=case$id, formula=case$formula, family=case$family, nAGQ=case$nAGQ,
       data=lapply(case$data, function(col) if (is.numeric(col)) I(num2str(col)) else I(as.character(col))),
       theta=I(num2str(lme4::getME(fit, "theta"))), fixef=I(num2str(lme4::fixef(fit))),
       stdError=I(num2str(coef(summary(fit))[, "Std. Error"])),
       minus2logLik=num2str(-2 * as.numeric(logLik(fit))), calls=calls)
})

tj <- function(x) jsonlite::toJSON(x, auto_unbox=TRUE, digits=NA, null="null", na="string")
out <- list(`function`="mixedProfileAgq", r_version=R.version.string,
            packages=list(lme4=as.character(packageVersion("lme4")), Matrix=as.character(packageVersion("Matrix"))),
            cases=rows)
writeLines(tj(out), file.path("/out", "mixedProfileAgq.json"))
cat(sprintf("mixedProfileAgq: %d cases\n", length(rows)))
