# feat135-emmeans-cf.R: counterfactuals, the (confounded) rows of joint_tests, comparison arrows and the order of the
# terms of a multivariate response in joint_tests (1.35.0, emmeans, experiment 3). Records the counterfactual grids
# (their summaries and columns), means, contrasts and the averaging for a logistic glm, an lm, an lm with a log
# response and a poisson glm with two counterfactual factors; joint_tests of models with empty cells (with
# showconf = FALSE, by, a covariate, a glm) with the estimable functions of each term, and the joint tests of all the
# contrasts of the grid; plot(..., comparisons = TRUE, plotit = FALSE) for 2 to 6 means with unequal SEs, equal SEs,
# by groups, adjust, alpha, type = "response"; and joint_tests of an mlm with an interaction.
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
tab <- function(g, ...) { s <- summary(g, ...); list(table = as.data.frame(s), mesg = attr(s, "mesg")) }
G <- factor(rep(c("g1", "g2", "g3"), times = c(6, 7, 5)))
H <- factor(rep(c("h1", "h2"), 9))
z <- c(1.2, 0.4, 2.2, 1.9, 0.8, 1.5, 2.7, 1.1, 0.3, 2.0, 1.6, 0.9, 1.4, 2.5, 0.7, 1.8, 1.0, 2.3)
y <- c(5.1, 6.3, 6.9, 7.4, 6.2, 7.0, 8.8, 7.3, 6.1, 8.7, 8.9, 8.0, 9.5, 11.2, 8.6, 10.4, 9.1, 10.9)
cnt <- c(2, 5, 3, 8, 6, 4, 9, 12, 7, 10, 3, 4, 6, 15, 11, 9, 5, 13)
yb <- c(0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1)
y2 <- c(3.2, 4.1, 2.8, 5.0, 4.4, 3.9, 6.1, 5.2, 4.0, 6.3, 5.8, 5.5, 7.1, 7.9, 6.0, 7.4, 6.6, 8.2)
d <- data.frame(G, H, z, y, cnt, yb, y2)

# counterfactuals
g1 <- glm(yb ~ G + H + z, family = binomial, data = d)
rg <- ref_grid(g1, counterfactuals = "G")
out$cf_rg <- run(tab(rg))
out$cf_rg_grid <- run(rg@grid)
out$cf_rg_misc <- run(list(tran = rg@misc$tran, estName = rg@misc$estName, inv = rg@misc$inv.lbl, by = rg@misc$by.vars, avgd = rg@misc$avgd.over, sigma = rg@misc$sigma))
out$cf_emm <- run(tab(emmeans(g1, "G", counterfactuals = "G")))
out$cf_emm_infer <- run(tab(emmeans(g1, "G", counterfactuals = "G"), infer = TRUE))
out$cf_emm_link <- run(tab(emmeans(g1, "G", counterfactuals = "G"), type = "link"))
out$cf_emm_wts <- run(tab(emmeans(g1, "G", counterfactuals = "G", weights = "equal")))
out$cf_pairs <- run(tab(pairs(emmeans(g1, "G", counterfactuals = "G")), infer = TRUE))
out$cf_actual <- run(tab(emmeans(g1, ~ G | actual_G, counterfactuals = "G")))
out$cf_actual_only <- run(tab(emmeans(g1, "actual_G", counterfactuals = "G")))
out$cf_two <- run(tab(emmeans(g1, "G", counterfactuals = c("G", "H"))))
out$cf_two_H <- run(tab(emmeans(g1, "H", counterfactuals = c("G", "H"))))
out$cf_two_GH <- run(tab(emmeans(g1, ~ G * H, counterfactuals = c("G", "H"))))
out$cf_two_by <- run(tab(emmeans(g1, ~ G | H, counterfactuals = c("G", "H"))))
out$cf_two_rg <- run(tab(ref_grid(g1, counterfactuals = c("G", "H"))))
out$cf_other <- run(tab(emmeans(g1, "H", counterfactuals = "G")))
out$cf_cov <- run(tab(emmeans(g1, "z", counterfactuals = "z")))
out$cf_one <- run(tab(emmeans(g1, ~ 1, counterfactuals = "G")))
out$cf_emm_of_emm <- run(tab(emmeans(emmeans(g1, ~ G * actual_G, counterfactuals = "G"), "G")))
l1 <- lm(y ~ G + H + z, data = d)
out$cf_lm <- run(tab(emmeans(l1, "G", counterfactuals = "G")))
out$cf_lm_prop <- run(tab(emmeans(l1, "G", weights = "proportional")))
out$cf_lm_rg <- run(tab(ref_grid(l1, counterfactuals = "G")))
l2 <- lm(log(y) ~ G * H + z, data = d)
out$cf_lmlog <- run(tab(emmeans(l2, "G", counterfactuals = "G")))
out$cf_lmlog_pairs <- run(tab(pairs(emmeans(l2, "G", counterfactuals = "G"))))
out$cf_lmlog_two <- run(tab(emmeans(l2, ~ H | G, counterfactuals = c("G", "H"))))
p1 <- glm(cnt ~ G * H, family = poisson, data = d)
out$cf_pois <- run(tab(emmeans(p1, "G", counterfactuals = "G")))
d$w <- c(1, 2, 1, 3, 1, 1, 2, 2, 1, 1, 3, 1, 2, 1, 1, 2, 1, 1)
p2 <- glm(cnt ~ G + H, family = poisson, data = d, weights = w)
out$cf_pois_w <- run(tab(emmeans(p2, "G", counterfactuals = "G")))
dn <- d
dn$z[4] <- NA
dn$H[9] <- NA
g2 <- glm(yb ~ G + H + z, family = binomial, data = dn)
out$cf_na <- run(tab(emmeans(g2, "G", counterfactuals = "G")))

