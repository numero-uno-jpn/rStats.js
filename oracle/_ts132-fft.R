# 1.32.0 experiment 1: fft, mvfft, nextn, convolve (basic behaviour, accuracy for primes, errors, edge cases)
suppressPackageStartupMessages(library(jsonlite))
tryv <- function(expr) tryCatch(expr, error = function(e) paste("error:", conditionMessage(e)), warning = function(w) paste("warning:", conditionMessage(w)))
cx <- function(z) list(re = Re(z), im = Im(z))
out <- list()
# --- small values to use as fixtures
out$fft_1to4 <- cx(fft(1:4))
out$fft_inv <- cx(fft(fft(1:4), inverse = TRUE))
out$fft_len1 <- cx(fft(5))
out$fft_len0 <- tryv(cx(fft(numeric(0))))
out$fft_len2 <- cx(fft(c(1, 2)))
out$fft_len3 <- cx(fft(c(1, 2, 4)))
out$fft_cplx <- cx(fft(complex(real = c(1, 2, 3, 4, 5), imaginary = c(0.5, -1, 2, 0, 3))))
out$fft_cplx_inv <- cx(fft(complex(real = c(1, 2, 3, 4, 5), imaginary = c(0.5, -1, 2, 0, 3)), inverse = TRUE))
out$fft_class_real <- class(fft(1:3))
out$fft_int_input <- cx(fft(1:7))
out$fft_logical <- tryv(cx(fft(c(TRUE, FALSE, TRUE))))
out$fft_char <- tryv(fft("a"))
out$fft_NA <- tryv(cx(fft(c(1, NA, 3))))
out$fft_NaN <- tryv(cx(fft(c(1, NaN, 3))))
out$fft_Inf <- tryv(cx(fft(c(1, Inf, 3, 4))))
out$fft_NA_complex <- tryv(cx(fft(complex(real = c(1, NA), imaginary = c(0, 0)))))
out$fft_names <- tryv(names(fft(c(a = 1, b = 2, c = 3))))
out$fft_attr_dim <- tryv(dim(fft(matrix(1:6, 2))))
# 2-d transform of a matrix = multivariate transform
m <- matrix(c(1, 4, 2, 8, 5, 7, 3, 9, 6, 1, 2, 5), 3)
out$fft_matrix <- cx(fft(m))
out$fft_matrix_inv <- cx(fft(m, inverse = TRUE))
out$mvfft_matrix <- cx(mvfft(m))
out$mvfft_inv <- cx(mvfft(m, inverse = TRUE))
out$mvfft_vector <- tryv(cx(mvfft(1:4)))
out$mvfft_1col <- tryv(cx(mvfft(matrix(1:4, 4))))
out$mvfft_1row <- tryv(cx(mvfft(matrix(1:4, 1))))
out$mvfft_0row <- tryv(dim(mvfft(matrix(0, 0, 3))))
out$mvfft_cplx <- cx(mvfft(matrix(complex(real = 1:6, imaginary = 6:1), 3)))
a3 <- array(1:24, c(2, 3, 4))
out$fft_array3 <- cx(fft(a3))
out$fft_array3_dim <- dim(fft(a3))
# --- accuracy: the reference is the DFT summed in long double (sum() accumulates in long double) with the angle reduced exactly
dft_ref <- function(z, hs) {
  n <- length(z); k <- 0:(n - 1)
  vapply(hs, function(h) {
    idx <- (k * h) %% n
    c(sum(Re(z) * cospi(2 * idx / n) + Im(z) * sinpi(2 * idx / n)),
      sum(-Re(z) * sinpi(2 * idx / n) + Im(z) * cospi(2 * idx / n)))
  }, numeric(2))
}
acc <- function(n, seed = 1) {
  set.seed(seed)
  z <- complex(real = rnorm(n), imaginary = rnorm(n))
  t0 <- proc.time()[[3]]
  f <- fft(z)
  tm <- proc.time()[[3]] - t0
  hs <- unique(c(0, 1, 2, 3, n %/% 2, n - 1, sample(0:(n - 1), min(n, 20)))) 
  ref <- dft_ref(z, hs)
  d <- sqrt((Re(f[hs + 1]) - ref[1, ])^2 + (Im(f[hs + 1]) - ref[2, ])^2)
  rel <- max(d) / sqrt(sum(Mod(z)^2))
  b <- fft(f, inverse = TRUE) / n
  rt <- max(Mod(b - z))
  list(n = n, maxAbsErr = max(d), errRelNorm = rel, roundTripMax = rt, seconds = tm)
}
nlist <- c(2, 3, 4, 5, 7, 8, 11, 13, 16, 17, 19, 23, 25, 27, 29, 31, 32, 49, 64, 97, 101, 121, 127, 128, 169, 211, 256, 509, 512, 1000, 1009, 1024, 2003, 2048, 4093, 4096, 7919, 10007, 20011, 32768, 32768)
out$acc <- lapply(nlist, acc)
# composite with a large prime factor, and squares of primes
out$acc_mixed <- lapply(c(2 * 10007, 3 * 7919, 101 * 103, 1009 * 4, 5 * 4093, 2^10 * 3 * 5 * 7), acc)
# a larger prime, time only (is it quadratic in n?)

