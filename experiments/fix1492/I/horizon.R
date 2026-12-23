# what R's predict functions give for a number of steps that is not a whole number
show <- function(label, expr) {
  cat("==", label, "\n")
  r <- tryCatch(expr, error = function(e) paste("error:", conditionMessage(e)), warning = function(w) paste("warning:", conditionMessage(w)))
  print(r)
}
a <- arima(lh, order = c(1, 0, 0))
b <- ar(lh)
h <- HoltWinters(ldeaths)
for (n in c(-1, 0, 1.5)) {
  cat("n.ahead =", n, "\n")
  show("predict.Arima", predict(a, n.ahead = n)$pred)
  show("predict.ar", predict(b, n.ahead = n)$pred)
  show("predict.HoltWinters", predict(h, n.ahead = n))
}
