# 1.35.0 fuzz135-models, probe 2 (experiments/check135-models-log.md). Public calls only.
# A. predict(glm, se.fit = TRUE) fails in R ("singular matrix 'a' in solve") for x1 near 1e8 (1e8 + noise): the same
#    fits with x1 (and x4) shifted by -1e8 (exact) span the same model; their predictions (rStats.js's of the fuzz
#    case written in below) should agree with R's on the shifted data. Also predict without se.fit on the original.
# B. glm(gaussian(log)) and Gamma of a response near 1e-8: R stops after one iteration (|dev - dev_old| / (|dev| + 0.1)
#    < epsilon with a deviance near 1e-16); the same response times 2^27 (exact) gives the maximum likelihood fit,
#    whose intercept minus 27 log 2 (log link) should be the small response's.
# C. glm cases that differ without a known cause: R's fit, the deviance at rStats.js's coefficients, and R's fit
#    iterated to epsilon 1e-14.
suppressPackageStartupMessages(library(jsonlite))
num <- function(v) I(ifelse(is.na(v) & !is.nan(v), "NA", ifelse(is.nan(v), "NaN", sprintf("%.17g", v))))
run <- function(expr) tryCatch(suppressWarnings(expr), error = function(e) conditionMessage(e))
res <- list()

# A, case 1652: y ~ 0 + x1 + g {"family":"poisson","link":"log","epsilon":1e-8}
d <- data.frame(y = c(3, 8, 2, 8, 0, 1, 1, 6, 2, 6, 0, 5, 1, 3, 0, 1, 6, 1, 2, 11, 6, 5, 8, 5, 3, 10, 4, 6, 4, 2, 0, 9, 2, 5, 5, 2, 10, 9, 6, 4), x1 = c(99999999.554, 100000000.097, 100000000.648, 100000000.518, 99999998.427, 99999999.545, 99999998.639, 100000001.048, 99999998.039, 100000000.035, 100000000.623, 100000000.367, 99999999.421, 99999999.918, 99999998.732, 100000000.391, 99999999.038, 100000000.798, 100000000.511, 100000001.319, 99999999.121, 100000000.375, 100000002.281, 99999999.239, 100000000.215, 100000000.754, 100000000.317, 100000000.791, 100000000.117, 99999999.372, 99999999.86, 100000001.1, 99999999.471, 100000000.442, 99999999.271, 99999999.868, 100000001.267, 100000001.728, 100000000.536, 100000000.787), g = c("a", "b", "a", "b", "a", "b", "a", "b", "a", "a", "b", "a", "a", "b", "a", "b", "b", "a", "a", "a", "b", "a", "b", "b", "a", "b", "b", "a", "a", "b", "a", "b", "b", "b", "a", "a", "b", "b", "a", "b"), w = c(1, 2, 1, 3, 2, 3, 1, 3, 3, 2, 1, 3, 1, 3, 3, 3, 3, 1, 1, 2, 2, 2, 3, 1, 1, 1, 2, 1, 3, 3, 1, 3, 3, 2, 1, 2, 2, 2, 2, 1), stringsAsFactors = FALSE)
ds <- data.frame(y = c(3, 8, 2, 8, 0, 1, 1, 6, 2, 6, 0, 5, 1, 3, 0, 1, 6, 1, 2, 11, 6, 5, 8, 5, 3, 10, 4, 6, 4, 2, 0, 9, 2, 5, 5, 2, 10, 9, 6, 4), x1 = c(-0.44599999487400055, 0.09700000286102295, 0.6480000019073486, 0.5180000066757202, -1.5729999989271164, -0.45499999821186066, -1.3610000014305115, 1.047999992966652, -1.960999995470047, 0.034999996423721313, 0.6229999959468842, 0.3669999986886978, -0.5789999961853027, -0.0820000022649765, -1.2680000066757202, 0.39100000262260437, -0.9619999974966049, 0.7979999929666519, 0.511000007390976, 1.319000005722046, -0.8789999932050705, 0.375, 2.281000003218651, -0.761000007390976, 0.2150000035762787, 0.7539999932050705, 0.31700000166893005, 0.7909999936819077, 0.11699999868869781, -0.6280000060796738, -0.14000000059604645, 1.0999999940395355, -0.528999999165535, 0.44200000166893005, -0.7290000021457672, -0.13199999928474426, 1.2670000046491623, 1.7280000001192093, 0.5359999984502792, 0.7870000004768372), g = c("a", "b", "a", "b", "a", "b", "a", "b", "a", "a", "b", "a", "a", "b", "a", "b", "b", "a", "a", "a", "b", "a", "b", "b", "a", "b", "b", "a", "a", "b", "a", "b", "b", "b", "a", "a", "b", "b", "a", "b"), w = c(1, 2, 1, 3, 2, 3, 1, 3, 3, 2, 1, 3, 1, 3, 3, 3, 3, 1, 1, 2, 2, 2, 3, 1, 1, 1, 2, 1, 3, 3, 1, 3, 3, 2, 1, 2, 2, 2, 2, 1), stringsAsFactors = FALSE)
nd <- data.frame(x1 = c(100000000.424, 99999999.205, 99999999.205), g = c("b", "a", "a"), stringsAsFactors = FALSE)
nds <- data.frame(x1 = c(0.42399999499320984, -0.7950000017881393, -0.7950000017881393), g = c("b", "a", "a"), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ 0 + x1 + g, family = poisson(link = "log"), data = d, weights = w, control = glm.control(epsilon = 1e-8, maxit = 25)))
fs <- suppressWarnings(glm(y ~ 0 + x1 + g, family = poisson(link = "log"), data = ds, weights = w, control = glm.control(epsilon = 1e-8, maxit = 25)))
pr <- function(f, nd, se) if (is.null(nd)) predict(f, type = "link", se.fit = se) else predict(f, nd, type = "link", se.fit = se)
ps <- run(pr(fs, nds, TRUE)); p0 <- run(pr(f, nd, FALSE)); p1 <- run(pr(f, nd, TRUE))
res[["A1652"]] <- list(rankOrig = f$rank, rankShift = fs$rank, devOrig = num(f$deviance), devShift = num(fs$deviance),
  shiftedFit = if (is.list(ps)) num(ps$fit) else ps, shiftedSe = if (is.list(ps)) num(ps$se.fit) else ps,
  origNoSe = if (is.character(p0)) p0 else num(p0), origSe = if (is.character(p1)) p1 else "ok",
  jsFit = num(c(1.611795462667942, 0.9012580513954163, 0.9012580513954163)), jsSe = num(c(0.06668306955300767, 0.10677074209133151, 0.10677074209133151)))

