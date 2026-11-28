# emmeans123-edge.R: emmeans on the edges (1.23.0, experiment 7): the df of quasibinomial and inverse.gaussian fits,
# one-sided intervals, a family of one row, labels of two primary factors and of poly with 7 levels, contrasts on the
# log(mu + 1) scale, rank-deficient fits (an empty cell: non-estimable means) with each weighting and in joint_tests,
# a one-level factor, separation in glm, responses and covariates scaled by 1e±300 and with a common part 1e15, a
# singular lmer fit with Kenward-Roger, regrid of an lmer grid (the df of contrasts), cross.adjust, missing values,
# lm weights with zeros, one row per group, a perfect fit, emtrends of a two-valued variable, ref as a label, mvt
# one-sided.
# Output: JSON on stdout, 17 significant digits. Run on x86_64 R (rstats-oracle-amd64:4.6.2).
library(jsonlite)
library(lme4)
library(emmeans)
out <- list(R = R.version.string, arch = R.version$arch)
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
  list(summary = as.data.frame(s), mesg = attr(s, "mesg"))
}
G <- factor(rep(c("g1", "g2", "g3"), times = c(6, 5, 7)))
H <- factor(c("h1", "h2", "h1", "h2", "h1", "h2", "h2", "h1", "h2", "h1", "h2", "h1", "h1", "h2", "h1", "h2", "h1", "h2"))
x <- c(1.2, 2.5, 3.1, 4.8, 5.0, 6.3, 1.0, 2.2, 3.9, 4.1, 5.7, 0.8, 1.9, 2.8, 3.3, 4.6, 5.2, 6.9)
y <- c(3.1, 4.0, 5.2, 6.1, 6.8, 8.2, 2.9, 3.6, 5.5, 5.1, 7.4, 2.0, 3.8, 5.0, 5.9, 7.7, 8.6, 11.3)
k <- c(0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0)
cnt <- c(3, 5, 2, 7, 6, 9, 1, 4, 6, 5, 8, 2, 3, 5, 6, 8, 9, 12)
d <- data.frame(G = G, H = H, x = x, y = y, k = k, cnt = cnt, tot = 12)

