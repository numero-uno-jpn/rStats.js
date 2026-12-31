library(survival)
d <- data.frame(
  x1 = c(0.96, 0.64, 0.71, 0.74, 0.83, NA, 0.77, 61, 0.79, 0.67, 0.58, 0.85, NA, 0.63, 1.32, 0.67, 0.7, NA, NA, 0.79, 0.68, 0.79, 0.83, 0.6),
  x2 = c(1.11, 0.61, 0.78, 0.39, 0.75, 0.98, 0.64, 1.03, 0.67, 0.86, 0.41, 0.85, 0.82, 0.73, 1.09, 0.44, 0.63, 0.75, 0.55, 0.62, 0.77, 0.91, 0.89, 0.4),
  g = c("high", "control", "high", "low", "low", "low", "mid", "high", "control", "control", "mid", "control", "low", "mid", "mid", "mid", "high", "control", "high", "control", "low", "mid", "high", "low"),
  h = c("low", "low", "low", "low", "control", "control", "control", "low", "low", "control", "control", "low", "low", "low", "control", "control", "control", "low", "control", "low", "low", "control", "low", "low"),
  id = c("s10", "s10", "s10", "s10", "s11", "s11", "s11", "s12", "s12", "s12", "s12", "s13", "s13", "s13", "s14", "s14", "s14", "s14", "s15", "s15", "s15", "s16", "s16", "s16"),
  o = c(-0.14, 1.27, -0.54, -0.92, -0.1, 0.42, 0.66, -0.1, -0.28, 0.09, -0.69, 0.29, -1.03, 0.06, -0.25, -1.22, 0.47, 0.31, 0.62, -0.06, 0.39, 0.18, 0.49, 0.03),
  w = c(2, 1, 3, 2, 2, 1, 3, 2, 3, 1, 2, 3, 3, 1, 2, 1, 1, 2, 3, 2, 1, 3, 1, 2),
  status = c(1, 1, 1, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0, 0),
  time = c(33, 29, 20, 17, 4, 18, 13, 3, 71, 26, 68, 104, 6, 36, 10, 7, 41, 22, 26, 18, 7, 9, 1, 56))
P <- function(n, e) { cat("--", n, "\n"); tryCatch(print(suppressWarnings(e), digits = 11), error = function(e) cat("ERR", substr(conditionMessage(e), 1, 100), "\n")) }
d <- d[!is.na(d$x1), ]; d$z <- d$x1 - 0.67; f <- coxph(Surv(time, status) ~ z, data = d, control = coxph.control(eps = 1e-12, iter.max = 100)); P("coef", c(coef(f), f$loglik)); s <- survfit(f, newdata = data.frame(z = 0)); P("centred at 0.67", s$surv); f <- coxph(Surv(time, status) ~ x1, data = d); P("coef as given", c(coef(f), f$loglik)); P("as given", survfit(f, newdata = data.frame(x1 = 0.67))$surv)
b <- unname(coef(f)); r <- exp(b * (d$x1 - 0.67)); t <- sort(unique(d$time)); H <- sapply(t, function(u) { D <- which(d$time == u & d$status == 1); m <- length(D); if (m == 0) 0 else { S <- sum(r[d$time >= u]); sum(1 / (S - (seq_len(m) - 1) / m * sum(r[D]))) } }); P("Efron by hand", exp(-cumsum(H)))
