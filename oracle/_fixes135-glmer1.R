# 1.35.0 fixes, experiment 1 (BUG-metafor-1): lme4's glmer on the data of rma.glmm's RD (UM.FS, ML) and PR (ML)
# of dat.bcg as rStats.js's rmaGlmm builds them (binomial, identity link, nAGQ 7, written in): R's estimates, and
# R's criterion at R's estimates, at rStats.js's, and at points where a quadrature node's probability leaves [0, 1]
# (theta larger), each from a fit started there with one evaluation of Nelder_Mead (maxfun = 1; ?glmerControl): its
# parameters recorded to show whether it stayed at the start, and its logLik. Public calls only.
suppressPackageStartupMessages({ library(jsonlite); library(lme4) })
num <- function(v) I(sprintf('%.17g', as.vector(v)))
run <- function(expr) { w <- character(0); r <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))), warning = function(w0) { w <<- c(w, conditionMessage(w0)); invokeRestart('muffleWarning') }); c(r, list(warnings = I(unique(w)))) }
rd <- data.frame(y = c(0.032520325203252036, 0.07913669064748201, 0.0196078431372549, 0.09570957095709572, 0.012987012987012988, 0.05, 0.004559494043241653, 0.0192741120696355, 0.006510159794831328, 0.00809228650137741, 0.11680726800778715, 0.2563749138525155, 0.003143418467583497, 0.01589825119236884, 0.005713251349119254, 0.005645371135070312, 0.0038671822909721295, 0.0061838669781503364, 0.009906759906759906, 0.03903903903903904, 0.0036734210214480387, 0.00515765600994952, 0.0020016012810248197, 0.0012815036309269544, 0.0015964051321468694, 0.0016242858743138792), w = c(123, 139, 306, 303, 231, 220, 13598, 12867, 5069, 5808, 1541, 1451, 2545, 629, 88391, 88391, 7499, 7277, 1716, 1665, 50634, 27338, 2498, 2341, 16913, 17854), study = c("s1", "s1", "s2", "s2", "s3", "s3", "s4", "s4", "s5", "s5", "s6", "s6", "s7", "s7", "s8", "s8", "s9", "s9", "s10", "s10", "s11", "s11", "s12", "s12", "s13", "s13"), gc = c(0.5, -0.5, 0.5, -0.5, 0.5, -0.5, 0.5, -0.5, 0.5, -0.5, 0.5, -0.5, 0.5, -0.5, 0.5, -0.5, 0.5, -0.5, 0.5, -0.5, 0.5, -0.5, 0.5, -0.5, 0.5, -0.5), s1 = c(1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0), s2 = c(0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0), s3 = c(0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0), s4 = c(0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0), s5 = c(0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0), s6 = c(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0), s7 = c(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0), s8 = c(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0), s9 = c(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0), s10 = c(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0), s11 = c(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0), s12 = c(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0), s13 = c(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1), intrcpt = c(1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0), stringsAsFactors = FALSE)
pr <- data.frame(y = c(0.032520325203252036, 0.0196078431372549, 0.012987012987012988, 0.004559494043241653, 0.006510159794831328, 0.11680726800778715, 0.003143418467583497, 0.005713251349119254, 0.0038671822909721295, 0.009906759906759906, 0.0036734210214480387, 0.0020016012810248197, 0.0015964051321468694), w = c(123, 306, 231, 13598, 5069, 1541, 2545, 88391, 7499, 1716, 50634, 2498, 16913), study = c("s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10", "s11", "s12", "s13"), intrcpt = c(1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1), stringsAsFactors = FALSE)
frd <- y ~ 0 + s1 + s2 + s3 + s4 + s5 + s6 + s7 + s8 + s9 + s10 + s11 + s12 + s13 + intrcpt + (0 + gc | study)
fpr <- y ~ 0 + intrcpt + (1 | study)
jsRD <- c(0.035392353694023757, 0.06933014419300108, 0.06822494126758057, 0.04504865364182601, 0.024225892697131126, 0.019661405220260594, 0.1967476546974466, 0.022125590865163997, 0.01795295890329897, 0.01736325065473752, 0.03699255441246952, 0.01669677789319943, 0.014107398829749027, 0.013907051967810252, -0.024536125938968714)
jsPR <- c(0.028719889462292446, 0.01737656718376255)
out <- list(R = R.version.string, lme4 = as.character(packageVersion("lme4")))
for (case in c("RD", "PR")) {
  f <- if (case == "RD") frd else pr_f <- fpr
  dd <- if (case == "RD") rd else pr
  js <- if (case == "RD") jsRD else jsPR
  rpar <- NULL
  fit <- run({ g <- glmer(f, data = dd, weights = w, family = binomial(link = "identity"), nAGQ = 7)
    list(theta = num(getME(g, "theta")), fixef = num(fixef(g)), logLik = num(logLik(g)), se = num(sqrt(diag(as.matrix(vcov(g))))), par = num({ rpar <<- c(getME(g, "theta"), fixef(g)); rpar })) })
  at <- function(v) run({ h <- glmer(f, data = dd, weights = w, family = binomial(link = "identity"), nAGQ = 7,
    start = list(theta = v[1], fixef = v[-1]), control = glmerControl(optimizer = "Nelder_Mead", calc.derivs = FALSE, optCtrl = list(maxfun = 1)))
    list(par = num(c(getME(h, "theta"), fixef(h))), logLik = num(logLik(h))) })
  big <- js; big[1] <- 4 * js[1]
  out[[case]] <- list(fit = fit, atR = if (is.null(rpar)) NULL else at(rpar), atJs = at(js), atJsBigTheta = at(big),
    atJsTheta2 = { b2 <- js; b2[1] <- 2 * js[1]; at(b2) })
}
cat(toJSON(out, auto_unbox = TRUE, digits = NA, pretty = TRUE, null = "null"))