# impulse and constant: exact results?
out$impulse_p <- { z <- numeric(10007); z[1] <- 1; f <- fft(z); list(maxdevRe = max(abs(Re(f) - 1)), maxdevIm = max(abs(Im(f)))) }
out$const_p <- { f <- fft(rep(1, 10007)); list(f0 = Re(f[1]), maxAbsOther = max(Mod(f[-1]))) }
out$sine_p <- { n <- 10007; z <- cospi(2 * 5 * (0:(n - 1)) / n); f <- fft(z); list(re6 = Re(f[6]), re_last = Re(f[n - 4]), maxOther = max(Mod(f[-c(6, n - 4)]))) }
# large dynamic range
out$scale_1e8 <- cx(fft(c(1, 2, 3, 4, 5) * 1e8))
out$scale_1e_8 <- cx(fft(c(1, 2, 3, 4, 5) * 1e-8))
out$scale_1e300 <- cx(fft(c(1, 2, 3, 4) * 1e300))
out$scale_1e308 <- cx(fft(c(1, 2, 3, 4) * 1e308))
out$denorm <- cx(fft(c(1, 2, 3, 4) * 1e-320))
# --- nextn
out$nextn_1_200 <- nextn(1:200)
out$nextn_types <- list(int = class(nextn(7L)), dbl = class(nextn(7)))
out$nextn_0 <- tryv(nextn(0))
out$nextn_neg <- tryv(nextn(-5))
out$nextn_NA <- tryv(nextn(NA))
out$nextn_NA_int <- tryv(nextn(NA_integer_))
out$nextn_frac <- tryv(nextn(10.5))
out$nextn_empty <- tryv(nextn(integer(0)))
out$nextn_f2 <- nextn(c(1, 2, 3, 100, 1000, 1025), 2)
out$nextn_f7 <- nextn(c(1, 2, 3, 100, 1000, 1025), 7)
out$nextn_f_235_7 <- nextn(c(1, 100, 1001, 1009), c(2, 3, 5, 7))
out$nextn_f26 <- nextn(91, c(2, 6))
out$nextn_f23 <- nextn(91, c(2, 3))
out$nextn_f1 <- tryv(nextn(91, 1))
out$nextn_f0 <- tryv(nextn(91, 0))
out$nextn_fneg <- tryv(nextn(91, -2))
out$nextn_fempty <- tryv(nextn(91, integer(0)))
out$nextn_fNA <- tryv(nextn(91, NA))
out$nextn_fnoninteger <- tryv(nextn(91, 2.5))
out$nextn_fdup <- tryv(nextn(91, c(2, 2, 3)))




out$nextn_599_630 <- as.vector(table(nextn(599:630)))
out$nextn_names <- tryv(names(nextn(c(a = 7, b = 11))))
out$nextn_char <- tryv(nextn("7"))

