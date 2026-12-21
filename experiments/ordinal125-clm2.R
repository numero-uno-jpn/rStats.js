# 1.25.0 experiment 2: clm details: anova types on an unbalanced design, predict with the response, standard errors
# and intervals, two categories, empty categories, zero weights, start, numeric nominal effects, the exact profile
# limits (log 2)
suppressPackageStartupMessages({ library(ordinal); library(jsonlite) })
out <- list(); W <- list()
try1 <- function(e) tryCatch(withCallingHandlers(e, warning = function(w) { W[[length(W) + 1]] <<- conditionMessage(w); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err)))
tight <- clm.control(gradTol = 1e-13, relTol = 1e-13, maxIter = 1000L)
brief <- function(f) list(names = names(coef(f)), coef = unname(coef(f)), logLik = as.numeric(logLik(f)),
  conv = f$convergence$code, msg = f$convergence$messages, tJac = unname(f$tJac), Theta = f$Theta, ylev = f$y.levels,
  se = unname(sqrt(diag(vcov(f)))), nobs = f$nobs, n = f$n, edf = f$edf, vcov = unname(vcov(f)))
set.seed(1)
wu <- wine[-c(3, 7, 20, 33, 34, 50), ]
wu$x <- round(rnorm(nrow(wu)), 2)
mu <- clm(rating ~ temp * contact + x, scale = ~ temp, data = wu, control = tight)
out$mu <- brief(mu)
for (ty in c("I", "II", "III")) { a <- anova(mu, type = ty); out[[paste0("anova", ty)]] <- list(rows = rownames(a), v = unname(as.matrix(a))) }
mus <- clm(rating ~ temp * contact + x, data = wu, control = tight, contrasts = list(temp = "contr.sum", contact = "contr.sum"))
for (ty in c("II", "III")) { a <- anova(mus, type = ty); out[[paste0("anovaSum", ty)]] <- list(rows = rownames(a), v = unname(as.matrix(a))) }
mu2 <- clm(rating ~ x * temp + contact, data = wu, control = tight)
for (ty in c("I", "II", "III")) { a <- anova(mu2, type = ty); out[[paste0("anovaB", ty)]] <- list(rows = rownames(a), v = unname(as.matrix(a))) }
mu2 <- clm(rating ~ temp + contact, nominal = ~ x, data = wu, control = tight)
out$anovaNom <- try1({ a <- anova(mu2, type = "III"); list(rows = rownames(a), v = unname(as.matrix(a))) })
m1 <- clm(rating ~ temp + contact, data = wine, control = tight)
out$predProbResp <- try1(lapply(predict(m1, newdata = wine[1:5, ], type = "prob"), unname))
out$predProbRespSe <- try1(lapply(predict(m1, newdata = wine[1:5, ], type = "prob", se.fit = TRUE, interval = TRUE), unname))
out$predLpRespSe <- try1(lapply(predict(m1, newdata = wine[1:5, ], type = "linear.predictor", se.fit = TRUE), unname))
nd <- data.frame(temp = c("cold", "warm"), contact = c("no", "yes"))
out$predLpSe <- try1(lapply(predict(m1, newdata = nd, type = "linear.predictor", se.fit = TRUE, interval = TRUE), unname))
out$predCumSe <- try1(lapply(predict(m1, newdata = nd, type = "cum.prob", se.fit = TRUE, interval = TRUE), unname))
mns <- clm(rating ~ temp, nominal = ~ contact, scale = ~ temp, data = wine, control = tight)
out$mns <- brief(mns)
out$predNS <- try1(lapply(predict(mns, newdata = nd, type = "prob", se.fit = TRUE, interval = TRUE), unname))
out$predNSlp <- try1(lapply(predict(mns, newdata = nd, type = "linear.predictor"), unname))
wb <- wine; wb$b <- factor(ifelse(as.integer(wine$rating) >= 3, "hi", "lo"), levels = c("lo", "hi"), ordered = TRUE)
for (th in c("flexible", "symmetric", "symmetric2", "equidistant")) out[[paste0("bin_", th)]] <- try1(brief(clm(b ~ temp + contact, data = wb, threshold = th, control = tight)))
out$binGlm <- coef(glm(b == "hi" ~ temp + contact, family = binomial, data = wb))
w3 <- wine; w3$r3 <- factor(pmin(as.integer(wine$rating), 3), ordered = TRUE)
for (th in c("symmetric", "symmetric2", "equidistant")) out[[paste0("three_", th)]] <- try1(brief(clm(r3 ~ temp + contact, data = w3, threshold = th, control = tight)))
we <- wine; we$re <- factor(as.character(wine$rating), levels = c("0", "1", "2", "3", "4", "5", "6"), ordered = TRUE)
out$empty <- try1(brief(clm(re ~ temp + contact, data = we, control = tight)))
we2 <- wine; we2$re <- factor(ifelse(wine$rating == "3", "2", as.character(wine$rating)), levels = as.character(1:5), ordered = TRUE)
out$emptyMid <- try1(brief(clm(re ~ temp + contact, data = we2, control = tight)))
ww <- rep(1, 72); ww[wine$rating == "5"] <- 0
out$zeroWeightLevel <- try1(brief(clm(rating ~ temp + contact, data = wine, weights = ww, control = tight)))
ww2 <- rep(1, 72); ww2[c(1, 2, 3)] <- 0
out$zeroWeights <- try1(brief(clm(rating ~ temp + contact, data = wine, weights = ww2, control = tight)))
out$noPred <- try1(brief(clm(rating ~ 1, data = wine, control = tight)))
out$noIntercept <- try1(brief(clm(rating ~ temp - 1, data = wine, control = tight)))
out$start <- try1(brief(clm(rating ~ temp + contact, data = wine, start = c(-1, 1, 3, 5, 2, 1), control = tight)))
out$startBad <- try1(brief(clm(rating ~ temp + contact, data = wine, start = c(-1, 1, 3, 5, 2), control = tight)))
out$unordered <- try1(brief(clm(factor(as.character(rating)) ~ temp, data = wine, control = tight)))
out$numericResp <- try1(brief(clm(as.integer(rating) ~ temp, data = wine, control = tight)))
set.seed(2); wz <- wine; wz$z <- round(rnorm(72), 2)
mz <- clm(rating ~ temp, nominal = ~ z, data = wz, control = tight)
out$nomZ <- brief(mz)
out$nomZtest <- try1({ a <- nominal_test(clm(rating ~ temp + z, data = wz, control = tight)); list(rows = rownames(a), v = lapply(a, unname)) })
ms <- clm(rating ~ temp + contact, scale = ~ contact, nominal = ~ temp, data = wine, control = tight)
out$ms <- brief(ms)
out$nomTestExisting <- try1({ a <- nominal_test(clm(rating ~ temp + contact, scale = ~ contact, data = wine, control = tight)); list(rows = rownames(a), v = lapply(a, unname)) })
out$scaTestExisting <- try1({ a <- scale_test(clm(rating ~ temp + contact, scale = ~ contact, data = wine, control = tight)); list(rows = rownames(a), v = lapply(a, unname)) })
out$nomTestNom <- try1({ a <- nominal_test(clm(rating ~ temp, nominal = ~ contact, data = wine, control = tight)); list(rows = rownames(a), v = lapply(a, unname)) })
a <- anova(m1, update(m1, link = "probit"), update(m1, threshold = "equidistant"))
out$anovaMany <- list(rows = rownames(a), v = lapply(a, unname))
# the exact profile limits of tempwarm and contactyes in m1: refit with the coefficient fixed through an offset
xm <- model.matrix(~ temp + contact, wine)
lr <- as.numeric(logLik(m1))
prof <- function(j, b) {
  d <- wine; d$off <- b * xm[, j + 1]
  f <- if (j == 1) clm(rating ~ contact + offset(off), data = d, control = tight) else clm(rating ~ temp + offset(off), data = d, control = tight)
  sign(b - coef(m1)[4 + j]) * sqrt(2 * (lr - as.numeric(logLik(f))))
}
ex <- sapply(1:2, function(j) c(uniroot(function(b) prof(j, b) + qnorm(0.975), coef(m1)[4 + j] + c(-3, 0), tol = 1e-13)$root,
                                  uniroot(function(b) prof(j, b) - qnorm(0.975), coef(m1)[4 + j] + c(0, 3), tol = 1e-13)$root))
out$profileExact <- unname(t(ex))
out$profileR <- unname(confint(m1))
out$profileR99 <- unname(confint(m1, level = 0.99))
out$profileParm <- try1(unname(confint(m1, parm = "contactyes")))
out$confintNom <- try1({ ci <- confint(mns); list(rows = rownames(ci), v = unname(ci)) })
out$warnings <- W
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "string"))
