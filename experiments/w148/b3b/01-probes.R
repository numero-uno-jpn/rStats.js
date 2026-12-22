# B3b probe 1: what the covering arrays of fuzz1351-mixed-w148 must know before they are designed (public calls only):
# Kenward-Roger at n = 10000 under the reference image's memory, lmerTest's anova of two fits with ddf, step's alpha
# outside [0, 1], predict of an lmer fit whose offset was an array, lmerControl with glmer's keys, an lmer of one row,
# check.conv.singular given as a list.
suppressPackageStartupMessages({ library(lme4); library(lmerTest) })
show <- function(label, expr) {
  msgs <- character(); warns <- character()
  t0 <- proc.time()[["elapsed"]]
  r <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    message = function(m) { msgs <<- c(msgs, conditionMessage(m)); invokeRestart("muffleMessage") },
    warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") })
  cat("==", label, sprintf("(%.1f s)", proc.time()[["elapsed"]] - t0), "\n")
  if (is.character(r) && length(r) == 1) cat(r, "\n") else print(r)
  for (m in msgs) cat("MESSAGE:", m)
  for (w in warns) cat("WARNING:", w, "\n")
}
set.seed(148201)
mk <- function(n, k) {
  S <- rep(sprintf("s%02d", 1:k), length.out = n)
  A <- sample(c("a1", "a2", "a3"), n, TRUE)
  x <- round(rnorm(n, 5, 2), 3)
  u <- rnorm(k)[match(S, sprintf("s%02d", 1:k))]
  data.frame(S = S, A = A, x = x, o = round(runif(n, -0.5, 0.5), 3), w = sample(1:4, n, TRUE),
    y = round(5 + 0.5 * x + u + rnorm(n), 3), stringsAsFactors = FALSE)
}
D <- mk(40, 8)
GD <- D
f1 <- lmer(y ~ x + A + (1 | S), GD)
f0 <- lmer(y ~ x + (1 | S), GD)
show("anova two fits, ddf KR", anova(f0, f1, ddf = "Kenward-Roger"))
show("anova two fits, refit FALSE, ddf Satterthwaite", anova(f0, f1, refit = FALSE, ddf = "Satterthwaite"))
show("anova one fit, type 2, ddf KR", anova(f1, type = 2, ddf = "Kenward-Roger"))
show("anova one fit, ddf lme4", anova(f1, ddf = "lme4"))
show("step alpha.fixed 2", step(f1, alpha.fixed = 2))
show("step alpha.fixed -1", step(f1, alpha.fixed = -1))
show("step alpha.random 2", step(f1, alpha.random = 2))
show("step alpha.random -1", step(f1, alpha.random = -1))
show("step alpha.fixed 0", step(f1, alpha.fixed = 0))
GOFF <- D$o
fo <- lmer(y ~ x + (1 | S), GD, offset = GOFF)
nd <- data.frame(S = c("s01", "s02", "s99"), x = c(4, 5, 6), o = c(0.1, 0.2, 0.3), stringsAsFactors = FALSE)
show("predict, offset array, newdata", predict(fo, newdata = nd, allow.new.levels = TRUE))
show("predict, offset array, no newdata (first 3)", predict(fo)[1:3])
show("predict, no offset (first 3)", predict(lmer(y ~ x + (1 | S), GD))[1:3])
fc <- lmer(y ~ x + (1 | S), GD, offset = o)
show("predict, offset column, newdata", predict(fc, newdata = nd, allow.new.levels = TRUE))
show("lmerControl tolPwrss", lmerControl(tolPwrss = 1e-7))
show("lmerControl compDev", lmerControl(compDev = TRUE))
show("lmerControl check.response.not.const", lmerControl(check.response.not.const = "stop"))
show("lmerControl check.conv.singular list", str(lmerControl(check.conv.singular = list(action = "warning", tol = 1e-3))$checkConv$check.conv.singular))
show("lmer one row", lmer(y ~ x + (1 | S), GD[1, ]))
show("lmer one row, checks ignored", lmer(y ~ x + (1 | S), GD[1, ], control = lmerControl(check.nlev.gtr.1 = "ignore", check.nobs.vs.nlev = "ignore", check.nobs.vs.nRE = "ignore")))
show("glmer one row", glmer(rbinom(1, 1, 0.5) ~ 1 + (1 | S), GD[1, ], family = binomial))
B <- mk(10000, 50)
GB <- B
fb <- lmer(y ~ x + A + (1 | S), GB)
show("n 10000 summary Satterthwaite", coef(summary(fb)))
show("n 10000 summary Kenward-Roger", coef(summary(fb, ddf = "Kenward-Roger")))
