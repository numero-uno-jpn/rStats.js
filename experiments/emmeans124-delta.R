# emmeans124-delta.R: summary's `delta` with `side` (equivalence, non-inferiority and non-superiority tests; 1.24.0,
# experiment 1). Records the summaries (data frames, the "mesg" annotations) of test() and summary() with delta for
# means and contrasts of an lm fit, every side spelling, each adjustment, null with delta, type = "response" (glm),
# infinite df, a vector delta, delta 0 and negative, intervals with delta, and joint tests with delta. Candidate t
# ratios and p values from the help page (summary.emmGrid, "Tests of significance, nonsuperiority, noninferiority,
# or equivalence") are computed here and compared.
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
tab <- function(s) list(table = as.data.frame(s), mesg = attr(s, "mesg"), names = names(s))

G <- factor(rep(c("g1", "g2", "g3", "g4"), times = c(4, 5, 3, 6)))
H <- factor(c("h1", "h2", "h1", "h2", "h1", "h1", "h2", "h2", "h1", "h1", "h2", "h2", "h1", "h2", "h1", "h2", "h1", "h2"))
z <- c(1.2, 0.4, 2.2, 1.9, 0.8, 1.5, 2.7, 1.1, 0.3, 2.0, 1.6, 0.9, 1.4, 2.5, 0.7, 1.8, 1.0, 2.3)
y <- c(5.1, 6.3, 6.9, 7.4, 6.2, 7.0, 8.8, 7.3, 6.1, 8.7, 8.9, 8.0, 9.5, 11.2, 8.6, 10.4, 9.1, 10.9)
d <- data.frame(G = G, H = H, z = z, y = y)
fit <- lm(y ~ G + H + z, data = d)
emm <- emmeans(fit, ~ G)
pw <- pairs(emm)
out$emm <- as.data.frame(summary(emm))
out$pw <- as.data.frame(summary(pw))

# 1. Contrasts with delta, each side spelling (default adjustment tukey).
sides <- list("0", "2", "!=", "two-sided", "both", "equivalence", "=", "-1", "-", "<", "left", "nonsuperiority",
              "1", "+", ">", "right", "noninferiority")
for (s in sides) {
  sv <- if (s %in% c("0", "2", "-1", "1")) as.numeric(s) else s
  out[[paste0("pw_delta_side_", s)]] <- run(tab(test(pw, delta = 1, side = sv)))
}
out$pw_delta_noside <- run(tab(test(pw, delta = 1)))

# 2. Each adjustment with delta (equivalence and the two one-sided).
for (a in c("tukey", "sidak", "bonferroni", "holm", "hochberg", "hommel", "BH", "BY", "fdr", "scheffe",
            "dunnettx", "none")) {
  out[[paste0("eq_", a)]] <- run(tab(test(pw, delta = 1, adjust = a)))
  out[[paste0("ni_", a)]] <- run(tab(test(pw, delta = 1, side = ">", adjust = a)))
  out[[paste0("ns_", a)]] <- run(tab(test(pw, delta = 1, side = "<", adjust = a)))
}
set.seed(1)
out$eq_mvt <- run(tab(test(pw, delta = 1, adjust = "mvt")))
set.seed(1)
out$ni_mvt <- run(tab(test(pw, delta = 1, side = ">", adjust = "mvt")))

# 3. Means with null and delta; summary with infer = c(TRUE, TRUE) and delta (intervals with delta).
out$emm_null_delta_eq <- run(tab(test(emm, null = 8, delta = 0.5)))
out$emm_null_delta_ni <- run(tab(test(emm, null = 8, delta = 0.5, side = ">")))
out$emm_null_delta_ns <- run(tab(test(emm, null = 8, delta = 0.5, side = "<")))
out$emm_null_vec_delta <- run(tab(test(emm, null = c(6, 7, 8, 9), delta = 0.5)))
out$emm_both_delta <- run(tab(summary(emm, infer = c(TRUE, TRUE), null = 8, delta = 0.5)))
out$emm_both_delta_ni <- run(tab(summary(emm, infer = c(TRUE, TRUE), null = 8, delta = 0.5, side = ">")))
out$pw_both_delta <- run(tab(summary(pw, infer = c(TRUE, TRUE), delta = 1)))
out$pw_confint_delta <- run(tab(confint(pw, delta = 1)))

