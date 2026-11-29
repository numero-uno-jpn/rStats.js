# emmeans123-misc.R: emtrends, joint_tests for lm and glm, multivariate responses (mlm), emmip's data, cov.keep,
# `~ 1`, numeric weights, the dunnettx and mvt adjustments next to the multivariate t computed with a small
# tolerance (1.23.0, experiment 6). Candidates (written for this experiment): the difference quotient of the
# reference-grid predictions for emtrends; the exact Dunnett probability for correlation 0.5 by mvtnorm with
# abseps 1e-7 (Genz-Bretz, randomised: the seed is fixed; runs with abseps 1e-12 and maxpts 2e6, then 1e-7 and 5e5, did not finish in 25 and 18 minutes; now 1e-5 and 1e5, the exact values computed outside R).
# Output: JSON on stdout, 17 significant digits. Run on x86_64 R (rstats-oracle-amd64:4.6.2).
library(jsonlite)
library(emmeans)
library(mvtnorm)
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
  list(summary = as.data.frame(s), mesg = attr(s, "mesg"), linfct = unname(e@linfct), grid = e@grid)
}
G <- factor(rep(c("g1", "g2", "g3"), times = c(6, 5, 7)))
x <- c(1.2, 2.5, 3.1, 4.8, 5.0, 6.3, 1.0, 2.2, 3.9, 4.1, 5.7, 0.8, 1.9, 2.8, 3.3, 4.6, 5.2, 6.9)
k <- c(0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0)
y <- c(3.1, 4.0, 5.2, 6.1, 6.8, 8.2, 2.9, 3.6, 5.5, 5.1, 7.4, 2.0, 3.8, 5.0, 5.9, 7.7, 8.6, 11.3)
y2 <- c(1.0, 1.4, 1.1, 2.2, 1.9, 2.6, 0.7, 1.5, 1.8, 2.0, 2.4, 0.5, 1.3, 1.2, 2.1, 2.5, 2.2, 3.4)
d <- data.frame(G = G, x = x, k = k, y = y, y2 = y2)

# 1. emtrends: linear and curved trends.
f1 <- lm(y ~ G * x, data = d)
out$tr1 <- run(sm(emtrends(f1, ~ G, var = "x")))
out$tr1_pairs <- run(sm(pairs(emtrends(f1, ~ G, var = "x"))))
out$tr1_delta <- run(sm(emtrends(f1, ~ G, var = "x", delta.var = 0.5)))
f2 <- lm(y ~ G * poly(x, 2), data = d)
out$tr2 <- run(sm(emtrends(f2, ~ G, var = "x")))
out$tr2_at <- run(sm(emtrends(f2, ~ G | x, var = "x", at = list(x = c(2, 5)))))
out$tr2_deg2 <- run(sm(emtrends(f2, ~ degree | G, var = "x", max.degree = 2)))
out$tr2_cand <- {
  h <- 0.001 * diff(range(x))
  p0 <- predict(f2, newdata = data.frame(G = levels(G), x = mean(x)))
  p1 <- predict(f2, newdata = data.frame(G = levels(G), x = mean(x) + h))
  list(h = h, dq = unname((p1 - p0) / h))
}
f3 <- lm(y ~ G * log(x), data = d)
out$tr3 <- run(sm(emtrends(f3, ~ G, var = "x")))
out$tr3_logvar <- run(sm(emtrends(f3, ~ G, var = "log(x)")))
fg <- glm(k ~ G + x, family = binomial, data = d)
out$trg <- run(sm(emtrends(fg, ~ G, var = "x")))
out$trg_resp <- run(sm(emtrends(fg, ~ G, var = "x", regrid = "response")))
out$tr_overall <- run(sm(emtrends(f1, ~ 1, var = "x")))

message("section 2")
# 2. joint_tests for lm and glm.
f4 <- lm(y ~ G * x + k, data = d)
out$jt_lm <- run(as.data.frame(joint_tests(f4)))
out$jt_lm_by <- run(as.data.frame(joint_tests(f4, by = "G")))
out$jt_lm_est <- run(lapply(attr(joint_tests(f4), "est.fcns"), function(m) unname(as.matrix(m))))
f5 <- lm(y ~ G + x, data = d)
out$jt_lm_add <- run(as.data.frame(joint_tests(f5)))
out$jt_glm <- run(as.data.frame(joint_tests(fg)))
out$test_joint_lm <- run(as.data.frame(test(pairs(emmeans(f5, ~ G)), joint = TRUE)))
out$test_joint_glm <- run(as.data.frame(test(pairs(emmeans(fg, ~ G)), joint = TRUE)))
out$test_joint_by <- run(as.data.frame(test(pairs(emmeans(f4, ~ G | k)), joint = TRUE)))

