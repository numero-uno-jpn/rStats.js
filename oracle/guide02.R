# issue: 573
# oracle-platform: amd64
# The R results of the analysis guide's second chapter, "Models and estimated marginal means"
# (docs/guide/02-models-and-means.md and docs/ja/guide/02-models-and-means.md, 1.23.0), for test/fixtures/guide02.json:
# the data (ToothGrowth, mtcars, warpbreaks from R's datasets and sleepstudy from lme4) and every number the chapter
# shows, which test/guide02.test.ts compares with rStats.js.
library(jsonlite)
library(emmeans)
library(lme4)
out <- list(R = R.version.string, arch = R.version$arch, emmeans = as.character(packageVersion("emmeans")))
df_ <- function(s) as.data.frame(s)
tg <- ToothGrowth
tg$supp <- as.character(tg$supp)
out$toothgrowth <- tg
mt <- mtcars[, c("mpg", "cyl", "wt")]
rownames(mt) <- NULL
out$mtcars <- mt
wb <- warpbreaks
wb$wool <- as.character(wb$wool)
wb$tension <- as.character(wb$tension)
out$warpbreaks <- wb
ss <- sleepstudy
ss$Subject <- as.character(ss$Subject)
out$sleepstudy <- ss
r <- list()

# 1. two factors with an interaction
f1 <- lm(len ~ supp * factor(dose), data = tg)
r$jt <- df_(joint_tests(f1))
e1 <- emmeans(f1, ~ dose | supp)
r$emm_dose_supp <- df_(summary(e1))
r$pairs_dose_supp <- df_(summary(pairs(e1)))
r$emm_supp <- df_(summary(emmeans(f1, ~ supp)))
r$interaction <- df_(summary(contrast(emmeans(f1, ~ supp * dose), interaction = c("pairwise", "consec"))))

# 2. adjusted means with a covariate
f2 <- lm(mpg ~ factor(cyl) + wt, data = mt)
e2 <- emmeans(f2, ~ cyl)
r$emm_cyl <- df_(summary(e2))
r$mean_wt <- mean(mt$wt)
r$pairs_cyl <- df_(summary(pairs(e2)))
r$pairs_cyl_bonf <- df_(summary(pairs(e2), adjust = "bonferroni"))
r$cyl_trt <- df_(summary(contrast(e2, "trt.vs.ctrl"), adjust = "sidak"))
r$raw_means <- tapply(mt$mpg, mt$cyl, mean)

# 3. counts: Poisson regression
f3 <- glm(breaks ~ wool * tension, family = poisson, data = wb)
e3 <- emmeans(f3, ~ tension | wool)
r$rate <- df_(summary(e3, type = "response"))
r$ratio <- df_(summary(pairs(e3), type = "response"))
r$diff_regrid <- df_(summary(pairs(regrid(e3))))

# 4. a mixed model: reaction times over days of sleep deprivation
f4 <- lmer(Reaction ~ Days + (Days | Subject), data = ss)
r$days_kr <- df_(summary(emmeans(f4, ~ Days, at = list(Days = c(0, 4, 9)))))
r$days_sat <- df_(summary(emmeans(f4, ~ Days, at = list(Days = c(0, 4, 9)), lmer.df = "satterthwaite")))
r$trend <- df_(summary(emtrends(f4, ~ 1, var = "Days")))
r$theta <- getME(f4, "theta")

out$results <- r
writeLines(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string"), "/out/guide02.json")
