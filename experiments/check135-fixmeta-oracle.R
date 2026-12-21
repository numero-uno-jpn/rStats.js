# 1.34.1 fix of the meta-analysis errors (experiments/check135-fixmeta-log.md): R's values for the regression tests of
# test/fix135-meta.test.ts. The data and options are those of the cases of experiments/fuzz135-meta.R named in the
# comments (copied in by a generator), and of experiments/check135-meta-probe3.R and check135-fixmeta-probe1.R. Public
# calls only; the helpers are those of experiments/fuzz135-meta.R.
suppressPackageStartupMessages({ library(jsonlite); library(metafor); library(meta) })
num <- function(v) {
  v <- as.vector(v)
  if (is.logical(v) && !all(is.na(v))) return(I(v))
  v <- as.numeric(v)
  I(ifelse(is.na(v) & !is.nan(v), "NA", ifelse(is.nan(v), "NaN", ifelse(is.infinite(v), ifelse(v > 0, "Inf", "-Inf"), sprintf("%.17g", v)))))
}
run <- function(expr) {
  w <- character(0)
  out <- NULL
  printed <- capture.output(out <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "fzerr")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") }))
  if (inherits(out, "fzerr")) list(error = out[[1]], warnings = I(unique(w))) else list(value = out, warnings = I(unique(w)))
}
byrow <- function(m) as.vector(t(as.matrix(m)))
fields <- function(f, nm) { r <- list(); for (n in nm) if (!is.null(f[[n]])) r[[n]] <- num(f[[n]]); r }
tight <- function(sc) list(threshold = 1e-12 * sc^2, tol = 1e-12 * sc^2, maxiter = 1000)
fitrma <- function(al) do.call(function(...) rma(...), al)
rmav <- function(f) {
  r <- fields(f, c("tau2", "se.tau2", "QE", "QEp", "QM", "QMp", "I2", "H2", "R2", "k", "p"))
  r$beta <- num(f$beta); r[["se"]] <- num(f[["se"]]); r$zval <- num(f$zval); r$pval <- num(f$pval)
  r$ci.lb <- num(f$ci.lb); r$ci.ub <- num(f$ci.ub)
  r
}
mv <- function(m) fields(m, c("TE", "seTE", "k", "TE.common", "seTE.common", "statistic.common", "pval.common", "TE.random",
  "seTE.random", "statistic.random", "pval.random", "tau2", "lower.tau2", "upper.tau2", "tau", "lower.tau", "upper.tau", "I2", "H2"))
