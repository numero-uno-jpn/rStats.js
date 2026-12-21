# oracle-platform: amd64
# Fixture generator for simulate.merMod's newdata, newparams and allow.new.levels (1.35.0; public API only:
# lme4::lmer, lme4::glmer, stats::simulate, getME, fixef, sigma, predict, fitted). x86_64 R for the random stream.
# Each case records R's estimates (the test simulates from them, as oracle/mixedsimulate.R's test does), each call
# its options, R's values (or error), warnings and the RNG state after the call (oracle/mixedsimulate-behaviour.md,
# "1.35.0").
suppressPackageStartupMessages({library(lme4); library(jsonlite)})
num2str <- function(x) vapply(x, function(v) {
  if (is.na(v) && !is.nan(v)) return("NA")
  if (is.nan(v)) return("NaN")
  if (is.infinite(v)) return(if (v > 0) "Inf" else "-Inf")
  sprintf("%.17g", v)
}, character(1), USE.NAMES = FALSE)
frame_record <- function(d) lapply(d, function(col) if (is.numeric(col)) I(num2str(col)) else I(as.character(col)))
sl <- as.data.frame(sleepstudy); sl$Subject <- as.character(sl$Subject)
nd1 <- rbind(sl[sl$Subject %in% c("308", "335") & sl$Days <= 3, ], data.frame(Reaction=NA, Days=0:2, Subject="999"))
nd2 <- sl[sl$Subject %in% c("308", "335") & sl$Days <= 3, ]
pen <- as.data.frame(Penicillin); pen$plate <- as.character(pen$plate); pen$sample <- as.character(pen$sample)
ndp <- pen[c(30, 2, 77, 5, 100), ]; ndp$plate[5] <- "zz"
cb <- as.data.frame(cbpp); cb$herd <- as.character(cb$herd); cb$failures <- cb$size - cb$incidence
cb5 <- cb; cb5$size <- cb5$size + 5; cb5$failures <- cb5$size - cb5$incidence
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
ndpois <- data.frame(g=c("g2", "g9", "g1", "g9", NA), x=c(0, 0.5, -1, 1, 0.2))
ndbern <- bern[c(70, 3, 41, 12, 5), ]

npl <- list(theta=c(0.5, 0.1, 0.2), beta=c(250, 10), sigma=20)
npc <- list(theta=0.3, beta=c(-1, -0.5, -0.5, -1))
cases <- list(
  list(id="sleepstudy", kind="lmer", data=sl, formula="Reaction ~ Days + (Days | Subject)", newdata=list(nd1=nd1, nd2=nd2), calls=list(
    list(nsim=2L, seed=1L, newparams=npl), list(nsim=1L, seed=2L, newparams=npl, re.form=NULL),
    list(nsim=1L, seed=9L, newparams=list(beta=c(250, 10))), list(nsim=1L, seed=9L, newparams=list(theta=c(1, 0.2))),
    list(nsim=1L, seed=9L, newparams=list(theta=c(1, 0, 1), beta=1, sigma=3)),
    list(nsim=2L, seed=3L, newdata="nd1", allow.new.levels=TRUE), list(nsim=1L, seed=4L, newdata="nd1", allow.new.levels=TRUE, re.form=NULL),
    list(nsim=1L, seed=5L, newdata="nd1"), list(nsim=2L, seed=6L, newdata="nd2"),
    list(nsim=2L, seed=10L, newdata="nd1", allow.new.levels=TRUE, newparams=npl),
    list(nsim=1L, seed=13L, newdata="nd1", allow.new.levels=TRUE, use.u=TRUE),
    list(nsim=1L, seed=14L, newdata="nd2", re.form=~(1 | Subject)))),
  list(id="penicillin", kind="lmer", data=pen, formula="diameter ~ (1 | plate) + (1 | sample)", newdata=list(ndp=ndp), calls=list(
    list(nsim=2L, seed=12L, newdata="ndp", allow.new.levels=TRUE), list(nsim=1L, seed=12L, newdata="ndp", allow.new.levels=TRUE, re.form=NULL),
    list(nsim=1L, seed=12L, newdata="ndp", allow.new.levels=TRUE, re.form=~(1 | sample)))),
  list(id="cbpp", kind="glmer", family="binomial", data=cb, formula="cbind(incidence, failures) ~ period + (1 | herd)", newdata=list(cb=cb, cb5=cb5), calls=list(
    list(nsim=2L, seed=8L, newparams=npc), list(nsim=1L, seed=11L, newparams=npc, re.form=NULL),
    list(nsim=1L, seed=11L, newparams=c(npc, sigma=2)), list(nsim=2L, seed=18L, newdata="cb"), list(nsim=1L, seed=19L, newdata="cb", re.form=NULL),
    list(nsim=1L, seed=13L, newdata="cb5", re.form=NULL))),
  list(id="poisson", kind="glmer", family="poisson", data=pois, formula="y ~ x + (1 | g)", newdata=list(ndpois=ndpois), calls=list(
    list(nsim=2L, seed=15L, newdata="ndpois", allow.new.levels=TRUE), list(nsim=1L, seed=15L, newdata="ndpois", allow.new.levels=TRUE, re.form=NULL),
    list(nsim=1L, seed=15L, newdata="ndpois", re.form=NULL), list(nsim=2L, seed=20L, newparams=list(theta=0.8, beta=c(0.2, 0.7))))),
  list(id="bernoulli", kind="glmer", family="binomial", data=bern, formula="y ~ x + (1 | g)", newdata=list(ndbern=ndbern), calls=list(
    list(nsim=2L, seed=17L, newdata="ndbern"), list(nsim=1L, seed=17L, newdata="ndbern", re.form=NULL))),
  list(id="gamma", kind="glmer", family="Gamma", data=gam, formula="y ~ x + (1 | g)", newdata=list(), calls=list(
    list(nsim=2L, seed=16L, newparams=list(theta=0.1, beta=c(0.4, -0.1), sigma=0.3)), list(nsim=1L, seed=16L, newparams=list(theta=0.1, beta=c(0.4, -0.1)))))
)

