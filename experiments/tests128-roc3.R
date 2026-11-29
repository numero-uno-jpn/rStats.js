# 1.28.0 experiment 9: Obuchowski's variance and covariance (pROC's var/cov method "obuchowski", which experiment 8
# showed to depend only on the ROC curve and the sizes): binormal A and B fitted to the empirical curve, with and
# without the covariance term; the two-curve power from a parameter list with Obuchowski and McClish's (1997)
# variances and covariances; the partial-area forms (log 9)
suppressPackageStartupMessages({ library(pROC); library(jsonlite) })
out <- list()
set.seed(42)
ctrl <- round(rnorm(30, 0, 1), 2); cas <- round(rnorm(25, 1, 1.3), 2)
ctrl2 <- round(ctrl * 0.6 + rnorm(30, 0, 0.8), 2); cas2 <- round(cas * 0.6 + rnorm(25, 0.6, 0.8), 2)
resp <- c(rep(0, 30), rep(1, 25))
r1 <- roc(resp, c(ctrl, cas), quiet = TRUE); r2 <- roc(resp, c(ctrl2, cas2), quiet = TRUE)
out$varO1 <- var(r1, method = "obuchowski"); out$varO2 <- var(r2, method = "obuchowski"); out$covO <- cov(r1, r2, method = "obuchowski")
fitAB <- function(r) { sens <- r$sensitivities; sp <- r$specificities; ok <- sens > 0 & sens < 1 & sp > 0 & sp < 1
  f <- lm(qnorm(sens[ok]) ~ qnorm(1 - sp[ok])); c(A = unname(coef(f)[1]), B = unname(coef(f)[2])) }
fitAB2 <- function(r) { sens <- r$sensitivities; sp <- r$specificities; ok <- sens > 0 & sens < 1 & sp > 0 & sp < 1
  f <- lm(qnorm(1 - sp[ok]) ~ qnorm(sens[ok])); c(A = -unname(coef(f)[1]) / unname(coef(f)[2]), B = 1 / unname(coef(f)[2])) }
vO <- function(A, B, m, n, cov = TRUE) { R <- n / m; e <- exp(-A^2 / (2 * (1 + B^2))); f <- e / sqrt(2 * pi * (1 + B^2)); g <- -A * B * e / sqrt(2 * pi * (1 + B^2)^3)
  (f^2 * (1 + B^2 / R + A^2 / 2) + g^2 * B^2 * (1 + R) / (2 * R) + if (cov) 2 * f * g * A * B / 2 else 0) / m }
ab1 <- fitAB(r1); ab1b <- fitAB2(r1); out$ab1 <- ab1; out$ab1b <- ab1b
out$auc1 <- as.numeric(r1$auc)
out$cand <- c(fitCov = vO(ab1[1], ab1[2], 25, 30), fitNoCov = vO(ab1[1], ab1[2], 25, 30, FALSE), fit2Cov = vO(ab1b[1], ab1b[2], 25, 30), fit2NoCov = vO(ab1b[1], ab1b[2], 25, 30, FALSE),
  B1 = vO(sqrt(2) * qnorm(out$auc1), 1, 25, 30), B1nc = vO(sqrt(2) * qnorm(out$auc1), 1, 25, 30, FALSE))
