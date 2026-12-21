# 1.35.0 mixfix, experiment agq1 (the rest of BUG-metafor-1): glmer with the identity link of the binomial and nAGQ > 1,
# where nodes of the quadrature can give probabilities outside [0, 1]. The outside reader's answer (experiments/
# emmixed135-chatgpt-answer.md, item 7): the probabilities are not clipped, a node outside gives a binomial log density
# of -Inf, so the whole log-likelihood is -Inf, without a warning of its own. Here: small designed data (6 groups, 2
# rows of 20 trials each), R's logLik and deviance at fixed points (theta on a grid, the intercept 0.12), each from a
# fit started there with one evaluation of Nelder_Mead (maxfun = 1; ?glmerControl), for nAGQ 7 and 1; the fits for
# nAGQ 0, 1 and 7; and the nAGQ 0 fit of the PR data of experiments/feat135-fixes-glmer1.R (written in again), whose
# nAGQ 7 estimates were theta 0.0285655, beta 0.0163236 with logLik -Inf. Public calls only.
suppressPackageStartupMessages({ library(jsonlite); library(lme4) })
num <- function(v) { v <- as.vector(v); I(ifelse(is.na(v) & !is.nan(v), "NA", ifelse(is.nan(v), "NaN", ifelse(is.infinite(v), ifelse(v > 0, "Inf", "-Inf"), sprintf("%.17g", v))))) }
run <- function(expr) { w <- character(0); r <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))), warning = function(w0) { w <<- c(w, conditionMessage(w0)); invokeRestart("muffleWarning") }, message = function(m0) invokeRestart("muffleMessage")); c(r, list(warnings = I(unique(w)))) }
D <- data.frame(k = c(1, 2, 3, 5, 2, 1, 6, 4, 0, 1, 3, 2), n = 20, g = rep(paste0("g", 1:6), each = 2), stringsAsFactors = TRUE)
D$y <- D$k / D$n
fm <- y ~ 1 + (1 | g)
fitted1 <- function(g) list(theta = num(getME(g, "theta")), fixef = num(fixef(g)), logLik = num(logLik(g)), deviance = num(deviance(g)))
out <- list(R = R.version.string, arch = R.version$arch, lme4 = as.character(packageVersion("lme4")))
for (q in c(0, 1, 7)) out$fit[[paste0("agq", q)]] <- run(fitted1(glmer(fm, data = D, weights = n, family = binomial(link = "identity"), nAGQ = q)))
THETA <- c(0.001, 0.005, 0.01, 0.02, 0.04, 0.08)
at <- function(th, q) run({ h <- glmer(fm, data = D, weights = n, family = binomial(link = "identity"), nAGQ = q,
  start = list(theta = th, fixef = 0.12), control = glmerControl(optimizer = "Nelder_Mead", calc.derivs = FALSE, optCtrl = list(maxfun = 1)))
  list(par = num(c(getME(h, "theta"), fixef(h))), logLik = num(logLik(h)), deviance = num(deviance(h))) })
out$theta <- num(THETA)
out$at7 <- lapply(THETA, at, q = 7)
out$at1 <- lapply(THETA, at, q = 1)
pr <- data.frame(y = c(0.032520325203252036, 0.0196078431372549, 0.012987012987012988, 0.004559494043241653, 0.006510159794831328, 0.11680726800778715, 0.003143418467583497, 0.005713251349119254, 0.0038671822909721295, 0.009906759906759906, 0.0036734210214480387, 0.0020016012810248197, 0.0015964051321468694), w = c(123, 306, 231, 13598, 5069, 1541, 2545, 88391, 7499, 1716, 50634, 2498, 16913), study = c("s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10", "s11", "s12", "s13"), intrcpt = c(1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1), stringsAsFactors = FALSE)
out$pr0 <- run(fitted1(glmer(y ~ 0 + intrcpt + (1 | study), data = pr, weights = w, family = binomial(link = "identity"), nAGQ = 0)))
out$pr7 <- run(fitted1(glmer(y ~ 0 + intrcpt + (1 | study), data = pr, weights = w, family = binomial(link = "identity"), nAGQ = 7)))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, pretty = TRUE, null = "null"))
