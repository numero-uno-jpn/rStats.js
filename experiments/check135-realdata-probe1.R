# check135-realdata probe 1 (experiments/check135-realdata-log.md, 2.): the fits of fuzz135-realdata that differ from
# rStats.js by small amounts, refitted by R with tighter tolerances of its public options (do they move to rStats.js's
# values?): arima with optim's reltol 1e-14, ar(method = "mle") against arima's ML fit of the same order, HoltWinters and
# StructTS with L-BFGS-B's factr 10, nls with tol 1e-10, rma(method = "PM") with tol 1e-12; loess's statistics with
# statistics = "exact"; smooth.spline(cv = TRUE) on cars at rStats.js's lambda; supsmu(span = 0.3) on data without tied x.
suppressPackageStartupMessages({ library(jsonlite); library(metafor) })
num <- function(v) {
  v <- as.vector(v)
  I(ifelse(is.na(v) & !is.nan(v), "NA", ifelse(is.nan(v), "NaN", sprintf("%.17g", as.double(v)))))
}
run <- function(expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "fzerr")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") })
  if (inherits(v, "fzerr")) list(error = v[[1]], warnings = I(unique(w))) else list(value = v, warnings = I(unique(w)))
}
out <- list()

# 1. loess with exact statistics
SM <- list(cars = cars[, c("speed", "dist")], women = women[, c("height", "weight")], faithful = faithful[, c("eruptions", "waiting")],
  quakes = quakes[, c("depth", "mag")], airquality = na.omit(airquality[, c("Temp", "Ozone")]),
  LifeCycleSavings = LifeCycleSavings[, c("dpi", "sr")])
LO <- list(list(), list(span = 0.5, degree = 1), list(family = "symmetric"), list(surface = "direct"), list(span = 0.9, degree = 0))
out$loess <- list()
for (nm in names(SM)) for (k in seq_along(LO)) {
  x <- SM[[nm]][[1]]; y <- SM[[nm]][[2]]
  out$loess[[length(out$loess) + 1]] <- list(data = nm, k = k, r = run({
    f <- do.call(function(...) loess(y ~ x, statistics = "exact", ...), LO[[k]])
    list(s = num(f$s), enp = num(f$enp), one.delta = num(f$one.delta), two.delta = num(f$two.delta), trace.hat = num(f$trace.hat))
  }))
}

# 2. arima with a tight reltol (the cases that differed), the log-likelihoods of the default and the tight fit
TS <- list(presidents = presidents, lh = lh, LakeHuron = LakeHuron, BJsales = BJsales, WWWusage = WWWusage, Nile = Nile,
  nhtemp = nhtemp, lynx = lynx, sunspot.year = sunspot.year, USAccDeaths = USAccDeaths, ldeaths = ldeaths,
  JohnsonJohnson = log(JohnsonJohnson), co2 = co2, discoveries = discoveries)
AR <- list(
  list("presidents", c(1, 0, 0), NULL, NULL), list("presidents", c(3, 0, 0), NULL, NULL), list("presidents", c(1, 0, 1), NULL, "ML"),
  list("lh", c(1, 0, 1), NULL, NULL), list("LakeHuron", c(2, 0, 0), NULL, NULL), list("LakeHuron", c(1, 1, 1), NULL, NULL),
  list("BJsales", c(0, 1, 1), NULL, NULL), list("BJsales", c(1, 1, 1), NULL, NULL), list("BJsales", c(0, 2, 2), NULL, NULL),
  list("WWWusage", c(3, 1, 0), NULL, NULL), list("WWWusage", c(1, 1, 1), NULL, NULL), list("Nile", c(0, 1, 1), NULL, NULL),
  list("nhtemp", c(1, 0, 0), NULL, NULL), list("lynx", c(2, 0, 0), NULL, NULL), list("sunspot.year", c(2, 0, 0), NULL, NULL),
  list("sunspot.year", c(9, 0, 0), NULL, NULL), list("USAccDeaths", c(0, 1, 1), c(0, 1, 1), NULL),
  list("ldeaths", c(1, 0, 0), c(1, 1, 0), NULL), list("JohnsonJohnson", c(0, 1, 1), c(0, 1, 1), NULL),
  list("co2", c(1, 1, 1), c(0, 1, 1), NULL))
out$arima <- list()
for (s in AR) {
  x <- TS[[s[[1]]]]
  args <- list(order = s[[2]])
  if (!is.null(s[[3]])) args$seasonal <- list(order = s[[3]])
  if (!is.null(s[[4]])) args$method <- s[[4]]
  out$arima[[length(out$arima) + 1]] <- list(data = s[[1]], order = s[[2]], seasonal = s[[3]], r = run({
    f0 <- do.call(function(...) arima(x, ...), args)
    f1 <- do.call(function(...) arima(x, optim.control = list(reltol = 1e-14, maxit = 2000), ...), args)
    list(coef0 = num(coef(f0)), loglik0 = num(f0$loglik), coef = num(coef(f1)), loglik = num(f1$loglik), sigma2 = num(f1$sigma2))
  }))
}
# (with xreg)
out$arima[[length(out$arima) + 1]] <- list(data = "LakeHuron", xreg = "time", r = run({
  f0 <- arima(LakeHuron, order = c(2, 0, 0), xreg = time(LakeHuron) - 1920)
  f1 <- arima(LakeHuron, order = c(2, 0, 0), xreg = time(LakeHuron) - 1920, optim.control = list(reltol = 1e-14, maxit = 2000))
  list(coef0 = num(coef(f0)), loglik0 = num(f0$loglik), coef = num(coef(f1)), loglik = num(f1$loglik))
}))