# (confounded) rows of joint_tests
wb <- warpbreaks[!(warpbreaks$wool == "B" & warpbreaks$tension == "H"), ]
w1 <- lm(breaks ~ wool * tension, data = wb)
jt <- joint_tests(w1)
out$conf_wb <- run(list(table = as.data.frame(jt), mesg = attr(jt, "mesg"), est = attr(jt, "est.fcns")))
out$conf_wb_noconf <- run(as.data.frame(joint_tests(w1, showconf = FALSE)))
out$conf_wb_all <- run(as.data.frame(test(pairs(ref_grid(w1)), joint = TRUE)))
out$conf_wb_by <- run(as.data.frame(joint_tests(w1, by = "wool")))
out$conf_wb_by2 <- run(as.data.frame(joint_tests(w1, by = "tension")))
out$conf_wb_prop <- run(as.data.frame(joint_tests(w1, weights = "proportional")))
ube <- new.env()
data("ubds", package = "emmeans", envir = ube)
ub <- ube[["ubds"]]
low3 <- unlist(attr(ub, "cells")[1:3])
u1 <- lm(y ~ A * B * C, data = ub, subset = -low3)
jtu <- joint_tests(u1)
out$conf_ubds <- run(list(table = as.data.frame(jtu), mesg = attr(jtu, "mesg"), est = attr(jtu, "est.fcns")))
out$conf_ubds_by <- run(as.data.frame(joint_tests(u1, by = "C")))
out$conf_ubds_all <- run(as.data.frame(test(pairs(ref_grid(u1)), joint = TRUE)))
out$conf_ubds_data <- run(list(y = ub$y, A = as.character(ub$A), B = as.character(ub$B), C = as.character(ub$C), low3 = low3))
dc <- d[!(d$G == "g3" & d$H == "h2"), ]
c1 <- lm(y ~ G * H + z, data = dc)
out$conf_cov <- run(as.data.frame(joint_tests(c1)))
c2 <- lm(y ~ G * H * z, data = dc)
out$conf_cov2 <- run(as.data.frame(joint_tests(c2)))
c3 <- glm(cnt ~ G * H, family = poisson, data = dc)
out$conf_glm <- run(as.data.frame(joint_tests(c3)))
de <- d[!(d$G == "g3" & d$H == "h2") & !(d$G == "g1" & d$H == "h1"), ]
c4 <- lm(y ~ G * H, data = de)
out$conf_two_empty <- run(as.data.frame(joint_tests(c4)))
c5 <- lm(y ~ G + H, data = dc)
out$conf_additive <- run(as.data.frame(joint_tests(c5)))

