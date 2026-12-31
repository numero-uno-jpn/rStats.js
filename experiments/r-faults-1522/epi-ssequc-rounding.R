# epi.ssequc (epiR 3.0.0): the sizes against those of nfractional = TRUE, and against epi.ssequb and epi.ssninfc
cat("epiR", as.character(packageVersion("epiR")), "\n")
one <- function(r, alpha) { a <- epiR::epi.ssequc(21, 21, 10, 5, n = NA, power = 0.9, r = r, alpha = alpha)
  b <- epiR::epi.ssequc(21, 21, 10, 5, n = NA, power = 0.9, r = r, nfractional = TRUE, alpha = alpha)
  cat("epi.ssequc r", r, "alpha", alpha, ": total", a$n.total, "treat", a$n.treat, "control", a$n.control, "| fractional", b$n.total, b$n.treat, b$n.control, "\n") }
for (r in c(1, 2, 3, 0.5)) for (alpha in c(0.05, 0.1)) one(r, alpha)
for (r in c(1, 2, 3, 0.5)) { a <- epiR::epi.ssninfc(21, 20, 10, 2, n = NA, r = r, power = 0.9, alpha = 0.05); cat("epi.ssninfc r", r, ":", a$n.total, a$n.treat, a$n.control, "\n") }
for (r in c(1, 2, 3, 0.5)) { a <- epiR::epi.ssequb(0.5, 0.47, 0.1, n = NA, r = r, power = 0.9, alpha = 0.05); cat("epi.ssequb r", r, ":", a$n.total, a$n.treat, a$n.control, "\n") }
