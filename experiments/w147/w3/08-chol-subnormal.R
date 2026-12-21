# UNRESOLVED-linalg-1: chol of the constant 2 x 2 matrix c (exactly singular) at several scales: whether R finds the
# second pivot c - (c / sqrt(c))^2 positive, and the same with 2^k scalings (exact). Public calls only.
for (cc in c(6.8782825469970707e-306, 6.8782825469970707e-300, 6.8782825469970707e-150, 6.8782825469970707e-6, 6.8782825469970707, 2^-1000 * 1.7, 2^-1015 * 1.7)) {
  r <- tryCatch(chol(matrix(cc, 2, 2)), error = function(e) e)
  cat(sprintf("%.17g", cc), "|", if (inherits(r, "error")) conditionMessage(r) else sprintf("%.17g", r[2, 2]), "\n")
}
# a 2 x 2 with a normal positive pivot of 1e-310 order: c = 1, off-diagonal 1 - 1e-16 (not subnormal)
r <- chol(matrix(c(1, 1 - 2^-52, 1 - 2^-52, 1), 2)); cat("near1 |", sprintf("%.17g", r[2, 2]), "\n")
# a pivot that is subnormal but exactly representable: diag(c(1, 2^-1060))
r <- tryCatch(chol(diag(c(1, 2^-1060))), error = function(e) e); cat("subnormal diag |", if (inherits(r, "error")) conditionMessage(r) else sprintf("%.17g", r[2, 2]), "\n")
r <- tryCatch(chol(diag(c(1, 2^-1000))), error = function(e) e); cat("normal tiny diag |", if (inherits(r, "error")) conditionMessage(r) else sprintf("%.17g", r[2, 2]), "\n")