# A, case 1653: y ~ x1 {"family":"gaussian","maxit":50}
d <- data.frame(y = c(1.92, 0.71, 0.977, 2.242, 1.152), x1 = c(100000000.592, 99999999.677, 99999999.192, 100000001, 99999999.495), stringsAsFactors = FALSE)
ds <- data.frame(y = c(1.92, 0.71, 0.977, 2.242, 1.152), x1 = c(0.5919999927282333, -0.3229999989271164, -0.80799999833107, 1, -0.5049999952316284), stringsAsFactors = FALSE)
nd <- data.frame(x1 = c(100000000.999, 99999998.939, 99999999.77), stringsAsFactors = FALSE)
nds <- data.frame(x1 = c(0.9989999979734421, -1.0610000044107437, -0.23000000417232513), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ x1, family = gaussian(link = "identity"), data = d, control = glm.control(epsilon = 1e-8, maxit = 50)))
fs <- suppressWarnings(glm(y ~ x1, family = gaussian(link = "identity"), data = ds, control = glm.control(epsilon = 1e-8, maxit = 50)))
pr <- function(f, nd, se) if (is.null(nd)) predict(f, type = "link", se.fit = se) else predict(f, nd, type = "link", se.fit = se)
ps <- run(pr(fs, nds, TRUE)); p0 <- run(pr(f, nd, FALSE)); p1 <- run(pr(f, nd, TRUE))
res[["A1653"]] <- list(rankOrig = f$rank, rankShift = fs$rank, devOrig = num(f$deviance), devShift = num(fs$deviance),
  shiftedFit = if (is.list(ps)) num(ps$fit) else ps, shiftedSe = if (is.list(ps)) num(ps$se.fit) else ps,
  origNoSe = if (is.character(p0)) p0 else num(p0), origSe = if (is.character(p1)) p1 else "ok",
  jsFit = num(c(2.185069352388382, 0.5807521641254425, 1.2279306054115295)), jsSe = num(c(0.2350519627713438, 0.24216772572775497, 0.13913154592058719)))

# A, case 1661: y ~ x1 {"family":"quasi","link":"inverse","variance":"mu^3","epsilon":1e-10,"maxit":25,"type":"response"}
d <- data.frame(y = c(351200000, 111800000.00000001, 58099999.99999999, 86800000, 430400000, 7500000), x1 = c(100000000.399, 99999999.923, 100000000.722, 99999998.906, 100000002.353, 99999998.859), stringsAsFactors = FALSE)
ds <- data.frame(y = c(351200000, 111800000.00000001, 58099999.99999999, 86800000, 430400000, 7500000), x1 = c(0.39900000393390656, -0.07700000703334808, 0.722000002861023, -1.0939999967813492, 2.3530000001192093, -1.1410000026226044), stringsAsFactors = FALSE)
nd <- NULL; nds <- NULL
f <- suppressWarnings(glm(y ~ x1, family = quasi(link = "inverse", variance = "mu^3"), data = d, control = glm.control(epsilon = 1e-10, maxit = 25)))
fs <- suppressWarnings(glm(y ~ x1, family = quasi(link = "inverse", variance = "mu^3"), data = ds, control = glm.control(epsilon = 1e-10, maxit = 25)))
pr <- function(f, nd, se) if (is.null(nd)) predict(f, type = "response", se.fit = se) else predict(f, nd, type = "response", se.fit = se)
ps <- run(pr(fs, nds, TRUE)); p0 <- run(pr(f, nd, FALSE)); p1 <- run(pr(f, nd, TRUE))
res[["A1661"]] <- list(rankOrig = f$rank, rankShift = fs$rank, devOrig = num(f$deviance), devShift = num(fs$deviance),
  shiftedFit = if (is.list(ps)) num(ps$fit) else ps, shiftedSe = if (is.list(ps)) num(ps$se.fit) else ps,
  origNoSe = if (is.character(p0)) p0 else num(p0), origSe = if (is.character(p1)) p1 else "ok",
  jsFit = num(c(126040797.5498417, 104413321.48348135, 146653664.45633247, 76402952.68308724, 841904635.9851068, 75467334.07075801)), jsSe = num(c(54965145.478427134, 45569199.03888927, 65990532.093587294, 35091837.27497953, 2353148251.155746, 34750371.39271593)))

# A, case 1663: y ~ x1 + g {"family":"inverse.gaussian","epsilon":0.000001,"type":"response"}
d <- data.frame(y = c(0.1, 3.023, 1.897, 1.426, 1.189, 2.502), x1 = c(99999998.508, 100000002.199, 100000000.188, 99999999.139, 100000001.15, 100000000.028), g = c("b", "a", "a", "b", "a", "a"), stringsAsFactors = FALSE)
ds <- data.frame(y = c(0.1, 3.023, 1.897, 1.426, 1.189, 2.502), x1 = c(-1.4919999986886978, 2.1990000009536743, 0.18799999356269836, -0.8610000014305115, 1.1500000059604645, 0.02799999713897705), g = c("b", "a", "a", "b", "a", "a"), stringsAsFactors = FALSE)
nd <- NULL; nds <- NULL
f <- suppressWarnings(glm(y ~ x1 + g, family = inverse.gaussian(link = "1/mu^2"), data = d, control = glm.control(epsilon = 0.000001, maxit = 25)))
fs <- suppressWarnings(glm(y ~ x1 + g, family = inverse.gaussian(link = "1/mu^2"), data = ds, control = glm.control(epsilon = 0.000001, maxit = 25)))
pr <- function(f, nd, se) if (is.null(nd)) predict(f, type = "response", se.fit = se) else predict(f, nd, type = "response", se.fit = se)
ps <- run(pr(fs, nds, TRUE)); p0 <- run(pr(f, nd, FALSE)); p1 <- run(pr(f, nd, TRUE))
res[["A1663"]] <- list(rankOrig = f$rank, rankShift = fs$rank, devOrig = num(f$deviance), devShift = num(fs$deviance),
  shiftedFit = if (is.list(ps)) num(ps$fit) else ps, shiftedSe = if (is.list(ps)) num(ps$se.fit) else ps,
  origNoSe = if (is.character(p0)) p0 else num(p0), origSe = if (is.character(p1)) p1 else "ok",
  jsFit = num(c(0.7579460201309295, 2.707412976350991, 1.8848410324490499, 0.7680539943917877, 2.171396478466386, 1.8473495137515026)), jsSe = num(c(0.3885475175780657, 3.5533859230775056, 1.3776948822094017, 0.40426005061661113, 1.3334601945054814, 1.4123733008836727)))

