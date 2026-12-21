# 1.28.0 experiment 10: the binormal fit behind the Obuchowski variance (the data of smooth()'s documented `model`),
# the correlations of the Obuchowski covariance, and the two-curve power with the variance without the A-B term (log 10)
suppressPackageStartupMessages({ library(pROC); library(jsonlite) })
out <- list()
set.seed(42)
ctrl <- round(rnorm(30, 0, 1), 2); cas <- round(rnorm(25, 1, 1.3), 2)
ctrl2 <- round(ctrl * 0.6 + rnorm(30, 0, 0.8), 2); cas2 <- round(cas * 0.6 + rnorm(25, 0.6, 0.8), 2)
resp <- c(rep(0, 30), rep(1, 25))
r1 <- roc(resp, c(ctrl, cas), quiet = TRUE); r2 <- roc(resp, c(ctrl2, cas2), quiet = TRUE)
sm <- smooth(r1, method = "binormal")
mf <- sm$model$model; out$mfNames <- names(mf); out$mf <- lapply(mf, as.vector)
out$sens <- r1$sensitivities; out$spec <- r1$specificities
out$coef1 <- unname(coef(sm$model)); out$coef2 <- unname(coef(smooth(r2, method = "binormal")$model))
out$covO <- cov(r1, r2, method = "obuchowski"); out$varO1 <- var(r1, method = "obuchowski"); out$varO2 <- var(r2, method = "obuchowski")
out$cors <- c(rnP = cor(ctrl, ctrl2), raP = cor(cas, cas2), rnS = cor(ctrl, ctrl2, method = "spearman"), raS = cor(cas, cas2, method = "spearman"))
# covariance with other data where only one correlation changes: permute the cases of curve 2
r2p <- roc(resp, c(ctrl2, rev(cas2)), quiet = TRUE); out$covOperm <- cov(r1, r2p, method = "obuchowski"); out$corPerm <- c(cor(cas, rev(cas2)), cor(cas, rev(cas2), method = "spearman"))
r2q <- roc(resp, c(rev(ctrl2), cas2), quiet = TRUE); out$covOperm2 <- cov(r1, r2q, method = "obuchowski"); out$corPerm2 <- c(cor(ctrl, rev(ctrl2)), cor(ctrl, rev(ctrl2), method = "spearman"))
# a monotone transformation of curve 2's predictor: Pearson would change, ranks would not
r2t <- roc(resp, exp(c(ctrl2, cas2)), quiet = TRUE); out$covOexp <- cov(r1, r2t, method = "obuchowski")
pl <- list(A1 = 1.2, B1 = 1, A2 = 0.8, B2 = 1.1, rn = 0.3, ra = 0.4, delta = 0.1)
out$p2 <- c(power.roc.test(pl, ncontrols = 60, ncases = 50)$power, power.roc.test(pl, power = 0.8)$ncases, power.roc.test(pl, ncontrols = 60, ncases = 50, sig.level = NULL, power = 0.8)$sig.level)
pl2 <- pl; pl2$rn <- 0; pl2$ra <- 0; out$p2r0 <- power.roc.test(pl2, ncontrols = 60, ncases = 50)$power
pl3 <- pl; pl3$B1 <- 1; pl3$B2 <- 1; pl3$A2 <- 1.2; pl3$rn <- 0; pl3$ra <- 0; out$p2simple <- power.roc.test(pl3, ncontrols = 50, ncases = 50)$power
pl4 <- pl3; pl4$delta <- 0.2; out$p2simple2 <- power.roc.test(pl4, ncontrols = 50, ncases = 50)$power
pl5 <- pl3; out$p2simpleN <- power.roc.test(pl5, power = 0.8)$ncases
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string", null = "null"))
