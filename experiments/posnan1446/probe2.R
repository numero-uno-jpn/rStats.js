# 1.44.6: power.free1way.test with an n not a positive whole number (GLM's G4, experiments/review1446-glm-diff1-diff.md).
show <- function(tag, expr) {
  r <- tryCatch(withCallingHandlers(expr, warning = function(w) { cat(tag, "WARNING:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }),
                error = function(e) paste("ERROR:", conditionMessage(e)))
  cat(tag, ":", paste(format(unlist(r)), collapse = " "), "\n")
}
for (n in c(10, 10.5, 10.9, 11, 1.5, 1, 0.5, 0, -1, Inf)) {
  show(paste("n", n, "power"), power.free1way.test(n = n, delta = 0.5)$power)
  show(paste("n", n, "n"), power.free1way.test(n = n, delta = 0.5)$n)
}
