# 1.31.0 experiment 15: SSfol and SSbiexp initial values on exact data (designed probes): equivariance under scaling
# of y, of Time and of Dose; dependence on the sampling times; is the start independent of the last points?
suppressPackageStartupMessages(library(jsonlite))
gi <- function(f, d) tryCatch(as.list(getInitial(f, data = d)), error = function(e) list(error = conditionMessage(e)))
fol <- function(Time, Dose, lKe, lKa, lCl) Dose * exp(lKe) * exp(lKa) / (exp(lCl) * (exp(lKa) - exp(lKe))) * (exp(-exp(lKe) * Time) - exp(-exp(lKa) * Time))
tf <- c(0.25, 0.5, 1, 1.5, 2, 3, 4, 5, 7, 9, 12, 24)
out <- list()
mk <- function(Time, Dose = 4, lKe = -2.5, lKa = 0.4, lCl = -3, ys = 1) data.frame(Time = Time, Dose = Dose, conc = ys * fol(Time, Dose, lKe, lKa, lCl))
f <- conc ~ SSfol(Dose, Time, lKe, lKa, lCl)
out$base <- gi(f, mk(tf))
out$y_x2 <- gi(f, mk(tf, ys = 2))
out$time_x2 <- gi(f, mk(2 * tf, lKe = -2.5 - log(2), lKa = 0.4 - log(2), lCl = -3 - log(2) ))
out$time_x2_same_params <- gi(f, mk(2 * tf))
out$dose_x2 <- gi(f, mk(tf, Dose = 8))
out$dose_x2_lCl <- gi(f, mk(tf, Dose = 8, lCl = -3 + log(2)))
out$drop_last <- gi(f, mk(tf[-12]))
out$drop_first <- gi(f, mk(tf[-1]))
out$dense <- gi(f, mk(seq(0.25, 24, by = 0.25)))
out$true_other <- gi(f, mk(tf, lKe = -1.5, lKa = 1, lCl = -2))
out$flip_flop <- gi(f, mk(tf, lKe = 0.4, lKa = -2.5))
out$peak_time_sample <- { d <- mk(tf); list(tmax = d$Time[which.max(d$conc)], cmax = max(d$conc)) }
# SSbiexp: same probes
tb <- seq(0.25, 12, length.out = 20)
bi <- function(t, A1 = 4, l1 = 0, A2 = 1.5, l2 = -2) A1 * exp(-exp(l1) * t) + A2 * exp(-exp(l2) * t)
fb <- conc ~ SSbiexp(time, A1, lrc1, A2, lrc2)
mb <- function(t, ...) data.frame(time = t, conc = bi(t, ...))
out$bi_base <- gi(fb, mb(tb))
out$bi_y_x2 <- gi(fb, data.frame(time = tb, conc = 2 * bi(tb)))
out$bi_time_x2 <- gi(fb, mb(2 * tb, l1 = 0 - log(2), l2 = -2 - log(2)))
out$bi_noisy_small <- { set.seed(3); d <- mb(tb); d$conc <- d$conc * (1 + rnorm(20, 0, 1e-3)); gi(fb, d) }
out$bi_rates_apart <- gi(fb, mb(tb, l1 = 1, l2 = -3))
out$bi_rates_close <- gi(fb, mb(tb, l1 = 0, l2 = -0.7))
out$version <- R.version.string
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
