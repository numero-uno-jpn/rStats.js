# the unit of ppr's beta: the same data with the response times 1 and 10, and beta against ys
options(digits = 8)
for (k in c(1, 10)) { m <- ppr(perm ~ area + peri, data = transform(rock, perm = perm * k / 100), nterms = 1); cat("x", k, "beta", m$beta, "ys", m$ys, "yb", m$yb, "gof", m$gofn, "\n") }
