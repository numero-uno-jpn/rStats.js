# 1.48.0 B1 item 2: what set.seed(seed, kind) gives (public output only)
for (k in c("Wichmann-Hill", "Marsaglia-Multicarry", "Super-Duper", "Knuth-TAOCP", "Knuth-TAOCP-2002")) {
  set.seed(1, kind = k)
  s <- .Random.seed
  cat(k, "len", length(s), "\n")
  cat("seed head:", format(s[1:min(8, length(s))], scientific = FALSE), "\n")
  if (length(s) > 8) cat("tail:", format(tail(s, 3), scientific = FALSE), "\n")
  cat("runif:", sprintf("%.17g", runif(5)), "\n")
  cat("after seed head:", format(.Random.seed[1:min(5, length(.Random.seed))], scientific = FALSE), " tail", format(tail(.Random.seed, 2), scientific = FALSE), "\n")
  set.seed(2, kind = k); cat("seed2 runif:", sprintf("%.17g", runif(3)), "\n")
  set.seed(123456789, kind = k); cat("seed big runif:", sprintf("%.17g", runif(3)), "\n")
  set.seed(-5, kind = k); cat("seed neg runif:", sprintf("%.17g", runif(3)), "\n")
}
RNGkind("default", "default")
for (nk in c("Box-Muller", "Kinderman-Ramage", "Ahrens-Dieter", "Buggy Kinderman-Ramage")) {
  set.seed(1, normal.kind = nk)
  cat(nk, "code", .Random.seed[1], "\n")
  cat("rnorm:", sprintf("%.17g", rnorm(7)), "\n")
}
set.seed(1, kind = "Wichmann-Hill", normal.kind = "Box-Muller"); cat("WH+BM code", .Random.seed[1], sprintf("%.17g", rnorm(4)), "\n")
