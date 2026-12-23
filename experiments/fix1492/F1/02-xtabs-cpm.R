d <- data.frame(a = c("x","x","y"), w = c(1, NA, 2))
print(as.vector(xtabs(w ~ a, d)))
print(as.vector(xtabs(w ~ a, d, na.rm = TRUE)))
print(as.vector(xtabs(w ~ a, d, na.action = na.omit)))
suppressMessages(library(qcc))
m <- matrix(c(10,11,12,13,14, 11,12,13,14,15, 9,10,12,13,13, 12,12,13,14,16, 10,11,11,12,13, 11,13,14,14,15), nrow = 6, byrow = TRUE)
q <- qcc(m, type = "xbar", plot = FALSE)
for (tg in c(12.5, 14, 20)) {
  p <- process.capability(q, spec.limits = c(8, 18), target = tg, print = FALSE)
  cat("target", tg, "center", q$center, "sd", q$std.dev, "n", p$nobs, "\n")
  print(p$indices, digits = 17)
}
