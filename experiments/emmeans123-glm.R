# emmeans123-glm.R: emmeans for glm fits and transformed responses (1.23.0, experiment 3). Records the link-scale
# means (df Inf, z ratios, asymptotic intervals), type = "response" (back-transformed means, delta-method SEs,
# back-transformed intervals), the ratio contrasts on the response scale (odds ratios, rate ratios, ratios for a
# log response), regrid() and contrasts after it, offsets (in the formula, as the argument, `offset =`, `at`),
# probit and identity links, and responses log(y), sqrt(y), log(y + 1) and a scaled response in lm. Candidates
# (written for this experiment): the delta method SE = |dmu/deta| SE(eta).
# Output: JSON on stdout, 17 significant digits. Run on x86_64 R (rstats-oracle-amd64:4.6.2).
library(jsonlite)
library(emmeans)
out <- list(R = R.version.string, arch = R.version$arch, emmeans = as.character(packageVersion("emmeans")))
run <- function(expr) {
  warns <- character()
  msgs <- character()
  val <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))),
                             warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") },
                             message = function(m) { msgs <<- c(msgs, conditionMessage(m)); invokeRestart("muffleMessage") })
  if (is.list(val) && !is.null(val$error)) return(list(error = val$error, warnings = warns, messages = msgs))
  list(value = val, warnings = warns, messages = msgs)
}
sm <- function(e, ...) {
  s <- summary(e, ...)
  list(summary = as.data.frame(s), mesg = attr(s, "mesg"), linfct = unname(e@linfct), estName = e@misc$estName,
       tran = if (is.character(e@misc$tran)) e@misc$tran else if (is.list(e@misc$tran)) e@misc$tran$name else NULL,
       inv.lbl = e@misc$inv.lbl, offset = e@grid[[".offset."]])
}
ci <- function(e, ...) {
  s <- confint(e, ...)
  list(ci = as.data.frame(s), mesg = attr(s, "mesg"))
}

# Binomial (logit): 3 groups, a covariate.
A <- factor(rep(c("a1", "a2", "a3"), each = 10))
x <- c(0.5, 1.2, -0.3, 0.8, 2.1, -1.0, 0.0, 1.5, -0.7, 0.9, 1.1, -0.2, 0.6, 1.9, -1.4, 0.3, 0.7, -0.5, 1.6, 0.1,
       -0.8, 0.4, 1.3, -0.1, 2.4, 0.2, -1.2, 1.0, 0.5, -0.6)
yb <- c(0, 1, 0, 1, 1, 0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1)
d <- data.frame(A = A, x = x, yb = yb)
fb <- glm(yb ~ A + x, family = binomial, data = d)
out$fb_coef <- as.list(coef(fb))
eb <- emmeans(fb, ~ A)
out$b_link <- run(sm(eb))
out$b_link_ci <- run(ci(eb))
out$b_resp <- run(sm(eb, type = "response"))
out$b_resp_infer <- run(sm(eb, type = "response", infer = c(TRUE, TRUE)))
out$b_resp_spec <- run(sm(emmeans(fb, ~ A, type = "response")))
out$b_pairs_link <- run(sm(pairs(eb)))
out$b_pairs_resp <- run(sm(pairs(eb), type = "response"))
out$b_pairs_resp_ci <- run(ci(pairs(eb), type = "response"))
out$b_trt_resp <- run(sm(contrast(eb, "trt.vs.ctrl"), type = "response"))
out$b_eff_resp <- run(sm(contrast(eb, "eff"), type = "response"))
rb <- regrid(eb)
out$b_regrid <- run(sm(rb))
out$b_regrid_pairs <- run(sm(pairs(rb)))
out$b_regrid_log <- run(sm(regrid(eb, transform = "log")))
out$b_regrid_log_pairs_resp <- run(sm(pairs(regrid(eb, transform = "log")), type = "response"))
out$b_regrid_logit_resp <- run(sm(regrid(eb, transform = "logit"), type = "response"))
out$b_regrid_response_resp <- run(sm(regrid(eb, transform = "response"), type = "response"))
out$b_cand <- {
  s <- as.data.frame(summary(eb))
  p <- plogis(s$emmean)
  list(prob = p, sdv = p * (1 - p) * s$SE, lcl = plogis(s$emmean - qnorm(0.975) * s$SE))
}

# Binomial with probit and cbind responses.
succ <- c(3, 5, 4, 7, 8, 6, 9, 9, 7)
tot <- c(10, 10, 9, 12, 11, 10, 12, 11, 9)
B <- factor(rep(c("b1", "b2", "b3"), each = 3))
w <- c(0.1, 0.5, 0.9, 0.2, 0.4, 0.8, 0.3, 0.6, 0.7)
d2 <- data.frame(B = B, w = w, succ = succ, fail = tot - succ)
fp <- glm(cbind(succ, fail) ~ B + w, family = binomial(link = "probit"), data = d2)
out$p_resp <- run(sm(emmeans(fp, ~ B), type = "response"))
out$p_pairs_resp <- run(sm(pairs(emmeans(fp, ~ B)), type = "response"))
fc <- glm(cbind(succ, fail) ~ B + w, family = binomial(link = "cloglog"), data = d2)
out$cl_resp <- run(sm(emmeans(fc, ~ B), type = "response"))

