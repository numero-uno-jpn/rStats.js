# 1.35.0 rma.mv experiment 2: what the structures CAR, SPEXP, SPGAU, SPLIN, SPRAT, SPSPH and GEN give: the parts of the
# fit (g.levels, g.nlevels, the components), the objective at fixed components, the fits, predict, the distances
# (euclidean, maximum, manhattan, gcd, a matrix via dist), and probes of R (experiments/feat135-rmamv-log.md)
suppressPackageStartupMessages({ library(metafor); library(jsonlite) })
out <- list()
try1 <- function(e) { w <- character(0); r <- tryCatch(withCallingHandlers(e, warning = function(x) { w <<- c(w, conditionMessage(x)); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err))); list(value = r, warnings = w) }
tight <- list(rel.tol = 1e-12, iter.max = 1000, eval.max = 2000)
info <- function(f) list(beta = unname(as.vector(f$beta)), se = unname(f$se), sigma2 = f$sigma2, tau2 = f$tau2, rho = f$rho,
  gamma2 = f$gamma2, phi = f$phi, QE = f$QE, QM = f$QM, k = f$k, p = f$p, ddf = unname(f$ddf),
  fitstats = unname(as.matrix(fitstats(f))), fitstatsR = unname(as.matrix(fitstats(f, REML = TRUE))),
  s.nlevels = f$s.nlevels, g.nlevels = f$g.nlevels, g.levels = f$g.levels, g.names = f$g.names, h.nlevels = f$h.nlevels,
  h.levels = f$h.levels, struct = f$struct, M = unname(as.matrix(f$M))[1:min(6, f$k), 1:min(6, f$k)],
  print = capture.output(print(f)))