rows <- lapply(cases, function(case) {
  fit <- if (case$kind == "lmer") lme4::lmer(as.formula(case$formula), data=case$data) else
    lme4::glmer(as.formula(case$formula), data=case$data, family=switch(case$family, binomial=binomial(), poisson=poisson(), Gamma=Gamma()))
  ref <- list(theta=I(num2str(getME(fit, "theta"))), b=I(num2str(as.vector(getME(fit, "b")))), fixef=I(num2str(unname(fixef(fit)))),
              sigma=num2str(sigma(fit)), eta=I(num2str(unname(predict(fit, type="link")))), fitted=I(num2str(unname(fitted(fit)))))
  calls <- lapply(case$calls, function(a) {
    b <- a
    if (!is.null(b$newdata)) b$newdata <- case$newdata[[b$newdata]]
    warnings <- character(0)
    r <- tryCatch(withCallingHandlers(do.call(function(...) stats::simulate(fit, ...), b),
      warning=function(cnd) { warnings <<- c(warnings, conditionMessage(cnd)); invokeRestart("muffleWarning") }),
      error=function(e) structure(list(message=conditionMessage(e)), class="oracle_error"))
    rec <- a
    if (!is.null(rec$re.form)) rec$re.form <- paste(as.character(rec$re.form), collapse="")
    if ("re.form" %in% names(a) && is.null(a$re.form)) rec["re.form"] <- list(NULL)
    out <- list(opts=rec, reFormNull="re.form" %in% names(a) && is.null(a$re.form), warnings=I(unique(warnings)), rngAfter=I(as.character(.Random.seed)))
    if (inherits(r, "oracle_error")) { out$error <- r$message; return(out) }
    out$sims <- lapply(r, function(col) if (is.matrix(col)) lapply(seq_len(nrow(col)), function(i) I(num2str(col[i, ]))) else I(num2str(col)))
    out
  })
  list(id=case$id, kind=case$kind, family=case$family, formula=case$formula, data=frame_record(case$data),
       newdata=lapply(case$newdata, frame_record), ref=ref, calls=calls)
})
tj <- function(x) jsonlite::toJSON(x, auto_unbox=TRUE, digits=NA, null="null", na="string")
out <- list(`function`="mixedSimulateNew", r_version=R.version.string,
            packages=list(lme4=as.character(packageVersion("lme4")), Matrix=as.character(packageVersion("Matrix"))), cases=rows)
writeLines(tj(out), file.path("/out", "mixedSimulateNew.json"))
cat(sprintf("mixedSimulateNew: %d cases\n", length(rows)))
