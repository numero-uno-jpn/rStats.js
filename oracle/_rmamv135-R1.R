# 1.35.0 rma.mv experiment 1: known correlation matrices R (Rscale none, cor, cor0, cov0), the matching of the levels by
# the row/column names (order, extra levels, missing ones, no names), with other terms, nested terms, fixed sigma2, ML,
# moderators, the objective at fixed components, and the errors (experiments/feat135-rmamv-log.md)
suppressPackageStartupMessages({ library(metafor); library(jsonlite) })
out <- list()
try1 <- function(e) { w <- character(0); r <- tryCatch(withCallingHandlers(e, warning = function(x) { w <<- c(w, conditionMessage(x)); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err))); list(value = r, warnings = w) }
tight <- list(rel.tol = 1e-12, iter.max = 1000, eval.max = 2000)
info <- function(f) list(beta = unname(as.vector(f$beta)), se = unname(f$se), sigma2 = f$sigma2, tau2 = f$tau2,
  QE = f$QE, QM = f$QM, k = f$k, p = f$p, fitstats = unname(as.matrix(fitstats(f))), fitstatsR = unname(as.matrix(fitstats(f, REML = TRUE))),
  s.nlevels = f$s.nlevels, s.names = f$s.names, M = unname(as.matrix(f$M)), names = rownames(f$beta))
