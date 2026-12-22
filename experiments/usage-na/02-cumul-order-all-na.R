library(metafor)
f <- rma.mh(measure = "OR", ai = c(4, 6, 3), bi = c(119, 300, 228), ci = c(11, 29, 11), di = c(128, 274, 209))
for (o in list(c(NA, NA, NA), c(NA, 2, NA), c(3, NaN, 2))) {
  cat("order:", o, "\n")
  r <- tryCatch(cumul(f, order = as.numeric(o)), error = function(e) conditionMessage(e))
  if (is.character(r)) cat("  error:", r, "\n") else { cat("  slab:", r$slab, "\n"); cat("  est:", format(r$estimate, digits = 10), "\n"); cat("  k:", r$k, "\n") }
}