out <- list()
# fuzz case 444: rma
a <- list(yi = c(-0.01154, -0.005755), vi = c(0.0001852, 0.00041), method = "HE", test = "knha"); 
out[["rma444"]] <- run(rmav(fitrma(a)))
# fuzz case 492: rma
a <- list(yi = c(-0.02494, 0.07108, 0.2808, 0.3694), vi = c(0.02495, 0.03676, 0.03398, 0.0406), method = "ML", test = "t", level = 80); a$mods <- cbind(x = c(0.6, 0.02, 0.71, 0.65), x2 = c(0.15, 0.33, 0.7, 0.59))
out[["rma492"]] <- run(rmav(fitrma(a)))
# fuzz case 321: rma
a <- list(yi = c(0.0007758, -0.00001456, 0.0005596, 0.0001256, 0.00004182, 0.0003808, 0.0003104, 0.0002946, 0.0003972, 0.0005268, 0.0001366, 0.0007337, 0.0001026, 0.0004523, 0.0003592), vi = c(2.096e-7, 4.338e-8, 1.065e-7, 3.572e-8, 5.077e-8, 7.774e-9, 3.594e-8, 1.929e-7, 1.038e-8, 9.886e-8, 1.678e-8, 2.096e-7, 3.476e-8, 6.219e-9, 1.793e-7), method = "EE", level = 80); a$mods <- ~ x + g; a$data <- data.frame(x = c(-0.11, -1.1, -0.69, -0.35, -0.05, 0.88, -0.18, 0.63, 0.02, -0.32, -0.27, 1.1, 0.61, -0.53, -1.26), g = c("b", "b", "b", "b", "a", "a", "b", "c", "b", "b", "a", "b", "a", "c", "a"))
out[["rma321"]] <- run(rmav(fitrma(a)))
# fuzz case 676: rma
a <- list(yi = c(0.1787, 0.3892, 0.2629, 0.4243), vi = c(0.04953, 0.3631, 0.156, 0.1396), method = "EE", test = "z", level = 90, control = list(threshold = 1e-12, tol = 1e-12, maxiter = 1000)); a$mods <- ~ x + g; a$data <- data.frame(x = c(2.62, 0.01, 0.8, -0.1), g = c("a", "a", "c", "b"))
out[["rma676"]] <- run(rmav(fitrma(a)))
# fuzz case 411: rma
a <- list(yi = c(0.4124, 0.001633, 0.7324), vi = c(0.06409, 0.01074, 0.01613), method = "SJ", test = "z", level = 95); a$mods <- c(0.28, 1.43, 2.04)
out[["rma411"]] <- run(rmav(fitrma(a)))
# fuzz case 453: rma
a <- list(yi = c(-337.2, -1847, -1080, 489.9), vi = c(56090, 2100000, 7016000, 151.1), method = "HSk", test = "t", level = 95); a$mods <- ~ x + g; a$data <- data.frame(x = c(-0.4, 1.59, 1.26, -0.75), g = c("c", "a", "c", "c"))
out[["rma453"]] <- run(rmav(fitrma(a)))
# fuzz case 322: rma
a <- list(yi = c(0.4741, -0.02299), vi = c(0.01185, 0.1534), level = 95); a$mods <- c(0.39, 0.35)
out[["rma322"]] <- run(rmav(fitrma(a)))
# fuzz case 512: rma
a <- list(yi = c(0.0002567, 0.00009758), vi = c(1.199e-8, 3.26e-7), method = "EE", level = 80); a$mods <- ~ x + g; a$data <- data.frame(x = c(0.08, -1.35), g = c("a", "c"))
out[["rma512"]] <- run(rmav(fitrma(a)))
# fuzz case 743: confint.rma
a <- list(yi = c(0.03184, -1.017, -0.8092, 2.606, -1.689, -1.601, -0.9069, -1.769, -0.8197, -1.034), vi = c(4.183, 0.007554, 0.02186, 4.417, 0.2743, 0.3981, 0.0001478, 0.8289, 0.002937, 0.005311), method = "PM", test = "knha", level = 99, control = list(threshold = 1e-12, tol = 1e-12, maxiter = 1000)); a$mods <- c(-0.82, -0.24, 0.96, -2.63, 1.41, 2.06, -0.76, -3.34, 0.55, 0.28)
out[["confint743"]] <- run({ f <- fitrma(a); ci0 <- do.call(function(...) confint(f, control = list(tol = 1e-12), ...), list(type = "PL", level = 90)); list(random = num(byrow(ci0$random)), ci.null = ci0$ci.null, lb.sign = ci0$lb.sign, ub.sign = ci0$ub.sign) })
# fuzz case 807: confint.rma
a <- list(yi = c(0.002946, 0.1428, 0.4507, 0.03967), vi = c(0.1451, 0.002045, 0.04437, 0.001147), method = "HE", test = "knha", control = list(threshold = 1e-12, tol = 1e-12, maxiter = 1000)); a$mods <- cbind(x = c(-1.28, -0.58, 0.16, -0.5), x2 = c(0.88, 0.55, 0.2, 0.25))
out[["confint807"]] <- run({ f <- fitrma(a); ci0 <- do.call(function(...) confint(f, control = list(tol = 1e-12), ...), list(type = "PL")); list(random = num(byrow(ci0$random)), ci.null = ci0$ci.null, lb.sign = ci0$lb.sign, ub.sign = ci0$ub.sign) })
# fuzz case 895: confint.rma
a <- list(yi = c(0.4258, 0.3145, 1.323, 0.4024, 0.3171), vi = c(0.0927, 0.0001302, 5.118, 0.0841, 0.001881), method = "ML", level = 95); 
out[["confint895"]] <- run({ f <- fitrma(a); ci0 <- do.call(function(...) confint(f, control = list(tol = 1e-12), ...), list(type = "QP", level = 80)); list(random = num(byrow(ci0$random)), ci.null = ci0$ci.null, lb.sign = ci0$lb.sign, ub.sign = ci0$ub.sign) })
# fuzz case 907: predict.rma
a <- list(yi = c(0.3244, -0.6321, 1.668), vi = c(0.01014, 0.3783, 0.2431), test = "z"); a$mods <- c(1.04, 0.45, 0.69)
out[["predict907"]] <- run({ f <- fitrma(a); p <- do.call(function(...) predict(f, ...), list(predtype = "Riley")); list(pred = num(p$pred), se = num(p$se), pi.lb = num(p$pi.lb), pi.ub = num(p$pi.ub)) })
# fuzz case 1110: regtest
out[["regtest1110"]] <- run({ r <- do.call(function(...) regtest(c(-0.0009816, -0.001003, -0.0009933, -0.001096, -0.001127, -0.0009956), c(5.115e-9, 2.505e-9, 1.531e-9, 3.088e-9, 1.463e-10, 4.44e-9), ni = c(10, 10, 200, 29, 53, 44), ...), list(model = "lm", predictor = "vi")); list(zval = num(r$zval), pval = num(r$pval), est = num(r$est), ci.lb = num(r$ci.lb), ci.ub = num(r$ci.ub)) })
# fuzz case 40: escalc
out[["escalc40"]] <- run({ e <- escalc(measure = "RR", add = 0.5, to = "none", ai = c(10, 3, 10, 4, 0, 1, 3, 1, 1, 7, 2, 0), bi = c(149, 125, 174, 146, 60, 122, 153, 143, 51, 133, 13, 138), ci = c(3, 1, 3, 4, 1, 3, 1, 3, 0, 5, 0, 2), di = c(156, 127, 181, 146, 59, 120, 155, 141, 52, 135, 15, 136)); list(yi = num(e$yi), vi = num(e$vi)) })
# fuzz case 118: escalc
out[["escalc118"]] <- run({ e <- escalc(measure = "SMD", m1i = c(0.02057, 0.02163, 0.01863, 0.02125, 0.019260000000000003, 0.020739999999999998, 0.022, 0.02082, 0.020190000000000003, 0.02088, 0.01989, 0.020800000000000003, 0.01927, 0.0225, 0.021050000000000003, 0.02078, 0.021230000000000002, 0.02238, 0.02164, 0.02034, 0.020980000000000002, 0.02101, 0.02038, 0.01871, 0.02125, 0.01973, 0.02109, 0.019760000000000003, 0.0209, 0.019170000000000003), sd1i = c(0.00192, 0.00067, 0.0029, 0.0010500000000000002, 0.00234, 0.00075, 0.00227, 0.00079, 0.0016899999999999999, 0.00132, 0.00073, 0.0022400000000000002, 0.0013100000000000002, 0.00235, 0.00232, 0.00163, 0.00074, 0.0014, 0.00222, 0.0011, 0.00109, 0.00298, 0.00271, 0.00206, 0.00276, 0.00149, 0.0015500000000000002, 0.00175, 0.00091, 0.00296), n1i = c(6, 200, 2, 4, 2, 6, 5, 5, 3, 10, 3, 10, 50, 10, 200, 20, 200, 5, 200, 6, 50, 5, 10, 3, 50, 200, 2, 20, 50, 200), m2i = c(0.019559999999999998, 0.02086, 0.01797, 0.01983, 0.018510000000000002, 0.020239999999999998, 0.02076, 0.02045, 0.01907, 0.02004, 0.01905, 0.01939, 0.018850000000000002, 0.02112, 0.02022, 0.019670000000000003, 0.0195, 0.02088, 0.020390000000000002, 0.01955, 0.019899999999999998, 0.02002, 0.01897, 0.01784, 0.02027, 0.019260000000000003, 0.02025, 0.018920000000000003, 0.02027, 0.01871), sd2i = c(0.00235, 0.002, 0.00057, 0.0024900000000000005, 0.00122, 0.0011200000000000001, 0.00192, 0.00195, 0.00132, 0.00102, 0.00259, 0.0012, 0.00176, 0.0019, 0.0011, 0.00261, 0.00087, 0.00071, 0.00143, 0.00254, 0.0028799999999999997, 0.00284, 0.00176, 0.00133, 0.00093, 0.00067, 0.00057, 0.0018000000000000002, 0.00096, 0.00063), n2i = c(6, 5, 200, 20, 3, 2, 4, 20, 3, 200, 5, 2, 5, 20, 50, 3, 3, 10, 20, 2, 20, 50, 20, 50, 200, 20, 10, 4, 5, 200)); list(yi = num(e$yi), vi = num(e$vi)) })
# fuzz case 1243: rma.mh
out[["rmamh1243"]] <- run({ f <- rma.mh(x1i = c(21, 22, 1, 17, 5, 24, 16, 10, 1, 10, 12, 13, 21, 23, 3, 6, 6, 6, 18, 2, 5, 18, 3, 10, 5, 18, 19, 16, 16, 9, 0, 12, 13, 18, 5, 5, 3, 20, 17, 27), t1i = c(4360.6, 4795.9, 428.6, 3861.7, 1982.3, 4590.8, 2891.9, 3757.3, 1385.7, 1489.1, 3751, 3064.3, 4817.2, 3624.9, 455.5, 1477.9, 2367.6, 2250.7, 3828.6, 1035.4, 1118.3, 4020.7, 1569.3, 1929.2, 1573.7, 4107.8, 4732.9, 3512, 4055.2, 2416, 474.5, 4326.3, 4474.7, 4404, 798.2, 2612.9, 1700.7, 3575.4, 3141.9, 4742.6), x2i = c(0, 1, 2, 0, 1, 1, 0, 1, 0, 0, 0, 0, 2, 2, 0, 0, 2, 0, 2, 1, 0, 2, 2, 1, 2, 3, 0, 0, 1, 1, 0, 1, 2, 0, 1, 1, 0, 1, 0, 0), t2i = c(218, 479.1, 207.9, 324.1, 136.7, 385.8, 34, 421.3, 248.6, 55.6, 21.1, 195.7, 354.3, 397.6, 212.2, 469.1, 189.5, 137.5, 478, 251.5, 208, 241.7, 456, 224.6, 467.4, 409.4, 18.3, 164.6, 470.6, 472.2, 90.9, 301.5, 116.4, 71.9, 64.3, 95, 262.3, 445.7, 393.8, 471.5), measure = "IRD", add = 0, to = "all", drop00 = FALSE, level = 80); list(beta = num(f$beta), se = num(f$se), QE = num(f$QE), QEp = num(f$QEp), I2 = num(f$I2), H2 = num(f$H2), k = num(f$k)) })
# fuzz case 1304: rma.mh
out[["rmamh1304"]] <- run({ f <- rma.mh(x1i = c(1, 4, 1, 0, 0, 1, 2, 1, 0, 1, 0, 0, 1, 0, 1, 1, 3, 0, 1, 0), t1i = c(36.6, 40.8, 41.2, 5.9, 8.4, 21.2, 38.2, 15.7, 7.4, 36.8, 19.9, 5.8, 16.4, 40.5, 14.3, 20.9, 33.8, 18.4, 37.1, 46.2), x2i = c(1, 0, 0, 1, 0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0), t2i = c(12, 19.5, 47.4, 17.5, 41.6, 8.7, 23.7, 43, 9.8, 15.5, 11.8, 10.9, 25.8, 12.3, 26.6, 8.9, 6.2, 16.5, 24.1, 35.8), measure = "IRR", add = 0, drop00 = c(TRUE, TRUE), level = 99); list(beta = num(f$beta), se = num(f$se), QE = num(f$QE), QEp = num(f$QEp), I2 = num(f$I2), H2 = num(f$H2), k = num(f$k)) })
# fuzz case 1404: rma.peto
out[["rmapeto1404"]] <- run({ f <- rma.peto(ai = c(135, 65, 20, 52, 151, 59), bi = c(2, 2, 0, 0, 6, 0), ci = c(135, 64, 20, 50, 146, 59), di = c(2, 3, 0, 2, 11, 0), add = 0, drop00 = FALSE); list(beta = num(f$beta), se = num(f$se), QE = num(f$QE), QEp = num(f$QEp), I2 = num(f$I2), H2 = num(f$H2), k = num(f$k)) })
# fuzz case 1407: rma.peto
out[["rmapeto1407"]] <- run({ f <- rma.peto(ai = c(0, 0), bi = c(6, 7), ci = c(0, 2), di = c(6, 5), drop00 = c(FALSE, TRUE)); list(beta = num(f$beta), se = num(f$se), QE = num(f$QE), QEp = num(f$QEp), I2 = num(f$I2), H2 = num(f$H2), k = num(f$k)) })
# fuzz case 2322: metacor
out[["metacor2322"]] <- run(mv(do.call(function(...) metacor(c(0.365, 0.99, 0.699, 0.395, 0.652, 0.67, 0.562, 0.59, 0.496, 0.348, 0.581, 0.294, 0.194, 0.317, 0.671, 0.147, 0.596, 0.553, 0.654, 0.499, 0.591, 0.242, 0.33, 0.451, 0.502, 0.792, 0.438, 0.658, 0.156, 0.28, 0.436, 0.748, 0.347, 0.364, 0.667, 0.435, 0.665, 0.359, 0.483, 0.561), c(4, 1000, 20, 8, 20, 20, 8, 20, 8, 100, 5, 5, 100, 8, 5, 4, 100, 4, 100, 1000, 5, 20, 1000, 4, 8, 8, 20, 4, 8, 5, 5, 8, 100, 100, 4, 20, 8, 100, 100, 1000), control = tight(1), ...), list(sm = "COR", method.random.ci = "classic", method.tau.ci = "QP", level = 0.8, level.ma = 0.95, level.predict = 0.95, level.hetstat = 0.95))))
# fuzz case 1702: metabin
out[["metabin1702"]] <- run(mv(do.call(function(...) metabin(c(2, 2, 1, 3, 4, 0, 0, 2, 4, 1, 5, 2), c(58, 135, 116, 96, 97, 61, 90, 175, 187, 92, 82, 19), c(2, 2, 3, 3, 2, 1, 0, 3, 5, 3, 0, 0), c(58, 135, 116, 96, 97, 61, 90, 175, 187, 92, 82, 19), control = tight(1), ...), list(sm = "OR", method = "Inverse", incr = 0.1, allstudies = TRUE, MH.exact = TRUE, Q.Cochrane = TRUE, method.tau = "REML", method.random.ci = "classic", method.tau.ci = "QP", level = 0.8, level.ma = 0.8, level.hetstat = 0.95))))
# fuzz case 1727: metabin
out[["metabin1727"]] <- run(mv(do.call(function(...) metabin(c(26, 6, 11, 6, 43, 21, 17, 18, 63, 3), c(101, 50, 39, 133, 180, 118, 104, 104, 187, 80), c(56, 18, 17, 15, 36, 5, 24, 25, 62, 16), c(143, 74, 43, 136, 126, 28, 118, 87, 132, 124), control = tight(1), ...), list(sm = "RR", incr = 0.1, method.incr = "all", MH.exact = TRUE, method.tau = "DL", method.random.ci = "HK", level.ma = 0.8, level.predict = 0.9, level.hetstat = 0.99))))
# fuzz case 2485: metabias
out[["metabias2485"]] <- run({ r <- do.call(function(...) metabias(metagen(c(0.2045, -0.907, 1.344, 1.118, -0.3834, 2.239, -1.065, 0.9917, 0.4963, 0.6002, 0.7668, 0.9215, 0.1709, 0.1826, 0.19), c(0.19590814173994914, 0.18539147768977945, 0.1594992162990151, 0.1942421169571625, 0.20849460424672867, 0.15604486534327236, 0.2071231517720798, 0.21908902300206645, 0.221201265819163, 0.19768662069042506, 0.21426618958669144, 0.2075090359478353, 0.20600970850908945, 0.17725687574816384, 0.19788885769542458), method.tau = "DL", control = tight(1)), ...), list(method.bias = "Thompson")); list(statistic = num(r$statistic), pval = num(r$pval), estimate = num(r$estimate)) })
# fuzz case 2491: metabias
out[["metabias2491"]] <- run({ r <- do.call(function(...) metabias(metagen(c(-0.03785, 0.019, -0.06002, 0.05344, -0.0254, 0.002716, -0.01675, 0.03598, 0.005415, 0.03046, -0.05207, -0.04195, -0.01463, -0.01896, -0.08025, -0.0006123, 0.01941, 0.00854, 0.001114, 0.02864, -0.0182, 0.002417, 0.007161, 0.02189, -0.02021, -0.01038, -0.04699, 0.03023, 0.06705, -0.00788, 0.07355, -0.0207, 0.01623, -0.04043, 0.02976, 0.02192, 0.05191, -0.02208, 0.02363, -0.02774), c(0.15956190021430555, 0.22358443595205815, 0.22117866081518806, 0.1985698869416005, 0.21536016344718908, 0.1676305461424021, 0.17406895185529211, 0.18742998692845284, 0.2104043725781382, 0.19511535049810919, 0.21438283513378584, 0.20839865642561134, 0.21234406043023665, 0.16232683080747926, 0.20625227271475097, 0.1506983742447144, 0.19503845774615836, 0.14265342617687105, 0.20297783130184438, 0.17874562931719476, 0.1925876423865249, 0.19862024066041203, 0.1515255753990065, 0.18512158166999332, 0.20114671262538694, 0.16440802900101928, 0.15940514420808383, 0.16941074346097415, 0.19748417658131498, 0.176351920885484, 0.1728293956478469, 0.21354156504062624, 0.1953714411064217, 0.20203960007879643, 0.16941074346097415, 0.17835358140502813, 0.20007498594277098, 0.18949934036824506, 0.21563858652847825, 0.19639246421387965), method.tau = "REML", control = tight(1)), ...), list(method.bias = "Begg")); list(statistic = num(r$statistic), pval = num(r$pval), estimate = num(r$estimate)) })
# fuzz case 1564: metagen (BJ, slow before 1.34.1)
out[["metagen1564"]] <- run(mv(do.call(function(...) metagen(c(-0.9498, -0.9883, -0.6884, 0.117, -0.8696, -2.549, -1.413, -1.671, -1.441, -0.9655, -0.8942, -1.117, -0.9376, -0.6226, -1.534, -0.6798, 1.212, 0.585, -1.767, -2.538), c(0.6938299503480662, 0.05541660400998964, 0.03414674215792775, 1.7700282483621554, 0.24754797514825283, 0.9021086409075129, 0.8663140308225418, 0.21477895613863104, 0.3675595189897821, 0.2057668583615933, 0.5459853477887479, 0.012593649193144933, 0.021895204954510018, 0.5359104402789705, 0.4990991885387112, 0.14832396974191325, 1.7612495564229391, 1.1597413504743201, 0.471380949975707, 1.790809872655386), control = tight(max(c(0.6938299503480662, 0.05541660400998964, 0.03414674215792775, 1.7700282483621554, 0.24754797514825283, 0.9021086409075129, 0.8663140308225418, 0.21477895613863104, 0.3675595189897821, 0.2057668583615933, 0.5459853477887479, 0.012593649193144933, 0.021895204954510018, 0.5359104402789705, 0.4990991885387112, 0.14832396974191325, 1.7612495564229391, 1.1597413504743201, 0.471380949975707, 1.790809872655386))), ...), list(method.random.ci = "classic", method.tau.ci = "BJ", level = 0.8, level.ma = 0.9, level.predict = 0.8, level.hetstat = 0.9))))
# fuzz case 2755: metainf (40 studies, slow before 1.34.1)
out[["metainf2755"]] <- run({ r <- do.call(function(...) metainf(metagen(c(-1.411, -0.5376, 0.6327, 0.8976, 0.8644, 0.07555, 0.2128, 0.5232, 0.609, -0.3736, 0.2758, 0.01345, -0.1318, 0.1596, -1.243, 0.06292, 0.52, 0.3849, 0.8712, 0.165, 0.008356, -0.2812, 0.3169, -0.9074, 0.2837, 0.6231, 0.5433, 0.6774, -0.2383, 0.4909, -0.5892, 0.1221, 0.7912, 0.2712, -0.1645, 0.08258, -0.0156, -0.3861, -0.2743, 0.413), c(1.1708970919769166, 1.2037441588643327, 0.19962464777677127, 0.2609406062689362, 1.5604486534327235, 0.6837397165588672, 0.03638681079732051, 0.07733692520394123, 0.17919263377717287, 0.7615773105863908, 2.8146047679914137, 0.014896308267486948, 2.2739832892965595, 0.3888444419044716, 1.3011533345459327, 0.07426977851050856, 0.3402939905434711, 0.024791127445116325, 0.07562407024221851, 0.09054832963671941, 0.023432882878553375, 0.6121274377121156, 0.08941476388158726, 1.4808781178746615, 0.020743673734418405, 0.03514256678161116, 0.010019980039900279, 0.13126309458488322, 0.021526727572949864, 0.7682447526667526, 0.9910095862301231, 0.01805547008526779, 0.11949895397031725, 0.06872408602520662, 0.030394078370630028, 0.052459508194416006, 0.10029955134495866, 0.3641428291206625, 0.01761249556422939, 0.5257375771237967), method.tau = "DL"), ...), list(pooled = "random")); list(TE = num(r$TE), seTE = num(r$seTE), tau2 = num(r$tau2), I2 = num(r$I2)) })
# metabin(sm = "RR") with studies with all events in both groups (experiments/check135-meta-probe3.R)
out$metabinAllEvents <- run(mv(metabin(c(10, 5, 20), c(10, 20, 20), c(10, 8, 20), c(10, 20, 20), sm = "RR", method = "Inverse", control = tight(1))))
out$metabinAllEvents1 <- run(mv(metabin(c(10, 5, 20), c(10, 20, 20), c(10, 8, 20), c(10, 20, 20), sm = "RR", method = "Inverse", incr = 1, control = tight(1))))
# null.effect (experiments/check135-fixmeta-probe1.R)
ev <- c(3, 10, 25, 7, 0, 40); n <- c(20, 30, 60, 25, 15, 50)
for (s in c("PLOGIT", "PFT", "PAS", "PRAW", "PLN")) out[[paste0("metaprop_", s)]] <- run(mv(metaprop(ev, n, sm = s, method = "Inverse", null.effect = 0.3, control = tight(1))))
out$metaprop_default <- run(mv(metaprop(ev, n, sm = "PLOGIT", method = "Inverse", control = tight(1))))
out$metaprop_HK <- run(mv(metaprop(ev, n, sm = "PLOGIT", method = "Inverse", null.effect = 0.3, method.random.ci = "HK", control = tight(1))))
mn <- c(2.1, 3.4, 2.8, 4.0); sdv <- c(1.1, 0.9, 1.5, 1.2); nn <- c(20, 35, 15, 40)
for (s in c("MRAW", "MLN")) out[[paste0("metamean_", s)]] <- run(mv(metamean(nn, mn, sdv, sm = s, null.effect = 2.5, control = tight(1))))
out$metamean_default <- run(mv(metamean(nn, mn, sdv, control = tight(1))))
evr <- c(4, 12, 0, 30, 9); tm <- c(100, 150, 80, 400, 60)
for (s in c("IRLN", "IR", "IRS", "IRFT")) out[[paste0("metarate_", s)]] <- run(mv(metarate(evr, tm, sm = s, method = "Inverse", null.effect = 0.06, control = tight(1))))
out$metarate_default <- run(mv(metarate(evr, tm, method = "Inverse", control = tight(1))))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, pretty = TRUE))
