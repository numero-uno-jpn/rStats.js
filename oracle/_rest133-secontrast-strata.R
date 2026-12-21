# se.contrast in a multistratum fit: which stratum's sigma when the contrast's efficiency is split (designed probes,
# 2026-12-01, session 52): the Yates 2^3 in 8 blocks of 4 with B:C partly confounded (log 1.6)
library(jsonlite)
Block <- gl(8, 4)
A2 <- factor(c(0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1))
B2 <- factor(c(0,0,1,1,0,0,1,1,0,1,0,1,1,0,1,0,0,0,1,1,0,0,1,1,0,0,1,1,0,0,1,1))
C2 <- factor(c(0,1,1,0,1,0,0,1,0,0,1,1,0,0,1,1,0,1,0,1,1,0,1,0,0,0,1,1,1,1,0,0))
Yield <- c(101, 373, 398, 291, 312, 106, 265, 450, 106, 306, 324, 449, 272, 89, 407, 338, 87, 324, 279, 471, 323, 128, 423, 334, 131, 103, 445, 437, 324, 361, 302, 272)
d <- data.frame(Block, A = A2, B = B2, C = C2, Yield)
fy <- aov(Yield ~ A + B * C + Error(Block), data = d)
ms <- sapply(summary(fy), function(s) { t <- s[[1]]; t[["Mean Sq"]][nrow(t)] })
sig <- sqrt(ms)
Pb <- tcrossprod(model.matrix(~ Block - 1)) / 4 - matrix(1 / 32, 32, 32)
Pw <- diag(32) - tcrossprod(model.matrix(~ Block - 1)) / 4
bc <- c(-1, 1)[B2] * c(-1, 1)[C2] / 32
blk <- c(-1, 1)[1 + (as.integer(Block) > 4)] / 32
out <- list(sig = sig)
for (k in c(0, 0.5, 1, 2, 4)) {
  w <- bc + k * blk
  eb <- sum((Pb %*% w)^2) / sum(w^2); ew <- sum((Pw %*% w)^2) / sum(w^2)
  out[[paste0("k", k)]] <- list(R = as.vector(se.contrast(fy, as.matrix(w))), effB = eb, effW = ew,
    candB = sig[["Error: Block"]] * sum(w^2) / sqrt(sum((Pb %*% w)^2)), candW = sig[["Error: Within"]] * sum(w^2) / sqrt(sum((Pw %*% w)^2)))
}
cat(toJSON(out, auto_unbox = TRUE, digits = I(15)), "\n")
