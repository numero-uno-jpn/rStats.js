# 1.35.0 mixed (experiments/feat135-mixed-log.md): simulate.merMod's newparams, newdata and allow.new.levels from
# public outputs only. Each simulation is reconstructed from set.seed, rnorm/rbinom/rpois and public quantities
# (predict with newdata/newparams, ranef, getME(, "theta")); TRUE means an exact reconstruction (or max |diff|).
suppressPackageStartupMessages(library(lme4))
sl <- as.data.frame(sleepstudy); sl$Subject <- as.character(sl$Subject)
fm <- lmer(Reaction ~ Days + (Days | Subject), sl)
subj <- sort(unique(sl$Subject))
lam <- function(theta) matrix(c(theta[1], theta[2], 0, theta[3]), 2)  # lower-triangular factor of one subject
re_draw <- function(theta, sigma, levels) {  # one simulation's new effects: per level, 2 normals
  b <- matrix(0, length(levels), 2, dimnames=list(levels, NULL))
  for (k in seq_along(levels)) b[k, ] <- sigma * as.vector(lam(theta) %*% rnorm(2))
  b }
zb <- function(d, b) { r <- match(d$Subject, rownames(b)); out <- numeric(nrow(d))
  ok <- !is.na(r); out[ok] <- b[r[ok], 1] + b[r[ok], 2] * d$Days[ok]; out }