# comparison arrows
pat <- c(-0.31, 0.12, 0.27, -0.08, 0.2, -0.35, 0.15)
mk <- function(n, m) { y <- numeric(0); g <- character(0); for (i in seq_along(n)) { e <- pat[seq_len(n[i])]; e <- e - mean(e); y <- c(y, m[i] + e); g <- c(g, rep(paste0("a", i), n[i])) }; data.frame(y = y, A = factor(g)) }
arrows <- function(n, m, ...) { dd <- mk(n, m); f <- lm(y ~ A, data = dd); e <- emmeans(f, "A"); list(n = n, m = m, data = dd, sigma = sigma(f), plot = as.data.frame(plot(e, comparisons = TRUE, plotit = FALSE, ...)), pairs = as.data.frame(summary(pairs(e), infer = TRUE))) }
out$arr2 <- run(arrows(c(3, 5), c(1, 1.6)))
out$arr3 <- run(arrows(c(3, 5, 4), c(1, 1.6, 1.3)))
out$arr3b <- run(arrows(c(3, 5, 4), c(1, 1.1, 2.5)))
out$arr4 <- run(arrows(c(3, 5, 4, 6), c(1, 1.6, 1.3, 2.2)))
out$arr5 <- run(arrows(c(3, 5, 4, 6, 2), c(1, 1.6, 1.3, 2.2, 1.9)))
out$arr5b <- run(arrows(c(3, 5, 4, 6, 2), c(1, 1.2, 1.4, 1.6, 1.8)))
out$arr5c <- run(arrows(c(3, 5, 4, 6, 2), c(1, 3, 1.4, 2.6, 1.8)))
out$arr6 <- run(arrows(c(3, 5, 4, 6, 2, 7), c(1, 1.6, 1.3, 2.2, 1.9, 1.1)))
out$arr6b <- run(arrows(c(3, 5, 4, 6, 2, 7), c(2, 1.6, 1.3, 2.2, 1.9, 1.1)))
out$arr_eq <- run(arrows(c(4, 4, 4, 4), c(1, 1.6, 1.3, 2.2)))
out$arr_eq5 <- run(arrows(c(4, 4, 4, 4, 4), c(1, 1.6, 1.3, 2.2, 1.5)))
out$arr5_none <- run(arrows(c(3, 5, 4, 6, 2), c(1, 1.6, 1.3, 2.2, 1.9), adjust = "none"))
out$arr5_bonf <- run(arrows(c(3, 5, 4, 6, 2), c(1, 1.6, 1.3, 2.2, 1.9), adjust = "bonferroni"))
out$arr5_alpha <- run(arrows(c(3, 5, 4, 6, 2), c(1, 1.6, 1.3, 2.2, 1.9), alpha = 0.1))
out$arr5_int <- run(arrows(c(3, 5, 4, 6, 2), c(1, 1.6, 1.3, 2.2, 1.9), int.adjust = "bonferroni"))
out$arr_tie <- run(arrows(c(3, 5, 4, 6), c(1, 1, 1.3, 2.2)))
out$arr_tie_max <- run(arrows(c(3, 5, 4, 6), c(1, 1.6, 2.2, 2.2)))
out$arr_wide <- run(arrows(c(2, 7, 2, 7, 2, 7), c(1, 1.05, 1.1, 1.15, 1.2, 1.25)))
out$arr_wide2 <- run(arrows(c(2, 7, 2, 7, 2, 7), c(1, 1.3, 1.6, 1.9, 2.2, 2.5)))
out$arr_by <- run(as.data.frame(plot(emmeans(lm(y ~ G * H, data = d), ~ G | H), comparisons = TRUE, plotit = FALSE)))
out$arr_by_pairs <- run(as.data.frame(summary(pairs(emmeans(lm(y ~ G * H, data = d), ~ G | H)), infer = TRUE)))
out$arr_two <- run(as.data.frame(plot(emmeans(lm(y ~ G * H, data = d), ~ G * H), comparisons = TRUE, plotit = FALSE)))
out$arr_glm <- run(as.data.frame(plot(emmeans(glm(cnt ~ G + H, family = poisson, data = d), "G"), comparisons = TRUE, plotit = FALSE, type = "response")))
out$arr_glm_link <- run(as.data.frame(plot(emmeans(glm(cnt ~ G + H, family = poisson, data = d), "G"), comparisons = TRUE, plotit = FALSE)))

# joint_tests of an mlm with an interaction: the order of the terms
fm <- lm(cbind(y, y2) ~ G * H, data = d)
out$mlm_joint_order <- run(as.data.frame(joint_tests(fm)))
cat(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string"))
