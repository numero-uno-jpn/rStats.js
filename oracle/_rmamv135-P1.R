# 1.35.0 rma.mv experiment 3: profile, confint and predict of the CAR, spatial and GEN fits (the default ranges, the
# bounds of rho), sparse = TRUE against FALSE, two inner | outer terms with a spatial one, and the boundaries: fixed
# rho of a spatial structure at 0 and below, one location, one time, a constant GEN column, a dist matrix without some
# levels or not symmetric (experiments/feat135-rmamv-log.md)
suppressPackageStartupMessages({ library(metafor); library(jsonlite) })
out <- list()
try1 <- function(e) { w <- character(0); r <- tryCatch(withCallingHandlers(e, warning = function(x) { w <<- c(w, conditionMessage(x)); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err))); list(value = r, warnings = w) }
info <- function(f) list(beta = unname(as.vector(f$beta)), se = unname(f$se), sigma2 = f$sigma2, tau2 = f$tau2, rho = f$rho,
  gamma2 = f$gamma2, phi = f$phi, QE = f$QE, QM = f$QM, k = f$k, p = f$p,
  fitstats = unname(as.matrix(fitstats(f))), fitstatsR = unname(as.matrix(fitstats(f, REML = TRUE))),
  g.nlevels = f$g.nlevels, h.nlevels = f$h.nlevels, g.names = f$g.names, h.names = f$h.names)
