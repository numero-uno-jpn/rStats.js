# 1.34.0 X3b (experiments/check134-X3b-log.md): netmeta on degenerate networks: a tree (no closed loop, Q with 0 df),
# two treatments in one study, equal effects (Q 0), a single loop, a disconnected network, a standard error of 0,
# netsplit without indirect evidence, netrank of two treatments, decomp.design of a tree, netconnection of one
# comparison, pairwise with no events in an arm and in both arms. Each call records R's value, its warnings, or its
# error (time limit 60 s; printed output to stderr). One JSON document on stdout.
suppressPackageStartupMessages({ library(jsonlite); library(netmeta) })
num <- function(x) I(vapply(as.numeric(x), function(v) {
  if (is.nan(v)) "NaN" else if (is.na(v)) "NA" else if (is.infinite(v)) (if (v > 0) "Inf" else "-Inf") else sprintf("%.17g", v)
}, ""))
enc <- function(v) if (is.null(v)) NULL else if (is.list(v)) lapply(v, enc) else if (is.numeric(v)) num(v) else v
run <- function(expr) {
  w <- character(0)
  setTimeLimit(elapsed = 60, transient = TRUE)
  on.exit(setTimeLimit(elapsed = Inf))
  printed <- capture.output(v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "x3err")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") }))
  if (length(printed) > 0) message(paste(printed, collapse = "\n"))
  if (inherits(v, "x3err")) list(error = v[[1]], warnings = I(unique(w))) else list(value = enc(v), warnings = I(unique(w)))
}
out <- list(version = R.version.string)
nv <- function(nm) list(TE_common = as.vector(nm$TE.common), seTE_common = as.vector(nm$seTE.common), TE_random = as.vector(nm$TE.random),
  seTE_random = as.vector(nm$seTE.random), Q = nm$Q, df_Q = nm$df.Q, pval_Q = nm$pval.Q, tau2 = nm$tau^2, I2 = nm$I2, lower_I2 = nm$lower.I2,
  upper_I2 = nm$upper.I2, lower_predict = as.vector(nm$lower.predict), upper_predict = as.vector(nm$upper.predict))
nw <- function(TE, se, t1, t2, st) netmeta(TE, se, t1, t2, st, reference.group = "A")
message("netmeta")
tree <- list(TE = c(0.2, 0.5, 0.3), se = c(0.1, 0.2, 0.15), t1 = c("A", "A", "B"), t2 = c("B", "C", "D"), st = c("s1", "s2", "s3"))
loop <- list(TE = c(0.2, 0.5, 0.4), se = c(0.1, 0.2, 0.15), t1 = c("A", "A", "B"), t2 = c("B", "C", "C"), st = c("s1", "s2", "s3"))
equal <- list(TE = c(0.2, 0.2, 0.5, 0.5), se = c(0.1, 0.2, 0.15, 0.1), t1 = c("A", "A", "A", "A"), t2 = c("B", "B", "C", "C"), st = c("s1", "s2", "s3", "s4"))
out$netmeta <- list(
  tree = run(nv(do.call(nw, unname(tree)))),
  two = run(nv(nw(0.3, 0.1, "A", "B", "s1"))),
  two_studies = run(nv(nw(c(0.3, 0.3), c(0.1, 0.2), c("A", "A"), c("B", "B"), c("s1", "s2")))),
  equal = run(nv(do.call(nw, unname(equal)))),
  loop = run(nv(do.call(nw, unname(loop)))),
  consistent_loop = run(nv(nw(c(0.2, 0.5, 0.3), c(0.1, 0.2, 0.15), c("A", "A", "B"), c("B", "C", "C"), c("s1", "s2", "s3")))),
  disconnected = run(nv(nw(c(0.2, 0.5), c(0.1, 0.2), c("A", "C"), c("B", "D"), c("s1", "s2")))),
  se0 = run(nv(nw(c(0.2, 0.5, 0.4), c(0, 0.2, 0.15), c("A", "A", "B"), c("B", "C", "C"), c("s1", "s2", "s3")))))
# (flat: one entry per part and statistic; R's z of the direct and indirect estimates is NULL and left out)
nsAll <- function(sp) { o <- list()
  for (part in c("direct.random", "indirect.random", "compare.random", "direct.common", "indirect.common")) for (f in c("TE", "seTE", "z", "p"))
    if (!is.null(sp[[part]][[f]])) o[[paste0(gsub(".", "_", part, fixed = TRUE), "_", f)]] <- sp[[part]][[f]]
  o$prop_common <- sp$prop.common; o }
message("netsplit")
out$netsplit <- list(tree = run(nsAll(netsplit(do.call(nw, unname(tree))))), loop = run(nsAll(netsplit(do.call(nw, unname(loop))))),
  two_studies = run(nsAll(netsplit(nw(c(0.3, 0.3), c(0.1, 0.2), c("A", "A"), c("B", "B"), c("s1", "s2"))))))
message("netrank")
out$netrank <- list(
  two = run(list(P_common = unname(netrank(nw(0.3, 0.1, "A", "B", "s1"), common = TRUE, random = FALSE)$ranking.common))),
  zero_effect = run(list(P_common = unname(netrank(nw(c(0, 0), c(0.1, 0.2), c("A", "A"), c("B", "C"), c("s1", "s2")), common = TRUE, random = FALSE)$ranking.common))),
  tree = run(list(P_random = unname(netrank(do.call(nw, unname(tree)), common = FALSE, random = TRUE)$ranking.random))))
message("decomp")
dv <- function(dd) list(Q = dd$Q.decomp$Q, df = dd$Q.decomp$df, pval = dd$Q.decomp$pval)
out$decomp <- list(tree = run(dv(decomp.design(do.call(nw, unname(tree))))), loop = run(dv(decomp.design(do.call(nw, unname(loop))))),
  equal = run(dv(decomp.design(do.call(nw, unname(equal))))))
message("netconnection")
ncv <- function(nc) list(n_subnets = nc$n.subnets, k = nc$k, n = nc$n, D = as.vector(nc$D.matrix))
out$netconnection <- list(one = run(ncv(netconnection("A", "B", "s1"))), disconnected = run(ncv(netconnection(c("A", "C"), c("B", "D"), c("s1", "s2")))))
message("pairwise")
pwv <- function(p) list(TE = p$TE, seTE = p$seTE)
out$pairwise <- list(
  zero_arm = run(pwv(pairwise(treat = c("A", "B"), event = c(0, 5), n = c(20, 20), studlab = c("p1", "p1"), sm = "OR"))),
  zero_both = run(pwv(pairwise(treat = c("A", "B"), event = c(0, 0), n = c(20, 20), studlab = c("p1", "p1"), sm = "OR"))),
  all_both = run(pwv(pairwise(treat = c("A", "B"), event = c(20, 20), n = c(20, 20), studlab = c("p1", "p1"), sm = "RR"))),
  zero_rd = run(pwv(pairwise(treat = c("A", "B"), event = c(0, 0), n = c(20, 20), studlab = c("p1", "p1"), sm = "RD"))),
  sd0 = run(pwv(pairwise(treat = c("A", "B"), mean = c(5, 4), sd = c(0, 0), n = c(20, 20), studlab = c("p1", "p1"), sm = "MD"))))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, null = "null"), "\n")
