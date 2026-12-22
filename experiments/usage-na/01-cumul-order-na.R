library(metafor)
cat("metafor", as.character(packageVersion("metafor")), "\n")
ai <- c(4, 6, 3); bi <- c(119, 300, 228); ci <- c(11, 29, 11); di <- c(128, 274, 209)
fit <- rma.mh(measure = "OR", ai = ai, bi = bi, ci = ci, di = di, slab = c("s1", "s2", "s3"))
yi <- c(0.1, 0.4, -0.2); vi <- c(0.02, 0.03, 0.05)
uni <- rma.uni(yi, vi, slab = c("s1", "s2", "s3"))
for (o in list(c(3, 1, 2), c(3, NA, 2), c(NA, 3, 1), c(3, 1))) {
  cat("order:", o, "\n")
  r <- tryCatch(cumul(fit, order = o), error = function(e) conditionMessage(e), warning = function(w) paste("warning:", conditionMessage(w)))
  if (is.character(r)) cat("  mh:", r, "\n") else { cat("  mh slab:", r$slab, "\n"); cat("  mh est:", format(r$estimate, digits = 8), "\n") }
  r <- tryCatch(cumul(uni, order = o), error = function(e) conditionMessage(e), warning = function(w) paste("warning:", conditionMessage(w)))
  if (is.character(r)) cat("  uni:", r, "\n") else cat("  uni slab:", r$slab, "\n")
}
