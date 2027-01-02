# ls_means of 7 rows, the covariate near 19700: the criterion at other starts and with the covariate centred. Numbers of R only.
d <- data.frame(x1 = c(19700, 19700, 19700, 19600, 19800, 19600, 19700), g = factor(c("drug", "drug", "drug", "drug", "drug", "drug", "placebo")),
  h = factor(c("low", "low", "low", "low", "control", "control", "control")), id = c("s12", "s12", "s13", "s13", "s13", "s14", "s15"), y = c(136, 140, 110, 119, 328, 146, 108))
ctl <- lme4::lmerControl(optimizer = "bobyqa", optCtrl = list(rhoend = 1e-10, maxfun = 1e5))
for (o in c(0, 19700)) for (s in c(0.1, 1, 10, 100)) {
  e <- d; e$x1 <- d$x1 - o
  m <- lmerTest::lmer(y ~ x1 + g + h + (1 | id), data = e, control = ctl, start = s)
  cat("origin", o, "start", s, "| logLik", format(as.numeric(logLik(m)), digits = 11), "| theta", format(lme4::getME(m, "theta"), digits = 6), "| means", format(as.data.frame(lmerTest::ls_means(m))$Estimate, digits = 7), "\n")
}
