# 1.44.0 stage 1, probe 3: WebPower's wp.correlation and wp.rmanova, the values and the fields of the result
suppressPackageStartupMessages(library(WebPower))
r <- wp.correlation(n = 50, r = 0.3); print(names(r)); print(class(r)); for (nm in names(r)) { cat(nm, ":"); print(r[[nm]]) }
f <- function(...) { v <- wp.correlation(...); cat(sprintf("%.17g", c(v$n, v$r, v$power)), "\n") }
f(n = 50, r = 0.3); f(n = 50, r = 0.3, alternative = "greater"); f(n = 50, r = 0.3, alternative = "less")
f(n = 50, r = -0.3, alternative = "less"); f(n = 50, r = 0.3, p = 2); f(n = 50, r = 0.3, rho0 = 0.1)
f(n = 10, r = 0.5); f(n = 50, r = 0.3, alpha = 0.01); f(n = NULL, r = 0.3, power = 0.8); f(n = 50, r = NULL, power = 0.8)
f(n = 50, r = 0.3, rho0 = 0.5); f(n = 50, r = 0, rho0 = 0)
m <- wp.rmanova(n = 30, ng = 3, nm = 4, f = 0.36, nscor = 0.7); print(names(m)); for (nm in names(m)) { cat(nm, ":"); print(m[[nm]]) }
g <- function(...) { v <- wp.rmanova(...); cat(sprintf("%.17g", c(v$n, v$f, v$power)), "\n") }
for (ty in 0:2) for (ns in c(1, 0.7)) { g(n = 30, ng = 3, nm = 4, f = 0.36, nscor = ns, type = ty) }
for (ty in 0:2) g(n = 30, ng = 1, nm = 4, f = 0.36, nscor = 1, type = ty)
for (ty in 0:2) g(n = 40, ng = 2, nm = 3, f = 0.25, nscor = 1, type = ty)
for (ty in 0:2) g(n = NULL, ng = 2, nm = 3, f = 0.25, power = 0.8, type = ty)
