# UNRESOLVED-smooth-1: the periodic super smoother on few points. With a fixed span the smoother is linear in y: its
# matrix from unit vectors (column j = supsmu of e_j), n = 2 .. 7, span 0.5 and 0.3, and a constant y. Public calls only.
for (n in 2:7) for (sp in c(0.5, 0.3)) {
  x <- (seq_len(n) - 0.5) / n + c(0.01, -0.02, 0.03, -0.01, 0.02, -0.03, 0.01)[seq_len(n)]
  S <- sapply(seq_len(n), function(j) { e <- rep(0, n); e[j] <- 1; supsmu(x, e, span = sp, periodic = TRUE)$y })
  cat(sprintf("n=%d span=%g x %s\n", n, sp, paste(sprintf("%.17g", x), collapse = " ")))
  for (i in seq_len(n)) cat("  row", i, sprintf("%.17g", S[i, ]), "\n")
  cat("  const", sprintf("%.17g", supsmu(x, rep(1e8, n), span = sp, periodic = TRUE)$y), "\n")
}
# the fuzz cases 554 and 632
cat("c554", sprintf("%.17g", supsmu(c(0.268, 0.521), c(1e8, 1e8), span = 0, bass = 0.5, periodic = TRUE)$y), "\n")
cat("c554b", sprintf("%.17g", supsmu(c(0.268, 0.521), c(1, 1), span = 0, periodic = TRUE)$y), "\n")
cat("c554c", sprintf("%.17g", supsmu(c(0.268, 0.521), c(1, 2), periodic = TRUE)$y), "\n")
cat("c632", sprintf("%.17g", supsmu(c(0.003, 0.116, 0.393, 0.971), c(-0.142, 0.711, -0.625, 171.46758), span = 0.5, periodic = TRUE)$y), "\n")
