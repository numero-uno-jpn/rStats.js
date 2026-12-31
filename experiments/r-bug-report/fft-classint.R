x <- c(1, 2, NA, 4, 5, 6, 7, 8); f <- fft(x); print(data.frame(re = Re(f), im = Im(f), na = is.na(f)))
set.seed(3); y <- sort(95.3674404 + round(runif(30) * 4e-6, 9)); w <- function(b, v) { g <- findInterval(v, b, rightmost.closed = TRUE, left.open = TRUE); sum(tapply(v - mean(v), g, function(z) sum((z - mean(z))^2))) }
suppressMessages(library(classInt)); for (s in c("jenks", "fisher")) { a <- classIntervals(y, 4, s)$brks; z <- y - 95.3674404; b <- classIntervals(z, 4, s)$brks; cat(s, w(a, y), w(b, z), "\n") }
