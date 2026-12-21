# 1.33.0 experiment 1c: second round of candidates after experiment 1b.
#  (a) unbalanced "means" = cell means of grand mean + the projections of the term and of its margins (not the sum
#      of the margin tables of effects);
#  (b) weighted se.contrast: variants of sigma and w;
#  (c) efficiency rule for se.contrast in a stratum: se = sigma_s |w|^2 / |P_s w| (Yates: 3.8996 for B:C), tested on a
#      2^2 design in 3 replicates of blocks of size 2, each effect confounded in one replicate (efficiencies 2/3).
suppressPackageStartupMessages(library(jsonlite))
out <- list(version = R.version.string)
options(contrasts = c("contr.helmert", "contr.poly"))
npk2 <- npk[-c(3, 10, 17), ]
fitU <- aov(yield ~ block + N * P * K, npk2)
pj <- proj(fitU)
gm <- mean(npk2$yield)
cellmeans <- function(cols, vars) as.vector(tapply(gm + rowSums(pj[, cols, drop = FALSE]), npk2[vars], mean))
mm <- model.tables(fitU, "means")
out$NP_cand <- cellmeans(c("N", "P", "N:P"), c("N", "P"))
out$NP_R <- as.vector(mm$tables[["N:P"]])
out$N_cand <- cellmeans("N", "N")
out$N_R <- as.vector(mm$tables[["N"]])
out$block_cand <- cellmeans("block", "block")
out$block_R <- as.vector(mm$tables[["block"]])
out$NK_cand <- cellmeans(c("N", "K", "N:K"), c("N", "K"))
out$NK_R <- as.vector(mm$tables[["N:K"]])
# weighted contrast
score <- c(12, 8,10, 6, 8, 4,10,12, 8, 6,10,14, 9, 7, 9, 5,11,12, 7,13, 9, 9, 5,11, 8, 7, 3, 8,12,10,13,14,19, 9,16,14)
A <- gl(2, 18, labels = c("a1", "a2"))
B <- rep(gl(3, 6, labels = c("b1", "b2", "b3")), 2)
wts <- rep(c(1, 2, 3), 12)
fkw <- aov(score ~ A * B, weights = wts)
cont <- c(1, -1)[A] * c(1, -1, 0)[B]
H <- qr.Q(fkw$qr)[, seq_len(fkw$rank)]
sw <- sqrt(sum(wts * fkw$residuals^2) / fkw$df.residual)
su <- sqrt(sum(fkw$residuals^2) / fkw$df.residual)
vv <- list(w = cont, sw = sqrt(wts) * cont, isw = cont / sqrt(wts), wts = wts * cont, iwts = cont / wts)
res <- list()
for (nm in names(vv)) for (sg in 1:2) res[[paste(nm, c("sw", "su")[sg])]] <- c(sw, su)[sg] * sqrt(sum((t(H) %*% vv[[nm]])^2))
out$weighted_variants <- res
out$weighted_R <- as.vector(se.contrast(fkw, as.matrix(cont)))
# the unweighted fit of the same data for reference
out$unweighted_R <- as.vector(se.contrast(aov(score ~ A * B), as.matrix(cont)))
# the weighted fit: residual standard error and the dof
out$weighted_sigma <- c(sw, su, summary(fkw)$sigma)
# (c) 2^2 in 3 replicates, blocks of 2: rep 1 confounds AB, rep 2 confounds A, rep 3 confounds B
a <- c(0, 1, 0, 1); b <- c(0, 0, 1, 1)
mk <- function(blk) data.frame(a = a, b = b, blk = blk)
d <- rbind(
  transform(mk(c(1, 2, 2, 1)), rep = 1),
  transform(mk(c(1, 1, 2, 2)), rep = 2, blk = c(1, 1, 2, 2) + 2),
  transform(mk(c(1, 2, 1, 2)), rep = 3, blk = c(1, 2, 1, 2) + 4))
d$A <- factor(d$a); d$B <- factor(d$b); d$Blk <- factor(d$blk)
set.seed(7)
d$y <- c(10, 14, 12, 19, 11, 15, 13, 18, 9, 16, 12, 20) + c(0.5, -0.3, 0.2, 0.1, -0.4, 0.6, -0.2, 0.3, 0.2, -0.1, 0.4, -0.5)
fe <- aov(y ~ A * B + Error(Blk), data = d)
out$e3_summary <- lapply(summary(fe), function(s) { t <- s[[1]]; list(rows = rownames(t), df = t[["Df"]], ms = t[["Mean Sq"]]) })
xa <- c(-1, 1)[d$A]; xb <- c(-1, 1)[d$B]; xab <- xa * xb
cm <- cbind(A = xa / 12, B = xb / 12, AB = xab / 12)
out$e3_R <- as.vector(se.contrast(fe, cm))
out$e3_names <- colnames(cm)
Qb <- diag(12) - tcrossprod(model.matrix(~ Blk - 1, d)) / 2
sigW <- sqrt(summary(fe)[["Error: Within"]][[1]][["Mean Sq"]][3])
out$e3_sigma_within <- sigW
cand <- function(w) { P <- Qb %*% w; sigW * sum(w^2) / sqrt(sum(P^2)) }
out$e3_cand <- c(cand(cm[, 1]), cand(cm[, 2]), cand(cm[, 3]))
out$e3_eff <- c(sum((Qb %*% xa)^2) / sum(xa^2), sum((Qb %*% xb)^2) / sum(xb^2), sum((Qb %*% xab)^2) / sum(xab^2))
# a model.tables of the strata fit (this design is balanced in replications of cells)
r <- tryCatch(model.tables(fe, se = TRUE), error = function(e) conditionMessage(e))
out$e3_model_tables <- if (is.character(r)) r else capture.output(print(r))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
