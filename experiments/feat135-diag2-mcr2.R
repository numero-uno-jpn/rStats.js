# 1.35.0 diagnosis, agreement and power, part 2 (experiments/feat135-diag2-log.md): mcr's LinReg, WLinReg, PaBaLarge,
# PBequi and TS on designed data: ties in x, repeated points, a negative correlation, an even number of slopes with
# both slope measures, negative and zero values, 3 to 5 points, and the resampling intervals with a seed.
suppressPackageStartupMessages(library(mcr))
p <- function(...) cat(..., "\n")
f <- function(v) paste(sprintf("%.17g", v), collapse = " ")
run <- function(lab, x, y, ...) {
  w <- character(0)
  r <- withCallingHandlers(tryCatch(mcreg(x, y, ...), error = function(e) conditionMessage(e)),
    warning = function(w0) { w <<- c(w, conditionMessage(w0)); invokeRestart("muffleWarning") })
  p("==", lab)
  if (is.character(r)) { p("error", r); return(invisible()) }
  p("para", f(r@para)); if (.hasSlot(r, "xmean")) p("xmean", f(r@xmean))
  if (length(w)) p("warnings", paste(unique(w), collapse = " | "))
  if (.hasSlot(r, "B1") && length(r@B1)) { p("B1", f(head(r@B1, 5))); p("B0", f(head(r@B0, 5))); p("nsamples", r@nsamples) }
  if (.hasSlot(r, "B1jack") && length(r@B1jack)) p("B1jack", f(r@B1jack))
}
xt <- c(1, 2, 2, 3, 4, 4, 5, 6, 7, 8)
yt <- c(1.1, 1.9, 2.4, 3.2, 3.9, 4.4, 5.3, 5.8, 7.4, 7.9)
xn <- c(1, 2, 3, 4, 5, 6, 7, 8)
yn <- c(8.2, 7.1, 6.3, 4.8, 4.1, 3.2, 1.7, 1.1)
xe <- c(1, 2, 3, 4, 5)                 # 10 slopes: even
ye <- c(1.2, 1.8, 3.3, 3.9, 5.2)
xd <- c(1, 2, 2, 3, 4, 5, 5, 6)        # a repeated point (2, 2.1) twice
yd <- c(1, 2.1, 2.1, 2.8, 4.2, 5.1, 4.9, 6.3)
for (m in c("LinReg", "WLinReg", "PaBaLarge", "PBequi", "TS")) {
  run(paste("ties", m), xt, yt, method.reg = m, method.ci = "analytical")
  run(paste("neg", m), xn, yn, method.reg = m, method.ci = "analytical")
  run(paste("even radian", m), xe, ye, method.reg = m, method.ci = "analytical")
  run(paste("even tangent", m), xe, ye, method.reg = m, method.ci = "analytical", slope.measure = "tangent")
  run(paste("dup", m), xd, yd, method.reg = m, method.ci = "analytical")
  run(paste("n3", m), c(1, 2, 3), c(1.1, 2.3, 2.9), method.reg = m, method.ci = "analytical")
  run(paste("n4", m), c(1, 2, 3, 4), c(1.1, 2.3, 2.9, 4.2), method.reg = m, method.ci = "analytical")
  run(paste("zero", m), c(0, 1, 2, 3, 4), c(0.1, 1.2, 1.8, 3.1, 4.3), method.reg = m, method.ci = "analytical")
  run(paste("negative", m), c(-1, 1, 2, 3, 4), c(-0.9, 1.2, 1.8, 3.1, 4.3), method.reg = m, method.ci = "analytical")
  run(paste("jack", m), xt, yt, method.reg = m, method.ci = "jackknife")
  run(paste("boot quantile", m), xt, yt, method.reg = m, method.ci = "bootstrap", nsamples = 50, rng.seed = 7)
  run(paste("boot Student", m), xt, yt, method.reg = m, method.ci = "bootstrap", nsamples = 50, rng.seed = 7,
      method.bootstrap.ci = "Student")
  run(paste("boot BCa", m), xt, yt, method.reg = m, method.ci = "bootstrap", nsamples = 50, rng.seed = 7,
      method.bootstrap.ci = "BCa")
  run(paste("boot tBoot", m), xt, yt, method.reg = m, method.ci = "bootstrap", nsamples = 50, rng.seed = 7,
      method.bootstrap.ci = "tBoot")
  run(paste("nested tBoot", m), xt, yt, method.reg = m, method.ci = "nestedbootstrap", nsamples = 20, nnested = 5,
      rng.seed = 7, method.bootstrap.ci = "tBoot")
}
for (nb in c(10, 100, 1000, 1e4)) run(paste("PaBaLarge NBins", nb), xt, yt, method.reg = "PaBaLarge", method.ci = "analytical", NBins = nb)
run("PaBaLarge NBins 1e9", xt, yt, method.reg = "PaBaLarge", method.ci = "analytical", NBins = 1e9)
run("PaBa ties", xt, yt, method.reg = "PaBa", method.ci = "analytical")
run("PaBa neg", xn, yn, method.reg = "PaBa", method.ci = "analytical")
run("PaBaLarge alpha 0.1", xt, yt, method.reg = "PaBaLarge", method.ci = "analytical", alpha = 0.1)
run("TS alpha 0.1", xt, yt, method.reg = "TS", method.ci = "analytical", alpha = 0.1)
run("PBequi methodlarge F", xt, yt, method.reg = "PBequi", method.ci = "analytical", methodlarge = FALSE)
run("TS methodlarge F", xt, yt, method.reg = "TS", method.ci = "analytical", methodlarge = FALSE)