# --- convolve
x <- c(0, 0, 0, 100, 0, 0, 0)
y <- c(0, 0, 1, 2, 1, 0, 0) / 4
out$conv_circ <- convolve(x, y)
out$conv_example_y35_filter <- convolve(x, y[3:5], type = "f")
x5 <- c(1, 2, 3, 4, 5); y3 <- c(1, 0, -1)
out$conv_open_x5y3 <- convolve(x5, y3, type = "open")
out$conv_open_x5y3_rev <- convolve(x5, rev(y3), type = "open")
out$conv_open_manual_usual <- convolve(x5, rev(y3), type = "o")
out$conv_filter_x5y3 <- convolve(x5, y3, type = "f")
out$conv_filter_x5y3_rev <- convolve(x5, rev(y3), type = "f")
out$conv_filter_x6y2 <- convolve(1:6, c(1, 1), type = "f")
out$conv_filter_x6y4 <- convolve(1:6, c(1, 2, 3, 4), type = "f")
out$conv_filter_evenlen_y <- convolve(1:7, c(1, 2, 3, 4), type = "f")
out$conv_circ_5 <- convolve(1:5, c(1, 2, 0, 0, 3))
out$conv_circ_conjF <- convolve(1:5, c(1, 2, 0, 0, 3), conj = FALSE)
out$conv_circ_sym <- { set.seed(3); a <- rnorm(7); b <- rnorm(7); max(abs(convolve(a, b, conj = FALSE) - rev(convolve(rev(b), a)))) }
out$conv_open_conjF <- convolve(x5, y3, conj = FALSE, type = "open")
out$conv_filter_conjF <- convolve(x5, y3, conj = FALSE, type = "f")
out$conv_circ_len_mismatch <- tryv(convolve(1:5, 1:3))
out$conv_circ_len_mismatch_msg <- tryv(convolve(1:3, 1:5))
out$conv_open_len_mismatch_y_longer <- tryv(convolve(1:3, 1:5, type = "open"))
out$conv_filter_y_longer <- tryv(convolve(1:3, 1:5, type = "f"))
out$conv_type_partial <- list(c = convolve(1:4, c(1, 0, 0, 1), type = "c"), o = convolve(1:4, c(1, 0, 0, 1), type = "o"), f = convolve(1:4, c(1, 0, 0, 1), type = "f"))
out$conv_type_bad <- tryv(convolve(1:4, 1:4, type = "x"))
out$conv_type_ambig <- tryv(convolve(1:4, 1:4, type = ""))
out$conv_complex <- tryv(cx(convolve(complex(real = 1:4, imaginary = 4:1), complex(real = c(1, 0, 1, 0), imaginary = 0))))
out$conv_NA <- tryv(convolve(c(1, NA, 3), c(1, 2, 3)))
out$conv_len1 <- tryv(convolve(2, 3))
out$conv_len1_open <- tryv(convolve(2, 3, type = "open"))
out$conv_len1_filter <- tryv(convolve(2, 3, type = "f"))
out$conv_open_y1 <- tryv(convolve(1:4, 2, type = "open"))
out$conv_filter_y1 <- tryv(convolve(1:4, 2, type = "f"))
out$conv_len0 <- tryv(convolve(numeric(0), numeric(0)))
out$conv_open_len0 <- tryv(convolve(1:3, numeric(0), type = "open"))
out$conv_filter_n2_m2 <- convolve(c(1, 2), c(3, 4), type = "f")
out$conv_open_n_equals_m <- convolve(1:4, 5:8, type = "open")
out$conv_usual_definition <- convolve(1:4, rev(5:8), type = "open")
out$conv_prime_open <- { set.seed(5); a <- rnorm(101); b <- rnorm(7); r <- convolve(a, rev(b), type = "open"); ref <- vapply(seq_along(r), function(k) { s <- 0; for (i in 1:7) { j <- k - 7 + i; if (j >= 1 && j <= 101) s <- s + a[j] * rev(b)[i] }; s }, 0); max(abs(r - ref)) }
out$conv_names <- tryv(names(convolve(c(a = 1, b = 2), c(1, 1))))
out$conv_matrix <- tryv(convolve(matrix(1:4, 2), matrix(1:4, 2)))
out$conv_open_len <- c(length(convolve(1:5, 1:3, type = "o")), length(convolve(1:5, 1:3, type = "f")))
out$conv_open_len_y_eq_x1 <- tryv(length(convolve(1:5, 1:6, type = "o")))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
