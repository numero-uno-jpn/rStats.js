# 1.35.0 check135-meta probe 3 (experiments/check135-meta-log.md): designed checks of three explanations of the triage of
# experiments/fuzz135-meta.R: regtest at the scale 1e-3 (R's error) against the same data times 1000 (and rStats.js's
# z, written in here), metabin(sm = "RR") with studies with only events, and whether trimfill of a meta object takes
# method.tau. Public calls only.
suppressPackageStartupMessages({ library(jsonlite); library(metafor); library(meta) })
out <- list()
n17 <- function(v) sprintf("%.17g", v)
yi <- c(-0.002824, -0.001945, -0.001136, -0.001537, 0.0006436, -0.001401, -0.002293, -0.0009433, -0.0008973, 0.0005536, -0.001788, 0.000001056, -0.003089, -0.001472, -0.001439); vi <- c(3.369e-8, 3.666e-8, 2.659e-8, 4.287e-8, 4.997e-8, 4.33e-8, 4.24e-8, 4.283e-8, 2.237e-8, 2.617e-8, 4.07e-8, 3.124e-8, 2.561e-8, 2.997e-8, 3.384e-8)
r1 <- tryCatch(regtest(rma(yi * 1, vi * 1^2, method = "REML"))$zval, error = function(e) conditionMessage(e)); r1000 <- regtest(rma(yi * 1000, vi * 1000^2, method = "REML"))
out$regtest1091 <- list(scale1 = r1, scale1000_z = n17(r1000$zval), scale1000_p = n17(r1000$pval), js_z = n17(0.20117071508335602), js_p = n17(0.8405650893529693))
yi <- c(-0.001106, -0.001075, -0.001113, -0.0008786, -0.001161, -0.001007, -0.001113, -0.001145, -0.001193, -0.0008523, -0.0008859, -0.001195, -0.0005336, -0.0008775, -0.001047); vi <- c(4.24e-8, 2.46e-8, 2.887e-8, 2.863e-8, 3.242e-8, 2.416e-8, 3.803e-8, 2.823e-8, 2.972e-8, 3.548e-8, 4.545e-8, 2.817e-8, 4.508e-8, 4.317e-8, 2.554e-8)
r1 <- tryCatch(regtest(yi * 1, vi * 1^2, model = "rma")$zval, error = function(e) conditionMessage(e)); r1000 <- regtest(yi * 1000, vi * 1000^2, model = "rma")
out$regtest1073 <- list(scale1 = r1, scale1000_z = n17(r1000$zval), scale1000_p = n17(r1000$pval), js_z = n17(1.6775538397971197), js_p = n17(0.09343423056496557))
m <- metabin(c(10, 5, 20), c(10, 20, 20), c(10, 8, 20), c(10, 20, 20), sm = "RR", method = "Inverse")
m2 <- metabin(c(10, 5, 20), c(10, 20, 20), c(10, 8, 20), c(10, 20, 20), sm = "RR", method = "Inverse", incr = 1)
out$allEventsRR <- list(TE = n17(m$TE), seTE = n17(m$seTE), k = m$k, seTE_incr1 = n17(m2$seTE), manual_incr05 = n17(sqrt(1 / 10.5 - 1 / 11 + 1 / 10.5 - 1 / 11)))
te <- c(0.2879, 0.2968, 0.2725, 0.2799, 0.2585, 0.3016, 0.34, 0.3243, 0.3002, 0.3676); se0 <- c(0.18141113527013716, 0.19449935732541637, 0.18422811946062956, 0.1584929020492716, 0.1584613517549311, 0.19733220720399394, 0.17334935823359715, 0.20818261214616363, 0.21059439688652687, 0.21293191400069647)
m <- metagen(te, se0); mdl <- metagen(te, se0, method.tau = "SJ")
out$trimfill <- list(given = n17(trimfill(m, method.tau = "SJ")$tau2), plain = n17(trimfill(m)$tau2), objectSJ = n17(trimfill(mdl)$tau2))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, pretty = TRUE))