# Poisson with offsets.
cnt <- c(2, 5, 3, 8, 6, 4, 9, 12, 7, 11, 14, 10)
tt <- c(1.0, 2.0, 1.5, 3.0, 2.5, 1.2, 2.2, 3.1, 1.8, 2.6, 3.3, 2.4)
C <- factor(rep(c("c1", "c2", "c3"), each = 4))
v <- c(0.3, -0.2, 0.5, 0.1, -0.4, 0.2, 0.6, -0.1, 0.0, 0.4, -0.3, 0.7)
d3 <- data.frame(C = C, v = v, cnt = cnt, tt = tt)
fo <- glm(cnt ~ C + v + offset(log(tt)), family = poisson, data = d3)
out$fo_coef <- as.list(coef(fo))
out$mean_tt <- mean(tt)
out$mean_logtt <- mean(log(tt))
out$o_rg <- run(list(grid = ref_grid(fo)@grid))
out$o_link <- run(sm(emmeans(fo, ~ C)))
out$o_resp <- run(sm(emmeans(fo, ~ C), type = "response"))
out$o_offset0 <- run(sm(emmeans(fo, ~ C, offset = 0), type = "response"))
out$o_at_tt1 <- run(sm(emmeans(fo, ~ C, at = list(tt = 1)), type = "response"))
out$o_pairs_resp <- run(sm(pairs(emmeans(fo, ~ C)), type = "response"))
fa <- glm(cnt ~ C + v, offset = log(tt), family = poisson, data = d3)
out$a_rg <- run(list(grid = ref_grid(fa)@grid))
out$a_link <- run(sm(emmeans(fa, ~ C)))
out$a_offset0 <- run(sm(emmeans(fa, ~ C, offset = 0)))
fq <- glm(cnt ~ C + v, family = quasipoisson, data = d3)
out$q_link <- run(sm(emmeans(fq, ~ C)))
out$q_resp <- run(sm(emmeans(fq, ~ C), type = "response"))
fg <- glm(tt ~ C + v, family = Gamma(link = "log"), data = d3)
out$g_link <- run(sm(emmeans(fg, ~ C)))
out$g_resp <- run(sm(emmeans(fg, ~ C), type = "response"))
fgi <- glm(tt ~ C + v, family = Gamma, data = d3)
out$gi_resp <- run(sm(emmeans(fgi, ~ C), type = "response"))
out$gi_pairs_resp <- run(sm(pairs(emmeans(fgi, ~ C)), type = "response"))
fgau <- glm(tt ~ C + v, family = gaussian, data = d3)
out$gau_link <- run(sm(emmeans(fgau, ~ C)))

# Transformed responses in lm.
yl <- exp(c(1.1, 1.5, 1.3, 2.0, 1.8, 1.6, 2.4, 2.7, 2.2, 2.5, 3.0, 2.6))
d4 <- data.frame(C = C, v = v, yl = yl)
fl <- lm(log(yl) ~ C + v, data = d4)
out$l_link <- run(sm(emmeans(fl, ~ C)))
out$l_resp <- run(sm(emmeans(fl, ~ C), type = "response"))
out$l_pairs_resp <- run(sm(pairs(emmeans(fl, ~ C)), type = "response"))
out$l_regrid_pairs <- run(sm(pairs(regrid(emmeans(fl, ~ C)))))
fs <- lm(sqrt(yl) ~ C + v, data = d4)
out$s_resp <- run(sm(emmeans(fs, ~ C), type = "response"))
out$s_pairs_resp <- run(sm(pairs(emmeans(fs, ~ C)), type = "response"))
fl1 <- lm(log(yl + 1) ~ C + v, data = d4)
out$l1_resp <- run(sm(emmeans(fl1, ~ C), type = "response"))
fl10 <- lm(log10(yl) ~ C + v, data = d4)
out$l10_resp <- run(sm(emmeans(fl10, ~ C), type = "response"))
fsc <- lm(I(yl / 10) ~ C + v, data = d4)
out$sc_resp <- run(sm(emmeans(fsc, ~ C), type = "response"))
fl2 <- lm(log2(yl) ~ C + v, data = d4)
out$l2_resp <- run(sm(emmeans(fl2, ~ C), type = "response"))
finv <- lm(1 / yl ~ C + v, data = d4)
out$inv_resp <- run(sm(emmeans(finv, ~ C), type = "response"))
fexp <- lm(exp(v) ~ C, data = d4)
out$exp_resp <- run(sm(emmeans(fexp, ~ C), type = "response"))

cat(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string", pretty = TRUE))