# 1. df of other families
out$qb <- run(sm(emmeans(glm(cbind(cnt, tot - cnt) ~ G + x, family = quasibinomial, data = d), ~ G)))
out$ig <- run(sm(emmeans(glm(y ~ G + x, family = inverse.gaussian, data = d), ~ G)))
# 2. one-sided intervals and tests, a family of one row
f <- lm(y ~ G + H + x, data = d)
e <- emmeans(f, ~ G)
out$side_ci <- run(sm(e, infer = c(TRUE, TRUE), side = ">"))
out$side_ci_left <- run(sm(pairs(e), infer = c(TRUE, TRUE), side = "<", adjust = "bonferroni"))
out$side_mvt <- run({ set.seed(1); sm(pairs(e), side = ">", adjust = "mvt") })
out$one_row <- run(sm(emmeans(f, ~ H) |> pairs(), infer = c(TRUE, TRUE)))
out$one_row_tukey <- run(sm(pairs(emmeans(f, ~ H)), adjust = "tukey"))
# 3. labels
out$two_primary <- run(sm(pairs(emmeans(lm(y ~ G * H, data = d), ~ G * H))))
d7 <- data.frame(L = factor(rep(paste0("l", 1:7), each = 3)), z = c(1:21) + sin(1:21))
out$poly7 <- run(sm(contrast(emmeans(lm(z ~ L, data = d7), ~ L), "poly")))
out$ref_label <- run(sm(contrast(e, "trt.vs.ctrl", ref = "g2")))
# 4. log(mu + 1): contrasts on the response scale
out$l1_pairs <- run(sm(pairs(emmeans(lm(log(y + 1) ~ G + x, data = d), ~ G)), type = "response"))
# 5. rank deficiency: an empty cell (g3:h2 removed)
dr <- d[!(d$G == "g3" & d$H == "h2"), ]
fr <- lm(y ~ G * H, data = dr)
out$rd_coef <- as.list(coef(fr))
for (w in c("equal", "proportional", "cells", "flat")) out[[paste0("rd_", w)]] <- run(sm(emmeans(fr, ~ G, weights = w)))
out$rd_GH <- run(sm(emmeans(fr, ~ G * H)))
out$rd_pairs <- run(sm(pairs(emmeans(fr, ~ G * H))))
out$rd_jt <- run(as.data.frame(joint_tests(fr)))
out$rd_H <- run(sm(emmeans(fr, ~ H | G)))
# 6. a one-level factor in the data, a factor with an unused level
d1 <- data.frame(F = factor(rep("only", 18)), G = G, y = y)
out$one_level <- run(sm(emmeans(lm(y ~ G + F, data = d1), ~ F)))
# 7. separation in glm
ys <- c(0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1)
out$sep <- run(sm(emmeans(glm(ys ~ G, family = binomial, data = d), ~ G), type = "response"))
out$sep_pairs <- run(sm(pairs(emmeans(glm(ys ~ G, family = binomial, data = d), ~ G)), type = "response"))
# 8. scales
for (sc in c(1e300, 1e-300)) {
  ds <- d
  ds$y <- d$y * sc
  out[[paste0("scale_y_", sc)]] <- run(sm(pairs(emmeans(lm(y ~ G + x, data = ds), ~ G)), infer = c(TRUE, TRUE)))
  ds <- d
  ds$x <- d$x * sc
  out[[paste0("scale_x_", sc)]] <- run(sm(emmeans(lm(y ~ G * x, data = ds), ~ G)))
  out[[paste0("trend_x_", sc)]] <- run(sm(emtrends(lm(y ~ G * x, data = ds), ~ G, var = "x")))
}
dc <- d
dc$x <- d$x + 1e15
out$common_x <- run(sm(emmeans(lm(y ~ G * x, data = dc), ~ G)))
out$common_trend <- run(sm(emtrends(lm(y ~ G * x, data = dc), ~ G, var = "x")))
dy <- d
dy$y <- d$y + 1e15
out$common_y <- run(sm(pairs(emmeans(lm(y ~ G + x, data = dy), ~ G))))
# 9. a singular lmer fit with Kenward-Roger
set.seed(7)
S <- factor(rep(paste0("s", 1:6), each = 3))
dl <- data.frame(S = S, G = G, y = y)
fs <- lmer(y ~ G + (1 | S), data = dl)
out$sing_theta <- getME(fs, "theta")
out$sing_kr <- run(sm(emmeans(fs, ~ G)))
out$sing_sat <- run(sm(emmeans(fs, ~ G, lmer.df = "satterthwaite")))
# 10. regrid of an lmer grid and the df of contrasts
fl <- lmer(y ~ G + x + (1 | S), data = data.frame(dl, x = x))
el <- emmeans(fl, ~ G)
out$lmer_regrid <- run(sm(regrid(el, transform = "log")))
out$lmer_regrid_pairs <- run(sm(pairs(regrid(el, transform = "log"))))
out$lmer_pairs <- run(sm(pairs(el)))
# 11. cross.adjust and missing values
f2 <- lm(y ~ G * H, data = d)
out$cross <- run(sm(pairs(emmeans(f2, ~ G | H)), adjust = "tukey", cross.adjust = "bonferroni"))
dn <- d
dn$y[c(2, 9)] <- NA
dn$x[5] <- NA
out$na <- run(sm(emmeans(lm(y ~ G + x, data = dn), ~ G)))
out$na_rg <- run(list(grid = ref_grid(lm(y ~ G + x, data = dn))@grid))
# 12. lm weights (with zeros): the frequencies of the grid; one row per group; a perfect fit
wt <- c(1, 2, 0, 1, 3, 1, 2, 1, 1, 0, 2, 1, 1, 1, 2, 3, 1, 1)
fw <- lm(y ~ G + x, data = d, weights = wt)
out$wt_rg <- run(list(grid = ref_grid(fw)@grid))
out$wt_prop <- run(sm(emmeans(fw, ~ G, weights = "proportional")))
out$wt_pairs <- run(sm(pairs(emmeans(fw, ~ G))))
d3 <- data.frame(G = factor(c("g1", "g2", "g3", "g1", "g2", "g3")), x = c(1, 2, 3, 4, 5, 7), y = c(2.1, 3.9, 6.2, 8.1, 9.8, 14.3))
out$n_small <- run(sm(pairs(emmeans(lm(y ~ G + x, data = d3), ~ G))))
dp <- data.frame(G = G, x = x, y = 2 + 3 * x + c(g1 = 0, g2 = 1, g3 = -1)[as.character(G)])
out$perfect <- run(sm(pairs(emmeans(lm(y ~ G + x, data = dp), ~ G))))

# 13. emtrends of a two-valued variable
out$trend_k <- run(sm(emtrends(lm(y ~ G * k, data = d), ~ G, var = "k")))

cat(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string", pretty = TRUE))
