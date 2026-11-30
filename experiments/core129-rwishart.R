# 1.29.0 experiment 5: how rWishart uses the random stream (designed probes, log section 5). With Sigma the identity
# (p = 2, 3), the Bartlett factor A has sqrt(chi-squared(df - k + 1)) on its diagonal and standard normals on one side;
# W = A'A or AA' (with Sigma's Cholesky factor around it otherwise). The candidate orders of the draws are rebuilt
# from rchisq and rnorm after the same seed, and compared with rWishart's draws. Public functions only.
suppressPackageStartupMessages(library(jsonlite))
out <- list()
probe <- function(p, df, seed = 42) {
  set.seed(seed)
  W <- rWishart(1, df, diag(p))[, , 1]
  cands <- list()
  # order A: per column j = 1..p: the diagonal chi-squared(df - j + 1), then the normals above it (rows 1..j-1)
  set.seed(seed)
  U <- matrix(0, p, p)
  for (j in 1:p) { U[j, j] <- sqrt(rchisq(1, df - j + 1)); if (j > 1) for (i in 1:(j - 1)) U[i, j] <- rnorm(1) }
  cands$colDiagFirst_UtU <- crossprod(U)
  # order B: per column: the normals above first, then the diagonal
  set.seed(seed)
  U <- matrix(0, p, p)
  for (j in 1:p) { if (j > 1) for (i in 1:(j - 1)) U[i, j] <- rnorm(1); U[j, j] <- sqrt(rchisq(1, df - j + 1)) }
  cands$colNormalsFirst_UtU <- crossprod(U)
  # order C: all the diagonal first, then the normals by column
  set.seed(seed)
  dg <- sqrt(vapply(1:p, function(j) rchisq(1, df - j + 1), 0))
  U <- diag(dg, p)
  if (p > 1) for (j in 2:p) for (i in 1:(j - 1)) U[i, j] <- rnorm(1)
  cands$diagFirst_UtU <- crossprod(U)
  # the same three with the lower triangle (AA')
  for (nm in names(cands)) NULL
  set.seed(seed)
  L <- matrix(0, p, p)
  for (j in 1:p) { L[j, j] <- sqrt(rchisq(1, df - j + 1)); if (j < p) for (i in (j + 1):p) L[i, j] <- rnorm(1) }
  cands$colDiagFirst_LLt <- tcrossprod(L)
  list(W = as.vector(W), diffs = lapply(cands, function(m) max(abs(as.vector(m) - as.vector(W)))))
}
out$p2_df4 <- probe(2, 4)
out$p3_df5 <- probe(3, 5)
out$p3_df5_5 <- probe(3, 5.5)
out$p4_df7 <- probe(4, 7, seed = 7)
# with a general Sigma: W = R' (U'U) R for Sigma = R'R (chol's upper factor) under the order found
Sg <- matrix(c(2, 0.5, 0.2, 0.5, 1, 0.3, 0.2, 0.3, 1.5), 3)
set.seed(42)
W <- rWishart(1, 5.5, Sg)[, , 1]
set.seed(42)
U <- matrix(0, 3, 3)
for (j in 1:3) { U[j, j] <- sqrt(rchisq(1, 5.5 - j + 1)); if (j > 1) for (i in 1:(j - 1)) U[i, j] <- rnorm(1) }
R <- chol(Sg)
out$sigma_RtUtUR <- max(abs(t(R) %*% crossprod(U) %*% R - W))
out$sigma_UR_crossprod <- max(abs(crossprod(U %*% R) - W))
# two draws: the second uses the stream right after the first
set.seed(42)
W2 <- rWishart(2, 4, diag(2))
set.seed(42)
seq2 <- lapply(1:2, function(k) { U <- matrix(0, 2, 2); for (j in 1:2) { U[j, j] <- sqrt(rchisq(1, 4 - j + 1)); if (j > 1) U[1, j] <- rnorm(1) }; crossprod(U) })
out$two_draws <- max(abs(c(as.vector(seq2[[1]]), as.vector(seq2[[2]])) - as.vector(W2)))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