# A, case 1675: y ~ x1 + offset(o) {"family":"Gamma","epsilon":1e-10,"maxit":3,"type":"link"}
d <- data.frame(y = c(1.363e-8, 2.3e-10, 2.33e-9, 9.5e-10, 3.8200000000000005e-9, 7.32e-9, 1.11e-9, 1.863e-8, 4.71e-9, 5.6e-10, 6.776e-8, 3.6e-10), x1 = c(100000000.149, 99999999.338, 100000000.297, 100000000.457, 100000000.043, 99999999.752, 99999999.699, 99999999.53, 100000000.569, 99999999.057, 100000000.636, 99999999.569), o = c(-0.248, 0.466, 0.303, -0.085, 0.177, -0.36, -0.403, 0.471, 0.12, 0.448, 0.329, 0.37), w = c(3, 1, 1, 1, 3, 2, 1, 3, 3, 3, 1, 1), stringsAsFactors = FALSE)
ds <- data.frame(y = c(1.363e-8, 2.3e-10, 2.33e-9, 9.5e-10, 3.8200000000000005e-9, 7.32e-9, 1.11e-9, 1.863e-8, 4.71e-9, 5.6e-10, 6.776e-8, 3.6e-10), x1 = c(0.14900000393390656, -0.6620000004768372, 0.2970000058412552, 0.4570000022649765, 0.0429999977350235, -0.24799999594688416, -0.3009999990463257, -0.4699999988079071, 0.5690000057220459, -0.943000003695488, 0.636000007390976, -0.4309999942779541), o = c(-0.248, 0.466, 0.303, -0.085, 0.177, -0.36, -0.403, 0.471, 0.12, 0.448, 0.329, 0.37), w = c(3, 1, 1, 1, 3, 2, 1, 3, 3, 3, 1, 1), stringsAsFactors = FALSE)
nd <- NULL; nds <- NULL
f <- suppressWarnings(glm(y ~ x1 + offset(o), family = Gamma(link = "inverse"), data = d, weights = w, control = glm.control(epsilon = 1e-10, maxit = 3)))
fs <- suppressWarnings(glm(y ~ x1 + offset(o), family = Gamma(link = "inverse"), data = ds, weights = w, control = glm.control(epsilon = 1e-10, maxit = 3)))
pr <- function(f, nd, se) if (is.null(nd)) predict(f, type = "link", se.fit = se) else predict(f, nd, type = "link", se.fit = se)
ps <- run(pr(fs, nds, TRUE)); p0 <- run(pr(f, nd, FALSE)); p1 <- run(pr(f, nd, TRUE))
res[["A1675"]] <- list(rankOrig = f$rank, rankShift = fs$rank, devOrig = num(f$deviance), devShift = num(fs$deviance),
  shiftedFit = if (is.list(ps)) num(ps$fit) else ps, shiftedSe = if (is.list(ps)) num(ps$se.fit) else ps,
  origNoSe = if (is.character(p0)) p0 else num(p0), origSe = if (is.character(p1)) p1 else "ok",
  jsFit = num(c(94595857.752, 178844638.466, 79221236.303, 62600021.915, 105607414.177, 135837245.64, 141343023.597, 158899180.471, 50965172.12, 208035644.448, 44005038.329, 154847758.37)), jsSe = num(c(31166451.23560648, 78675670.22677602, 28340465.031228196, 29893976.681831185, 35221357.15697588, 51164859.71092554, 54492400.47231446, 65557442.04830851, 33545326.18902467, 98454753.952556, 36470799.622876704, 62954133.74089321)))

# A, case 1711: y ~ 0 + x1 + g {"family":"binomial","maxit":50}
d <- data.frame(y = c(0, 0, 0, 1, 0), x1 = c(99999999.115, 99999999.398, 99999999.535, 100000000.709, 99999999.271), g = c("a", "b", "a", "a", "b"), w = c(2.144, 0.607, 2.281, 0.327, 2.584), stringsAsFactors = FALSE)
ds <- data.frame(y = c(0, 0, 0, 1, 0), x1 = c(-0.885000005364418, -0.6019999980926514, -0.4650000035762787, 0.7090000063180923, -0.7290000021457672), g = c("a", "b", "a", "a", "b"), w = c(2.144, 0.607, 2.281, 0.327, 2.584), stringsAsFactors = FALSE)
nd <- data.frame(x1 = c(99999998.849, 99999999.129, 99999999.543), g = c("b", "b", "a"), stringsAsFactors = FALSE)
nds <- data.frame(x1 = c(-1.1509999930858612, -0.8710000067949295, -0.4570000022649765), g = c("b", "b", "a"), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ 0 + x1 + g, family = binomial(link = "logit"), data = d, weights = w, control = glm.control(epsilon = 1e-8, maxit = 50)))
fs <- suppressWarnings(glm(y ~ 0 + x1 + g, family = binomial(link = "logit"), data = ds, weights = w, control = glm.control(epsilon = 1e-8, maxit = 50)))
pr <- function(f, nd, se) if (is.null(nd)) predict(f, type = "link", se.fit = se) else predict(f, nd, type = "link", se.fit = se)
ps <- run(pr(fs, nds, TRUE)); p0 <- run(pr(f, nd, FALSE)); p1 <- run(pr(f, nd, TRUE))
res[["A1711"]] <- list(rankOrig = f$rank, rankShift = fs$rank, devOrig = num(f$deviance), devShift = num(fs$deviance),
  shiftedFit = if (is.list(ps)) num(ps$fit) else ps, shiftedSe = if (is.list(ps)) num(ps$se.fit) else ps,
  origNoSe = if (is.character(p0)) p0 else num(p0), origSe = if (is.character(p1)) p1 else "ok",
  jsFit = num(c(-45.14571475982666, -33.941776752471924, -23.51857089996338)), jsSe = num(c(101858.47738719, 87782.78564939833, 59896.79636195588)))

