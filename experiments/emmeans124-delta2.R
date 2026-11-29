# emmeans124-delta2.R: follow-up of experiment 1 (1.24.0, experiment 1b). (a) The order of the annotations of a
# one-sided test on the response scale without delta, to compare with the order with delta. (b) Which correlation the
# mvt adjustment of an equivalence test uses when the estimates have opposite signs: the statistic is
# (|Q| - delta)/SE, so the candidates are the correlation of the estimates Q and that of |Q| (signs flipped by the
# estimates' signs); both candidate p values are computed with mvtnorm's pmvt (many points, small error) and
# compared with emmeans' (Monte Carlo). (c) delta with by groups and cross.adjust. (d) side given as numbers with
# intervals.
library(jsonlite)
library(emmeans)
library(mvtnorm)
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
tab <- function(s) list(table = as.data.frame(s), mesg = attr(s, "mesg"))

G <- factor(rep(c("g1", "g2", "g3", "g4"), times = c(4, 5, 3, 6)))
H <- factor(c("h1", "h2", "h1", "h2", "h1", "h1", "h2", "h2", "h1", "h1", "h2", "h2", "h1", "h2", "h1", "h2", "h1", "h2"))
z <- c(1.2, 0.4, 2.2, 1.9, 0.8, 1.5, 2.7, 1.1, 0.3, 2.0, 1.6, 0.9, 1.4, 2.5, 0.7, 1.8, 1.0, 2.3)
y <- c(5.1, 6.3, 6.9, 7.4, 6.2, 7.0, 8.8, 7.3, 6.1, 8.7, 8.9, 8.0, 9.5, 11.2, 8.6, 10.4, 9.1, 10.9)
cnt <- c(2, 5, 3, 8, 6, 4, 9, 12, 7, 10, 3, 4, 6, 15, 11, 9, 5, 13)
d <- data.frame(G = G, H = H, z = z, y = y, cnt = cnt)
fit <- lm(y ~ G * H + z, data = d)
gfit <- glm(cnt ~ G + H, family = poisson, data = d)

# (a) annotations' order without delta (one-sided, response scale), and with delta for comparison
gpw <- pairs(emmeans(gfit, ~ G))
out$order_nodelta <- run(tab(test(gpw, side = ">", type = "response")))
out$order_delta <- run(tab(test(gpw, side = ">", delta = 0.1, type = "response")))
out$order_both_nodelta <- run(tab(summary(gpw, infer = c(TRUE, TRUE), side = ">", type = "response")))

# (b) mvt with estimates of opposite signs (custom contrasts g2 - g1 > 0 and g1 - g3 < 0, negatively correlated)
emm <- emmeans(lm(y ~ G + H + z, data = d), ~ G)
cc <- contrast(emm, list(a = c(-1, 1, 0, 0), b = c(1, 0, -1, 0)), adjust = "mvt")
s <- as.data.frame(summary(cc))
V <- vcov(cc)
R <- cov2cor(V)
dl <- 1.6
tt <- (abs(s$estimate) - dl) / s$SE
sg <- sign(s$estimate)
Rabs <- R * outer(sg, sg)
out$cc <- s
out$cc_corr <- unname(R)
out$cc_t <- tt
# left-tailed adjusted p: P(min_j T_j < t_i) = 1 - P(all T_j > t_i)
cand <- function(Rm) sapply(tt, function(t) {
  set.seed(7)
  1 - pmvt(lower = rep(t, 2), upper = rep(Inf, 2), df = s$df[1], corr = Rm,
           algorithm = GenzBretz(maxpts = 2e6, abseps = 1e-7, releps = 0))[1]
})
out$cand_corrQ <- cand(R)
out$cand_corrAbsQ <- cand(Rabs)
for (sd in 1:5) {
  set.seed(sd)
  out[[paste0("cc_eq_mvt_seed", sd)]] <- run(tab(test(cc, delta = dl, adjust = "mvt")))
}

# (c) by groups, cross.adjust
emm2 <- emmeans(fit, ~ G | H)
pw2 <- pairs(emm2)
out$by_eq <- run(tab(test(pw2, delta = 1, adjust = "none")))
out$by_eq_sidak <- run(tab(test(pw2, delta = 1, adjust = "sidak")))
out$by_eq_cross <- run(tab(test(pw2, delta = 1, adjust = "sidak", cross.adjust = "bonferroni")))
out$by_ni_null <- run(tab(test(emm2, null = 8, delta = 1, side = 1)))

# (d) side as numbers with intervals and delta
out$side_m1_both <- run(tab(summary(pw2, infer = TRUE, delta = 1, side = -1, adjust = "none")))
out$side_2_both <- run(tab(summary(pw2, infer = TRUE, delta = 1, side = 2, adjust = "none")))
out$side_eq_level <- run(tab(summary(pw2, infer = TRUE, delta = 1, side = "equivalence", adjust = "bonferroni", level = 0.9)))

cat(toJSON(out, digits = I(17), auto_unbox = TRUE, null = "null", na = "string", pretty = FALSE))
