# feat135-emmeans-edge.R: the edge cases of 1.35.0's emmeans (experiment 4): adjust given to emmeans with one-sided
# specs; bias.adjust with responses scaled by 1e+-150 and 1e+-300, probabilities near 0 and 1, a huge sigma, a sigma
# vector shorter than the rows; counterfactuals with scaled responses and covariates, a covariate with a large common
# part, zero prior weights, separation, an lmer fit (its df), a kept two-valued covariate, `at` on the counterfactual
# factor, many levels and many observations (time); (confounded) with several empty cells, an lmer fit, a scaled
# response; two-sided specs with nesting and with ~ 1 | by; mult.levs with by in joint_tests.
library(jsonlite)
library(emmeans)
library(lme4)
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
S <- factor(rep(c("s1", "s2", "s3", "s4", "s5", "s6"), 3))
d <- data.frame(G, H, z, y, cnt, yb, S)
f1 <- lm(y ~ G * H + z, data = d)
out$adjust_means <- run(tab(emmeans(f1, ~ G, adjust = "sidak")))
out$adjust_means_infer <- run(tab(emmeans(f1, ~ G, adjust = "bonferroni"), infer = TRUE))
# bias.adjust: scales
for (s in c(150, -150, 300, -300)) {
  d$ys <- y * 10^s
  fs <- lm(log(ys) ~ G + H, data = d)
  out[[paste0("bias_log_", s)]] <- run(tab(emmeans(fs, "G"), type = "response", bias.adjust = TRUE))
  fq <- lm(sqrt(ys) ~ G + H, data = d)
  out[[paste0("bias_sqrt_", s)]] <- run(tab(emmeans(fq, "G"), type = "response", bias.adjust = TRUE))
}
gb <- glm(yb ~ G + z, family = binomial, data = d)
out$bias_logit_far <- run(tab(emmeans(gb, "G", at = list(z = c(-30, 40))), type = "response", bias.adjust = TRUE, sigma = 0.5))
out$bias_sigma_huge <- run(tab(emmeans(lm(log(y) ~ G + H, data = d), "G"), type = "response", bias.adjust = TRUE, sigma = 1e200))
out$bias_sigma_short <- run(tab(emmeans(lm(log(y) ~ G * H, data = d), ~ G * H), type = "response", bias.adjust = TRUE, sigma = c(0.1, 0.2, 0.3, 0.4)))
# counterfactuals: scales, common part, weights 0, separation, lmer, kept covariate, at, size
d$yh <- y * 1e300
out$cf_scale_y <- run(tab(emmeans(lm(yh ~ G + H + z, data = d), "G", counterfactuals = "G")))
d$zt <- z * 1e-300
out$cf_scale_z <- run(tab(emmeans(glm(yb ~ G + zt, family = binomial, data = d), "G", counterfactuals = "G")))
d$zc <- z + 1e15
out$cf_common <- run(tab(emmeans(glm(cnt ~ G + zc, family = poisson, data = d), "G", counterfactuals = "G")))
d$w0 <- c(0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1)
out$cf_w0 <- run(tab(emmeans(glm(cnt ~ G + H, family = poisson, data = d, weights = w0), "G", counterfactuals = "G")))
out$cf_w0_rg <- run(ref_grid(glm(cnt ~ G + H, family = poisson, data = d, weights = w0), counterfactuals = "G")@grid)
ysep <- c(0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1)
d$ysep <- ysep
out$cf_sep <- run(tab(emmeans(glm(ysep ~ G + z, family = binomial, data = d), "G", counterfactuals = "G")))
m1 <- lmer(y ~ G + H + z + (1 | S), data = d)
out$cf_lmer <- run(tab(emmeans(m1, "G", counterfactuals = "G")))
out$cf_lmer_sat <- run(tab(emmeans(m1, "G", counterfactuals = "G", lmer.df = "satterthwaite")))
d$sx <- rep(c(0, 1), 9)
out$cf_kept <- run(tab(emmeans(glm(yb ~ G + sx, family = binomial, data = d), "sx", counterfactuals = "sx")))
out$cf_kept_rg <- run(tab(ref_grid(glm(yb ~ G + sx, family = binomial, data = d), counterfactuals = "sx")))
out$cf_at <- run(tab(emmeans(gb, "G", counterfactuals = "G", at = list(G = c("g1", "g3")))))
set.seed(135)
nb <- 3000
Gb <- factor(sample(paste0("k", 1:30), nb, replace = TRUE))
xb <- round(rnorm(nb), 3)
yy <- rbinom(nb, 1, plogis(-0.5 + 0.8 * xb + as.integer(Gb) / 30))
big <- data.frame(Gb, xb, yy)
fb <- glm(yy ~ Gb + xb, family = binomial, data = big)
out$cf_big_time <- run(system.time(eb <- emmeans(fb, "Gb", counterfactuals = "Gb"))[["elapsed"]])
out$cf_big <- run(tab(eb))
out$cf_big_data <- run(list(Gb = as.character(Gb), xb = xb, yy = yy))
# (confounded): several empty cells, lmer, scaled response
dd <- d[!(d$G == "g3" & d$H == "h2") & !(d$G == "g1" & d$H == "h1") & !(d$G == "g2" & d$S == "s3"), ]
out$conf_lmer <- run(as.data.frame(joint_tests(lmer(y ~ G * H + (1 | S), data = d[!(d$G == "g3" & d$H == "h2"), ]))))
d3 <- d[!(d$G == "g3" & d$H == "h2"), ]
d3$yh <- d3$y * 1e300
out$conf_scale <- run(as.data.frame(joint_tests(lm(yh ~ G * H, data = d3))))
d3$yt <- d3$y * 1e-300
out$conf_scale_t <- run(as.data.frame(joint_tests(lm(yt ~ G * H, data = d3))))
d$K <- factor(rep(c("k1", "k2", "k3"), 6))
dk <- d[!(d$G == "g1" & d$K == "k1") & !(d$G == "g2" & d$K == "k2") & !(d$G == "g3" & d$K == "k3" & d$H == "h1"), ]
out$conf_three <- run(as.data.frame(joint_tests(lm(y ~ G * H * K, data = dk))))
out$conf_three_data <- run(list(G = as.character(dk$G), H = as.character(dk$H), K = as.character(dk$K), y = dk$y))
# two-sided with nesting, with ~ 1 | by
route <- factor(rep(c("injection", "oral", "topical"), c(5, 9, 3)))
drug <- factor(rep(c("Bovineumab", "Charloisazepam", "Angustatin", "Herefordmycin", "Mollycoddle", "Salvia"), c(3, 2, 4, 2, 3, 3)))
resp <- c(34, 35, 34, 44, 43, 36, 33, 36, 32, 26, 25, 25, 24, 24, 30, 31, 29)
nd <- data.frame(route, drug, resp)
fn <- lm(resp ~ route + drug, data = nd)
ltab <- function(l, ...) { items <- list(); for (i in seq_along(l)) items[[names(l)[i]]] <- tab(l[[i]], ...); list(names = names(l), items = items) }
out$two_nest <- run(ltab(emmeans(fn, pairwise ~ drug | route)))
out$two_one_by <- run(ltab(emmeans(f1, pairwise ~ 1 | H)))
# mult.levs with by in joint_tests
y2 <- c(3.2, 4.1, 2.8, 5.0, 4.4, 3.9, 6.1, 5.2, 4.0, 6.3, 5.8, 5.5, 7.1, 7.9, 6.0, 7.4, 6.6, 8.2)
y3 <- c(1.1, 1.9, 1.4, 2.2, 2.0, 1.6, 2.9, 2.4, 1.8, 3.1, 2.7, 2.5, 3.3, 3.8, 2.9, 3.6, 3.0, 4.1)
y4 <- c(9.0, 8.1, 8.7, 9.9, 9.4, 8.8, 10.6, 10.0, 9.1, 11.2, 10.4, 10.1, 12.0, 12.9, 11.1, 12.3, 11.6, 13.0)
fm <- lm(cbind(y, y2, y3, y4) ~ G, data = data.frame(d, y2, y3, y4))
out$mlm_joint_by <- run(as.data.frame(joint_tests(fm, by = "U", mult.levs = list(T = c("A", "B"), U = c("a", "b")))))
out$mlm_overall <- run(tab(emmeans(fm, ~ 1, mult.levs = list(T = c("A", "B"), U = c("a", "b")))))
cat(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string"))
