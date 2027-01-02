# The new kinds of watch1523m (1.52.3): each fit in the units of the data and in others. Numbers of R only.
d <- data.frame(
  x1 = c(0.00107, 0.00126, 0.00114, 0.00141, 0.00139, 0.00096, 0.00126, 0.00132, 0.00106, 0.00131, 0.00102, 0.00146, 0.00151, 0.00144, 0.0012, 0.00119, 0.00126, 0.00104, 0.00115, 0.00128, 0.00139, 0.00096, 0.00136, 0.00119, 0.00108, 0.00145, 0.00117, 0.00118, 0.00119, 0.00134, 0.00113, 0.0013, 0.00115, 0.00094, 0.00115, 0.00135, 0.0013, 0.001, 0.00127, 0.0013, 0.00138, 0.00113, 0.00137, 0.0015),
  g = rep(c("g2", "con", "man", "g1"), c(13, 11, 10, 10)),
  id = rep(c("s10", "s11", "s12", "s13", "s14", "s15", "s16"), c(7, 7, 6, 6, 6, 6, 6)),
  y = c(6.3, 5, 5.5, 5.4, 4.1, 6, 7.2, 3.7, 6.3, 5.2, 7.2, 4.6, 4, 6.3, 5, 4.3, 5.3, 6.8, 6, 5, 4.4, 6.2, 4.6, 5, 5.2, 3.2, 5.3, 6.3, 5.4, 6.9, 6.6, 5.4, 5.1, 7.2, 5.9, 3.9, 5, 5, 5.2, 4.9, 4.2, 4.6, 3.4, 3.4))
d$x2 <- d$x1 * 1000
for (f in c("y ~ x1 * g + (1 | id)", "y ~ x2 * g + (1 | id)")) {
  a <- anova(lmerTest::lmer(as.formula(f), data = d), type = 2)
  cat("type II:", f, "| F", format(a[["F value"]], digits = 7), "| df", format(a$DenDF, digits = 7), "\n")
}
e <- data.frame(x1 = c(100002.3, 100002.4, 100002.8, 100002.3), g = c("other", "other", "other", "yes"), h = c("low", "low", "low", "control"), id = c("s11", "s12", "s12", "s13"), y = c(49, 46, 44, 54))
e$x2 <- e$x1 - 100002
p <- data.frame(x1 = c(10000, 2.6, 1.8, 1.9, 2.7), g = c("drug", "drug2", "drug2", "drug2", "drug2"), id = c("s10", "s10", "s10", "s10", "s11"), y = c(69, 57, 52, 63, 47))
p$x2 <- p$x1 / 1000
ctl <- lme4::lmerControl(optimizer = "bobyqa", optCtrl = list(rhoend = 1e-10, maxfun = 1e5))
for (v in c("x1", "x2")) {
  m <- lme4::lmer(as.formula(paste("y ~", v, "+ g + (1 | id)")), data = e, control = lme4::lmerControl(optimizer = "bobyqa", check.nobs.vs.nlev = "ignore", check.nobs.vs.nRE = "ignore"))
  cat("four rows,", v, ": logLik", format(as.numeric(logLik(m)), digits = 9), "sigma", format(sigma(m), digits = 6), "\n")
  r <- try(lme4::lmer(as.formula(paste("y ~", v, "+ g + (", v, "| id)")), data = p, control = lme4::lmerControl(optimizer = "bobyqa", optCtrl = list(rhoend = 1e-10, maxfun = 1e5), check.nobs.vs.nRE = "ignore")), silent = TRUE)
  if (inherits(r, "try-error")) cat("five rows,", v, ": error\n") else cat("five rows,", v, ": logLik", format(as.numeric(logLik(r)), digits = 9), "population", format(predict(r, re.form = NA), digits = 6), "\n")
}
