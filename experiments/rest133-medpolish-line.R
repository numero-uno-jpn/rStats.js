# 1.33.0 experiment 4: medpolish (eps, maxiter, na.rm, trace output, the returned overall/row/col/residuals, edge cases)
# and line (Tukey's resistant line: iter, the thirds for n not divisible by 3 and for ties, n < 6, NA, ties).
suppressPackageStartupMessages(library(jsonlite))
run <- function(expr) {
  warns <- character()
  txt <- character()
  val <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))),
                             warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") },
                             message = function(m) { txt <<- c(txt, conditionMessage(m)); invokeRestart("muffleMessage") })
  list(val = val, warnings = warns, messages = txt)
}
mp <- function(x, ...) {
  tr <- character()
  r <- run({ o <- NULL; tr <<- capture.output(o <- medpolish(x, ...)); o })
  v <- r$val
  if (!is.null(v$error) && length(v) == 1) return(list(error = v$error, trace = c(tr, r$messages), warnings = r$warnings))
  list(overall = v$overall, row = as.vector(v$row), col = as.vector(v$col), residuals = as.vector(v$residuals), dim = dim(v$residuals),
       rownames = names(v$row), colnames = names(v$col), name = v$name, class = class(v), names = names(v), trace = c(tr, r$messages), warnings = r$warnings,
       print = capture.output(print(v)))
}
deaths <- rbind(c(14, 15, 14), c(7, 4, 7), c(8, 2, 10), c(15, 9, 10), c(0, 2, 0))
dimnames(deaths) <- list(c("1-24", "25-74", "75-199", "200++", "NA"), paste(1973:1975))
out <- list(version = R.version.string)
out$deaths <- mp(deaths)
out$deaths_eps_small <- mp(deaths, eps = 1e-10)
out$deaths_eps_big <- mp(deaths, eps = 0.5)
out$deaths_eps_zero <- mp(deaths, eps = 0)
out$deaths_eps_neg <- mp(deaths, eps = -1)
out$deaths_maxiter1 <- mp(deaths, maxiter = 1)
out$deaths_maxiter0 <- mp(deaths, maxiter = 0)
out$deaths_maxiter2 <- mp(deaths, maxiter = 2)
out$deaths_notrace <- mp(deaths, trace.iter = FALSE)
xn <- deaths; xn[2, 2] <- NA
out$na_false <- mp(xn)
out$na_true <- mp(xn, na.rm = TRUE)
xn2 <- deaths; xn2[1, ] <- NA
out$na_row <- mp(xn2, na.rm = TRUE)
xn3 <- deaths; xn3[, 2] <- NA
out$na_col <- mp(xn3, na.rm = TRUE)
out$na_all <- mp(matrix(NA_real_, 2, 2), na.rm = TRUE)
out$na_checker <- mp(matrix(c(1, NA, NA, 4, 5, 6), 2), na.rm = TRUE)
out$nan <- mp(matrix(c(1, NaN, 3, 4, 5, 6), 2))
out$inf <- mp(matrix(c(1, Inf, 3, 4, 5, 6), 2))
out$inf_na <- mp(matrix(c(1, Inf, 3, 4, 5, 6), 2), na.rm = TRUE)
out$one_by_one <- mp(matrix(5, 1, 1))
out$one_row <- mp(matrix(c(1, 5, 2, 8), 1))
out$one_col <- mp(matrix(c(1, 5, 2, 8), ncol = 1))
out$two_by_two <- mp(matrix(c(1, 2, 3, 5), 2))
out$constant <- mp(matrix(3, 3, 4))
out$additive_exact <- mp(outer(c(1, 2, 4), c(0, 10, 20, 30), "+"))
out$vector <- mp(c(1, 2, 3))
out$dataframe <- mp(data.frame(a = c(1, 5, 2), b = c(4, 2, 9)))
out$character <- mp(matrix(c("a", "b", "c", "d"), 2))
out$integer <- mp(matrix(1:12, 3))
out$integer_class <- run(class(medpolish(matrix(1:12, 3), trace.iter = FALSE)$residuals))$val
out$empty <- mp(matrix(numeric(0), 0, 3))
out$scale_1e8 <- mp(deaths * 1e8)
out$scale_1e_8 <- mp(deaths * 1e-8)
out$shift_1e10 <- mp(deaths + 1e10)
out$ties_even <- mp(matrix(c(1, 2, 3, 4, 5, 6, 7, 8), 2))
out$ties_even_rows4 <- mp(matrix(c(1, 2, 3, 4, 5, 6, 7, 8), 4))
set.seed(11)
big <- matrix(round(rnorm(60, 10, 3), 1), 6, 10)
out$big <- mp(big)
out$big_maxiter <- mp(big, maxiter = 3, eps = 1e-12)
# a case that needs several iterations
out$slow <- mp(matrix(c(1, 9, 2, 8, 3, 7, 12, 1, 5, 6, 2, 11, 4, 10, 3, 13, 0, 6), 3))
# a case where convergence reduction is 0/0 (all-zero residuals from the start)
out$zero_residuals <- mp(outer(1:3, 1:3, "+") * 1)
# the convergence test: proportional reduction in sum |resid|, test against eps
# the trace, at each iteration
# line
ln <- function(x, y, ...) {
  r <- run(line(x, y, ...))
  v <- r$val
  if (!is.null(v$error) && length(v) == 1) return(list(error = v$error, warnings = r$warnings))
  list(coef = as.vector(v$coefficients), fitted = as.vector(v$fitted.values), residuals = as.vector(v$residuals), names = names(v),
       class = class(v), warnings = r$warnings, print = capture.output(print(v)))
}
out$line_cars <- ln(cars[[1]], cars[[2]])
out$line_cars_iter <- lapply(1:5, function(i) ln(cars[[1]], cars[[2]], iter = i)$coef)
d.AS <- data.frame(x = c(-4:3, 12), y = 3 * c(rep(0, 6), -5, 5, 1))
out$line_AS <- lapply(1:10, function(it) ln(d.AS$x, d.AS$y, iter = it)$coef)
out$line_iter0 <- ln(cars[[1]], cars[[2]], iter = 0)
out$line_iter_neg <- ln(cars[[1]], cars[[2]], iter = -1)
out$line_iter_frac <- ln(cars[[1]], cars[[2]], iter = 2.5)
out$line_iter_na <- ln(cars[[1]], cars[[2]], iter = NA)
out$line_iter_big <- ln(cars[[1]], cars[[2]], iter = 100)
# n from 2 to 14, x = 1..n, y varying
for (n in 2:14) {
  x <- 1:n
  y <- c(2, 5, 3, 8, 7, 12, 9, 15, 14, 20, 18, 25, 22, 30)[1:n]
  out[[paste0("line_n", n)]] <- ln(x, y)
}
out$line_n1 <- ln(1, 2)
out$line_n0 <- ln(numeric(0), numeric(0))
# unsorted x
set.seed(5)
xu <- c(7, 2, 9, 4, 1, 12, 5, 3, 8, 10, 6, 11)
yu <- c(5, 1, 8, 3, 2, 11, 4, 2, 7, 9, 5, 10) + c(0.2, -0.1, 0.3, 0.1, -0.2, 0.4, 0, -0.3, 0.1, 0.2, -0.1, 0)
out$line_unsorted <- ln(xu, yu)
out$line_sorted <- ln(sort(xu), yu[order(xu)])
# ties in x, many
xt <- c(1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4)
yt <- c(1, 2, 3, 2, 4, 3, 5, 4, 6, 6, 5, 8)
out$line_ties <- ln(xt, yt)
xt2 <- c(1, 1, 1, 1, 1, 1, 1, 2, 3, 4)
out$line_ties_heavy <- ln(xt2, c(1, 2, 3, 4, 5, 6, 7, 9, 8, 12))
out$line_all_same_x <- ln(rep(2, 6), c(1, 3, 2, 5, 4, 6))
out$line_all_same_y <- ln(1:9, rep(4, 9))
out$line_perfect <- ln(1:9, 2 * (1:9) + 1)
out$line_perfect_n7 <- ln(1:7, 2 * (1:7) + 1)
# NA
out$line_na_x <- ln(c(1:5, NA, 7:12), c(2, 5, 3, 8, 7, 12, 9, 15, 14, 20, 18, 25))
out$line_na_y <- ln(1:12, c(2, 5, NA, 8, 7, 12, 9, 15, 14, 20, 18, 25))
out$line_nan <- ln(1:12, c(2, 5, NaN, 8, 7, 12, 9, 15, 14, 20, 18, 25))
out$line_inf <- ln(1:12, c(2, 5, Inf, 8, 7, 12, 9, 15, 14, 20, 18, 25))
out$line_all_na <- ln(c(NA_real_, NA_real_, NA_real_), c(1, 2, 3))
out$line_length_mismatch <- ln(1:5, 1:4)
out$line_one_arg <- run(coef(line(c(2, 5, 3, 8, 7, 12, 9, 15, 14))))$val
out$line_matrix_arg <- run(coef(line(cbind(1:9, c(2, 5, 3, 8, 7, 12, 9, 15, 14)))))$val
out$line_ts <- run(coef(line(ts(c(2, 5, 3, 8, 7, 12, 9, 15, 14)))))$val
out$line_formula <- ln(y ~ x, NULL)
out$line_scale_1e8 <- ln(cars[[1]] * 1e8, cars[[2]])
out$line_scale_1e_8 <- ln(cars[[1]] * 1e-8, cars[[2]])
out$line_y_scale_1e8 <- ln(cars[[1]], cars[[2]] * 1e8)
out$line_shift_1e10 <- ln(cars[[1]] + 1e10, cars[[2]])
out$line_large_n <- run({ set.seed(2); xl <- runif(1001); yl <- 2 * xl + rnorm(1001, sd = 0.2); as.vector(line(xl, yl)$coefficients) })$val
set.seed(2); xl <- runif(1001); yl <- 2 * xl + rnorm(1001, sd = 0.2)
out$line_large_n_x <- list(x = xl[1:10], y = yl[1:10])
out$line_large_n_iter <- lapply(1:3, function(i) as.vector(line(xl, yl, iter = i)$coefficients))
# thirds by designed y: put an outlier or marker in each group to see which points are in the left/right third
mk <- function(n) { x <- seq_len(n); y <- rep(0, n); y }
# left third medians of x and y: use y = 100^k markers
for (n in 6:13) {
  x <- seq_len(n)
  y <- (x - 1)^2
  out[[paste0("line_sq_n", n)]] <- ln(x, y)
}
# a designed probe for group membership: y = x^3 (convex) with iter 1
for (n in 6:13) { x <- seq_len(n); y <- x^3; out[[paste0("line_cube_n", n)]] <- ln(x, y) }
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
