# formula122-surv.R: the formula interfaces of coxph, survfit, survreg and cox.zph with Surv() on the left-hand
# side, strata() and cluster() on the right (1.22.0, experiment 3). Records the coefficient names, n and the number
# of events, the strata's names and order, the robust variance with cluster(), the status codings Surv accepts
# (0/1, 1/2, logical, an expression), counting-process data Surv(start, stop, event), transformations and factor()
# with Surv, survreg's scale per stratum, cox.zph's table (rows and the GLOBAL test) and survfit on a Cox fit with
# new data.
# Output: JSON on stdout, 17 significant digits. Run on x86_64 R (rstats-oracle-amd64:4.6.2).
library(jsonlite)
library(survival)
out <- list(R = R.version.string, arch = R.version$arch, survival = as.character(packageVersion("survival")))
run <- function(expr) {
  warns <- character()
  val <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))),
                             warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") })
  if (is.list(val) && !is.null(val$error)) return(list(error = val$error, warnings = warns))
  list(value = val, warnings = warns)
}
cox <- function(f) list(names = names(coef(f)), coef = unname(coef(f)), var = unname(f$var),
                        naive = if (is.null(f$naive.var)) NULL else unname(f$naive.var), n = f$n, nevent = f$nevent,
                        loglik = f$loglik, labels = attr(terms(f), "term.labels"))
sf <- function(f) list(strata = if (is.null(f$strata)) NULL else as.list(f$strata), time = f$time, surv = f$surv,
                       n.risk = f$n.risk, n.event = f$n.event, n = f$n)
sr <- function(f) list(names = names(coef(f)), coef = unname(coef(f)), scale = f$scale,
                       scale_names = names(f$scale), loglik = f$loglik, var_names = colnames(f$var))
zph <- function(z) list(table = unname(z$table), rows = rownames(z$table), cols = colnames(z$table),
                        transform = z$transform)
lng <- lung[!is.na(lung$ph.ecog), c("time", "status", "age", "sex", "ph.ecog", "inst")]
lng <- lng[!is.na(lng$inst), ]
lng$grp <- c("a", "b", "c")[(seq_len(nrow(lng)) %% 3) + 1]
out$n_rows <- nrow(lng)
c1 <- list()
c1$basic <- run(cox(coxph(Surv(time, status) ~ age + sex, lng)))
c1$status01 <- run(cox(coxph(Surv(time, status - 1) ~ age + sex, lng)))
c1$status_logical <- run(cox(coxph(Surv(time, status == 2) ~ age + sex, lng)))
c1$event_arg <- run(cox(coxph(Surv(time = time, event = status) ~ age, lng)))
c1$strata <- run(cox(coxph(Surv(time, status) ~ age + strata(sex), lng)))
c1$strata_two <- run(cox(coxph(Surv(time, status) ~ age + strata(sex, ph.ecog), lng)))
c1$strata_inter <- run(cox(coxph(Surv(time, status) ~ age * strata(sex), lng)))
c1$cluster <- run(cox(coxph(Surv(time, status) ~ age + sex + cluster(inst), lng)))
c1$cluster_arg <- run(cox(coxph(Surv(time, status) ~ age + sex, lng, cluster = inst)))
c1$strata_cluster <- run(cox(coxph(Surv(time, status) ~ age + strata(sex) + cluster(inst), lng)))
c1$factor <- run(cox(coxph(Surv(time, status) ~ factor(ph.ecog) + grp, lng)))
c1$transform <- run(cox(coxph(Surv(time, status) ~ log(age) + poly(age, 2), lng)))
c1$dot <- run(cox(coxph(Surv(time, status) ~ ., lng[, c("time", "status", "age", "sex")])))
c1$ties_breslow <- run(cox(coxph(Surv(time, status) ~ age, lng, ties = "breslow")))
# counting process: each subject split at day 200
cp <- survSplit(Surv(time, status) ~ age + sex, data = lng, cut = 200, episode = "ep")
c1$counting <- run(cox(coxph(Surv(tstart, time, status) ~ age + sex, cp)))
c1$counting_n <- nrow(cp)
c1$pred_lp <- run(unname(predict(coxph(Surv(time, status) ~ age + sex, lng),
                                 newdata = data.frame(age = c(50, 70), sex = c(1, 2)), type = "lp")))
c1$pred_risk_strata <- run(unname(predict(coxph(Surv(time, status) ~ age + strata(sex), lng),
                                          newdata = data.frame(age = c(50, 70), sex = c(1, 2)), type = "risk")))
out$coxph <- c1
s <- list()
s$one <- run(sf(survfit(Surv(time, status) ~ 1, lng)))
s$group <- run(sf(survfit(Surv(time, status) ~ sex, lng)))
s$group_chr <- run(sf(survfit(Surv(time, status) ~ grp, lng)))
s$two <- run(sf(survfit(Surv(time, status) ~ sex + ph.ecog, lng)))
s$strata_fn <- run(sf(survfit(Surv(time, status) ~ strata(sex), lng)))
s$factor_fn <- run(sf(survfit(Surv(time, status) ~ factor(sex), lng)))
s$cox_new <- run({
  f <- survfit(coxph(Surv(time, status) ~ age + sex, lng), newdata = data.frame(age = c(50, 70), sex = c(1, 2)))
  list(time = f$time, surv = unname(f$surv), n = f$n)
})
s$cox_strata <- run(sf(survfit(coxph(Surv(time, status) ~ age + strata(sex), lng),
                               newdata = data.frame(age = 60))))
out$survfit <- s
r <- list()
r$weibull <- run(sr(survreg(Surv(time, status) ~ age + sex, lng)))
r$strata <- run(sr(survreg(Surv(time, status) ~ age + strata(sex), lng)))
r$strata_and_term <- run(sr(survreg(Surv(time, status) ~ age + sex + strata(sex), lng)))
r$lognormal <- run(sr(survreg(Surv(time, status) ~ age + factor(ph.ecog), lng, dist = "lognormal")))
r$cluster <- run({
  f <- survreg(Surv(time, status) ~ age + sex + cluster(inst), lng)
  list(names = names(coef(f)), var = unname(f$var), naive = unname(f$naive.var))
})
r$pred <- run(unname(predict(survreg(Surv(time, status) ~ age + strata(sex), lng),
                             newdata = data.frame(age = c(50, 70), sex = c(1, 2)), type = "quantile", p = 0.5)))
out$survreg <- r
z <- list()
z$basic <- run(zph(cox.zph(coxph(Surv(time, status) ~ age + sex, lng))))
z$factor <- run(zph(cox.zph(coxph(Surv(time, status) ~ age + factor(ph.ecog), lng))))
z$terms_false <- run(zph(cox.zph(coxph(Surv(time, status) ~ age + factor(ph.ecog), lng), terms = FALSE)))
z$strata <- run(zph(cox.zph(coxph(Surv(time, status) ~ age + strata(sex), lng))))
z$poly <- run(zph(cox.zph(coxph(Surv(time, status) ~ poly(age, 2) + sex, lng))))
z$km <- run(zph(cox.zph(coxph(Surv(time, status) ~ age + sex, lng), transform = "identity")))
out$coxzph <- z
cat(toJSON(out, digits = I(17), auto_unbox = TRUE, null = "null", na = "string", pretty = FALSE))
