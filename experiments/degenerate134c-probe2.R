# 1.34.0 X3c (experiments/check134-X3c-log.md): probe: BoxCox.lambda returned exactly 1 for series of length 8 with
# frequency 4 (with a zero, a negative value, or all positive): the lengths where that happens, by frequency and
# method, and with a zero in a longer series.
suppressPackageStartupMessages(library(forecast))
base <- c(0.5, 1, 2, 3, 2, 1, 2, 3, 4, 2, 3, 5, 1, 2, 2, 3, 2.5, 3.5, 1.5, 4)
for (m in c(1, 2, 4)) for (n in c(2, 3, 4, 5, 7, 8, 9, 10, 12, 13)) {
  if (n > length(base)) next
  g <- tryCatch(BoxCox.lambda(ts(base[1:n], frequency = m)), error = function(e) NA)
  l <- tryCatch(BoxCox.lambda(ts(base[1:n], frequency = m), method = "loglik"), error = function(e) NA)
  cat(sprintf("m %d n %2d guerrero %.17g loglik %.17g\n", m, n, g, l))
}
z <- replace(base, 3, 0)
cat(sprintf("zero n 20 m 4 guerrero %.17g\n", BoxCox.lambda(ts(z, frequency = 4))))
cat(sprintf("neg n 20 m 4 guerrero %.17g\n", BoxCox.lambda(ts(replace(base, 3, -1), frequency = 4))))
cat(sprintf("zero n 20 m 1 guerrero %.17g\n", BoxCox.lambda(z)))
