# emmeans124-report.R: the reproduction for the report to emmeans' developer (1.24.0, log 10): an equivalence test with
# adjust = "mvt" on PlantGrowth, two contrasts of opposite signs and positive correlation; R's p values against the
# correlation of the estimates and the sign-aligned correlation (pmvt), with the unadjusted and Bonferroni p values.
library(emmeans)
library(mvtnorm)

mod <- lm(weight ~ group, data = PlantGrowth)
emm <- emmeans(mod, ~ group)

# Two contrasts with opposite signs (+0.494 and -0.371) and positive correlation (+0.5)
con <- contrast(emm, list(
  trt2_vs_ctrl = c(-1, 0, 1),
  trt1_vs_ctrl = c(-1, 1, 0)
))
print(cov2cor(vcov(con)))

res_mvt <- test(con, delta = 0.8, side = 0, adjust = "mvt")
print(res_mvt)

R_raw <- cov2cor(vcov(con))
t_obs <- res_mvt$t.ratio
pfun <- function(t, R) 1 - pmvt(lower = rep(t, 2), upper = rep(Inf, 2), df = 27, corr = R)[1]

set.seed(123)
p_raw <- sapply(t_obs, pfun, R = R_raw)
print(p_raw)

s <- sign(res_mvt$estimate)
R_signed <- diag(s) %*% R_raw %*% diag(s)
print(R_signed)
set.seed(123)
p_signed <- sapply(t_obs, pfun, R = R_signed)
print(p_signed)

# unadjusted and Bonferroni for reference
print(test(con, delta = 0.8, side = 0, adjust = "none"))
print(test(con, delta = 0.8, side = 0, adjust = "bonferroni"))
cat("\n"); print(R.version.string); print(packageVersion("emmeans")); print(packageVersion("mvtnorm"))
