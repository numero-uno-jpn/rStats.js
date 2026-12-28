# The fits where many starts did better than src (measure.ts): which of the two values R reaches by its defaults
say <- function(name, r, now, best) {
  ok <- !is.na(r)
  cat(name, ": cases", length(r), "errors", sum(!ok), "| R as src (within .01)", sum(abs(r - now)[ok] <= 0.01), "| R at the best or above", sum((r >= best - 0.01)[ok]),
    "| R below src", sum((r < now - 0.01)[ok]), "\n")
}
one <- function(file, f) {
  d <- read.csv(file); p <- split(d, d$id)
  list(r = sapply(p, function(s) tryCatch(suppressWarnings(f(s)), error = function(e) NA)), now = sapply(p, function(s) s$now[1]), best = sapply(p, function(s) s$best[1]))
}
h <- one("/w/hw.csv", function(s) {
  y <- ts(s$y, frequency = s$period[1]); l <- s$label[1]
  fit <- if (l == "level") HoltWinters(y, beta = FALSE, gamma = FALSE) else if (l == "trend") HoltWinters(y, gamma = FALSE) else HoltWinters(y, seasonal = l)
  -length(y) / 2 * log(fit$SSE)
})
say("HoltWinters", h$r, h$now, h$best)
a <- one("/w/fa.csv", function(s) {
  x <- as.matrix(s[, -(1:4)]); x <- x[, !is.na(x[1, ])]
  -nrow(x) / 2 * factanal(x, s$q[1], rotation = "none")$criteria[["objective"]]
})
say("factanal", a$r, a$now, a$best)
b <- one("/w/fa.csv", function(s) {
  set.seed(1); x <- as.matrix(s[, -(1:4)]); x <- x[, !is.na(x[1, ])]
  -nrow(x) / 2 * factanal(x, s$q[1], rotation = "none", control = list(nstart = 15))$criteria[["objective"]]
})
say("factanal, nstart = 15", b$r, b$now, b$best)
t <- one("/w/st.csv", function(s) StructTS(ts(s$y, frequency = s$period[1]), type = s$label[1])$loglik)
say("StructTS", t$r, t$now, t$best)
