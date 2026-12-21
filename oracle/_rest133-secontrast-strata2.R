# se.contrast in a multistratum fit (designed probe 2, 2026-12-01, session 52): a 2^3 in 4 replicates of 2 blocks of 4,
# B:C confounded with the blocks in replicates 1 to 3 and A:B:C in replicate 4, so that B:C's efficiency is 3/4 in the
# block stratum and 1/4 within: which stratum's sigma does R use, and how is a contrast outside the treatments treated?
library(jsonlite)
g <- expand.grid(A = 0:1, B = 0:1, C = 0:1)
rows <- list()
for (r in 1:4) {
  conf <- if (r <= 3) (g$B + g$C) %% 2 else (g$A + g$B + g$C) %% 2
  for (b in 0:1) { s <- g[conf == b, ]; rows[[length(rows) + 1]] <- data.frame(s, Block = paste0("r", r, "b", b)) }
}
d <- do.call(rbind, rows)
d$A <- factor(d$A); d$B <- factor(d$B); d$C <- factor(d$C); d$Block <- factor(d$Block)
set.seed(5)
d$y <- 50 + 3 * (d$A == "1") + 2 * (d$B == "1") - 2 * (d$C == "1") + rep(rnorm(8, sd = 4), each = 4) + rnorm(32, sd = 2)
fy <- aov(y ~ A + B * C + Error(Block), data = d)
ms <- sapply(summary(fy), function(s) { t <- s[[1]]; t[["Mean Sq"]][nrow(t)] })
sig <- sqrt(ms)
Pb <- tcrossprod(model.matrix(~ Block - 1, d)) / 4 - matrix(1 / 32, 32, 32)
Pw <- diag(32) - tcrossprod(model.matrix(~ Block - 1, d)) / 4
pm <- function(f) c(-1, 1)[f]
w <- list(A = pm(d$A) / 32, BC = pm(d$B) * pm(d$C) / 32, B = pm(d$B) / 32)
out <- list(sig = sig, y = d$y, A = as.character(d$A), B = as.character(d$B), C = as.character(d$C), Block = as.character(d$Block))
for (nm in names(w)) {
  v <- w[[nm]]
  out$se[[nm]] <- list(R = as.vector(se.contrast(fy, as.matrix(v))), effB = sum((Pb %*% v)^2) / sum(v^2), effW = sum((Pw %*% v)^2) / sum(v^2),
    candB = sig[["Error: Block"]] * sum(v^2) / sqrt(sum((Pb %*% v)^2)), candW = sig[["Error: Within"]] * sum(v^2) / sqrt(sum((Pw %*% v)^2)))
}
cat(toJSON(out, auto_unbox = TRUE, digits = I(15)), "\n")