# 3. ar(method = "mle"): R's order and coefficients, and arima's ML fit of that order with a tight reltol
out$ar <- list()
for (nm in c("lh", "sunspot.year", "lynx", "LakeHuron", "discoveries", "nhtemp", "WWWusage")) {
  x <- if (nm == "lynx") log10(lynx) else TS[[nm]]
  out$ar[[length(out$ar) + 1]] <- list(data = nm, r = run({
    a <- ar(x, method = "mle", order.max = 10)
    f <- arima(x, order = c(a$order, 0, 0), method = "ML", optim.control = list(reltol = 1e-14, maxit = 2000))
    list(order = num(a$order), ar = num(a$ar), x.mean = num(a$x.mean), arima = num(coef(f)), loglik = num(f$loglik),
      sigma2 = num(f$sigma2), var.pred = num(a$var.pred))
  }))
}

# 4. HoltWinters and StructTS with factr 10
out$HoltWinters <- list(
  USAccDeaths = run({ f <- HoltWinters(USAccDeaths, optim.control = list(factr = 10))
    list(alpha = num(f$alpha), beta = num(f$beta), gamma = num(f$gamma), SSE = num(f$SSE), SSE0 = num(HoltWinters(USAccDeaths)$SSE)) }),
  JohnsonJohnson = run({ f <- HoltWinters(JohnsonJohnson, seasonal = "multiplicative", optim.control = list(factr = 10))
    list(alpha = num(f$alpha), beta = num(f$beta), gamma = num(f$gamma), SSE = num(f$SSE),
      SSE0 = num(HoltWinters(JohnsonJohnson, seasonal = "multiplicative")$SSE)) }))
out$StructTS <- run({ f <- StructTS(Nile, type = "level", optim.control = list(factr = 10))
  list(coef = num(f$coef), loglik = num(f$loglik), loglik0 = num(StructTS(Nile, type = "level")$loglik)) })

# 5. nls with tol 1e-10
D <- list(Puromycin = Puromycin, DNase1 = DNase[DNase$Run == "1", ], Orange = Orange, Loblolly = Loblolly,
  Theoph1 = Theoph[Theoph$Subject == "1", ], Indometh1 = Indometh[Indometh$Subject == "1", ],
  ChickWeight1 = ChickWeight[ChickWeight$Chick == "1", ], cars = cars)
NLS <- list(
  list("Puromycin", "rate ~ Vm * conc / (K + conc)", list(Vm = 200, K = 0.1)),
  list("DNase1", "density ~ SSlogis(log(conc), Asym, xmid, scal)", NULL),
  list("DNase1", "density ~ SSfpl(log(conc), A, B, xmid, scal)", NULL),
  list("Orange", "circumference ~ SSlogis(age, Asym, xmid, scal)", NULL),
  list("Loblolly", "height ~ SSasymp(age, Asym, R0, lrc)", NULL),
  list("Theoph1", "conc ~ SSfol(Dose, Time, lKe, lKa, lCl)", NULL),
  list("Indometh1", "conc ~ SSbiexp(time, A1, lrc1, A2, lrc2)", NULL),
  list("ChickWeight1", "weight ~ SSlogis(Time, Asym, xmid, scal)", NULL),
  list("cars", "dist ~ a * speed^b", list(a = 1, b = 1.5)))
out$nls <- list()
for (s in NLS) {
  d <- D[[s[[1]]]]; fm <- as.formula(s[[2]])
  out$nls[[length(out$nls) + 1]] <- list(data = s[[1]], formula = s[[2]], r = run({
    ctl <- nls.control(tol = 1e-10, maxiter = 1000, minFactor = 1e-10)
    f0 <- if (is.null(s[[3]])) nls(fm, data = d) else nls(fm, data = d, start = s[[3]])
    f <- if (is.null(s[[3]])) nls(fm, data = d, control = ctl) else nls(fm, data = d, start = s[[3]], control = ctl)
    list(coef0 = num(coef(f0)), dev0 = num(deviance(f0)), coef = num(coef(f)), dev = num(deviance(f)),
      se = num(summary(f)$coefficients[, 2]))
  }))
}

# 6. rma(method = "PM") with uniroot's tolerance 1e-12
hk <- metadat::dat.hackshaw1998
out$rmaPM <- run({ f0 <- rma(hk$yi, hk$vi, method = "PM"); f <- rma(hk$yi, hk$vi, method = "PM", control = list(tol = 1e-12))
  list(tau2_0 = num(f0$tau2), tau2 = num(f$tau2), beta = num(f$beta), se.tau2 = num(f$se.tau2)) })

# 7. smooth.spline(cv = TRUE) on cars: R's fit, and the fit at rStats.js's lambda (7606.043412324978)
out$smoothSpline <- run({
  f <- smooth.spline(cars$speed, cars$dist, cv = TRUE)
  g <- smooth.spline(cars$speed, cars$dist, cv = TRUE, lambda = 7606.043412324978)
  list(lambda = num(f$lambda), df = num(f$df), cv.crit = num(f$cv.crit), lambda.js = num(g$lambda), df.js = num(g$df), cv.crit.js = num(g$cv.crit))
})

# 8. supsmu(span = 0.3) without tied x: the first row of each x value kept
out$supsmu <- list()
for (nm in c("faithful", "quakes", "airquality")) {
  d <- SM[[nm]]; keep <- !duplicated(d[[1]]); x <- d[[1]][keep]; y <- d[[2]][keep]
  out$supsmu[[nm]] <- run({ s <- supsmu(x, y, span = 0.3); list(x = num(s$x), y = num(s$y), xin = num(x), yin = num(y)) })
}

cat(toJSON(list(R = R.version.string, out = out), auto_unbox = TRUE, digits = NA, null = "null", na = "string"))
