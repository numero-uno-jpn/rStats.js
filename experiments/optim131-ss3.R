# 1.31.0 experiment 9: self-starting models at their edges: the number of distinct x (the messages), duplicated x
# (averaged), x = 0 and negative x, decreasing curves, NA in the data, a constant response, the tight fit against
# the default fit (the starting value is the converged value to the default tolerance only).
suppressPackageStartupMessages(library(jsonlite))
cap <- function(expr) {
  warns <- character(0)
  val <- withCallingHandlers(
    tryCatch(expr, error = function(e) structure(list(message = conditionMessage(e)), class = "caught")),
    warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") })
  if (inherits(val, "caught")) list(error = val$message, warnings = I(warns)) else list(value = val, warnings = I(warns))
}
gi <- function(formula, data) cap(as.list(getInitial(formula, data = data)))
out <- list()
set.seed(5)
x <- seq(0.5, 10, length.out = 15)
y <- 10 / (1 + exp((5 - x) / 1.2)) + rnorm(15, 0, 0.15)
d <- data.frame(x = x, y = y)
# tight vs default fit for the noisy logistic and the Michaelis-Menten
m1 <- nls(y ~ SSlogis(x, Asym, xmid, scal), d)
out$logis_default <- as.list(coef(m1))
# a tight tolerance given to nls is passed on to the starting routine's own nls (which then fails): see the log
out$logis_tol_passed_to_init <- cap(as.list(coef(nls(y ~ SSlogis(x, Asym, xmid, scal), d, control = nls.control(tol = 1e-12)))))
out$logis_tol_1e_8 <- cap(as.list(coef(nls(y ~ SSlogis(x, Asym, xmid, scal), d, control = nls.control(tol = 1e-8)))))
m2 <- nls(y ~ Asym / (1 + exp((xmid - x) / scal)), d, start = as.list(coef(m1)), control = nls.control(tol = 1e-9, warnOnly = TRUE))
out$logis_tight <- as.list(coef(m2)); out$logis_tight_iter <- m2$convInfo$finIter
# the number of distinct x
for (k in 1:6) {
  dk <- data.frame(x = 1:k, y = c(1, 3, 5, 6, 6.5, 6.8)[1:k])
  out[[paste0("logis_k", k)]] <- gi(y ~ SSlogis(x, Asym, xmid, scal), dk)
  out[[paste0("asymp_k", k)]] <- gi(y ~ SSasymp(x, Asym, R0, lrc), dk)
  out[[paste0("micmen_k", k)]] <- gi(y ~ SSmicmen(x, Vm, K), dk)
  out[[paste0("asympOrig_k", k)]] <- gi(y ~ SSasympOrig(x, Asym, lrc), dk)
  out[[paste0("asympOff_k", k)]] <- gi(y ~ SSasympOff(x, Asym, lrc, c0), dk)
  out[[paste0("gompertz_k", k)]] <- gi(y ~ SSgompertz(x, Asym, b2, b3), dk)
  out[[paste0("fpl_k", k)]] <- gi(y ~ SSfpl(x, A, B, xmid, scal), dk)
  out[[paste0("weibull_k", k)]] <- gi(y ~ SSweibull(x, Asym, Drop, lrc, pwr), dk)
  out[[paste0("biexp_k", k)]] <- gi(y ~ SSbiexp(x, A1, lrc1, A2, lrc2), data.frame(x = 1:k, y = c(6.8, 6.5, 6, 5, 3, 1)[1:k]))
}
# duplicated x: the same curve with every x twice and a small perturbation, against the single data
dd <- rbind(d, transform(d, y = y + 0.1 * c(1, -1)))
out$logis_dup <- gi(y ~ SSlogis(x, Asym, xmid, scal), dd)
out$logis_dup_avg <- gi(y ~ SSlogis(x, Asym, xmid, scal), data.frame(x = d$x, y = d$y + 0))
# x = 0, x negative, shifted
out$logis_x0 <- gi(y ~ SSlogis(x, Asym, xmid, scal), data.frame(x = c(0, x), y = c(0.01, y)))
out$logis_xneg <- gi(y ~ SSlogis(x, Asym, xmid, scal), data.frame(x = x - 8, y = y))
out$micmen_x0 <- gi(y ~ SSmicmen(x, Vm, K), data.frame(x = c(0, x), y = c(0, 12 * x / (2.5 + x) + c(0.1, -0.1))))
out$micmen_xneg <- gi(y ~ SSmicmen(x, Vm, K), data.frame(x = x - 8, y = 12 * x / (2.5 + x)))
out$asympOrig_x0 <- gi(y ~ SSasympOrig(x, Asym, lrc), data.frame(x = c(0, x), y = c(0, 6 * (1 - exp(-0.3 * x)) + c(0.1, -0.1))))
out$weibull_x0 <- gi(y ~ SSweibull(x, Asym, Drop, lrc, pwr), data.frame(x = c(0, x), y = c(2, 10 - 8 * exp(-exp(-3) * x^2) + c(0.1, -0.1))))
# decreasing logistic, scal negative
dec <- data.frame(x = x, y = 10 - y)
out$logis_decreasing <- gi(y ~ SSlogis(x, Asym, xmid, scal), dec)
out$fpl_decreasing <- gi(y ~ SSfpl(x, A, B, xmid, scal), dec)
# NA in the data, a constant response
dn <- d; dn$y[3] <- NA
out$logis_na <- gi(y ~ SSlogis(x, Asym, xmid, scal), dn)
out$logis_na_fit <- cap({ m <- nls(y ~ SSlogis(x, Asym, xmid, scal), dn); list(coef = as.list(coef(m)), df = df.residual(m), nobs = nobs(m)) })
out$logis_const <- gi(y ~ SSlogis(x, Asym, xmid, scal), data.frame(x = x, y = rep(3, 15)))
out$micmen_const <- gi(y ~ SSmicmen(x, Vm, K), data.frame(x = x, y = rep(3, 15)))
out$asymp_linear <- gi(y ~ SSasymp(x, Asym, R0, lrc), data.frame(x = x, y = 2 * x))
out$micmen_linear <- gi(y ~ SSmicmen(x, Vm, K), data.frame(x = x, y = 2 * x + c(0.1, -0.1)))
out$micmen_neg_y <- gi(y ~ SSmicmen(x, Vm, K), data.frame(x = x, y = -12 * x / (2.5 + x) + c(0.1, -0.1)))
out$gompertz_negy <- gi(y ~ SSgompertz(x, Asym, b2, b3), data.frame(x = x, y = -(7 * exp(-3 * 0.6^x)) + c(0.05, -0.05)))
# the starting value when start is given and the fit when the response is on a wildly different scale
for (sc in c(1e-6, 1e6)) {
  ds <- data.frame(x = x, y = y * sc)
  out[[paste0("logis_scale", sc)]] <- gi(y ~ SSlogis(x, Asym, xmid, scal), ds)
}
dx <- data.frame(x = x * 1e6, y = y)
out$logis_xscale1e6 <- gi(y ~ SSlogis(x, Asym, xmid, scal), dx)
dx2 <- data.frame(x = x * 1e-6, y = y)
out$logis_xscale1e_6 <- gi(y ~ SSlogis(x, Asym, xmid, scal), dx2)
# the model functions: values and gradient attributes when called with names
out$ss_values <- list(logis = as.vector(SSlogis(c(1, 5, 9), 10, 5, 1.2)), micmen = as.vector(SSmicmen(c(1, 5, 9), 12, 2.5)),
  fol = as.vector(SSfol(4, c(1, 5, 9), -2.5, 0.4, -3)), weibull = as.vector(SSweibull(c(1, 5, 9), 10, 8, -3, 2)),
  asympOrig = as.vector(SSasympOrig(c(1, 5, 9), 6, -1)), gompertz = as.vector(SSgompertz(c(1, 5, 9), 7, 3, 0.6)))
out$version <- R.version.string
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