# A, case 1735: y ~ x1 + x2 + x4 {"family":"Gamma","link":"log","epsilon":1e-8,"maxit":50,"type":"link"}
d <- data.frame(y = c(4.695, 5.379, 1.355, 0.491, 1.463, 1.419, 0.341, 1.378, 0.209, 2.652, 1.305, 2.337, 0.593, 3.245, 0.383, 3.508, 2.115, 0.787, 2.027, 7.82), x1 = c(100000001.849, 100000000.773, 99999999.847, 99999999.834, 99999998.983, 100000000.411, 99999999.017, 99999999.917, 99999997.908, 99999999.968, 99999999.557, 100000001.195, 100000000.237, 100000000.023, 99999999.527, 99999999.555, 99999999.87, 99999997.66, 100000000.099, 100000000.633), x2 = c(0.854, -0.97, -0.016, -0.759, 0.767, -0.089, -1.041, -0.031, 1.029, -0.18, -1.353, -0.846, -1.827, 0.551, 0.273, -0.407, 1.101, -1.45, -0.325, 0.715), x4 = c(100000002.70300001, 99999999.803, 99999999.831, 99999999.075, 99999999.75, 100000000.322, 99999997.97600001, 99999999.88599999, 99999998.937, 99999999.78799999, 99999998.204, 100000000.34899999, 99999998.41, 100000000.574, 99999999.8, 99999999.148, 100000000.971, 99999996.21, 99999999.774, 100000001.348), stringsAsFactors = FALSE)
ds <- data.frame(y = c(4.695, 5.379, 1.355, 0.491, 1.463, 1.419, 0.341, 1.378, 0.209, 2.652, 1.305, 2.337, 0.593, 3.245, 0.383, 3.508, 2.115, 0.787, 2.027, 7.82), x1 = c(1.8490000069141388, 0.7730000019073486, -0.15299999713897705, -0.16599999368190765, -1.0170000046491623, 0.41099999845027924, -0.9829999953508377, -0.08300000429153442, -2.0919999927282333, -0.03200000524520874, -0.443000003695488, 1.1949999928474426, 0.2370000034570694, 0.023000001907348633, -0.47300000488758087, -0.4449999928474426, -0.12999999523162842, -2.3400000035762787, 0.0990000069141388, 0.6330000013113022), x2 = c(0.854, -0.97, -0.016, -0.759, 0.767, -0.089, -1.041, -0.031, 1.029, -0.18, -1.353, -0.846, -1.827, 0.551, 0.273, -0.407, 1.101, -1.45, -0.325, 0.715), x4 = c(2.703000009059906, -0.19699999690055847, -0.16899999976158142, -0.9249999970197678, -0.25, 0.32199999690055847, -2.0239999890327454, -0.11400000751018524, -1.0629999935626984, -0.2120000123977661, -1.7960000038146973, 0.3489999920129776, -1.5900000035762787, 0.5740000009536743, -0.20000000298023224, -0.8519999980926514, 0.971000000834465, -3.790000006556511, -0.22599999606609344, 1.3480000048875809), stringsAsFactors = FALSE)
nd <- data.frame(x1 = c(100000000.881, 100000000.668, 99999998.292), x2 = c(-0.141, 0.431, -0.818), x4 = c(100000000.74, 100000001.09899999, 99999997.47399999), stringsAsFactors = FALSE)
nds <- data.frame(x1 = c(0.8809999972581863, 0.6679999977350235, -1.7080000042915344), x2 = c(-0.141, 0.431, -0.818), x4 = c(0.739999994635582, 1.0989999920129776, -2.5260000079870224), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ x1 + x2 + x4, family = Gamma(link = "log"), data = d, control = glm.control(epsilon = 1e-8, maxit = 50)))
fs <- suppressWarnings(glm(y ~ x1 + x2 + x4, family = Gamma(link = "log"), data = ds, control = glm.control(epsilon = 1e-8, maxit = 50)))
pr <- function(f, nd, se) if (is.null(nd)) predict(f, type = "link", se.fit = se) else predict(f, nd, type = "link", se.fit = se)
ps <- run(pr(fs, nds, TRUE)); p0 <- run(pr(f, nd, FALSE)); p1 <- run(pr(f, nd, TRUE))
res[["A1735"]] <- list(rankOrig = f$rank, rankShift = fs$rank, devOrig = num(f$deviance), devShift = num(fs$deviance),
  shiftedFit = if (is.list(ps)) num(ps$fit) else ps, shiftedSe = if (is.list(ps)) num(ps$se.fit) else ps,
  origNoSe = if (is.character(p0)) p0 else num(p0), origSe = if (is.character(p1)) p1 else "ok",
  jsFit = num(c(1.2280829453503954, 1.1921468703392701, -0.4030226080473017)), jsSe = num(c(0.23450841810611228, 0.2353250610717032, 0.31745851218285165)))