# CAR on Ishak et al.'s data in long format, the times in months
ik <- dat.ishak2007
il <- reshape(ik, direction = "long", idvar = "study", v.names = c("yi", "vi"), varying = list(c(2, 4, 6, 8), c(3, 5, 7, 9)))
il <- il[order(il$study, il$time), ]
il <- il[!is.na(il$yi), ]
rownames(il) <- NULL
il$months <- c(3, 6, 12, 24)[il$time]
out$ishak <- list(study = as.character(il$study), time = il$time, months = il$months, yi = il$yi, vi = il$vi)
out$carFixed <- try1(info(rma.mv(yi, vi, mods = ~ factor(time) - 1, random = ~ months | study, struct = "CAR", data = il, tau2 = 30, rho = 0.9)))
out$carFixedML <- try1(info(rma.mv(yi, vi, mods = ~ factor(time) - 1, random = ~ months | study, struct = "CAR", data = il, tau2 = 30, rho = 0.9, method = "ML")))
out$car <- try1(info(rma.mv(yi, vi, mods = ~ factor(time) - 1, random = ~ months | study, struct = "CAR", data = il, control = tight)))
out$carDefault <- try1(info(rma.mv(yi, vi, mods = ~ factor(time) - 1, random = ~ months | study, struct = "CAR", data = il)))
out$carTime <- try1(info(rma.mv(yi, vi, mods = ~ factor(time) - 1, random = ~ time | study, struct = "CAR", data = il, control = tight)))
out$arTime <- try1(info(rma.mv(yi, vi, mods = ~ factor(time) - 1, random = ~ time | study, struct = "AR", data = il, control = tight)))
out$carRhoNeg <- try1(info(rma.mv(yi, vi, mods = ~ factor(time) - 1, random = ~ months | study, struct = "CAR", data = il, tau2 = 30, rho = -0.5)))
out$carRho0 <- try1(info(rma.mv(yi, vi, mods = ~ factor(time) - 1, random = ~ months | study, struct = "CAR", data = il, tau2 = 30, rho = 0)))
out$carRho1 <- try1(info(rma.mv(yi, vi, mods = ~ factor(time) - 1, random = ~ months | study, struct = "CAR", data = il, tau2 = 30, rho = 1)))
ilc <- il; ilc$mc <- as.character(ilc$months)
out$carChar <- try1(info(rma.mv(yi, vi, mods = ~ factor(time) - 1, random = ~ mc | study, struct = "CAR", data = ilc, tau2 = 30, rho = 0.9)))
ilf <- il; ilf$mf <- ilf$months / 12
out$carFrac <- try1(info(rma.mv(yi, vi, mods = ~ factor(time) - 1, random = ~ mf | study, struct = "CAR", data = ilf, tau2 = 30, rho = 0.9)))
out$carPredict <- try1({ f <- rma.mv(yi, vi, random = ~ months | study, struct = "CAR", data = il, tau2 = 30, rho = 0.9); as.data.frame(predict(f)) })
# spatial: synthetic coordinates, 30 estimates in 3 regions
set.seed(1351)
sd1 <- data.frame(x = round(runif(30, 0, 10), 2), y = round(runif(30, 0, 10), 2), region = rep(c("a", "b", "c"), each = 10))
sd1$yi <- round(0.2 + 0.05 * sd1$x + rnorm(30, 0, 0.3), 3)
sd1$vi <- round(runif(30, 0.01, 0.05), 3)
sd1$const <- 1
sd1$lon <- round(runif(30, -10, 30), 3); sd1$lat <- round(runif(30, 35, 60), 3)
out$spData <- sd1
for (s in c("SPEXP", "SPGAU", "SPLIN", "SPRAT", "SPSPH")) {
  out[[paste0(s, "Fixed")]] <- try1(info(rma.mv(yi, vi, random = ~ x + y | const, struct = s, data = sd1, tau2 = 0.1, rho = 3)))
  out[[paste0(s, "FixedML")]] <- try1(info(rma.mv(yi, vi, random = ~ x + y | const, struct = s, data = sd1, tau2 = 0.1, rho = 3, method = "ML")))
  out[[paste0(s, "Region")]] <- try1(info(rma.mv(yi, vi, random = ~ x + y | region, struct = s, data = sd1, tau2 = 0.1, rho = 3)))
  out[[paste0(s, "Fit")]] <- try1(info(rma.mv(yi, vi, random = ~ x + y | const, struct = s, data = sd1, control = tight)))
  out[[paste0(s, "FitDefault")]] <- try1(info(rma.mv(yi, vi, random = ~ x + y | const, struct = s, data = sd1)))
}
for (dm in c("euclidean", "maximum", "manhattan")) out[[paste0("dist_", dm)]] <- try1(info(rma.mv(yi, vi, random = ~ x + y | const, struct = "SPEXP", data = sd1, tau2 = 0.1, rho = 3, dist = dm)))
out$dist_gcd <- try1(info(rma.mv(yi, vi, random = ~ lon + lat | const, struct = "SPEXP", data = sd1, tau2 = 0.1, rho = 1000, dist = "gcd")))
out$dist_gcdM <- try1(unname(as.matrix(rma.mv(yi, vi, random = ~ lon + lat | const, struct = "SPEXP", data = sd1, tau2 = 1, rho = 1000, dist = "gcd", sigma2 = NULL)$M)))
out$dist_gcd3 <- try1(info(rma.mv(yi, vi, random = ~ lon + lat + x | const, struct = "SPEXP", data = sd1, tau2 = 0.1, rho = 1000, dist = "gcd")))
out$dist_bad <- try1(info(rma.mv(yi, vi, random = ~ x + y | const, struct = "SPEXP", data = sd1, tau2 = 0.1, rho = 3, dist = "foo")))
out$sp1 <- try1(info(rma.mv(yi, vi, random = ~ x | const, struct = "SPEXP", data = sd1, tau2 = 0.1, rho = 3)))
# the same location twice
sd2 <- sd1; sd2$x[2] <- sd2$x[1]; sd2$y[2] <- sd2$y[1]
out$spDup <- try1(info(rma.mv(yi, vi, random = ~ x + y | const, struct = "SPEXP", data = sd2, tau2 = 0.1, rho = 3)))
out$spDupFit <- try1(info(rma.mv(yi, vi, random = ~ x + y | const, struct = "SPEXP", data = sd2, control = tight)))
# a distance matrix (maire2019)
md <- dat.maire2019$dat
dmat <- dat.maire2019$dmat
out$maire <- list(site_station = md$site_station, s1 = md$s1, vars1 = md$vars1, site = md$site, station = md$station, dnames = rownames(dmat), dmat = unname(dmat))
out$maireFixed <- try1(info(rma.mv(s1, vars1, random = ~ site_station | const, struct = "SPGAU", data = md, dist = list(dmat), tau2 = 0.5, rho = 20)))
out$maireFit <- try1(info(rma.mv(s1, vars1, random = ~ site_station | const, struct = "SPGAU", data = md, dist = list(dmat), control = c(tight, list(rho.init = 10)))))
out$maireFitDefault <- try1(info(rma.mv(s1, vars1, random = ~ site_station | const, struct = "SPGAU", data = md, dist = list(dmat))))
out$maire3 <- try1(info(rma.mv(s1, vars1, random = list(~ 1 | site/station, ~ site_station | const), struct = "SPGAU", data = md, dist = list(dmat), control = c(tight, list(rho.init = 10)))))
out$maireNoList <- try1(info(rma.mv(s1, vars1, random = ~ site_station | const, struct = "SPGAU", data = md, dist = dmat, tau2 = 0.5, rho = 20))$fitstatsR[1])
out$maireProfile <- try1({ f <- rma.mv(s1, vars1, random = ~ site_station | const, struct = "SPGAU", data = md, dist = list(dmat), control = c(tight, list(rho.init = 10))); p <- profile(f, rho = 1, xlim = c(1, 200), steps = 6, plot = FALSE); list(x = p$rho, ll = p$ll) })
out$mairePredict <- try1({ f <- rma.mv(s1, vars1, random = ~ site_station | const, struct = "SPGAU", data = md, dist = list(dmat), tau2 = 0.5, rho = 20); as.data.frame(predict(f)) })
# GEN (obrien2003)
ob <- dat.obrien2003
ob$bmicent <- ob$bmi - ave(ob$bmi, ob$study)
ob <- escalc(measure = "PR", xi = cases, ni = total, data = ob)
ob$yi <- ob$yi * 100
ob$vi <- ob$vi * 100^2
out$obrien <- list(study = ob$study, grp = ob$grp, bmicent = ob$bmicent, bmi = ob$bmi, yi = c(ob$yi), vi = c(ob$vi))
out$genFixed <- try1(info(rma.mv(yi, vi, mods = ~ bmicent, random = ~ bmicent | study, struct = "GEN", data = ob, tau2 = c(10, 0.2), rho = 0.3)))
out$genFixedML <- try1(info(rma.mv(yi, vi, mods = ~ bmicent, random = ~ bmicent | study, struct = "GEN", data = ob, tau2 = c(10, 0.2), rho = 0.3, method = "ML")))
out$gen <- try1(info(rma.mv(yi, vi, mods = ~ bmicent, random = ~ bmicent | study, struct = "GEN", data = ob, control = tight)))
out$genDefault <- try1(info(rma.mv(yi, vi, mods = ~ bmicent, random = ~ bmicent | study, struct = "GEN", data = ob)))
out$gen0 <- try1(info(rma.mv(yi, vi, mods = ~ bmicent, random = ~ 0 + bmicent | study, struct = "GEN", data = ob, control = tight)))
out$gen0Fixed <- try1(info(rma.mv(yi, vi, mods = ~ bmicent, random = ~ 0 + bmicent | study, struct = "GEN", data = ob, tau2 = 0.2)))
out$genM1 <- try1(info(rma.mv(yi, vi, mods = ~ bmicent, random = ~ bmicent - 1 | study, struct = "GEN", data = ob, tau2 = 0.2))$fitstatsR[1])
out$gen2Fixed <- try1(info(rma.mv(yi, vi, mods = ~ bmicent, random = ~ bmicent + bmi | study, struct = "GEN", data = ob, tau2 = c(10, 0.2, 0.01), rho = c(0.3, -0.2, 0.1))))
out$genFactor <- try1(info(rma.mv(yi, vi, mods = ~ bmicent, random = ~ factor(grp > 2) | study, struct = "GEN", data = ob, tau2 = c(10, 0.2), rho = 0.3)))
out$genPredict <- try1({ f <- rma.mv(yi, vi, mods = ~ bmicent, random = ~ bmicent | study, struct = "GEN", data = ob, tau2 = c(10, 0.2), rho = 0.3); as.data.frame(predict(f, newmods = c(-2, 0, 3))) })
out$genUN <- try1(info(rma.mv(yi, vi, mods = ~ bmicent, random = ~ bmicent | study, struct = "UN", data = ob, tau2 = c(10, 0.2), rho = 0.3))$fitstatsR[1])
# probes of R: min of cor0 over the used levels or all; nested inner levels repeated across outer ones; colnames only
set.seed(77)
C <- matrix(c(1, 0.5, 0.3, 0.5, 1, 0.4, 0.3, 0.4, 1), 3); C2 <- rbind(cbind(C, -0.6), c(-0.6, -0.6, -0.6, 1)); dimnames(C2) <- list(c("A", "B", "C", "D"), c("A", "B", "C", "D"))
pd <- data.frame(g = rep(c("A", "B", "C"), c(3, 4, 3)), yi = round(rnorm(10, 0.3, 0.3), 3), vi = round(runif(10, 0.01, 0.05), 3), cl = rep(c(1, 2), 5), sub = c(1, 2, 3, 1, 2, 3, 4, 1, 2, 3))
out$probe <- pd
out$probeC2 <- unname(C2)
for (sc in c("cor0", "cov0")) out[[paste0("probeMin_", sc)]] <- try1(info(rma.mv(yi, vi, random = ~ 1 | g, R = list(g = C2), Rscale = sc, data = pd, sigma2 = 0.05)))
pdna <- pd; pdna$yi[pdna$g == "C"] <- NA
for (sc in c("cor0", "cov0")) out[[paste0("probeNA_", sc)]] <- try1(info(rma.mv(yi, vi, random = ~ 1 | g, R = list(g = C2), Rscale = sc, data = pdna, sigma2 = 0.05)))
Cs <- diag(4) * 0.5 + 0.5; Cs[1, 3] <- Cs[3, 1] <- 0.9; dimnames(Cs) <- list(1:4, 1:4)
out$probeNested <- try1(info(rma.mv(yi, vi, random = ~ 1 | cl/sub, R = list(sub = Cs), data = pd, sigma2 = c(0.02, 0.05))))
C3 <- C2; rownames(C3) <- NULL
out$probeColOnly <- try1(info(rma.mv(yi, vi, random = ~ 1 | g, R = list(g = C3), data = pd, sigma2 = 0.05))$fitstatsR[1])
C4 <- C2; colnames(C4) <- c("B", "A", "C", "D")
out$probeNamesDiffer <- try1(info(rma.mv(yi, vi, random = ~ 1 | g, R = list(g = C4), data = pd, sigma2 = 0.05))$fitstatsR[1])
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "null"))