# the binormal smoothing's coefficients, if smooth exposes them
sm <- smooth(r1, method = "binormal"); out$smNames <- names(sm)
out$smModel <- tryCatch(unname(coef(sm$model)), error = function(e) conditionMessage(e))
# power from a parameter list
pl <- list(A1 = 1.2, B1 = 1, A2 = 0.8, B2 = 1.1, rn = 0.3, ra = 0.4, delta = 0.1)
out$p2power <- power.roc.test(pl, ncontrols = 60, ncases = 50)$power
out$p2n <- power.roc.test(pl, power = 0.8)$ncases
pl0 <- pl; pl0$delta <- 0.2; out$p2power02 <- power.roc.test(pl0, ncontrols = 60, ncases = 50)$power
pl1 <- pl; pl1$A2 <- 1.2; pl1$B2 <- 1; out$p2powerSame <- power.roc.test(pl1, ncontrols = 60, ncases = 50)$power
twoV <- function(p, R) { th <- function(A, B) list(f = exp(-A^2 / (2 * (1 + B^2))) / sqrt(2 * pi * (1 + B^2)), g = -A * B * exp(-A^2 / (2 * (1 + B^2))) / sqrt(2 * pi * (1 + B^2)^3))
  t1 <- th(p$A1, p$B1); t2 <- th(p$A2, p$B2)
  vA <- function(A, B) 1 + B^2 / R + A^2 / 2; vB <- function(B) B^2 * (1 + R) / (2 * R); cAB <- function(A, B) A * B / 2
  V1 <- t1$f^2 * vA(p$A1, p$B1) + t1$g^2 * vB(p$B1) + 2 * t1$f * t1$g * cAB(p$A1, p$B1)
  V2 <- t2$f^2 * vA(p$A2, p$B2) + t2$g^2 * vB(p$B2) + 2 * t2$f * t2$g * cAB(p$A2, p$B2)
  cA1A2 <- p$ra + p$rn * p$B1 * p$B2 / R + p$ra^2 * p$A1 * p$A2 / 2
  cB1B2 <- p$B1 * p$B2 * (p$ra^2 + R * p$rn^2) / (2 * R)
  cA1B2 <- p$ra^2 * p$A1 * p$B2 / 2; cA2B1 <- p$ra^2 * p$A2 * p$B1 / 2
  C <- t1$f * t2$f * cA1A2 + t1$g * t2$g * cB1B2 + t1$f * t2$g * cA1B2 + t2$f * t1$g * cA2B1
  c(V1 = V1, V2 = V2, C = C, Vd = V1 + V2 - 2 * C) }
R <- 60 / 50; v <- twoV(pl, R); out$twoV <- v
z <- qnorm(0.975)
# candidates: V0 = VA = Vd; V0 = 2 V1 (2 (1 - r)?); power = pnorm((sqrt(N delta^2) - z sqrt(V0)) / sqrt(VA))
v1 <- twoV(pl, 1)
out$candPow <- c(same = pnorm((sqrt(50 * 0.1^2) - z * sqrt(v["Vd"])) / sqrt(v["Vd"])),
  h0th1 = { p0 <- pl; p0$A2 <- pl$A1; p0$B2 <- pl$B1; v0 <- twoV(p0, R); pnorm((sqrt(50 * 0.1^2) - z * sqrt(v0["Vd"])) / sqrt(v["Vd"])) })
out$candN <- c(same = (qnorm(0.975) * sqrt(v1["Vd"]) + qnorm(0.8) * sqrt(v1["Vd"]))^2 / 0.1^2,
  h0th1 = { p0 <- pl; p0$A2 <- pl$A1; p0$B2 <- pl$B1; v0 <- twoV(p0, 1); (qnorm(0.975) * sqrt(v0["Vd"]) + qnorm(0.8) * sqrt(v1["Vd"]))^2 / 0.1^2 })
# roc objects: power with delong var/cov
vd1 <- var(r1); vd2 <- var(r2); cd <- cov(r1, r2); out$vdc <- c(vd1, vd2, cd)
out$p2roc <- power.roc.test(r1, r2)$power; out$p2rocN <- power.roc.test(r1, r2, power = 0.9)$ncases
out$candRoc <- c(pnorm((sqrt(25 * (0.83 - out$auc1)^2) - z * sqrt(25 * (vd1 + vd2 - 2 * cd))) / sqrt(25 * (vd1 + vd2 - 2 * cd))),
  pnorm((abs(0.83 - out$auc1) - z * sqrt(vd1 + vd2 - 2 * cd)) / sqrt(vd1 + vd2 - 2 * cd)))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string", null = "null"))
