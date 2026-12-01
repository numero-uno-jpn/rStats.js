# ppr on the demo's smooth surface (session 52): R's whole fit, to compare rStats.js's search with
library(jsonlite)
i <- 1:80; x <- cbind(sin(i), cos(1.7 * i)); y <- (x[, 1] + x[, 2])^2 + 0.5 * sin(3 * (x[, 1] - x[, 2]))
out <- list()
for (k in list(c(2, 3), c(1, 3), c(2, 2), c(1, 1))) {
  f <- ppr(x, y, nterms = k[1], max.terms = k[2], sm.method = "spline", df = 6)
  out[[paste(k, collapse = "_")]] <- list(gof = f$gof, gofn = f$gofn, alpha = as.vector(f$alpha), beta = as.vector(f$beta))
  f2 <- ppr(x, y, nterms = k[1], max.terms = k[2])
  out[[paste0("supsmu_", paste(k, collapse = "_"))]] <- list(gof = f2$gof, gofn = f2$gofn, alpha = as.vector(f2$alpha))
}
cat(toJSON(out, auto_unbox = TRUE, digits = I(10)), "\n")
