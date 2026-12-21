# emmeans123-contrast.R: emmeans' contrast methods and p-value adjustments for an lm fit (1.23.0, experiment 2).
# Records each method's coefficients over the marginal means (coef() of the contrast) and its summary (estimate,
# SE, df, t ratio, p value), the adjustments of p values and of intervals, the notes (messages) emmeans prints when
# it changes an adjustment, pairs() with `by`, interaction contrasts, `reverse`, `ref`, given coefficients and
# `combine`. Candidate p values (written for this experiment from the help pages) for tukey (ptukey of sqrt(2)|t|
# with k means), sidak, bonferroni, scheffe (sqrt(r F)) and the step-wise ones (p.adjust).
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
cinfo <- function(cc, ...) {
  s <- summary(cc, ...)
  list(summary = as.data.frame(s), coef = as.data.frame(coef(cc)), linfct = unname(cc@linfct),
       mesg = attr(s, "mesg"), estName = cc@misc$estName, famSize = cc@misc$famSize)
}
ci <- function(cc, ...) {
  s <- confint(cc, ...)
  list(ci = as.data.frame(s), mesg = attr(s, "mesg"))
}

# Data: 4 groups (unbalanced), a second factor of 2 levels, a covariate.
G <- factor(rep(c("g1", "g2", "g3", "g4"), times = c(4, 5, 3, 6)))
H <- factor(c("h1", "h2", "h1", "h2", "h1", "h1", "h2", "h2", "h1", "h1", "h2", "h2", "h1", "h2", "h1", "h2", "h1", "h2"))
z <- c(1.2, 0.4, 2.2, 1.9, 0.8, 1.5, 2.7, 1.1, 0.3, 2.0, 1.6, 0.9, 1.4, 2.5, 0.7, 1.8, 1.0, 2.3)
y <- c(5.1, 6.3, 6.9, 7.4, 6.2, 7.0, 8.8, 7.3, 6.1, 8.7, 8.9, 8.0, 9.5, 11.2, 8.6, 10.4, 9.1, 10.9)
d <- data.frame(G = G, H = H, z = z, y = y)
fit <- lm(y ~ G + H + z, data = d)
out$df_residual <- df.residual(fit)
emm <- emmeans(fit, ~ G)
out$emm <- as.data.frame(summary(emm))
out$emm_vcov <- unname(vcov(emm))

# 1. The methods (default adjustments).
out$pairwise <- run(cinfo(contrast(emm, "pairwise")))
out$revpairwise <- run(cinfo(contrast(emm, "revpairwise")))
out$pairwise_reverse <- run(cinfo(pairs(emm, reverse = TRUE)))
out$trt_vs_ctrl <- run(cinfo(contrast(emm, "trt.vs.ctrl")))
out$trt_vs_ctrl_ref3 <- run(cinfo(contrast(emm, "trt.vs.ctrl", ref = 3)))
out$trt_vs_ctrlk <- run(cinfo(contrast(emm, "trt.vs.ctrlk")))
out$dunnett <- run(cinfo(contrast(emm, "dunnett")))
out$consec <- run(cinfo(contrast(emm, "consec")))
out$poly <- run(cinfo(contrast(emm, "poly")))
out$eff <- run(cinfo(contrast(emm, "eff")))
out$del_eff <- run(cinfo(contrast(emm, "del.eff")))
out$mean_chg <- run(cinfo(contrast(emm, "mean_chg")))
out$identity <- run(cinfo(contrast(emm, "identity")))
out$custom <- run(cinfo(contrast(emm, list(g1vsrest = c(3, -1, -1, -1) / 3, g2g3 = c(0, 1, -1, 0)))))

# 2. Each adjustment for pairwise (p values and intervals).
for (a in c("tukey", "sidak", "bonferroni", "holm", "hochberg", "hommel", "BH", "BY", "fdr", "scheffe",
            "dunnettx", "none")) {
  pw <- pairs(emm)
  out[[paste0("adj_", a)]] <- run(cinfo(pw, adjust = a))
  out[[paste0("ci_", a)]] <- run(ci(pw, adjust = a))
}
set.seed(123)
out$adj_mvt <- run(cinfo(pairs(emm), adjust = "mvt"))
set.seed(123)
out$ci_mvt <- run(ci(pairs(emm), adjust = "mvt"))
# tukey on non-pairwise contrasts, dunnettx on trt.vs.ctrl
out$trt_tukey <- run(cinfo(contrast(emm, "trt.vs.ctrl"), adjust = "tukey"))
out$trt_dunnettx <- run(cinfo(contrast(emm, "trt.vs.ctrl"), adjust = "dunnettx"))
out$poly_scheffe <- run(cinfo(contrast(emm, "poly"), adjust = "scheffe"))
out$eff_scheffe <- run(cinfo(contrast(emm, "eff"), adjust = "scheffe"))
out$emm_bonf <- run(cinfo(emm, adjust = "bonferroni", infer = c(TRUE, TRUE), null = 8))
out$emm_tukey_ci <- run(ci(emm, adjust = "tukey"))
out$emm_sidak_ci <- run(ci(emm, adjust = "sidak"))

# 3. Two factors: by and interaction contrasts.
fit2 <- lm(y ~ G * H, data = d)
emm2 <- emmeans(fit2, ~ G | H)
out$fit2_df <- df.residual(fit2)
out$pairs_by <- run(cinfo(pairs(emm2)))
out$pairs_by_bonf <- run(cinfo(pairs(emm2), adjust = "bonferroni"))
out$pairs_by_combine <- run(cinfo(pairs(emm2), adjust = "bonferroni", by = NULL))
emm2b <- emmeans(fit2, ~ G * H)
out$interaction_pairwise <- run(cinfo(contrast(emm2b, interaction = "pairwise")))
out$interaction_poly_consec <- run(cinfo(contrast(emm2b, interaction = c("poly", "consec"))))
out$simple_each <- run(lapply(contrast(emm2b, "pairwise", simple = "each"), function(cc) as.data.frame(summary(cc))))
out$pairs_simple_G <- run(cinfo(pairs(emm2b, simple = "G")))
out$contrast_by_H <- run(cinfo(contrast(emm2b, "consec", by = "H")))

# 4. Candidates (written for this experiment).
pw <- as.data.frame(summary(pairs(emm), adjust = "none"))
tt <- pw$t.ratio
dfr <- df.residual(fit)
out$cand <- list(
  tukey = ptukey(sqrt(2) * abs(tt), 4, dfr, lower.tail = FALSE),
  sidak = 1 - (1 - 2 * pt(abs(tt), dfr, lower.tail = FALSE))^6,
  bonferroni = pmin(1, 6 * 2 * pt(abs(tt), dfr, lower.tail = FALSE)),
  scheffe = pf(tt^2 / 3, 3, dfr, lower.tail = FALSE),
  holm = p.adjust(pw$p.value, "holm"), hochberg = p.adjust(pw$p.value, "hochberg"),
  hommel = p.adjust(pw$p.value, "hommel"), BH = p.adjust(pw$p.value, "BH"), BY = p.adjust(pw$p.value, "BY"),
  tukey_crit = qtukey(0.95, 4, dfr) / sqrt(2), sidak_crit = qt(1 - (1 - 0.95^(1 / 6)) / 2, dfr),
  bonf_crit = qt(1 - 0.05 / 12, dfr), scheffe_crit = sqrt(3 * qf(0.95, 3, dfr)))

cat(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string", pretty = TRUE))