# A, case 1756: cbind(s, f) ~ x1 {"family":"binomial","epsilon":1e-10}
d <- data.frame(s = c(2, 7, 2, 0, 5, 3, 2, 1, 1, 2, 3, 3, 2, 1, 1, 4, 2, 2, 4, 0), f = c(2, 0, 6, 4, 3, 1, 0, 2, 1, 0, 1, 2, 0, 0, 1, 4, 3, 5, 4, 3), x1 = c(100000000.68, 99999999.867, 99999999.387, 99999998.824, 99999999.193, 100000000.741, 99999999.926, 100000000.783, 99999999.538, 99999999.644, 100000000.177, 99999998.714, 100000000.506, 100000000.797, 100000000.741, 99999999.974, 99999999.569, 99999997.582, 99999999.199, 99999998.856), stringsAsFactors = FALSE)
ds <- data.frame(s = c(2, 7, 2, 0, 5, 3, 2, 1, 1, 2, 3, 3, 2, 1, 1, 4, 2, 2, 4, 0), f = c(2, 0, 6, 4, 3, 1, 0, 2, 1, 0, 1, 2, 0, 0, 1, 4, 3, 5, 4, 3), x1 = c(0.6800000071525574, -0.13300000131130219, -0.6130000054836273, -1.1759999990463257, -0.806999996304512, 0.7409999966621399, -0.07400000095367432, 0.7830000072717667, -0.4619999974966049, -0.35600000619888306, 0.1770000010728836, -1.2859999984502792, 0.5059999972581863, 0.7970000058412552, 0.7409999966621399, -0.025999993085861206, -0.4309999942779541, -2.4179999977350235, -0.8009999990463257, -1.143999993801117), stringsAsFactors = FALSE)
nd <- data.frame(x1 = c(99999999.864, 99999999.246, 99999999.659), stringsAsFactors = FALSE)
nds <- data.frame(x1 = c(-0.13600000739097595, -0.7539999932050705, -0.3410000056028366), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(cbind(s, f) ~ x1, family = binomial(link = "logit"), data = d, control = glm.control(epsilon = 1e-10, maxit = 25)))
fs <- suppressWarnings(glm(cbind(s, f) ~ x1, family = binomial(link = "logit"), data = ds, control = glm.control(epsilon = 1e-10, maxit = 25)))
pr <- function(f, nd, se) if (is.null(nd)) predict(f, type = "link", se.fit = se) else predict(f, nd, type = "link", se.fit = se)
ps <- run(pr(fs, nds, TRUE)); p0 <- run(pr(f, nd, FALSE)); p1 <- run(pr(f, nd, TRUE))
res[["A1756"]] <- list(rankOrig = f$rank, rankShift = fs$rank, devOrig = num(f$deviance), devShift = num(fs$deviance),
  shiftedFit = if (is.list(ps)) num(ps$fit) else ps, shiftedSe = if (is.list(ps)) num(ps$se.fit) else ps,
  origNoSe = if (is.character(p0)) p0 else num(p0), origSe = if (is.character(p1)) p1 else "ok",
  jsFit = num(c(0.3350634127855301, -0.06733441352844238, 0.2015819326043129)), jsSe = num(c(0.23911355140411256, 0.23345688654007457, 0.22263347901811248)))

# A, case 1758: y ~ x1 + I(x1^2) {"family":"gaussian","link":"log","epsilon":1e-10,"maxit":25}
d <- data.frame(y = c(1.852, 1.47, 3.901, 1.001, 2.58, 1.111, 1.105, 1.595, 3.921, 3.873, 2.628, 1.133, 1.897, 2.023, 1.678, 2.058, 1.665, 2.08, 1.052, 2.222), x1 = c(100000000.256, 99999998.062, 100000000.698, 100000000.595, 100000001.429, 100000000.132, 99999998.892, 100000000.46, 100000002.217, 100000000.458, 100000000.648, 99999998.072, 100000000.384, 100000000.565, 99999999.794, 99999998.836, 100000000.218, 100000000.415, 99999999.249, 99999999.852), stringsAsFactors = FALSE)
ds <- data.frame(y = c(1.852, 1.47, 3.901, 1.001, 2.58, 1.111, 1.105, 1.595, 3.921, 3.873, 2.628, 1.133, 1.897, 2.023, 1.678, 2.058, 1.665, 2.08, 1.052, 2.222), x1 = c(0.25599999725818634, -1.9379999935626984, 0.6979999989271164, 0.5949999988079071, 1.4290000051259995, 0.13199999928474426, -1.1079999953508377, 0.4599999934434891, 2.2169999927282333, 0.4580000042915344, 0.6480000019073486, -1.9280000030994415, 0.3840000033378601, 0.5649999976158142, -0.20600000023841858, -1.164000004529953, 0.21799999475479126, 0.4150000065565109, -0.7510000020265579, -0.14800000190734863), stringsAsFactors = FALSE)
nd <- data.frame(x1 = c(99999999.248, 99999999.939, 99999997.98), stringsAsFactors = FALSE)
nds <- data.frame(x1 = c(-0.7520000040531158, -0.06100000441074371, -2.019999995827675), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ x1 + I(x1^2), family = gaussian(link = "log"), data = d, control = glm.control(epsilon = 1e-10, maxit = 25)))
fs <- suppressWarnings(glm(y ~ x1 + I(x1^2), family = gaussian(link = "log"), data = ds, control = glm.control(epsilon = 1e-10, maxit = 25)))
pr <- function(f, nd, se) if (is.null(nd)) predict(f, type = "link", se.fit = se) else predict(f, nd, type = "link", se.fit = se)
ps <- run(pr(fs, nds, TRUE)); p0 <- run(pr(f, nd, FALSE)); p1 <- run(pr(f, nd, TRUE))
res[["A1758"]] <- list(rankOrig = f$rank, rankShift = fs$rank, devOrig = num(f$deviance), devShift = num(fs$deviance),
  shiftedFit = if (is.list(ps)) num(ps$fit) else ps, shiftedSe = if (is.list(ps)) num(ps$se.fit) else ps,
  origNoSe = if (is.character(p0)) p0 else num(p0), origSe = if (is.character(p1)) p1 else "ok",
  jsFit = num(c(0.4213628023862839, 0.6300204806029797, 0.038471437990665436)), jsSe = num(c(0.13713352221597722, 0.09555423431351952, 0.23130230523904743)))

