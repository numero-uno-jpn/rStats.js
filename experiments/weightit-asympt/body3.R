# weightit-asympt/r3.R: survfit with cluster (survival 3.8-12): right-censored and counting-process data, weights, ctype and
# stype, a missing cluster, robust = FALSE. Public calls only; written by gen.py from body3.R. JSON on stdout.
library(jsonlite)
suppressPackageStartupMessages(library(survival))
run <- function(expr) {
  warns <- character(0)
  value <- withCallingHandlers(
    tryCatch(expr, error = function(e) structure(list(message = conditionMessage(e)), class = "caught")),
    warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") })
  if (inherits(value, "caught")) return(list(error = value$message, warnings = warns))
  list(value = value, warnings = warns)
}
## DATA
res <- function(fit) {
  s <- summary(fit, censored = TRUE)
  tab <- s$table
  list(time = s$time, surv = s$surv, se = s$std.err, lower = s$lower, upper = s$upper, cumhaz = s$cumhaz, seh = s$std.chaz,
       n = fit$n, table = unname(as.matrix(if (is.matrix(tab)) tab else t(tab))), columns = if (is.matrix(tab)) colnames(tab) else names(tab))
}
n <- nrow(d)
d$w <- round(0.5 + (d$bmi %% 3), 2)
d$k <- (seq_len(n) * 7) %% 50           # clusters of 4 or 5 across the groups
d$name <- paste0("c", d$k)
d$pair <- NA; d$pair[d$treat == 1] <- seq_len(sum(d$treat == 1)); d$pair[d$treat == 0] <- seq_len(sum(d$treat == 0))
d$m5 <- ceiling(d$months / 5)
out <- list(R = R.version.string, survival = as.character(packageVersion("survival")), w = d$w, k = d$k, m5 = d$m5, pair = d$pair)
out$one <- run(res(survfit(Surv(months, died) ~ 1, data = d, cluster = k)))
out$two <- run(res(survfit(Surv(months, died) ~ treat, data = d, cluster = k)))
out$name <- run(res(survfit(Surv(months, died) ~ treat, data = d, cluster = name)))
out$tied <- run(res(survfit(Surv(m5, died) ~ treat, data = d, cluster = k)))
out$weighted <- run(res(survfit(Surv(months, died) ~ treat, data = d, cluster = k, weights = w)))
out$ctype2 <- run(res(survfit(Surv(m5, died) ~ treat, data = d, cluster = k, ctype = 2)))
out$stype2 <- run(res(survfit(Surv(m5, died) ~ treat, data = d, cluster = k, stype = 2)))
out$stype2ctype2 <- run(res(survfit(Surv(m5, died) ~ treat, data = d, cluster = k, stype = 2, ctype = 2)))
out$plain <- run(res(survfit(Surv(months, died) ~ treat, data = d, cluster = k, conf.type = "plain")))
# pairs with one member in each group, and the robust curve without them
out$pairs <- run(res(survfit(Surv(months, died) ~ treat, data = d, cluster = pair)))
out$robust <- run(res(survfit(Surv(months, died) ~ treat, data = d, robust = TRUE)))
out$robustFALSE <- run(res(survfit(Surv(months, died) ~ treat, data = d, cluster = k, robust = FALSE)))
d$kna <- d$k; d$kna[c(4, 90)] <- NA
out$missing <- run(res(survfit(Surv(months, died) ~ treat, data = d, cluster = kna)))
# one cluster
d$c1 <- 1
out$single <- run(res(survfit(Surv(months, died) ~ 1, data = d, cluster = c1)))
# counting process: each follow-up above 12 split at 12, with the subject's id, and clusters of subjects
long <- survSplit(Surv(months, died) ~ ., data = d, cut = 12, id = "id")
out$long <- list(tstart = long$tstart, months = long$months, died = long$died, id = long$id, k = long$k, treat = long$treat)
out$counting <- run(res(survfit(Surv(tstart, months, died) ~ treat, data = long, id = id, cluster = k)))
out$countingNoId <- run(res(survfit(Surv(tstart, months, died) ~ treat, data = long, cluster = k)))
cat(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string"), "\n")