set.seed(135)
nsp <- 8
sp <- paste0("sp", 1:nsp)
Z <- matrix(round(rnorm(nsp * 3), 2), nsp)
C <- Z %*% t(Z) + diag(round(runif(nsp, 0.2, 0.6), 2))
dimnames(C) <- list(sp, sp)
cnt <- c(3, 2, 4, 1, 3, 2, 5, 4)
d <- data.frame(species = rep(sp, cnt), yi = round(rnorm(sum(cnt), 0.3, 0.4), 3), vi = round(runif(sum(cnt), 0.01, 0.08), 3), x = round(runif(sum(cnt), 0, 10), 1))
d$id <- seq_len(nrow(d))
d$species2 <- d$species
out$data <- d
out$C <- unname(C)
out$Cnames <- sp
fitR <- function(...) tryCatch(rma.mv(..., control = tight), error = function(e) rma.mv(...))
for (sc in c("cor", "none", "cor0", "cov0")) {
  out[[paste0("R_", sc)]] <- try1(info(fitR(d$yi, d$vi, random = ~ 1 | species, R = list(species = C), Rscale = sc, data = d)))
  out[[paste0("R_", sc, "_fixed")]] <- try1(info(rma.mv(yi, vi, random = ~ 1 | species, R = list(species = C), Rscale = sc, data = d, sigma2 = 0.05)))
  out[[paste0("R_", sc, "_fixedML")]] <- try1(info(rma.mv(yi, vi, random = ~ 1 | species, R = list(species = C), Rscale = sc, data = d, sigma2 = 0.05, method = "ML")))
}
# the equivalent spellings of Rscale
for (sc in list(0, 1, 2, 3, TRUE, FALSE)) out[[paste0("Rsc_", as.character(sc))]] <- try1(info(rma.mv(yi, vi, random = ~ 1 | species, R = list(species = C), Rscale = sc, data = d, sigma2 = 0.05))$fitstatsR[1])
out$Rsc_bad <- try1(rma.mv(yi, vi, random = ~ 1 | species, R = list(species = C), Rscale = "foo", data = d))
out$Rsc_bad4 <- try1(rma.mv(yi, vi, random = ~ 1 | species, R = list(species = C), Rscale = 4, data = d))
# order of the names, extra levels, missing levels, no names
perm <- c(5, 2, 8, 1, 7, 3, 6, 4)
Cp <- C[perm, perm]
out$R_perm <- try1(info(rma.mv(yi, vi, random = ~ 1 | species, R = list(species = Cp), data = d, sigma2 = 0.05)))
Ce <- rbind(cbind(C, 0.1), 0.1); Ce[nsp + 1, nsp + 1] <- 2; dimnames(Ce) <- list(c(sp, "spX"), c(sp, "spX"))
out$R_extra <- try1(info(fitR(d$yi, d$vi, random = ~ 1 | species, R = list(species = Ce), data = d)))
out$R_extraFixed <- try1(info(rma.mv(yi, vi, random = ~ 1 | species, R = list(species = Ce), data = d, sigma2 = 0.05)))
out$R_extraFixedCor0 <- try1(info(rma.mv(yi, vi, random = ~ 1 | species, R = list(species = Ce), Rscale = "cor0", data = d, sigma2 = 0.05)))
Cm <- C[-3, -3]
out$R_missing <- try1(rma.mv(yi, vi, random = ~ 1 | species, R = list(species = Cm), data = d))
out$R_nonames <- try1(rma.mv(yi, vi, random = ~ 1 | species, R = list(species = unname(C)), data = d))
Crow <- C; colnames(Crow) <- NULL
out$R_rownamesOnly <- try1(info(rma.mv(yi, vi, random = ~ 1 | species, R = list(species = Crow), data = d, sigma2 = 0.05))$fitstatsR[1])
Cdiff <- C; colnames(Cdiff) <- rev(sp)
out$R_namesDiffer <- try1(info(rma.mv(yi, vi, random = ~ 1 | species, R = list(species = Cdiff), data = d, sigma2 = 0.05))$fitstatsR[1])
out$R_wrongName <- try1(info(rma.mv(yi, vi, random = ~ 1 | species, R = list(foo = C), data = d, sigma2 = 0.05))$fitstatsR[1])
out$R_noname <- try1(info(rma.mv(yi, vi, random = ~ 1 | species, R = list(C), data = d, sigma2 = 0.05))$fitstatsR[1])
out$R_matrix <- try1(info(rma.mv(yi, vi, random = ~ 1 | species, R = C, data = d, sigma2 = 0.05))$fitstatsR[1])
Cns <- C; Cns[1, 2] <- Cns[1, 2] + 0.5
out$R_nonsym <- try1(info(rma.mv(yi, vi, random = ~ 1 | species, R = list(species = Cns), Rscale = "none", data = d, sigma2 = 0.05))$fitstatsR[1])
# not positive definite (a singular R)
Cs <- C; Cs[, 2] <- Cs[, 1]; Cs[2, ] <- Cs[1, ]
out$R_singular <- try1(info(fitR(d$yi, d$vi, random = ~ 1 | species, R = list(species = Cs), Rscale = "none", data = d)))
Cneg <- C; Cneg[1, 2] <- Cneg[2, 1] <- -3 * sqrt(C[1, 1] * C[2, 2])
out$R_notpsd <- try1(info(fitR(d$yi, d$vi, random = ~ 1 | species, R = list(species = Cneg), Rscale = "none", data = d)))
out$R_notpsdFixed <- try1(info(rma.mv(yi, vi, random = ~ 1 | species, R = list(species = Cneg), Rscale = "none", data = d, sigma2 = 0.01)))
# with other terms: the phylogenetic model (species with and without R, and the estimate level)
out$R_two <- try1(info(fitR(d$yi, d$vi, random = list(~ 1 | species, ~ 1 | species2, ~ 1 | id), R = list(species2 = C), data = d)))
out$R_twoFixed <- try1(info(rma.mv(yi, vi, random = list(~ 1 | species, ~ 1 | species2, ~ 1 | id), R = list(species2 = C), data = d, sigma2 = c(0.02, 0.05, 0.01))))
out$R_twoML <- try1(info(fitR(d$yi, d$vi, random = list(~ 1 | species, ~ 1 | species2, ~ 1 | id), R = list(species2 = C), data = d, method = "ML")))
out$R_mods <- try1(info(fitR(d$yi, d$vi, mods = ~ x, random = list(~ 1 | species2, ~ 1 | id), R = list(species2 = C), data = d)))
out$R_modsFixed <- try1(info(rma.mv(yi, vi, mods = ~ x, random = list(~ 1 | species2, ~ 1 | id), R = list(species2 = C), data = d, sigma2 = c(0.05, 0.01))))
out$R_both <- try1(info(rma.mv(yi, vi, random = list(~ 1 | species, ~ 1 | species2), R = list(species = C, species2 = Cp), Rscale = "cor0", data = d, sigma2 = c(0.02, 0.05))))
# nested: R for the outer factor, and for the inner one
out$R_nestedOuter <- try1(info(rma.mv(yi, vi, random = ~ 1 | species/id, R = list(species = C), data = d, sigma2 = c(0.05, 0.01))))
idC <- diag(nrow(d)); dimnames(idC) <- list(d$id, d$id)
out$R_nestedInner <- try1(info(rma.mv(yi, vi, random = ~ 1 | species/id, R = list(id = idC), data = d, sigma2 = c(0.05, 0.01))))
# a single-level factor with R
d1 <- d[d$species == "sp3", ]
C1 <- C[3, 3, drop = FALSE]
out$R_single <- try1(info(rma.mv(yi, vi, random = ~ 1 | species, R = list(species = C1), data = d1)))
# numeric levels matched by name
dn <- d; dn$sp <- as.integer(sub("sp", "", d$species))
Cn <- C; dimnames(Cn) <- list(1:nsp, 1:nsp)
out$R_numericLevels <- try1(info(rma.mv(yi, vi, random = ~ 1 | sp, R = list(sp = Cn), data = dn, sigma2 = 0.05))$fitstatsR[1])
# a row with NA (dropped) and R
dna <- d; dna$yi[4] <- NA
out$R_na <- try1(info(rma.mv(yi, vi, random = ~ 1 | species, R = list(species = C), data = dna, sigma2 = 0.05)))
# profile, confint, predict of an R fit
f <- fitR(d$yi, d$vi, random = list(~ 1 | species2, ~ 1 | id), R = list(species2 = C), data = d)
out$R_fitTwo <- info(f)
out$R_confint <- try1({ ci <- confint(f, sigma2 = 1, control = list(tol = 1e-10)); unname(as.matrix(ci$random)) })
out$R_profile <- try1(profile(f, sigma2 = 1, steps = 5, plot = FALSE)$ll)
out$R_profileX <- try1(profile(f, sigma2 = 1, steps = 5, plot = FALSE)$sigma2)
out$R_predict <- try1(as.data.frame(predict(f)))
out$R_robust <- try1({ r <- robust(f, cluster = d$species); list(se = r$se, beta = c(r$beta)) })
out$R_ranef <- try1(lapply(ranef(f), function(z) unname(as.matrix(z))))
out$R_weights <- try1(unname(weights(f)))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "null"))
