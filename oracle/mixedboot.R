# oracle-platform: amd64
# Fixture generator for the parametric bootstrap of mixed models (1.35.0; public API only: lme4::bootMer,
# lme4::refit through bootMer, stats::confint(method = "boot")). x86_64 R for the random stream (oracle.sh).
# bootMer's statistic is the one of confint's rows (standard deviations and correlations, sigma, fixed effects), so
# the test compares rStats.js's refits with lme4's replicate by replicate (oracle/mixedconfint-behaviour.md, "1.35.0").
suppressPackageStartupMessages({library(lme4); library(jsonlite)})
num2str <- function(x) vapply(x, function(v) {
  if (is.na(v) && !is.nan(v)) return("NA")
  if (is.nan(v)) return("NaN")
  if (is.infinite(v)) return(if (v > 0) "Inf" else "-Inf")
  sprintf("%.17g", v)
}, character(1), USE.NAMES = FALSE)
capture <- function(f) {
  warnings <- character(0); messages <- character(0)
  value <- tryCatch(withCallingHandlers(f(),
    warning=function(cnd) { warnings <<- c(warnings, conditionMessage(cnd)); invokeRestart("muffleWarning") },
    message=function(cnd) { messages <<- c(messages, sub("\\n$", "", conditionMessage(cnd))); invokeRestart("muffleMessage") }),
    error=function(cnd) structure(list(message=conditionMessage(cnd)), class="oracle_error"))
  if (inherits(value, "oracle_error")) return(list(error=value$message, warnings=I(warnings), messages=I(messages)))
  list(value=value, warnings=I(warnings), messages=I(messages))
}
# confint's rows: per term the standard deviations then the correlations (as.data.frame(VarCorr) order), sigma, fixef
conf_stat <- function(withSigma) function(.) {
  vc <- as.data.frame(VarCorr(.))
  vc <- vc[vc$grp != "Residual", ]
  c(vc$sdcor, if (withSigma) sigma(.) else NULL, unname(fixef(.)))
}
dye <- as.data.frame(Dyestuff); dye$Batch <- as.character(dye$Batch)
sleep <- as.data.frame(sleepstudy); sleep$Subject <- as.character(sleep$Subject)
cb <- as.data.frame(cbpp); cb$herd <- as.character(cb$herd); cb$failures <- cb$size - cb$incidence
set.seed(1351)
pois <- data.frame(g=rep(paste0("g", 1:8), each=6), x=round(rep(seq(-1, 1, length.out=6), 8), 3))
u <- rnorm(8, 0, 0.6)
pois$y <- rpois(48, exp(0.4 + 0.5 * pois$x + u[as.integer(factor(pois$g))]))
bern <- data.frame(g=rep(paste0("h", 1:15), each=5), x=round(rnorm(75), 3))
v <- rnorm(15, 0, 1.2)
bern$y <- rbinom(75, 1, plogis(-0.3 + 0.8 * bern$x + v[as.integer(factor(bern$g))]))
gam <- data.frame(g=rep(paste0("k", 1:6), each=5), x=round(rnorm(30), 3))
w <- rnorm(6, 0, 0.3)
gam$y <- round(rgamma(30, shape=4, rate=4 / exp(1 + 0.3 * gam$x + w[as.integer(factor(gam$g))])), 3)

cases <- list(
  list(id="dyestuff-ml", kind="lmer", data=dye, formula="Yield ~ 1 + (1 | Batch)", REML=FALSE,
       boots=list(list(nsim=20L, seed=7L), list(nsim=10L, seed=8L, use.u=TRUE), list(nsim=10L, seed=101L), list(nsim=39L, seed=5L),
                  list(nsim=5L, seed=1L)),
       confints=list(list(nsim=20L, seed=7L), list(nsim=20L, seed=7L, boot.type="basic"), list(nsim=20L, seed=7L, boot.type="norm"),
                     list(nsim=10L, seed=101L), list(nsim=39L, seed=5L), list(nsim=20L, seed=7L, level=0.9, parm="theta_"),
                     list(nsim=20L, seed=7L, signames=FALSE, parm=c(1L, 3L)), list(nsim=5L, seed=1L, level=1.1))),
  list(id="sleepstudy-reml", kind="lmer", data=sleep, formula="Reaction ~ Days + (Days | Subject)", REML=TRUE,
       boots=list(list(nsim=10L, seed=1L)),
       confints=list(list(nsim=10L, seed=1L), list(nsim=10L, seed=1L, signames=FALSE, boot.type="norm"))),
  list(id="cbpp", kind="glmer", data=cb, formula="cbind(incidence, failures) ~ period + (1 | herd)", family="binomial", nAGQ=1L,
       boots=list(list(nsim=10L, seed=3L)),
       confints=list(list(nsim=10L, seed=3L), list(nsim=10L, seed=3L, boot.type="norm"))),
  list(id="poisson", kind="glmer", data=pois, formula="y ~ x + (1 | g)", family="poisson", nAGQ=1L,
       boots=list(list(nsim=10L, seed=4L)), confints=list(list(nsim=10L, seed=4L))),
  list(id="poisson-agq5", kind="glmer", data=pois, formula="y ~ x + (1 | g)", family="poisson", nAGQ=5L,
       boots=list(list(nsim=5L, seed=4L)), confints=list(list(nsim=5L, seed=4L))),
  list(id="bernoulli", kind="glmer", data=bern, formula="y ~ x + (1 | g)", family="binomial", nAGQ=1L,
       boots=list(list(nsim=5L, seed=10L)), confints=list(list(nsim=5L, seed=10L))),
  list(id="gamma", kind="glmer", data=gam, formula="y ~ x + (1 | g)", family="Gamma", nAGQ=1L,
       boots=list(list(nsim=5L, seed=9L)), confints=list(list(nsim=5L, seed=9L)))
)