# A, case 1770: y ~ 0 + x1 + g {"family":"quasi","link":"log","variance":"mu"}
d <- data.frame(y = c(6.21e-9, 1.5140000000000002e-8, 2.699e-8, 3.3500000000000002e-9, 3.1110000000000005e-8, 2.1150000000000004e-8, 4.301e-8, 5.8499999999999994e-9, 7.58e-9, 2.84e-8, 3.1640000000000004e-8, 3.327e-8), x1 = c(99999998.613, 99999999.69, 100000000.185, 99999999.576, 100000000.671, 100000000.092, 100000001.039, 100000000.981, 99999998.709, 99999998.493, 100000000.713, 99999999.278), g = c("b", "b", "b", "b", "b", "a", "a", "a", "a", "a", "b", "b"), stringsAsFactors = FALSE)
ds <- data.frame(y = c(6.21e-9, 1.5140000000000002e-8, 2.699e-8, 3.3500000000000002e-9, 3.1110000000000005e-8, 2.1150000000000004e-8, 4.301e-8, 5.8499999999999994e-9, 7.58e-9, 2.84e-8, 3.1640000000000004e-8, 3.327e-8), x1 = c(-1.3869999945163727, -0.3100000023841858, 0.1850000023841858, -0.42399999499320984, 0.6710000038146973, 0.09199999272823334, 1.039000004529953, 0.9810000061988831, -1.2909999936819077, -1.5069999992847443, 0.7129999995231628, -0.722000002861023), g = c("b", "b", "b", "b", "b", "a", "a", "a", "a", "a", "b", "b"), stringsAsFactors = FALSE)
nd <- data.frame(x1 = c(99999999.217, 100000000.632, 99999999.267), g = c("b", "b", "a"), stringsAsFactors = FALSE)
nds <- data.frame(x1 = c(-0.7830000072717667, 0.6319999992847443, -0.7329999953508377), g = c("b", "b", "a"), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ 0 + x1 + g, family = quasi(link = "log", variance = "mu"), data = d, control = glm.control(epsilon = 1e-8, maxit = 25)))
fs <- suppressWarnings(glm(y ~ 0 + x1 + g, family = quasi(link = "log", variance = "mu"), data = ds, control = glm.control(epsilon = 1e-8, maxit = 25)))
pr <- function(f, nd, se) if (is.null(nd)) predict(f, type = "link", se.fit = se) else predict(f, nd, type = "link", se.fit = se)
ps <- run(pr(fs, nds, TRUE)); p0 <- run(pr(f, nd, FALSE)); p1 <- run(pr(f, nd, TRUE))
res[["A1770"]] <- list(rankOrig = f$rank, rankShift = fs$rank, devOrig = num(f$deviance), devShift = num(fs$deviance),
  shiftedFit = if (is.list(ps)) num(ps$fit) else ps, shiftedSe = if (is.list(ps)) num(ps$se.fit) else ps,
  origNoSe = if (is.character(p0)) p0 else num(p0), origSe = if (is.character(p1)) p1 else "ok",
  jsFit = num(c(-17.85158099234104, -17.474113687872887, -17.8687843978405)), jsSe = num(c(0.29239490832981974, 0.28794438063211003, 0.3472899934058647)))

# B, case 1099: y ~ g {"family":"gaussian","link":"log","epsilon":1e-10,"maxit":50}
d <- data.frame(y = c(8.96e-9, 1.3580000000000001e-8, 1.669e-8, 8.7e-9, 9.280000000000001e-9, 1.24e-8, 9.68e-9, 2.2559999999999998e-8, 2.641e-8, 2.686e-8, 1.321e-8, 1.684e-8, 3.645e-8, 1.154e-8, 1.901e-8, 2.4060000000000002e-8, 2.1949999999999998e-8, 8.65e-9, 1.25e-8, 1.472e-8, 9.42e-9, 1.51e-8, 3.844e-8, 9.54e-9, 2.086e-8, 1.486e-8, 1.633e-8, 1.4070000000000001e-8, 2.0659999999999998e-8, 2.333e-8, 2.278e-8, 1.2130000000000002e-8, 2.366e-8, 1.635e-8, 1.7969999999999998e-8, 2.638e-8, 1.462e-8, 1.0469999999999999e-8, 1.6710000000000002e-8, 5e-8), g = c("a", "b", "b", "a", "b", "a", "b", "b", "a", "a", "a", "c", "c", "c", "b", "c", "b", "a", "a", "b", "c", "a", "b", "a", "b", "b", "a", "c", "c", "b", "a", "c", "c", "a", "c", "a", "a", "c", "a", "b"), stringsAsFactors = FALSE)
db <- data.frame(y = c(1.20259084288, 1.8226767462400002, 2.24009388032, 1.1676942336, 1.2455405158400001, 1.6642998272, 1.29922760704, 3.0279519436799998, 3.54469019648, 3.60508817408, 1.77301618688, 2.26022653952, 4.8922361856, 1.54887258112, 2.55147900928, 3.2292785356800002, 2.9460791295999997, 1.1609833472, 1.6777216, 1.97568495616, 1.26433099776, 2.0266876928, 5.15932946432, 1.28043712512, 2.79978180608, 1.99447543808, 2.19177549824, 1.8884434329600002, 2.7729382604799997, 3.13129959424, 3.05747984384, 1.6280610406400002, 3.17559144448, 2.1944598528, 2.4118925721599997, 3.54066366464, 1.96226318336, 1.4052596121599998, 2.2427782348800003, 6.7108864), g = c("a", "b", "b", "a", "b", "a", "b", "b", "a", "a", "a", "c", "c", "c", "b", "c", "b", "a", "a", "b", "c", "a", "b", "a", "b", "b", "a", "c", "c", "b", "a", "c", "c", "a", "c", "a", "a", "c", "a", "b"), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ g, family = gaussian(link = "log"), data = d, control = glm.control(epsilon = 1e-10, maxit = 50)))
fb <- suppressWarnings(glm(y ~ g, family = gaussian(link = "log"), data = db, control = glm.control(epsilon = 1e-10, maxit = 50)))
fe <- suppressWarnings(glm(y ~ g, family = gaussian(link = "log"), data = d, control = glm.control(epsilon = 1e-14, maxit = 100)))
res[["B1099"]] <- list(iter = f$iter, iterBig = fb$iter, iterTight = fe$iter, coef = num(coef(f)), coefBigBack = num(coef(fb) - c(27 * log(2), rep(0, length(coef(fb)) - 1))),
  coefTight = num(coef(fe)), dev = num(f$deviance), devTight = num(fe$deviance), jsCoef = num(c(-17.74865106185612, 0.4349698279140898, 0.15872980969879594)), jsIter = 1)