idx <- function() .Random.seed[2]
# 1. newparams, default re.form = NA
np <- list(theta=c(0.5, 0.1, 0.2), beta=c(250, 10), sigma=20)
s1 <- simulate(fm, nsim=2, seed=1, newparams=np); i1 <- idx()
set.seed(1); bs <- lapply(1:2, function(j) re_draw(np$theta, np$sigma, subj))
fx <- predict(fm, newparams=np, re.form=NA)
r1 <- sapply(1:2, function(j) rnorm(180, fx + zb(sl, bs[[j]]), np$sigma))
cat("1. newparams, re.form NA:", max(abs(as.matrix(s1) - r1)), " RNG index", i1, idx(), "\n")
# 2. newparams with re.form = NULL: the fit's conditional modes, or modes at the new parameters?
s2 <- simulate(fm, nsim=1, seed=2, newparams=np, re.form=NULL); i2 <- idx()
re <- as.matrix(ranef(fm)$Subject)
set.seed(2); a <- rnorm(180, fx + zb(sl, re), np$sigma)
cat("2. newparams, re.form NULL, fitted modes:", max(abs(s2[[1]] - a)), "\n")
p2 <- predict(fm, newparams=np, re.form=NULL)
set.seed(2); a2 <- rnorm(180, p2, np$sigma)
cat("2. newparams, re.form NULL, predict(newparams, re.form=NULL):", max(abs(s2[[1]] - a2)), " pred-fixed+modes diff", max(abs(p2 - fx - zb(sl, re))), "\n")
# 3. newdata with a new subject, allow.new.levels = TRUE, re.form = NA
nd <- rbind(sl[sl$Subject %in% c("308", "335") & sl$Days <= 3, ], data.frame(Reaction=NA, Days=0:2, Subject="999"))
s3 <- tryCatch(simulate(fm, nsim=2, seed=3, newdata=nd, allow.new.levels=TRUE), error=function(e) conditionMessage(e)); i3 <- idx()
fx3 <- predict(fm, newdata=nd, re.form=NA)
set.seed(3); b3 <- lapply(1:2, function(j) re_draw(getME(fm, "theta"), sigma(fm), subj))
r3 <- sapply(1:2, function(j) rnorm(nrow(nd), fx3 + zb(nd, b3[[j]]), sigma(fm)))
cat("3. newdata NA, effects of the fit's 18 levels:", if (is.character(s3)) s3 else max(abs(as.matrix(s3) - r3)), " RNG", i3, idx(), "\n")
lv3 <- sort(unique(nd$Subject))
set.seed(3); b3b <- lapply(1:2, function(j) re_draw(getME(fm, "theta"), sigma(fm), lv3))
r3b <- sapply(1:2, function(j) rnorm(nrow(nd), fx3 + zb(nd, b3b[[j]]), sigma(fm)))
cat("3. newdata NA, effects of newdata's levels:", if (is.character(s3)) s3 else max(abs(as.matrix(s3) - r3b)), " RNG", idx(), "\n")
if (!is.character(s3)) print(cbind(nd[, c("Subject", "Days")], s3))
# 4. the same with re.form = NULL: fitted modes, new level 0
s4 <- simulate(fm, nsim=1, seed=4, newdata=nd, allow.new.levels=TRUE, re.form=NULL); i4 <- idx()
set.seed(4); a4 <- rnorm(nrow(nd), fx3 + zb(nd, re), sigma(fm))
cat("4. newdata NULL:", max(abs(s4[[1]] - a4)), " RNG", i4, idx(), "\n")
# 5. a new level without allow.new.levels
cat("5.", tryCatch({ simulate(fm, nsim=1, seed=5, newdata=nd); "no error" }, error=function(e) conditionMessage(e)), "\n")
cat("5. NULL:", tryCatch({ simulate(fm, nsim=1, seed=5, newdata=nd, re.form=NULL); "no error" }, error=function(e) conditionMessage(e)), "\n")
# 6. newdata without new levels, re.form = NA: are effects drawn for every fitted level or only newdata's?
nd6 <- sl[sl$Subject %in% c("308", "335") & sl$Days <= 3, ]
s6 <- simulate(fm, nsim=2, seed=6, newdata=nd6); i6 <- idx()
fx6 <- predict(fm, newdata=nd6, re.form=NA)
for (lv in list(subj, sort(unique(nd6$Subject)))) {
  set.seed(6); b6 <- lapply(1:2, function(j) re_draw(getME(fm, "theta"), sigma(fm), lv))
  r6 <- sapply(1:2, function(j) rnorm(nrow(nd6), fx6 + zb(nd6, b6[[j]]), sigma(fm)))
  cat("6. newdata (old levels) with", length(lv), "levels drawn:", max(abs(as.matrix(s6) - r6)), " RNG", i6, idx(), "\n")
}
# 7. GLMM: cbpp, newdata with sizes from newdata, newparams
cb <- as.data.frame(cbpp); cb$herd <- as.character(cb$herd); cb$failures <- cb$size - cb$incidence
gm <- glmer(cbind(incidence, failures) ~ period + (1 | herd), data=cb, family=binomial)
nd7 <- cb[cb$herd %in% c("1", "5", "9"), ]; nd7$size <- nd7$size + 3; nd7$failures <- nd7$size - nd7$incidence
s7 <- simulate(gm, nsim=1, seed=7, newdata=nd7, re.form=NULL)
re7 <- ranef(gm)$herd; e7 <- predict(gm, newdata=nd7, re.form=NA) + re7[nd7$herd, 1]
set.seed(7); a7 <- rbinom(nrow(nd7), nd7$size, plogis(e7))
cat("7. cbpp newdata NULL, sizes from newdata:", identical(as.numeric(s7[[1]][, 1]), as.numeric(a7)), " class", class(s7[[1]]), "\n")
print(s7[[1]][1:3, ])
s7b <- simulate(gm, nsim=1, seed=8, newparams=list(theta=0.3, beta=c(-1, -0.5, -0.5, -1)))
e7b <- predict(gm, newparams=list(theta=0.3, beta=c(-1, -0.5, -0.5, -1)), re.form=NA)
set.seed(8); u7 <- 0.3 * rnorm(15); a7b <- rbinom(56, cb$size, plogis(e7b + u7[match(cb$herd, sort(unique(cb$herd)))]))
cat("7. cbpp newparams NA:", identical(as.numeric(s7b[[1]][, 1]), as.numeric(a7b)), "\n")
# 8. newparams missing parts: only beta; only theta; sigma for a GLMM without scale
for (np8 in list(list(beta=c(250, 10)), list(theta=c(1, 0, 1)), list(theta=c(1, 0, 1), beta=c(250, 10)), list(sigma=5), list(theta=1:2)))
  cat("8.", paste(names(np8), collapse="+"), ":", tryCatch({ x <- simulate(fm, nsim=1, seed=9, newparams=np8); sprintf("ok %.6f", x[[1]][1]) }, error=function(e) conditionMessage(e)), "\n")
cat("8. glmer sigma:", tryCatch({ x <- simulate(gm, nsim=1, seed=9, newparams=list(theta=0.3, beta=c(-1, -0.5, -0.5, -1), sigma=2)); "ok" }, error=function(e) conditionMessage(e)), "\n")
