# An lmer fit with an outlier in the covariate: the REML criterion of the default start, other starts and units. Numbers of R only.
d <- data.frame(
  x1 = c(0.72,0.262,0.211,0.348,0.308,0.0628,2.51,0.162,1.37,10002.34,0.968,16,2.05,21.9,10.1,1.27,0.0107,0.0342,2.02,0.823,0.838,0.388,0.773,0.528,1.73),
  h = rep(c("low", "control"), c(13, 12)),
  id = rep(c("s10", "s11", "s12", "s13", "s14", "s15", "s16"), c(4, 4, 3, 4, 3, 4, 3)),
  y = c(100004.48,100004.12,100007.95,100020.5,100009.85,100003.11,100020.3,100007.61,100026.9,100004,100008.35,100041.2,100024.5,100004.23,101015.2,100011.3,100002.21,100001.18,100042.1,100049.4,100029.4,100009.14,100012.2,100010.2,100002.55))
show <- function(tag, m, k) cat(tag, "| logLik", format(as.numeric(logLik(m)), digits = 12), "| theta", format(lme4::getME(m, "theta"), digits = 6), "| sigma", format(sigma(m), digits = 7), "| F", format(lmerTest::contest(m, rbind(c(0, 1, 0, 0), c(0, 0, 1, 0)))[["F value"]], digits = 7), "\n")
ctl <- lme4::lmerControl(optimizer = "bobyqa", optCtrl = list(rhoend = 1e-10, maxfun = 1e5))
show("as given", lmerTest::lmer(y ~ x1 * h + (1 | id), data = d, control = ctl))
for (s in c(0, 0.1, 5)) show(paste("start", s), lmerTest::lmer(y ~ x1 * h + (1 | id), data = d, control = ctl, start = s))
e <- d; e$y <- d$y - 1e5
show("y - 1e5", lmerTest::lmer(y ~ x1 * h + (1 | id), data = e, control = ctl))
e$x1 <- d$x1 / 1000
show("x1 / 1000 too (logLik + 2 log 1000)", lmerTest::lmer(y ~ x1 * h + (1 | id), data = e, control = ctl))
