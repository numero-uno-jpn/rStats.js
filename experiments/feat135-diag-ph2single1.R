# 1.35.0 clinfun ph2single (experiments/feat135-diag-log.md): the help page and the output of the exact single-stage
# phase II designs, against a candidate written here (the n and r with P(X > r | pu) <= ep1 and P(X > r | pa) >=
# 1 - ep2, X ~ binomial(n, p)).
suppressPackageStartupMessages(library(clinfun))
print(help("ph2single", package = "clinfun", help_type = "text"))
options(digits = 15)
show <- function(...) { r <- ph2single(...); print(r); print(class(r)); print(sapply(r, class)) }
show(0.2, 0.4, 0.1, 0.1)
show(0.2, 0.4, 0.1, 0.1, nsoln = 10)
show(0.05, 0.25, 0.05, 0.2)
show(0.6, 0.8, 0.05, 0.1, nsoln = 3)
cand <- function(pu, pa, ep1, ep2, nsoln = 5) {
  out <- NULL
  for (n in 1:500) for (r in 0:(n - 1)) {
    a <- pbinom(r, n, pu, lower.tail = FALSE); b <- pbinom(r, n, pa)
    if (a <= ep1 && b <= ep2) out <- rbind(out, c(n, r, a, b))
  }
  out
}
print(head(cand(0.2, 0.4, 0.1, 0.1), 12))
# (ph2single(0.4, 0.2, 0.1, 0.1), pu above pa, did not return within two minutes: the first run was stopped there)
# (ph2single(0.2, 0.4, 0, 0.1), ep1 = 0, did not return within three minutes either: stopped; the case after it,
# ph2single(0.2, 0.21, 0.05, 0.1, nsoln = 2), was not run)