# B, case 1221: y ~ x1 {"family":"gaussian","link":"log","epsilon":1e-10,"maxit":25}
d <- data.frame(y = c(1.323e-8, 1.2529999999999999e-8, 1.2e-10, 2.0000000000000002e-11, 1.1619999999999999e-8, 1.0000000000000001e-11, 5.662e-8, 3.8e-10, 1.98e-9, 1.14e-9, 7.4e-10, 6.57e-9, 9.64e-9, 6.6e-10, 4.79e-9, 9.98e-9, 1.969e-8, 1.6700000000000002e-9, 1.5105000000000002e-7, 2.02e-9, 2.4e-10, 4.251e-8, 1.0000000000000001e-11, 3.847e-8, 6.700000000000001e-10, 1.309e-8, 3.3e-10, 8.72e-9, 8.85e-9, 2.37e-9, 2.4300000000000003e-8, 3.209e-8, 1.26e-9, 1.85e-9, 2.4689999999999998e-8, 5.41e-9, 4e-9, 1.359e-8, 3.73e-9, 9.26e-9), x1 = c(4, 3, 5, 4, 3, 2, 8, 3, 4, 7, 5, 3, 4, 4, 4, 4, 4, 5, 6, 4, 8, 9, 6, 6, 5, 9, 2, 3, 5, 2, 3, 6, 6, 3, 5, 4, 6, 5, 7, 4), o = c(0.149, -0.137, -0.262, -0.203, -0.264, 0.231, -0.329, -0.104, -0.392, 0.149, -0.41, 0.466, -0.292, 0.238, -0.145, -0.205, 0.037, 0.433, -0.224, -0.386, 0.303, -0.007, -0.354, -0.33, -0.306, 0.446, 0.276, 0.356, 0.055, -0.249, -0.352, -0.042, -0.121, -0.426, 0.492, 0.213, -0.392, -0.016, -0.489, -0.302), w = c(2.465, 0.967, 1.869, 0.564, 1.268, 0.329, 0.824, 1.061, 1.863, 0.968, 2.841, 2.529, 2.78, 2.195, 0.265, 0.884, 0.933, 0.598, 1.674, 2.332, 2.047, 2.437, 2.445, 1.075, 2.786, 1.206, 2.557, 0.776, 1.861, 1.56, 1.036, 2.091, 0.493, 0.79, 0.771, 1.151, 2.659, 1.284, 0.981, 0.462), stringsAsFactors = FALSE)
db <- data.frame(y = c(1.77570054144, 1.6817481318399998, 0.01610612736, 0.0026843545600000003, 1.5596099993599999, 0.0013421772800000001, 7.59940775936, 0.05100273664, 0.26575110144, 0.15300820992, 0.09932111872, 0.88181047296, 1.29385889792, 0.08858370048, 0.64290291712, 1.33949292544, 2.64274706432, 0.22414360576000003, 20.273587814400003, 0.27111981056, 0.03221225472, 5.70559561728, 0.0013421772800000001, 5.16335599616, 0.08992587776000001, 1.75691005952, 0.04429185024, 1.17037858816, 1.1878268928, 0.31809601536, 3.2614907904000003, 4.30704689152, 0.16911433728, 0.2483027968, 3.3138357043199997, 0.72611790848, 0.536870912, 1.82401892352, 0.50063212544, 1.24285616128), x1 = c(4, 3, 5, 4, 3, 2, 8, 3, 4, 7, 5, 3, 4, 4, 4, 4, 4, 5, 6, 4, 8, 9, 6, 6, 5, 9, 2, 3, 5, 2, 3, 6, 6, 3, 5, 4, 6, 5, 7, 4), o = c(0.149, -0.137, -0.262, -0.203, -0.264, 0.231, -0.329, -0.104, -0.392, 0.149, -0.41, 0.466, -0.292, 0.238, -0.145, -0.205, 0.037, 0.433, -0.224, -0.386, 0.303, -0.007, -0.354, -0.33, -0.306, 0.446, 0.276, 0.356, 0.055, -0.249, -0.352, -0.042, -0.121, -0.426, 0.492, 0.213, -0.392, -0.016, -0.489, -0.302), w = c(2.465, 0.967, 1.869, 0.564, 1.268, 0.329, 0.824, 1.061, 1.863, 0.968, 2.841, 2.529, 2.78, 2.195, 0.265, 0.884, 0.933, 0.598, 1.674, 2.332, 2.047, 2.437, 2.445, 1.075, 2.786, 1.206, 2.557, 0.776, 1.861, 1.56, 1.036, 2.091, 0.493, 0.79, 0.771, 1.151, 2.659, 1.284, 0.981, 0.462), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ x1, family = gaussian(link = "log"), data = d, weights = w, offset = o, control = glm.control(epsilon = 1e-10, maxit = 25)))
fb <- suppressWarnings(glm(y ~ x1, family = gaussian(link = "log"), data = db, weights = w, offset = o, control = glm.control(epsilon = 1e-10, maxit = 25)))
fe <- suppressWarnings(glm(y ~ x1, family = gaussian(link = "log"), data = d, weights = w, offset = o, control = glm.control(epsilon = 1e-14, maxit = 100)))
res[["B1221"]] <- list(iter = f$iter, iterBig = fb$iter, iterTight = fe$iter, coef = num(coef(f)), coefBigBack = num(coef(fb) - c(27 * log(2), rep(0, length(coef(fb)) - 1))),
  coefTight = num(coef(fe)), dev = num(f$deviance), devTight = num(fe$deviance), jsCoef = num(c(-15.537444271485047, -0.06307991908250014)), jsIter = 1)

# C, case 1458: y ~ x1 + x3 {"family":"binomial","link":"cauchit","epsilon":1e-8,"maxit":25,"type":"pearson"}
d <- data.frame(y = c(1, 0, 1, 1, 1, 0), x1 = c(100000000.945, 99999999.582, 99999999.747, 100000000.526, 100000001.082, 100000000.296), x3 = c(100000000.94399999, 99999999.582, 99999999.747, 100000000.527, 100000001.083, 100000000.297), w = c(1, 3, 1, 3, 2, 1), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ x1 + x3, family = binomial(link = "cauchit"), data = d, weights = w, control = glm.control(epsilon = 1e-8, maxit = 25)))
fe <- run(glm(y ~ x1 + x3, family = binomial(link = "cauchit"), data = d, weights = w, control = glm.control(epsilon = 1e-14, maxit = 500)))
eta <- c(3.3772717118263245, -1.5525066256523132, -0.9557250142097473, 1.861807942390442, 3.8727813959121704, 1.0299304723739624)
fj <- run(glm.fit(matrix(0, length(eta), 0), f$y, weights = f$prior.weights, offset = eta, family = f$family))
res[["C1458"]] <- list(converged = f$converged, iter = f$iter, coef = num(coef(f)), dev = num(f$deviance),
  devAtJs = if (is.list(fj)) num(fj$deviance) else fj, devTight = if (is.list(fe)) num(fe$deviance) else fe,
  coefTight = if (is.list(fe)) num(coef(fe)) else fe, jsCoef = num(c(-361685867.7030101, 3.6168586766235036, NA)), jsDev = num(8.284286820582656),
  jsIter = 12, jsConverged = TRUE)