# 4. delta 0, negative, a vector, huge.
out$pw_delta0 <- run(tab(test(pw, delta = 0)))
out$pw_delta0_side <- run(tab(test(pw, delta = 0, side = ">")))
out$pw_delta_neg <- run(tab(test(pw, delta = -1)))
out$pw_delta_vec <- run(tab(test(pw, delta = c(0.5, 1, 1.5, 2, 2.5, 3))))
out$pw_delta_vec2 <- run(tab(test(pw, delta = c(0.5, 1))))
out$pw_delta_huge <- run(tab(test(pw, delta = 1e300, adjust = "none")))
out$pw_delta_huge_ni <- run(tab(test(pw, delta = 1e300, side = ">", adjust = "none")))
out$pw_delta_tiny <- run(tab(test(pw, delta = 1e-300, adjust = "none")))
out$pw_delta_inf <- run(tab(test(pw, delta = Inf, adjust = "none")))
out$pw_delta_na <- run(tab(test(pw, delta = NA, adjust = "none")))

# 5. Joint tests with delta.
out$joint_delta <- run(tab(test(pw, joint = TRUE, delta = 1)))

# 6. glm (infinite df) and type = "response".
cnt <- c(2, 5, 3, 8, 6, 4, 9, 12, 7, 10, 3, 4, 6, 15, 11, 9, 5, 13)
dg <- data.frame(G = G, H = H, cnt = cnt)
gfit <- glm(cnt ~ G + H, family = poisson, data = dg)
gemm <- emmeans(gfit, ~ G)
gpw <- pairs(gemm)
out$glm_pw <- as.data.frame(summary(gpw))
out$glm_eq <- run(tab(test(gpw, delta = log(1.25))))
out$glm_eq_resp <- run(tab(test(gpw, delta = log(1.25), type = "response")))
out$glm_ni_resp <- run(tab(test(gpw, delta = log(1.25), side = ">", type = "response")))
out$glm_emm_resp <- run(tab(test(gemm, null = log(6), delta = log(1.25), type = "response")))
out$glm_emm_resp_both <- run(tab(summary(gemm, infer = c(TRUE, TRUE), null = log(6), delta = log(1.25), type = "response")))

# 7. delta given to emmeans / contrast (stored as a default of the object).
out$emm_opt_delta <- run(tab(test(emmeans(fit, ~ G, delta = 0.5, null = 8))))
out$contrast_opt_delta <- run(tab(test(contrast(emm, "trt.vs.ctrl", delta = 1))))
out$trt_eq <- run(tab(test(contrast(emm, "trt.vs.ctrl"), delta = 1)))
out$trt_ni <- run(tab(test(contrast(emm, "trt.vs.ctrl"), delta = 1, side = ">")))
out$consec_eq_mvt <- run({ set.seed(2); tab(test(contrast(emm, "consec"), delta = 1)) })

# 8. Candidates (from the help page): equivalence t = (|Q - null| - delta)/SE with the lower tail; non-inferiority
# t = (Q - null + delta)/SE with the upper tail; non-superiority t = (Q - null - delta)/SE with the lower tail.
s <- as.data.frame(summary(pw))
cand <- list(
  eq_t = (abs(s$estimate) - 1) / s$SE, eq_p = pt((abs(s$estimate) - 1) / s$SE, s$df),
  ni_t = (s$estimate + 1) / s$SE, ni_p = pt((s$estimate + 1) / s$SE, s$df, lower.tail = FALSE),
  ns_t = (s$estimate - 1) / s$SE, ns_p = pt((s$estimate - 1) / s$SE, s$df))
out$candidates <- cand

cat(toJSON(out, digits = I(17), auto_unbox = TRUE, null = "null", na = "string", pretty = FALSE))
