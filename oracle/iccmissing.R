# oracle-memory: 1g
source("/oracle/_htest.R")

# psych::ICC with missing ratings on its default lmer path (fixture iccMissing, 1.35.0). See
# oracle/methodcomparison-behaviour.md, section 3.4 (1.35.0), and experiments/feat135-diag2-log.md. Written from
# psych's and lme4's help pages and output only (no R or package code was read).
#
# Arguments: x (n subjects × k raters, as rows; "NA" for a missing rating), and where given alpha.
# Expected (as oracle/iccpsych.R):
#   results   per type [ICC, F, df1, df2, p, lower, upper]; MSW; lme [ID, Items, Residual, Total] variances;
#             n.obs, n.judge; warnings; messages
# Reference (refKind "tight"): the same crossed model fitted by lme4's lmer with REML and its optimiser run to a
# relative tolerance of about 1e-12 (bobyqa, rhoend 1e-14), the variance components [ID, Items, Residual] and the
# REML criterion (REMLcrit) at the fit; psych's default fit stops about 1e-5 (relative) from the optimum.

suppressPackageStartupMessages({library(psych); library(lme4)})

set.seed(20261203)
cases <- list()
add <- function(...) cases[[length(cases) + 1]] <<- list(...)

sf <- matrix(c(9, 2, 5, 8, 6, 1, 3, 2, 8, 4, 6, 8, 7, 1, 2, 6, 10, 5, 6, 9, 6, 2, 4, 7), 6, byrow = TRUE)
r10 <- round(matrix(rnorm(40, 5), 10) + rnorm(10) * 2, 1)
r30 <- round(matrix(rnorm(150, 50, 4), 30) + rnorm(30, 0, 8) + rep(c(0, 1.5, -1, 2, 0.5), each = 30), 1)
m1 <- sf; m1[2, 3] <- NA
m2 <- r10; m2[cbind(c(1, 5, 9), c(2, 4, 1))] <- NA
m3 <- r30; m3[sample(length(m3), 20)] <- NA
m4 <- sf; m4[cbind(c(1, 2, 3, 4), c(1, 2, 3, 4))] <- NA                 # one missing per row in rows 1-4
m5 <- sf; m5[3, ] <- c(NA, NA, NA, 6)                                    # a subject with one rating
m6 <- rbind(sf, c(NA, NA, NA, NA))                                       # a subject without ratings
neg <- matrix(c(1, 5, 5, 1, 2, 4, 4, 2, 3, 3.2, 2, 2.5), 6, byrow = TRUE); neg[2, 1] <- NA   # subject variance 0
nojudge <- round(matrix(rnorm(24), 8) + rnorm(8) * 3, 2)
nojudge <- nojudge - rep(colMeans(nojudge), each = 8) + rep(c(0.01, -0.02, 0.01), each = 8); nojudge[3, 2] <- NA
for (m in list(m1, m2, m3, m4, m5, m6, neg, nojudge)) add(x = m)
add(x = m3, alpha = 0.1)
add(x = m2 + 1e4)
add(x = m2 * 1e-3)
add(x = sf)                                                               # complete: the closed form

run_icc <- function(a) {
  msgs <- character(0)
  r <- withCallingHandlers(call_with(ICC, list(x = a$x, alpha = a$alpha)),
    message = function(m) { msgs <<- c(msgs, sub("\n$", "", conditionMessage(m))); invokeRestart("muffleMessage") })
  list(r = r, messages = unique(msgs))
}

write_htest_fixture("iccMissing", cases, function(a) {
  rr <- run_icc(a); r <- rr$r
  res <- r$results
  list(results = setNames(lapply(seq_len(nrow(res)), function(i) I(num2str(unlist(res[i, 2:8])))), res$type),
       MSW = num2str(r$MSW), lme = I(num2str(r$lme$variance)), n.obs = num2str(r$n.obs), n.judge = num2str(r$n.judge),
       messages = I(rr$messages))
}, function(a) {
  x <- a$x; n <- nrow(x); k <- ncol(x)
  d <- data.frame(values = as.vector(x), id = factor(rep(seq_len(n), k)), items = factor(rep(seq_len(k), each = n)))
  d <- d[!is.na(d$values), ]
  ctl <- lmerControl(optimizer = "bobyqa", optCtrl = list(rhoend = 1e-14, maxfun = 1e5), check.conv.singular = "ignore")
  f <- suppressMessages(suppressWarnings(lmer(values ~ 1 + (1 | id) + (1 | items), data = d, REML = TRUE, control = ctl)))
  vc <- as.data.frame(VarCorr(f))
  v <- c(vc$vcov[vc$grp == "id"], vc$vcov[vc$grp == "items"], vc$vcov[vc$grp == "Residual"])
  list(refKind = "tight", lme = I(num2str(v)), REMLcrit = num2str(REMLcrit(f)))
}, warnings = TRUE)