# C, case 1594: y ~ x1 + x3 {"family":"Gamma","link":"inverse","epsilon":1e-8,"maxit":3}
d <- data.frame(y = c(0.812, 0.504, 0.192, 0.79, 0.58, 0.772, 2.94, 3.06), x1 = c(99999999.344, 99999999.613, 99999998.637, 100000000.37, 99999998.734, 100000000.327, 100000001.101, 100000001.315), x3 = c(99999999.343, 99999999.61400001, 99999998.638, 100000000.371, 99999998.734, 100000000.327, 100000001.101, 100000001.315), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ x1 + x3, family = Gamma(link = "inverse"), data = d, control = glm.control(epsilon = 1e-8, maxit = 3)))
fe <- run(glm(y ~ x1 + x3, family = Gamma(link = "inverse"), data = d, control = glm.control(epsilon = 1e-14, maxit = 500)))
eta <- c(1.8576694875955582, 1.6425120830535889, 2.4231575429439545, 1.0370319485664368, 2.345572903752327, 1.0714251399040222, 0.45234769582748413, 0.28118157386779785)
fj <- run(glm.fit(matrix(0, length(eta), 0), f$y, weights = f$prior.weights, offset = eta, family = f$family))
res[["C1594"]] <- list(converged = f$converged, iter = f$iter, coef = num(coef(f)), dev = num(f$deviance),
  devAtJs = if (is.list(fj)) num(fj$deviance) else fj, devTight = if (is.list(fe)) num(fe$deviance) else fe,
  coefTight = if (is.list(fe)) num(coef(fe)) else fe, jsCoef = num(c(79984167.38649844, -0.7998416605352507, NA)), jsDev = num(0.9765816485474987),
  jsIter = 3, jsConverged = FALSE)

# C, case 1516: y ~ x1 + offset(o) {"family":"quasi","link":"log","variance":"constant","epsilon":1e-10,"maxit":25,"type":"pearson"}
d <- data.frame(y = c(0.363, 0.493, 0.853, 7.757, 1.336, 0.089, 0.004, 1.101, 0.023, 3.608, 0.786, 1.417, 0.249, 1.784, 0.041), x1 = c(1.308, 0.723, 4.013, 0.282, 2.344, 3.276, 0.603, 1.978, 1.342, 1.746, 0.56, 18.538, 79.994, 0.785, 0.141), o = c(0.153, 0.466, 0.371, -0.25, -0.281, 0.257, 0.178, 0.203, 0.288, 0.153, 0.145, 0.308, -0.166, -0.371, -0.131), w = c(2, 3, 1, 3, 3, 2, 2, 3, 2, 3, 1, 2, 2, 2, 2), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ x1 + offset(o), family = quasi(link = "log", variance = "constant"), data = d, weights = w, control = glm.control(epsilon = 1e-10, maxit = 25)))
fe <- run(glm(y ~ x1 + offset(o), family = quasi(link = "log", variance = "constant"), data = d, weights = w, control = glm.control(epsilon = 1e-14, maxit = 500)))
eta <- c(0.1366138165099293, 0.9304555980264697, -1.8687657031520213, 0.5769363256312461, -1.1489282102441485, -1.376987253617508, 0.7410898096196061, -0.3640938648850823, 0.24366745655854077, -0.2234010558050186, 0.7434337354404799, -13.870615064737914, -64.85848262863618, 0.0424945887033491, 0.8118315242531814)
fj <- run(glm.fit(matrix(0, length(eta), 0), f$y, weights = f$prior.weights, offset = eta, family = f$family))
res[["C1516"]] <- list(converged = f$converged, iter = f$iter, coef = num(coef(f)), dev = num(f$deviance),
  devAtJs = if (is.list(fj)) num(fj$deviance) else fj, devTight = if (is.list(fe)) num(fe$deviance) else fe,
  coefTight = if (is.list(fe)) num(coef(fe)) else fe, jsCoef = num(c(1.0587267228751167, -0.8219517632761371)), jsDev = num(177.36755469314068),
  jsIter = 25, jsConverged = FALSE)

# C, case 1121: y ~ x2 + g:x1 {"family":"binomial","link":"cauchit","epsilon":0.000001}
d <- data.frame(y = c(1, 0, 0, 0, 1, 0), x1 = c(NA, -1.008, -0.474, 0.044, -0.047, -0.056), x2 = c(-0.091, 0.715, 1.529, 0.117, -0.248, 0.05), g = c("b", "b", "b", "a", "b", "a"), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ x2 + g:x1, family = binomial(link = "cauchit"), data = d, control = glm.control(epsilon = 0.000001, maxit = 25)))
fe <- run(glm(y ~ x2 + g:x1, family = binomial(link = "cauchit"), data = d, control = glm.control(epsilon = 1e-14, maxit = 500)))
eta <- c(-30094491.16173377, -125416515.38128087, -16710057.514257431, 13759088.35454497, -19735289.37248841)
fj <- run(glm.fit(matrix(0, length(eta), 0), f$y, weights = f$prior.weights, offset = eta, family = f$family))
res[["C1121"]] <- list(converged = f$converged, iter = f$iter, coef = num(coef(f)), dev = num(f$deviance),
  devAtJs = if (is.list(fj)) num(fj$deviance) else fj, devTight = if (is.list(fe)) num(fe$deviance) else fe,
  coefTight = if (is.list(fe)) num(coef(fe)) else fe, jsCoef = num(c(-10276577.412077669, -88717803.0141841, 89693246.60181314, -43269162.1086166)), jsDev = num(1.4285505253704247e-7),
  jsIter = 25, jsConverged = FALSE)

cat(toJSON(list(R = R.version.string, cases = res), auto_unbox = TRUE, digits = NA, na = "string"))
