# 1.35.0 rma.mv experiment 4: the edges of R, CAR, the spatial structures and GEN: scales (estimates x 1e+-150,
# variances x 1e+-300, coordinates and GEN's columns x 1e+-100), a common value + 1e8 (estimates, coordinates, times),
# missing values in the random terms' variables, ties (two estimates at one time or place), an R of ones (cor0), an
# identity R, and the time of larger fits (experiments/feat135-rmamv-log.md)
suppressPackageStartupMessages({ library(metafor); library(jsonlite) })
out <- list()
try1 <- function(e) { w <- character(0); r <- tryCatch(withCallingHandlers(e, warning = function(x) { w <<- c(w, conditionMessage(x)); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err))); list(value = r, warnings = w) }
info <- function(f) list(beta = unname(as.vector(f$beta)), se = unname(f$se), sigma2 = f$sigma2, tau2 = f$tau2, rho = f$rho,
  QE = f$QE, QM = f$QM, k = f$k, fitstats = unname(as.matrix(fitstats(f))), fitstatsR = unname(as.matrix(fitstats(f, REML = TRUE))),
  g.nlevels = f$g.nlevels, s.nlevels = f$s.nlevels)
# the data of experiments 1 (R), 2 (spatial, GEN) and 3 (CAR)
set.seed(135)
nsp <- 8
sp <- paste0("sp", 1:nsp)
Z <- matrix(round(rnorm(nsp * 3), 2), nsp)
C <- Z %*% t(Z) + diag(round(runif(nsp, 0.2, 0.6), 2))
dimnames(C) <- list(sp, sp)
cnt <- c(3, 2, 4, 1, 3, 2, 5, 4)
d <- data.frame(species = rep(sp, cnt), yi = round(rnorm(sum(cnt), 0.3, 0.4), 3), vi = round(runif(sum(cnt), 0.01, 0.08), 3), x = round(runif(sum(cnt), 0, 10), 1))
d$id <- seq_len(nrow(d))
set.seed(1351)
sd1 <- data.frame(x = round(runif(30, 0, 10), 2), y = round(runif(30, 0, 10), 2), region = rep(c("a", "b", "c"), each = 10))
sd1$yi <- round(0.2 + 0.05 * sd1$x + rnorm(30, 0, 0.3), 3)
sd1$vi <- round(runif(30, 0.01, 0.05), 3)
sd1$const <- 1
set.seed(1353)
nst <- 30
cd <- do.call(rbind, lapply(1:nst, function(s) { tt <- sort(sample(c(0, 1, 2.5, 4, 7), sample(2:5, 1))); data.frame(study = s, t = tt) }))
u <- unlist(lapply(split(cd$t, cd$study), function(tt) { S <- 0.1 * 0.6^abs(outer(tt, tt, "-")); as.vector(t(chol(S)) %*% rnorm(length(tt))) }))
cd$vi <- round(runif(nrow(cd), 0.01, 0.06), 3)
cd$yi <- round(0.3 + u + rnorm(nrow(cd), 0, sqrt(cd$vi)), 3)
ob <- dat.obrien2003
ob$bmicent <- ob$bmi - ave(ob$bmi, ob$study)
ob <- escalc(measure = "PR", xi = cases, ni = total, data = ob)
ob$yi <- ob$yi * 100
ob$vi <- ob$vi * 100^2
# scales
for (e in c(150, -150)) {
  s <- 10^e
  d2 <- d; d2$yi <- d$yi * s; d2$vi <- d$vi * s^2
  out[[paste0("Rscale", e)]] <- try1(info(rma.mv(yi, vi, random = list(~ 1 | species, ~ 1 | id), R = list(species = C), data = d2)))
  c2 <- cd; c2$yi <- cd$yi * s; c2$vi <- cd$vi * s^2
  out[[paste0("CARscale", e)]] <- try1(info(rma.mv(yi, vi, random = ~ t | study, struct = "CAR", data = c2)))
  s2 <- sd1; s2$yi <- sd1$yi * s; s2$vi <- sd1$vi * s^2
  out[[paste0("SPscale", e)]] <- try1(info(rma.mv(yi, vi, random = ~ x + y | const, struct = "SPEXP", data = s2)))
  o2 <- ob; o2$yi <- ob$yi * s; o2$vi <- ob$vi * s^2
  out[[paste0("GENscale", e)]] <- try1(info(rma.mv(yi, vi, mods = ~ bmicent, random = ~ bmicent | study, struct = "GEN", data = o2)))
}
for (e in c(100, -100)) {
  s <- 10^e
  s3 <- sd1; s3$x <- sd1$x * s; s3$y <- sd1$y * s
  out[[paste0("SPcoord", e)]] <- try1(info(rma.mv(yi, vi, random = ~ x + y | const, struct = "SPEXP", data = s3)))
  out[[paste0("SPcoordFixed", e)]] <- try1(info(rma.mv(yi, vi, random = ~ x + y | const, struct = "SPEXP", data = s3, tau2 = 0.1, rho = 3 * s)))
  o3 <- ob; o3$bmicent <- ob$bmicent * s
  out[[paste0("GENcol", e)]] <- try1(info(rma.mv(yi, vi, mods = ~ bmicent, random = ~ bmicent | study, struct = "GEN", data = o3)))
}
# common values + 1e8
s4 <- sd1; s4$yi <- sd1$yi + 1e8; s4$x <- sd1$x + 1e8; s4$y <- sd1$y + 1e8
out$SPshift <- try1(info(rma.mv(yi, vi, random = ~ x + y | const, struct = "SPEXP", data = s4)))
out$SPshiftFixed <- try1(info(rma.mv(yi, vi, random = ~ x + y | const, struct = "SPEXP", data = s4, tau2 = 0.1, rho = 3)))
c4 <- cd; c4$t <- cd$t + 1e8
out$CARshiftFixed <- try1(info(rma.mv(yi, vi, random = ~ t | study, struct = "CAR", data = c4, tau2 = 0.1, rho = 0.5)))
# missing values in the variables of the random terms
dna <- d; dna$species[3] <- NA
out$Rna <- try1(info(rma.mv(yi, vi, random = ~ 1 | species, R = list(species = C), data = dna, sigma2 = 0.05)))
sna <- sd1; sna$x[2] <- NA
out$SPna <- try1(info(rma.mv(yi, vi, random = ~ x + y | const, struct = "SPEXP", data = sna, tau2 = 0.1, rho = 3)))
cna <- cd; cna$t[2] <- NA
out$CARna <- try1(info(rma.mv(yi, vi, random = ~ t | study, struct = "CAR", data = cna, tau2 = 0.1, rho = 0.5)))
ona <- ob; ona$bmicent[2] <- NA
out$GENna <- try1(info(rma.mv(yi, vi, mods = ~ bmi, random = ~ bmicent | study, struct = "GEN", data = ona, tau2 = c(10, 0.2), rho = 0.3)))
# ties: two estimates at one time in a study, two at one place
cd2 <- cd; cd2$t[2] <- cd2$t[1]
out$CARtie <- try1(info(rma.mv(yi, vi, random = ~ t | study, struct = "CAR", data = cd2, tau2 = 0.1, rho = 0.5)))
out$CARtieFit <- try1(info(rma.mv(yi, vi, random = ~ t | study, struct = "CAR", data = cd2)))
# R of ones (cor0: 0/0), an identity R against ~ 1 | species
C1 <- matrix(1, nsp, nsp, dimnames = list(sp, sp))
out$Rones <- try1(info(rma.mv(yi, vi, random = ~ 1 | species, R = list(species = C1), data = d, sigma2 = 0.05)))
out$RonesCor0 <- try1(info(rma.mv(yi, vi, random = ~ 1 | species, R = list(species = C1), Rscale = "cor0", data = d, sigma2 = 0.05)))
CI <- diag(nsp); dimnames(CI) <- list(sp, sp)
out$Rident <- try1(info(rma.mv(yi, vi, random = ~ 1 | species, R = list(species = CI), data = d, sigma2 = 0.05)))
out$Rplain <- try1(info(rma.mv(yi, vi, random = ~ 1 | species, data = d, sigma2 = 0.05)))
# all estimates equal
deq <- d; deq$yi <- 0.3
out$Requal <- try1(info(rma.mv(yi, vi, random = ~ 1 | species, R = list(species = C), data = deq)))
# larger fits: 400 species with a known R (exp(-|i - j| / 50)), 300 points with SPEXP (the times)
set.seed(1354)
n4 <- 400
C4 <- exp(-abs(outer(1:n4, 1:n4, "-")) / 50); nm4 <- paste0("s", 1:n4); dimnames(C4) <- list(nm4, nm4)
d4 <- data.frame(species = nm4, yi = round(rnorm(n4), 3), vi = round(runif(n4, 0.05, 0.2), 3))
t0 <- proc.time()[["elapsed"]]
f4 <- try1(info(rma.mv(yi, vi, random = ~ 1 | species, R = list(species = C4), data = d4)))
out$big400 <- list(fit = f4, seconds = proc.time()[["elapsed"]] - t0, d = d4)
n5 <- 300
d5 <- data.frame(x = round(runif(n5, 0, 100), 2), y = round(runif(n5, 0, 100), 2), yi = round(rnorm(n5), 3), vi = round(runif(n5, 0.05, 0.2), 3), const = 1)
t0 <- proc.time()[["elapsed"]]
f5 <- try1(info(rma.mv(yi, vi, random = ~ x + y | const, struct = "SPEXP", data = d5)))
out$big300 <- list(fit = f5, seconds = proc.time()[["elapsed"]] - t0, d = d5)
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "null"))
