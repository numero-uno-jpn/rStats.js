# 1.31.0 experiment 10: as experiment 9 (ss2) with a tight refit from the default fit's coefficients (tol 1e-10), to see how far the self-starting models: getInitial and the nls fit from them on designed data (noise-free and
# noisy), and what each one does at its edges. Public calls only (getInitial, nls, the SS functions, sortedXyData).
suppressPackageStartupMessages(library(jsonlite))
cap <- function(expr) {
  warns <- character(0)
  val <- withCallingHandlers(
    tryCatch(expr, error = function(e) structure(list(message = conditionMessage(e)), class = "caught")),
    warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") })
  if (inherits(val, "caught")) list(error = val$message, warnings = I(warns)) else list(value = val, warnings = I(warns))
}
run <- function(formula, data) {
  gi <- cap(as.list(getInitial(formula, data = data)))
  fit <- cap({ m <- nls(formula, data = data); list(coef = as.list(coef(m)), rss = deviance(m), df = df.residual(m), iter = m$convInfo$finIter, conv = m$convInfo$isConv, tol = m$convInfo$finTol, stop = m$convInfo$stopMessage, se = as.vector(summary(m)$coefficients[, 2])) })
  tight <- if (!is.null(gi$value)) cap({ m <- nls(formula, data = data, start = gi$value, control = nls.control(tol = 1e-10, warnOnly = TRUE, maxiter = 200)); list(coef = as.list(coef(m)), rss = deviance(m), iter = m$convInfo$finIter, conv = m$convInfo$isConv, se = as.vector(summary(m)$coefficients[, 2])) }) else NULL
  list(initial = gi, fit = fit, tight = tight)
}
out <- list()
set.seed(11)
noise <- function(n, s) rnorm(n, 0, s)
x <- seq(0.5, 10, length.out = 15)
# truth values
d <- data.frame(x = x)
d$logis0 <- 10 / (1 + exp((5 - x) / 1.2)); d$logis <- d$logis0 + noise(15, 0.15)
out$SSlogis_exact <- run(logis0 ~ SSlogis(x, Asym, xmid, scal), d)
out$SSlogis_noisy <- run(logis ~ SSlogis(x, Asym, xmid, scal), d)
d$asym0 <- 3 + (-2 - 3) * exp(-exp(-1) * x); d$asym <- d$asym0 + noise(15, 0.05)
out$SSasymp_exact <- run(asym0 ~ SSasymp(x, Asym, R0, lrc), d)
out$SSasymp_noisy <- run(asym ~ SSasymp(x, Asym, R0, lrc), d)
d$off0 <- 8 * (1 - exp(-exp(-0.5) * (x - 1))); d$off <- d$off0 + noise(15, 0.08)
out$SSasympOff_exact <- run(off0 ~ SSasympOff(x, Asym, lrc, c0), d)
out$SSasympOff_noisy <- run(off ~ SSasympOff(x, Asym, lrc, c0), d)
d$orig0 <- 6 * (1 - exp(-exp(-1) * x)); d$orig <- d$orig0 + noise(15, 0.08)
out$SSasympOrig_exact <- run(orig0 ~ SSasympOrig(x, Asym, lrc), d)
out$SSasympOrig_noisy <- run(orig ~ SSasympOrig(x, Asym, lrc), d)
tb <- seq(0.25, 12, length.out = 20); db <- data.frame(t = tb)
db$bi0 <- 4 * exp(-exp(0) * tb) + 1.5 * exp(-exp(-2) * tb); db$bi <- db$bi0 * (1 + noise(20, 0.01))
out$SSbiexp_exact <- run(bi0 ~ SSbiexp(t, A1, lrc1, A2, lrc2), db)
out$SSbiexp_noisy <- run(bi ~ SSbiexp(t, A1, lrc1, A2, lrc2), db)
tf <- c(0.25, 0.5, 1, 1.5, 2, 3, 4, 5, 7, 9, 12, 24); df <- data.frame(Time = tf, Dose = 4.0)
df$fol0 <- with(df, Dose * exp(-2.5) * exp(0.4) / (exp(-3) * (exp(0.4) - exp(-2.5))) * (exp(-exp(-2.5) * Time) - exp(-exp(0.4) * Time)))
df$fol <- df$fol0 * (1 + noise(12, 0.02))
out$SSfol_exact <- run(fol0 ~ SSfol(Dose, Time, lKe, lKa, lCl), df)
out$SSfol_noisy <- run(fol ~ SSfol(Dose, Time, lKe, lKa, lCl), df)
d$fpl0 <- 1 + (9 - 1) / (1 + exp((5 - x) / 1.5)); d$fpl <- d$fpl0 + noise(15, 0.1)
out$SSfpl_exact <- run(fpl0 ~ SSfpl(x, A, B, xmid, scal), d)
out$SSfpl_noisy <- run(fpl ~ SSfpl(x, A, B, xmid, scal), d)
d$gomp0 <- 7 * exp(-3 * 0.6^x); d$gomp <- d$gomp0 + noise(15, 0.05)
out$SSgompertz_exact <- run(gomp0 ~ SSgompertz(x, Asym, b2, b3), d)
out$SSgompertz_noisy <- run(gomp ~ SSgompertz(x, Asym, b2, b3), d)
d$mm0 <- 12 * x / (2.5 + x); d$mm <- d$mm0 + noise(15, 0.1)
out$SSmicmen_exact <- run(mm0 ~ SSmicmen(x, Vm, K), d)
out$SSmicmen_noisy <- run(mm ~ SSmicmen(x, Vm, K), d)
d$wb0 <- 10 - 8 * exp(-exp(-3) * x^2); d$wb <- d$wb0 + noise(15, 0.08)
out$SSweibull_exact <- run(wb0 ~ SSweibull(x, Asym, Drop, lrc, pwr), d)
out$SSweibull_noisy <- run(wb ~ SSweibull(x, Asym, Drop, lrc, pwr), d)
out$version <- R.version.string
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