message("section 3")
# 3. cov.keep: k has two values (kept as a factor by default); `~ 1`; numeric weights.
out$rg_f4 <- run(list(grid = ref_grid(f4)@grid))
out$rg_f4_keep0 <- run(list(grid = ref_grid(f4, cov.keep = 0)@grid))
out$emm_f4 <- run(sm(emmeans(f4, ~ G)))
out$emm_f4_keep0 <- run(sm(emmeans(f4, ~ G, cov.keep = 0)))
out$emm_f4_keepx <- run(sm(emmeans(f4, ~ G | x, cov.keep = "x")))
out$emm_one <- run(sm(emmeans(f5, ~ 1)))
out$emm_one_prop <- run(sm(emmeans(f5, ~ 1, weights = "proportional")))
out$emm_numw <- run(sm(emmeans(f4, ~ G, weights = c(1, 3))))
out$emm_dot <- run(lapply(emmeans(f4, ~ .), function(e) as.data.frame(summary(e))))

message("section 4")
# 4. Multivariate response (mlm).
fm <- lm(cbind(y, y2) ~ G + x, data = d)
out$mlm_rg <- run(list(grid = ref_grid(fm)@grid))
out$mlm_emm <- run(sm(emmeans(fm, ~ G | rep.meas)))
out$mlm_emm_avg <- run(sm(emmeans(fm, ~ G)))
out$mlm_names <- run(sm(emmeans(fm, ~ resp | G, mult.names = "resp")))
out$mlm_pairs <- run(sm(pairs(emmeans(fm, ~ rep.meas | G))))
out$mlm_jt <- run(as.data.frame(joint_tests(fm)))
out$mlm_levs <- run(sm(emmeans(fm, ~ G | time, mult.levs = list(time = c("t1", "t2")))))

message("section 5")
# 5. emmip data.
out$ip <- run(as.data.frame(emmip(f4, G ~ k, plotit = FALSE)))
out$ip_ci <- run(as.data.frame(emmip(f4, k ~ G, CIs = TRUE, plotit = FALSE)))
out$ip_x <- run(as.data.frame(emmip(f1, G ~ x, at = list(x = c(1, 3, 5)), plotit = FALSE)))
out$ip_glm <- run(as.data.frame(emmip(fg, ~ G, type = "response", CIs = TRUE, plotit = FALSE)))
out$ip_by <- run(as.data.frame(emmip(f4, G ~ x | k, cov.reduce = range, plotit = FALSE)))
out$plot_data <- run(as.data.frame(plot(emmeans(f4, ~ G), plotit = FALSE)))
out$plot_data_comp <- run(as.data.frame(plot(emmeans(f5, ~ G), comparisons = TRUE, plotit = FALSE)))

# 6. dunnettx and mvt next to the multivariate t.
message("section 6")
d6 <- data.frame(A = factor(rep(c("c", "t1", "t2", "t3", "t4"), times = c(5, 5, 5, 5, 5))),
                 z = c(5.1, 5.6, 4.9, 5.3, 5.8, 6.2, 6.0, 5.7, 6.4, 6.6, 5.2, 5.9, 6.1, 5.5, 5.4, 7.0, 6.8, 7.4,
                       6.9, 7.2, 5.6, 5.0, 5.9, 6.3, 5.7))
f6 <- lm(z ~ A, data = d6)
e6 <- emmeans(f6, ~ A)
tv <- contrast(e6, "trt.vs.ctrl")
out$dx <- run(as.data.frame(summary(tv, adjust = "dunnettx")))
out$dx_ci <- run(as.data.frame(confint(tv, adjust = "dunnettx")))
s0 <- as.data.frame(summary(tv, adjust = "none"))
out$dx_exact <- {
  R <- matrix(0.5, 4, 4)
  diag(R) <- 1
  set.seed(1)
  p <- sapply(abs(s0$t.ratio), function(q) 1 - pmvt(lower = rep(-q, 4), upper = rep(q, 4), df = 20, corr = R,
                                                        algorithm = GenzBretz(maxpts = 1e5, abseps = 1e-5))[1])
  set.seed(1)
  cr <- qmvt(0.95, tail = "both.tails", df = 20, corr = R, algorithm = GenzBretz(maxpts = 1e5, abseps = 1e-4))$quantile
  list(p = p, crit = cr)
}
for (sd in c(1, 2, 3)) {
  set.seed(sd)
  out[[paste0("mvt_seed", sd)]] <- run(as.data.frame(summary(tv, adjust = "mvt")))
  set.seed(sd)
  out[[paste0("mvt_ci_seed", sd)]] <- run(as.data.frame(confint(tv, adjust = "mvt")))
}
out$dx_pairs <- run(as.data.frame(summary(pairs(e6), adjust = "dunnettx")))
out$dx_k <- {
  # dunnettx p values at chosen t for families of 2 to 6 (designed probes)
  res <- list()
  for (fam in 2:6) {
    lv <- c("c", paste0("t", seq_len(fam)))
    dd <- data.frame(A = factor(rep(lv, each = 4), levels = lv), z = seq_len(4 * (fam + 1)) %% 7 + 0.1 * seq_len(4 * (fam + 1)))
    ff <- lm(z ~ A, data = dd)
    cc <- contrast(emmeans(ff, ~ A), "trt.vs.ctrl")
    res[[as.character(fam)]] <- list(none = as.data.frame(summary(cc, adjust = "none")),
                                     dx = as.data.frame(summary(cc, adjust = "dunnettx")),
                                     dxci = as.data.frame(confint(cc, adjust = "dunnettx")))
  }
  res
}

cat(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string", pretty = TRUE))
