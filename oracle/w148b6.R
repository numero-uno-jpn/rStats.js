# oracle-image: rstats-oracle-amd64:4.6.2-w147
# oracle-platform: amd64
# 1.48.0 B6 (metafor): confint type "HT", leave1out and cumul of rma.mh and rma.peto, rma.mv's cvvc and dist = "gcd".
# The experiments: experiments/w148/b6/01-ht.R, 05-mh-cvvc-gcd.R, 06-mh-zero.R, 07-cvvc.R. Log: experiments/w148/b6/log.md.
suppressPackageStartupMessages({ library(metafor); library(jsonlite) })
out <- list()
num <- function(x) unname(as.numeric(x))
# --- confint type "HT"
bcg <- escalc(measure = "RR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = dat.bcg)
ht <- function(r, ...) { m <- confint(r, type = "HT", ...)$random; list(est = num(m[, 1]), lb = num(m[, 2]), ub = num(m[, 3])) }
out$ht <- list(
  DL = ht(rma(yi, vi, data = bcg, method = "DL")), REML = ht(rma(yi, vi, data = bcg, method = "REML")),
  HE = ht(rma(yi, vi, data = bcg, method = "HE")), REML90 = ht(rma(yi, vi, data = bcg, method = "REML"), level = 90),
  k4 = ht(rma(yi, vi, data = bcg[1:4, ], method = "DL")),
  small = ht(rma(c(0.1, 0.12, 0.09, 0.11, 0.1), c(.01, .01, .012, .011, .01), method = "DL")),
  yi = num(bcg$yi), vi = num(bcg$vi))
out$htMods <- tryCatch({ r <- rma(yi, vi, mods = ~ ablat, data = bcg); confint(r, type = "HT"); "no error" }, error = function(e) conditionMessage(e))
out$htEE <- tryCatch({ r <- rma(yi, vi, data = bcg, method = "EE"); confint(r, type = "HT"); "no error" }, error = function(e) conditionMessage(e))
# --- leave1out and cumul of rma.mh and rma.peto
steps <- function(d, k) { d <- as.data.frame(d); r <- list(rows = rownames(d)); for (nm in c(if (k) "k", "estimate", "se", "zval", "pval", "ci.lb", "ci.ub", "Q", "Qp", "I2", "H2")) r[[nm]] <- num(d[[nm]]); r }
z <- data.frame(ai = c(0, 3, 0, 10, 5, 7), bi = c(20, 17, 30, 0, 15, 13), ci = c(2, 5, 0, 12, 0, 4), di = c(18, 15, 30, 0, 20, 16))
fits <- list(
  bcgOR = rma.mh(measure = "OR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = dat.bcg),
  bcgRR = rma.mh(measure = "RR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = dat.bcg, level = 90),
  zOR = rma.mh(measure = "OR", ai = ai, bi = bi, ci = ci, di = di, data = z),
  zORif0 = rma.mh(measure = "OR", ai = ai, bi = bi, ci = ci, di = di, data = z, to = "if0all", drop00 = c(FALSE, FALSE)),
  zRD = rma.mh(measure = "RD", ai = ai, bi = bi, ci = ci, di = di, data = z, slab = letters[1:6]),
  hartIRR = rma.mh(measure = "IRR", x1i = x1i, t1i = t1i, x2i = x2i, t2i = t2i, data = dat.hart1999),
  hartIRD = rma.mh(measure = "IRD", x1i = x1i, t1i = t1i, x2i = x2i, t2i = t2i, data = dat.hart1999),
  bcgPeto = rma.peto(ai = tpos, bi = tneg, ci = cpos, di = cneg, data = dat.bcg),
  zPeto = rma.peto(ai = ai, bi = bi, ci = ci, di = di, data = z),
  two = rma.mh(measure = "OR", ai = ai, bi = bi, ci = ci, di = di, data = z[1:2, ]))
out$steps <- lapply(fits, function(f) list(leave1out = steps(leave1out(f), FALSE), cumul = steps(cumul(f), TRUE)))
out$steps$bcgORorder <- list(cumul = steps(cumul(fits$bcgOR, order = c(13:1)), TRUE))
out$steps$zORorder <- list(cumul = steps(cumul(fits$zORif0, order = c(3, 6, 1, 5, 2, 4)), TRUE))
out$stepsData <- list(z = as.list(z), bcg = as.list(dat.bcg[, c("tpos", "tneg", "cpos", "cneg")]), hart = as.list(dat.hart1999[, c("x1i", "t1i", "x2i", "t2i")]))
# --- cvvc
vv <- function(e) { w <- character(); f <- withCallingHandlers(e, warning = function(x) { w <<- c(w, conditionMessage(x)); invokeRestart("muffleWarning") }); list(warn = w, vvc = unname(as.matrix(f$vvc)), sigma2 = num(f$sigma2), tau2 = num(f$tau2), rho = num(f$rho), gamma2 = num(f$gamma2), phi = num(f$phi), names = colnames(f$vvc)) }
V <- bldiag(lapply(split(dat.berkey1998[c("v1i", "v2i")], dat.berkey1998$trial), as.matrix))
out$berkey <- list(yi = num(dat.berkey1998$yi), V = unname(V), outcome = as.character(dat.berkey1998$outcome), trial = as.character(dat.berkey1998$trial))
out$konst <- as.list(dat.konstantopoulos2011[c("district", "school", "yi", "vi")])
out$cvvc <- list(
  konstREML = vv(rma.mv(yi, vi, random = ~ 1 | district/school, data = dat.konstantopoulos2011, cvvc = TRUE)),
  konstML = vv(rma.mv(yi, vi, random = ~ 1 | district/school, data = dat.konstantopoulos2011, method = "ML", cvvc = TRUE)),
  konstFixed = vv(rma.mv(yi, vi, random = ~ 1 | district/school, data = dat.konstantopoulos2011, cvvc = TRUE, sigma2 = c(NA, 0.05))),
  konstVarcor = vv(rma.mv(yi, vi, random = ~ 1 | district/school, data = dat.konstantopoulos2011, cvvc = "varcor")),
  berkeyUN = vv(rma.mv(yi, V, mods = ~ outcome - 1, random = ~ outcome | trial, struct = "UN", data = dat.berkey1998, cvvc = TRUE)),
  berkeyCS = vv(rma.mv(yi, V, mods = ~ outcome - 1, random = ~ outcome | trial, struct = "CS", data = dat.berkey1998, cvvc = TRUE)),
  berkeyHCS = vv(rma.mv(yi, V, mods = ~ outcome - 1, random = ~ outcome | trial, struct = "HCS", data = dat.berkey1998, cvvc = TRUE)))
# --- gcd
lon <- c(2.3, 4.9, 13.4, 12.5, -3.7, 9.2, 16.4, 21.0, 19.0, 14.4, 6.1, 11.6, -0.1, 8.5, 18.1)
lat <- c(48.9, 52.4, 52.5, 41.9, 40.4, 45.5, 48.2, 52.2, 47.5, 50.1, 50.8, 48.1, 51.5, 47.4, 59.3)
g <- data.frame(one = 1, lon = lon, lat = lat, vi = seq(0.02, 0.06, length.out = 15))
g$yi <- 0.3 + 0.02 * (lon - 10) - 0.01 * (lat - 48) + c(0.1, -0.2, 0.15, -0.05, 0.2, -0.1, 0.05, 0.12, -0.15, 0.0, 0.08, -0.12, 0.18, -0.07, 0.03)
out$gcdData <- as.list(g)
gf <- function(e) { w <- character(); f <- withCallingHandlers(e, warning = function(x) { w <<- c(w, conditionMessage(x)); invokeRestart("muffleWarning") }); list(warn = w, tau2 = num(f$tau2), rho = num(f$rho), beta = num(f$beta), se = num(f$se), ll = num(f$fit.stats["ll", ]), vvc = if (is.matrix(f$vvc)) unname(f$vvc) else NULL) }
out$gcd <- list(
  SPEXP = gf(rma.mv(yi, vi, random = ~ lon + lat | one, struct = "SPEXP", data = g, dist = "gcd", cvvc = TRUE)),
  SPGAU = gf(rma.mv(yi, vi, random = ~ lon + lat | one, struct = "SPGAU", data = g, dist = "gcd")),
  euclid = gf(rma.mv(yi, vi, random = ~ lon + lat | one, struct = "SPEXP", data = g, cvvc = TRUE)))
# distances (from the exp(-d / 5000) correlations of a two-point fit with the range fixed), for the geodesic
pairs <- list(c(0,0,0,10), c(0,0,0,30), c(0,0,0,89), c(0,45,0,46), c(10,45,11,45), c(0,45,90,45), c(0,10,20,10), c(0,60,60,60), c(0,0,90,0), c(0,0,179,0), c(0,0,60,60), c(0,0,150,30))
out$gcdPairs <- lapply(pairs, function(p) {
  d <- data.frame(one = 1, yi = c(0.1, 0.4), vi = c(0.05, 0.06), lon = c(p[1], p[3]), lat = c(p[2], p[4]))
  f <- rma.mv(yi, vi, random = ~ lon + lat | one, struct = "SPEXP", data = d, dist = "gcd", rho = 5000, tau2 = 1, sigma2 = NULL)
  list(p = p, d = -5000 * log(f$G[1, 2]))
})
writeLines(toJSON(out, digits = NA, auto_unbox = TRUE, na = "string"), file.path("/out", "w148b6.json"))