rows <- lapply(cases, function(case) {
  # bobyqa with a tight rhoend (refit keeps the fit's control): lme4's refits then end near the exact optima that
  # rStats.js's are, so that the replicates can be compared closely (the defaults stop at about 1e-5 relative)
  fit <- if (case$kind == "lmer") lme4::lmer(as.formula(case$formula), data=case$data, REML=case$REML,
                                             control=lmerControl(optimizer="bobyqa", optCtrl=list(rhoend=1e-12, maxfun=1e5))) else
    lme4::glmer(as.formula(case$formula), data=case$data, family=switch(case$family, binomial=binomial(), poisson=poisson(), Gamma=Gamma()),
                nAGQ=case$nAGQ, control=glmerControl(optimizer="bobyqa", optCtrl=list(rhoend=1e-12, maxfun=1e5)))
  withSigma <- case$kind == "lmer" || case$family == "Gamma"
  boots <- lapply(case$boots, function(a) {
    r <- capture(function() do.call(function(...) lme4::bootMer(fit, conf_stat(withSigma), ...), a))
    out <- list(opts=a, warnings=r$warnings, messages=r$messages)
    if (!is.null(r$error)) { out$error <- r$error; return(out) }
    b <- r$value
    out$t0 <- I(num2str(b$t0))
    out$t <- lapply(seq_len(nrow(b$t)), function(i) I(num2str(b$t[i, ])))
    out$failures <- attr(b, "bootFail")
    out
  })
  confints <- lapply(case$confints, function(a) {
    r <- capture(function() do.call(function(...) stats::confint(fit, method="boot", ...), a))
    out <- list(opts=a, warnings=r$warnings, messages=r$messages)
    if (!is.null(r$error)) { out$error <- r$error; return(out) }
    m <- r$value
    out$rowNames <- I(rownames(m)); out$colNames <- I(colnames(m))
    out$lower <- I(num2str(m[, 1])); out$upper <- I(num2str(m[, 2]))
    out
  })
  # R's estimates (public getME, fixef, sigma, predict, fitted): the test simulates from them, so that the responses are
  # R's and the replicates differ only by the refits' optima
  ref <- list(theta=I(num2str(getME(fit, "theta"))), b=I(num2str(as.vector(getME(fit, "b")))), fixef=I(num2str(unname(fixef(fit)))),
              sigma=num2str(sigma(fit)), eta=I(num2str(unname(predict(fit, type="link")))), fitted=I(num2str(unname(fitted(fit)))),
              stat=I(num2str(conf_stat(withSigma)(fit))))
  list(id=case$id, kind=case$kind, formula=case$formula, REML=case$REML, family=case$family, nAGQ=case$nAGQ, ref=ref,
       data=lapply(case$data, function(col) if (is.numeric(col)) I(num2str(col)) else I(as.character(col))),
       boots=boots, confints=confints)
})
tj <- function(x) jsonlite::toJSON(x, auto_unbox=TRUE, digits=NA, null="null", na="string")
out <- list(`function`="mixedBoot", r_version=R.version.string,
            packages=list(lme4=as.character(packageVersion("lme4")), Matrix=as.character(packageVersion("Matrix"))),
            cases=rows)
writeLines(tj(out), file.path("/out", "mixedBoot.json"))
cat(sprintf("mixedBoot: %d cases\n", length(rows)))
