# B3 item 3: the checks of 09 that its data did not trigger (check.scaleX: big was collinear with x; the singular
# message's action), and the remaining levels (public outputs)
suppressPackageStartupMessages(library(lme4))
run <- function(label, expr) {
  msgs <- character(); warns <- character()
  r <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    message = function(m) { msgs <<- c(msgs, conditionMessage(m)); invokeRestart("muffleMessage") },
    warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") })
  cat("==", label, "\n")
  if (is.character(r)) cat(r, "\n") else if (inherits(r, "merMod")) {
    cat("theta", sprintf("%.10g", getME(r, "theta")), "fixef", sprintf("%.10g", fixef(r)), "sigma", sprintf("%.10g", sigma(r)), "\n")
  }
  for (m in msgs) cat("MESSAGE:", m)
  for (w in warns) cat("WARNING:", w, "\n")
}
d <- data.frame(y = c(9.8, 10.4, 10.1, 12.3, 12.9, 12.0, 8.1, 7.6, 8.4, 11.0, 11.6, 10.2),
  x = c(1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3), g = rep(c("a", "b", "c", "d"), each = 3), id = as.character(1:12))
d$big <- c(3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8) * 1e5
for (a in c("warning", "stop", "silent.rescale", "message+rescale", "warn+rescale", "ignore")) run(paste("scaleX", a), lmer(y ~ x + big + (1 | g), d, control = lmerControl(check.scaleX = a)))
d$y2 <- c(9.8, 10.4, 10.1, 9.3, 9.9, 10.0, 10.1, 9.6, 10.4, 10.0, 9.6, 10.2)
run("singular default", lmer(y2 ~ x + (1 | g), d))
for (a in c("warning", "ignore", "stop")) run(paste("conv.singular", a), lmer(y2 ~ x + (1 | g), d, control = lmerControl(check.conv.singular = a)))
for (a in c("message", "ignore")) run(paste("nlev.gtreq.5", a), lmer(y ~ x + (1 | g), d, control = lmerControl(check.nlev.gtreq.5 = a)))
run("nobs.vs.nlev stop", lmer(y ~ x + (1 | id), d, control = lmerControl(check.nobs.vs.nRE = "ignore")))
for (a in c("warningSmall", "stopSmall", "message")) run(paste("nobs.vs.rankZ", a), lmer(y ~ x + (1 | id), d, control = lmerControl(check.nobs.vs.rankZ = a, check.nobs.vs.nlev = "ignore", check.nobs.vs.nRE = "ignore")))
run("rankX message+drop.cols", lmer(y ~ x + I(2 * x) + (1 | g), d, control = lmerControl(check.rankX = "message+drop.cols")))
run("bad level", lmer(y ~ x + (1 | g), d, control = lmerControl(check.rankX = "nope")))
d$k <- c(0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 1)
run("glmer mustart short", glmer(k ~ x + (1 | g), d, family = binomial, mustart = rep(0.5, 3)))
run("glmer mustart and etastart", glmer(k ~ x + (1 | g), d, family = binomial, mustart = rep(0.5, 12), etastart = rep(10, 12)))
run("glmer mustart out of range", glmer(k ~ x + (1 | g), d, family = binomial, mustart = rep(1.5, 12)))
run("glmer control scaleX", glmer(k ~ x + big + (1 | g), d, family = binomial, control = glmerControl(check.scaleX = "stop")))
