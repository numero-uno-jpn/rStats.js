# HoltWinters of the same series in other units (tsTools#12200020388): the SSE divided by the unit squared
y <- c(5, 4, 2, 5, 2, 1, 3, 1004, 3, 1, 5, 5, 2, 2, 5, 4, 1, 5, 5, 2, 4, 5, 2, 1, 5, 5, 1, 1, 3, 1, 2, 5, 3, 1, 1, 4, 2, 1, 5, 2, 1, 2, 5, 4, 3, 5, 2, 1)
for (k in c(1, 2^-20, 2^10)) {
  f <- HoltWinters(ts(y * k, frequency = 7), seasonal = "multiplicative")
  cat(k, format(c(f$alpha, f$beta, f$gamma, f$SSE / k^2), digits = 10), "\n")
}
