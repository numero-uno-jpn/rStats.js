# 1.32.0 experiment 7: fft on large primes: time (quadratic?) and accuracy against the long-double DFT at selected frequencies
suppressPackageStartupMessages(library(jsonlite))
dft_ref <- function(z, hs) { n <- length(z); k <- 0:(n - 1)
  vapply(hs, function(h) { idx <- (k * h) %% n; c(sum(Re(z) * cospi(2 * idx / n) + Im(z) * sinpi(2 * idx / n)), sum(-Re(z) * sinpi(2 * idx / n) + Im(z) * cospi(2 * idx / n))) }, numeric(2)) }
one <- function(n) { set.seed(1); z <- complex(real = rnorm(n), imaginary = rnorm(n)); t0 <- proc.time()[[3]]; f <- fft(z); tm <- proc.time()[[3]] - t0
  hs <- c(0, 1, 2, 3, n %/% 2, n - 1, sample(0:(n - 1), 12)); ref <- dft_ref(z, unique(hs)); hs <- unique(hs)
  d <- sqrt((Re(f[hs + 1]) - ref[1, ])^2 + (Im(f[hs + 1]) - ref[2, ])^2)
  list(n = n, seconds = tm, maxAbsErr = max(d), errRelNorm = max(d) / sqrt(sum(Mod(z)^2))) }
out <- lapply(c(30011, 50021, 65537, 100003), one)
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
