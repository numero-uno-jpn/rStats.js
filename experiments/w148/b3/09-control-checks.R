# B3 item 3: the messages, warnings and errors of lmerControl's and glmerControl's checking options (public outputs)
suppressPackageStartupMessages(library(lme4))
run <- function(label, expr) {
  msgs <- character(); warns <- character()
  r <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    message = function(m) { msgs <<- c(msgs, conditionMessage(m)); invokeRestart("muffleMessage") },
    warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") })
  cat("==", label, "\n")
  if (is.character(r)) cat(r, "\n") else if (inherits(r, "merMod")) {
    cat("theta", sprintf("%.10g", getME(r, "theta")), "fixef", sprintf("%.10g", fixef(r)), "sigma", sprintf("%.10g", sigma(r)), "\n")
    cat("colnames X", colnames(getME(r, "X")), "\n")
  }
  for (m in msgs) cat("MESSAGE:", m)
  for (w in warns) cat("WARNING:", w, "\n")
}
d <- data.frame(y = c(9.8, 10.4, 10.1, 12.3, 12.9, 12.0, 8.1, 7.6, 8.4, 11.0, 11.6, 10.2),
  x = c(1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3), g = rep(c("a", "b", "c", "d"), each = 3), one = "a",
  id = as.character(1:12), big = c(1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3) * 1e5, x2 = 2 * c(1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3))
d$k <- c(0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 1)
for (a in c("warning", "message", "ignore")) run(paste("nlev.gtr.1", a), lmer(y ~ x + (1 | one), d, control = lmerControl(check.nlev.gtr.1 = a)))
for (a in c("warning", "message", "ignore")) run(paste("nobs.vs.nlev", a), lmer(y ~ x + (1 | id), d, control = lmerControl(check.nobs.vs.nlev = a, check.nobs.vs.nRE = "ignore")))
for (a in c("warning", "message")) run(paste("nobs.vs.nRE", a), lmer(y ~ x + (1 | id), d, control = lmerControl(check.nobs.vs.nlev = "ignore", check.nobs.vs.nRE = a)))
for (a in c("warning", "stop")) run(paste("nlev.gtreq.5", a), lmer(y ~ x + (1 | g), d, control = lmerControl(check.nlev.gtreq.5 = a)))
for (a in c("warning", "stop")) run(paste("nobs.vs.rankZ", a), lmer(y ~ x + (x | g), d, control = lmerControl(check.nobs.vs.rankZ = a)))
for (a in c("warning", "stop")) run(paste("nobs.vs.rankZ id", a), lmer(y ~ x + (1 | id), d, control = lmerControl(check.nobs.vs.rankZ = a, check.nobs.vs.nlev = "ignore", check.nobs.vs.nRE = "ignore")))
for (a in c("silent.drop.cols", "warn+drop.cols", "stop.deficient", "ignore")) run(paste("rankX", a), lmer(y ~ x + x2 + (1 | g), d, control = lmerControl(check.rankX = a)))
for (a in c("stop", "silent.rescale", "message+rescale", "warn+rescale", "ignore")) run(paste("scaleX", a), lmer(y ~ x + big + I(x^2) + (1 | g), d, control = lmerControl(check.scaleX = a)))
for (a in c("warning", "ignore")) run(paste("conv.singular", a), lmer(y ~ x + (1 | id) + (1 | g), d[c(1:12, 1:12), ], control = lmerControl(check.conv.singular = a)))
run("conv.singular tol", lmer(y ~ x + (1 | g), d, control = lmerControl(check.conv.singular = .makeCC("message", tol = 10))))
run("formula.LHS ignore", lmer(~ x + (1 | g), d, control = lmerControl(check.formula.LHS = "ignore")))
d$kc <- 1
for (a in c("warning", "ignore")) run(paste("response.not.const", a), glmer(kc ~ x + (1 | g), d, family = poisson, control = glmerControl(check.response.not.const = a)))
run("optimizer bobyqa", lmer(y ~ x + (1 | g), d, control = lmerControl(optimizer = "bobyqa")))
run("optimizer Nelder_Mead", lmer(y ~ x + (1 | g), d, control = lmerControl(optimizer = "Nelder_Mead")))
run("optimizer NULL", lmer(y ~ x + (1 | g), d, control = lmerControl(optimizer = NULL)))
run("start theta", lmer(y ~ x + (1 | g), d, start = list(theta = 0.5)))
run("start numeric", lmer(y ~ x + (1 | g), d, start = 0.5))
run("start fixef", lmer(y ~ x + (1 | g), d, start = list(theta = 0.5, fixef = c(1, 2))))
run("start wrong length", lmer(y ~ x + (1 | g), d, start = list(theta = c(0.5, 1))))
run("glmer mustart", glmer(k ~ x + (1 | g), d, family = binomial, mustart = rep(0.5, 12)))
run("glmer etastart", glmer(k ~ x + (1 | g), d, family = binomial, etastart = rep(0, 12)))
run("glmer default", glmer(k ~ x + (1 | g), d, family = binomial))
run("glmer nAGQ0initStep", glmer(k ~ x + (1 | g), d, family = binomial, control = glmerControl(nAGQ0initStep = FALSE)))