prof <- function(f, ...) { p <- profile(f, ..., plot = FALSE); list(x = unname(p[[1]]), ll = p$ll) }
ci <- function(f, ...) unname(as.matrix(confint(f, ...)$random))
# CAR with an interior correlation: simulated times
set.seed(1353)
nst <- 30
cd <- do.call(rbind, lapply(1:nst, function(s) { tt <- sort(sample(c(0, 1, 2.5, 4, 7), sample(2:5, 1))); data.frame(study = s, t = tt) }))
u <- unlist(lapply(split(cd$t, cd$study), function(tt) { S <- 0.1 * 0.6^abs(outer(tt, tt, "-")); as.vector(t(chol(S)) %*% rnorm(length(tt))) }))
cd$vi <- round(runif(nrow(cd), 0.01, 0.06), 3)
cd$yi <- round(0.3 + u + rnorm(nrow(cd), 0, sqrt(cd$vi)), 3)
out$carData <- cd
fc <- rma.mv(yi, vi, random = ~ t | study, struct = "CAR", data = cd)
out$carFit <- info(fc)
out$carProfRho <- try1(prof(fc, rho = 1))
out$carProfTau <- try1(prof(fc, tau2 = 1))
out$carCI <- try1(ci(fc))
out$carCIrho <- try1(ci(fc, rho = 1))
out$carPredict <- try1(as.data.frame(predict(fc)))
out$carSparse <- try1(info(rma.mv(yi, vi, random = ~ t | study, struct = "CAR", data = cd, sparse = TRUE)))
# spatial: the SPEXP fit of experiment 2's data
set.seed(1351)
sd1 <- data.frame(x = round(runif(30, 0, 10), 2), y = round(runif(30, 0, 10), 2), region = rep(c("a", "b", "c"), each = 10))
sd1$yi <- round(0.2 + 0.05 * sd1$x + rnorm(30, 0, 0.3), 3)
sd1$vi <- round(runif(30, 0.01, 0.05), 3)
sd1$const <- 1
fs <- rma.mv(yi, vi, random = ~ x + y | const, struct = "SPEXP", data = sd1)
out$spFit <- info(fs)
out$spProfRho <- try1(prof(fs, rho = 1))
out$spProfTau <- try1(prof(fs, tau2 = 1))
out$spCI <- try1(ci(fs))
out$spCIrho <- try1(ci(fs, rho = 1))
out$spSparse <- try1(info(rma.mv(yi, vi, random = ~ x + y | const, struct = "SPEXP", data = sd1, sparse = TRUE)))
out$spRho0 <- try1(info(rma.mv(yi, vi, random = ~ x + y | const, struct = "SPEXP", data = sd1, tau2 = 0.1, rho = 0)))
out$spRhoNeg <- try1(info(rma.mv(yi, vi, random = ~ x + y | const, struct = "SPEXP", data = sd1, tau2 = 0.1, rho = -1)))
out$spLinRho0 <- try1(info(rma.mv(yi, vi, random = ~ x + y | const, struct = "SPLIN", data = sd1, tau2 = 0.1, rho = 0)))
# two inner | outer terms: a factor (CS) and a spatial one
out$two <- try1(info(rma.mv(yi, vi, random = list(~ region | const, ~ x + y | const), struct = c("CS", "SPGAU"), data = sd1, tau2 = 0.05, rho = 0.3, gamma2 = 0.1, phi = 2)))
out$twoSp <- try1(info(rma.mv(yi, vi, random = list(~ x + y | region, ~ x | const), struct = c("SPEXP", "SPRAT"), data = sd1, tau2 = 0.05, rho = 2, gamma2 = 0.1, phi = 4)))
out$twoSpStruct1 <- try1(info(rma.mv(yi, vi, random = list(~ x + y | region, ~ x | const), struct = "SPEXP", data = sd1, tau2 = 0.05, rho = 2, gamma2 = 0.1, phi = 4)))
# one location, one outer level with many, one time
sd3 <- sd1; sd3$x <- 1; sd3$y <- 2
out$spOneLoc <- try1(info(rma.mv(yi, vi, random = ~ x + y | const, struct = "SPEXP", data = sd3)))
out$spOneLocFixed <- try1(info(rma.mv(yi, vi, random = ~ x + y | const, struct = "SPEXP", data = sd3, tau2 = 0.1, rho = 3)))
cd1 <- cd; cd1$t <- 2
out$carOneTime <- try1(info(rma.mv(yi, vi, random = ~ t | study, struct = "CAR", data = cd1)))
out$carOneTimeFixed <- try1(info(rma.mv(yi, vi, random = ~ t | study, struct = "CAR", data = cd1, tau2 = 0.1, rho = 0.5)))
# GEN (obrien2003): profile, confint, sparse, a constant column
ob <- dat.obrien2003
ob$bmicent <- ob$bmi - ave(ob$bmi, ob$study)
ob <- escalc(measure = "PR", xi = cases, ni = total, data = ob)
ob$yi <- ob$yi * 100
ob$vi <- ob$vi * 100^2
fg <- rma.mv(yi, vi, mods = ~ bmicent, random = ~ bmicent | study, struct = "GEN", data = ob)
out$genFit <- info(fg)
out$genProfRho <- try1(prof(fg, rho = 1))
out$genProfTau2 <- try1(prof(fg, tau2 = 2))
out$genCI <- try1(ci(fg))
out$genSparse <- try1(info(rma.mv(yi, vi, mods = ~ bmicent, random = ~ bmicent | study, struct = "GEN", data = ob, sparse = TRUE)))
ob$one <- 1
out$genConst <- try1(info(rma.mv(yi, vi, mods = ~ bmicent, random = ~ one | study, struct = "GEN", data = ob, tau2 = c(10, 0.2), rho = 0.3)))
out$genRhoBad <- try1(info(rma.mv(yi, vi, mods = ~ bmicent, random = ~ bmicent | study, struct = "GEN", data = ob, tau2 = c(10, 0.2), rho = 1.5)))
# dist matrices: a level missing, not symmetric, with extra rows
md <- dat.maire2019$dat
dmat <- dat.maire2019$dmat
out$distMissing <- try1(info(rma.mv(s1, vars1, random = ~ site_station | const, struct = "SPGAU", data = md, dist = list(dmat[-1, -1]), tau2 = 0.5, rho = 20)))
dasym <- dmat; dasym[1, 2] <- dasym[1, 2] + 50
out$distAsym <- try1(info(rma.mv(s1, vars1, random = ~ site_station | const, struct = "SPGAU", data = md, dist = list(dasym), tau2 = 0.5, rho = 20)))
out$distAsymT <- try1(info(rma.mv(s1, vars1, random = ~ site_station | const, struct = "SPGAU", data = md, dist = list(t(dasym)), tau2 = 0.5, rho = 20)))
out$distNoNames <- try1(info(rma.mv(s1, vars1, random = ~ site_station | const, struct = "SPGAU", data = md, dist = list(unname(dmat)), tau2 = 0.5, rho = 20)))
# R: sparse, profile/confint/predict were in experiment 1; sparse here
set.seed(135)
nsp <- 8
sp <- paste0("sp", 1:nsp)
Z <- matrix(round(rnorm(nsp * 3), 2), nsp)
C <- Z %*% t(Z) + diag(round(runif(nsp, 0.2, 0.6), 2))
dimnames(C) <- list(sp, sp)
cnt <- c(3, 2, 4, 1, 3, 2, 5, 4)
d <- data.frame(species = rep(sp, cnt), yi = round(rnorm(sum(cnt), 0.3, 0.4), 3), vi = round(runif(sum(cnt), 0.01, 0.08), 3), x = round(runif(sum(cnt), 0, 10), 1))
d$id <- seq_len(nrow(d))
out$Rsparse <- try1(info(rma.mv(yi, vi, random = list(~ 1 | species, ~ 1 | id), R = list(species = C), data = d, sparse = TRUE)))
out$Rnosparse <- try1(info(rma.mv(yi, vi, random = list(~ 1 | species, ~ 1 | id), R = list(species = C), data = d)))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "null"))
