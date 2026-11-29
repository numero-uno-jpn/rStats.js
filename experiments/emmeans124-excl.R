# emmeans124-excl.R: `exclude` and `include` of the contrast methods (1.24.0, experiment 3). Records the
# coefficients (coef of the contrast), labels, default adjustments and family sizes (the annotations) of every method
# with exclude and include given as indices and as labels, with by groups, the errors (both given, ref excluded,
# an unknown label, an index out of range, everything excluded, one level left), poly (which has no exclude in its
# usage), and interaction contrasts with exclude.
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
  list(table = as.data.frame(s), mesg = attr(s, "mesg"), coef = as.data.frame(coef(cc)), famSize = cc@misc$famSize)
}
G <- factor(rep(c("g1", "g2", "g3", "g4", "g5"), times = c(4, 5, 3, 6, 4)))
H <- factor(rep(c("h1", "h2"), 11))
y <- c(5.1, 6.3, 6.9, 7.4, 6.2, 7.0, 8.8, 7.3, 6.1, 8.7, 8.9, 8.0, 9.5, 11.2, 8.6, 10.4, 9.1, 10.9, 7.7, 8.1, 9.9, 8.4)
d <- data.frame(G, H, y)
fit <- lm(y ~ G * H, data = d)
emm <- emmeans(fit, ~ G)
meths <- c("pairwise", "revpairwise", "trt.vs.ctrl", "trt.vs.ctrlk", "dunnett", "consec", "mean_chg", "eff",
             "del.eff", "identity", "poly", "tukey", "helmert", "trt.vs.ctrl1")
for (m in meths) {
  out[[paste0(m, "_ex2")]] <- run(cinfo(contrast(emm, m, exclude = 2)))
  out[[paste0(m, "_exlab")]] <- run(cinfo(contrast(emm, m, exclude = c("g2", "g4"))))
  out[[paste0(m, "_in")]] <- run(cinfo(contrast(emm, m, include = c(1, 3, 5))))
}
out$pairs_ex <- run(cinfo(pairs(emm, exclude = 2)))
out$pairs_in_lab <- run(cinfo(pairs(emm, include = c("g5", "g1", "g3"))))
out$pairs_rev_ex <- run(cinfo(pairs(emm, reverse = TRUE, exclude = 2)))
out$trt_ref3_ex2 <- run(cinfo(contrast(emm, "trt.vs.ctrl", ref = 3, exclude = 2)))
out$trt_ref3_in <- run(cinfo(contrast(emm, "trt.vs.ctrl", ref = 3, include = c(1, 3, 5))))
out$trt_ref_lab_ex <- run(cinfo(contrast(emm, "trt.vs.ctrl", ref = "g3", exclude = "g1")))
out$trt_ref_excluded <- run(cinfo(contrast(emm, "trt.vs.ctrl", ref = 2, exclude = 2)))
out$trt_ref_not_included <- run(cinfo(contrast(emm, "trt.vs.ctrl", ref = 1, include = c(2, 3))))
out$trt_reverse_ex <- run(cinfo(contrast(emm, "trt.vs.ctrl", reverse = TRUE, exclude = 2)))
out$consec_reverse_ex <- run(cinfo(contrast(emm, "consec", reverse = TRUE, exclude = 2)))
out$mean_chg_reverse_ex <- run(cinfo(contrast(emm, "mean_chg", reverse = TRUE, exclude = 2)))
out$both <- run(cinfo(contrast(emm, "pairwise", exclude = 1, include = 2:3)))
out$unknown <- run(cinfo(contrast(emm, "pairwise", exclude = "zz")))
out$range <- run(cinfo(contrast(emm, "pairwise", exclude = 9)))
out$all_ex <- run(cinfo(contrast(emm, "pairwise", exclude = 1:5)))
out$one_left <- run(cinfo(contrast(emm, "pairwise", include = 3)))
out$one_left_eff <- run(cinfo(contrast(emm, "eff", include = 3)))
out$two_left_eff <- run(cinfo(contrast(emm, "eff", include = c(2, 4))))
out$two_left_poly <- run(cinfo(contrast(emm, "poly", include = c(2, 4))))
out$dup <- run(cinfo(contrast(emm, "pairwise", exclude = c(2, 2))))
out$neg <- run(cinfo(contrast(emm, "pairwise", exclude = -1)))
out$zero <- run(cinfo(contrast(emm, "pairwise", exclude = 0)))
out$frac <- run(cinfo(contrast(emm, "pairwise", exclude = 2.5)))
out$empty_include <- run(cinfo(contrast(emm, "pairwise", include = integer(0))))
out$logical <- run(cinfo(contrast(emm, "pairwise", exclude = c(TRUE, FALSE, FALSE, FALSE, FALSE))))
# by groups
emm2 <- emmeans(fit, ~ G | H)
out$by_ex <- run(cinfo(pairs(emm2, exclude = "g3")))
out$by_trt_ex <- run(cinfo(contrast(emm2, "trt.vs.ctrl", exclude = c(2, 5))))
# interaction contrasts and simple
emm3 <- emmeans(fit, ~ G * H)
out$inter_ex <- run(cinfo(contrast(emm3, interaction = c("consec", "pairwise"), exclude = 2)))
out$simple_ex <- run(cinfo(contrast(emm3, "pairwise", simple = "G", exclude = 2)))
# tukey family for the excluded pairs; scheffe rank
out$pairs_ex_ci <- run(list(ci = as.data.frame(confint(pairs(emm, exclude = c(2, 4)))), mesg = attr(confint(pairs(emm, exclude = c(2, 4))), "mesg")))
out$pairs_ex_scheffe <- run(cinfo(pairs(emm, exclude = c(2, 4)), adjust = "scheffe"))
out$eff_ex_scheffe <- run(cinfo(contrast(emm, "eff", exclude = 2), adjust = "scheffe"))
cat(toJSON(out, digits = I(17), auto_unbox = TRUE, null = "null", na = "string", pretty = FALSE))
