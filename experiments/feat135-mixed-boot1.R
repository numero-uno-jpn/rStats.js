# 1.35.0 mixed (experiments/feat135-mixed-log.md): bootMer and confint(method = "boot") from public outputs only.
# 1. Is bootMer = simulate(fit, nsim, seed) followed by refit(fit, y) of each column (values and RNG state)?
# 2. confint(method = "boot"): the default statistic (names, order), seed through ..., the three boot.type.
# 3. The percentile interval: Davison & Hinkley (1997) eq. (5.8), interpolation on the normal quantile scale.
suppressPackageStartupMessages(library(lme4))
p17 <- function(x) paste(sprintf("%.17g", x), collapse=" ")
fm <- lmer(Yield ~ 1 | Batch, Dyestuff, REML = FALSE)
summ <- function(.) c(beta=unname(fixef(.)), sigma=sigma(.), sig01=unname(sqrt(unlist(VarCorr(.)))))
set.seed(101); b <- bootMer(fm, summ, nsim = 10); s1 <- .Random.seed
set.seed(101); ys <- simulate(fm, nsim = 10); s2 <- .Random.seed
cat("1. same RNG state after bootMer and simulate:", identical(s1, s2), "\n")
t2 <- t(vapply(ys, function(y) summ(refit(fm, y)), numeric(3)))
cat("1. max |bootMer t - refit(simulate)|:", max(abs(b$t - t2)), "\n")
cat("1. t0:", p17(b$t0), "\n"); print(b$t)
cat("1. bootFail:", attr(b, "bootFail"), "\n")
# 2. confint
set.seed(101); c1 <- confint(fm, method = "boot", nsim = 10)
c2 <- confint(fm, method = "boot", nsim = 10, seed = 101)
cat("2. set.seed vs seed=:", identical(c1, c2), "\n"); print(c1)
for (ty in c("perc", "basic", "norm")) {
  r <- withCallingHandlers(confint(fm, method = "boot", nsim = 50, seed = 7, boot.type = ty),
    warning = function(w) { cat("  warning:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") })
  cat("2.", ty, "\n"); print(r)
  cat("   rows:", p17(r[, 1]), "|", p17(r[, 2]), "\n")
}
# 3. the same 50 replicates through bootMer with the statistic in confint's order (.sig01, .sigma, (Intercept))
s3 <- function(.) c(unname(sqrt(unlist(VarCorr(.)))), sigma(.), unname(fixef(.)))
b50 <- bootMer(fm, s3, nsim = 50, seed = 7)
dh <- function(t, a) { R <- length(t); s <- sort(t); k <- floor((R + 1) * a)
  if (k == (R + 1) * a) return(s[k])
  s[k] + (qnorm(a) - qnorm(k / (R + 1))) / (qnorm((k + 1) / (R + 1)) - qnorm(k / (R + 1))) * (s[k + 1] - s[k]) }
for (j in 1:3) {
  t <- b50$t[, j]; t0 <- b50$t0[j]
  cat(sprintf("3. param %d perc %s | basic %s | norm %s\n", j, p17(c(dh(t, 0.025), dh(t, 0.975))),
              p17(c(2 * t0 - dh(t, 0.975), 2 * t0 - dh(t, 0.025))),
              p17(c(t0 - (mean(t) - t0) - qnorm(0.975) * sd(t), t0 - (mean(t) - t0) + qnorm(0.975) * sd(t)))))
}
# 4. glmer (cbpp)
gm <- glmer(cbind(incidence, size - incidence) ~ period + (1 | herd), cbpp, binomial)
set.seed(3); g1 <- confint(gm, method = "boot", nsim = 5); print(g1)
gs <- function(.) c(unname(sqrt(unlist(VarCorr(.)))), unname(fixef(.)))
set.seed(3); gb <- bootMer(gm, gs, nsim = 5); sg1 <- .Random.seed
set.seed(3); gy <- simulate(gm, nsim = 5); sg2 <- .Random.seed
cat("4. glmer same RNG:", identical(sg1, sg2), "\n")
gt <- t(vapply(gy, function(y) gs(refit(gm, y)), numeric(5)))
cat("4. glmer max |t - refit|:", max(abs(gb$t - gt)), "\n"); print(gb$t)
cat("time Dyestuff nsim 50:", system.time(confint(fm, method = "boot", nsim = 50, seed = 7))[3], "\n")
