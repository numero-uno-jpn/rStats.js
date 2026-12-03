# check135-realdata probe 2 (experiments/check135-realdata-log.md, 2.): nls refitted with tol 1e-8 (probe 1's 1e-10 ran
# out of iterations: the relative-offset criterion cannot go below rounding); smooth.spline(cv = TRUE) on cars, its
# cross-validation criterion on a grid of spar around R's and rStats.js's choices (lambda 12219 and 7606).
suppressPackageStartupMessages(library(jsonlite))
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
    ctl <- nls.control(tol = 1e-8, maxiter = 1000)
    f0 <- if (is.null(s[[3]])) nls(fm, data = d) else nls(fm, data = d, start = s[[3]])
    f <- if (is.null(s[[3]])) nls(fm, data = d, control = ctl) else nls(fm, data = d, start = s[[3]], control = ctl)
    list(coef0 = num(coef(f0)), dev0 = num(deviance(f0)), coef = num(coef(f)), dev = num(deviance(f)),
      se = num(summary(f)$coefficients[, 2]), conv0 = num(f0$convInfo$finTol), conv = num(f$convInfo$finTol))
  }))
}
sp <- seq(1.2, 1.6, by = 0.005)
out$cars <- run({
  f <- smooth.spline(cars$speed, cars$dist, cv = TRUE)
  cr <- vapply(sp, function(s) smooth.spline(cars$speed, cars$dist, cv = TRUE, spar = s)$cv.crit, 0)
  lam <- vapply(sp, function(s) smooth.spline(cars$speed, cars$dist, cv = TRUE, spar = s)$lambda, 0)
  list(spar = num(f$spar), lambda = num(f$lambda), cv.crit = num(f$cv.crit), grid = num(sp), grid.lambda = num(lam), grid.crit = num(cr))
})
cat(toJSON(list(R = R.version.string, out = out), auto_unbox = TRUE, digits = NA, null = "null", na = "string"))
