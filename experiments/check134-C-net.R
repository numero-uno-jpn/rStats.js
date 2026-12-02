# check134-C-net.R: which warnings netmeta gives (1.34.0, group C: warnings in every result), and the order of
# metamean's two warnings when both come. A network with loops, a star network (no loops: df.Q = 0), identical
# estimates (Q = 0), a three-arm study, netsplit/netrank/decomp.design/netmeasures/netleague on each, pairwise with zero
# and double-zero arms, netcomb/discomb, and the inputs netmeta drops (a missing TE, a zero seTE).
# Output: JSON on stdout (each call's warnings, or its error). Run on x86_64 R (rstats-oracle-amd64:4.6.2).
library(jsonlite)
suppressPackageStartupMessages({ library(netmeta); library(meta) })
out <- list(R = R.version.string, netmeta = as.character(packageVersion("netmeta")))
grab <- function(expr) {
  w <- character(0)
  r <- tryCatch(withCallingHandlers({ expr; list(ok = TRUE) },
                                    warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") }),
                error = function(e) list(error = conditionMessage(e)))
  r$warnings <- I(unique(w))
  r
}
loop <- data.frame(st = c("s1", "s2", "s3", "s4", "s5", "s6"), t1 = c("A", "A", "B", "A", "C", "B"), t2 = c("B", "C", "C", "D", "D", "D"),
                   TE = c(-0.3, -0.5, -0.15, -0.2, 0.25, 0.1), seTE = c(0.1, 0.12, 0.15, 0.11, 0.14, 0.13))
star <- data.frame(st = c("s1", "s2", "s3", "s4"), t1 = c("A", "A", "A", "A"), t2 = c("B", "C", "D", "B"),
                   TE = c(-0.3, -0.5, -0.2, -0.35), seTE = c(0.1, 0.12, 0.11, 0.13))
star1 <- data.frame(st = c("s1", "s2", "s3"), t1 = c("A", "A", "A"), t2 = c("B", "C", "D"), TE = c(-0.3, -0.5, -0.2), seTE = c(0.1, 0.12, 0.11))
consistent <- data.frame(st = c("s1", "s2", "s3"), t1 = c("A", "A", "B"), t2 = c("B", "C", "C"), TE = c(-0.3, -0.5, -0.2), seTE = c(0.1, 0.12, 0.11))
three <- data.frame(st = c("s1", "s1", "s1", "s2", "s3"), t1 = c("A", "A", "B", "A", "B"), t2 = c("B", "C", "C", "B", "C"),
                    TE = c(-0.3, -0.5, -0.2, -0.25, -0.1), seTE = c(0.1, 0.12, 0.11, 0.13, 0.12))
nets <- list(loop = loop, star = star, star1 = star1, consistent = consistent, three = three)
res <- list()
for (nm in names(nets)) {
  d <- nets[[nm]]
  nf <- NULL
  res[[paste("net", nm, sep = "_")]] <- grab(nf <- netmeta(d$TE, d$seTE, d$t1, d$t2, d$st, reference.group = "A"))
  if (is.null(nf)) next
  res[[paste("netrank", nm, sep = "_")]] <- grab(netrank(nf))
  res[[paste("netsplit", nm, sep = "_")]] <- grab(netsplit(nf))
  res[[paste("decomp", nm, sep = "_")]] <- grab(decomp.design(nf))
  res[[paste("measures", nm, sep = "_")]] <- grab(netmeasures(nf))
  res[[paste("league", nm, sep = "_")]] <- grab(netleague(nf))
  res[[paste("tau2", nm, sep = "_")]] <- grab(netmeta(d$TE, d$seTE, d$t1, d$t2, d$st, reference.group = "A", tau.preset = 0.01))
}
d <- loop
res$net_na <- grab(netmeta(c(NA, d$TE[-1]), d$seTE, d$t1, d$t2, d$st))
res$net_se0 <- grab(netmeta(d$TE, c(0, d$seTE[-1]), d$t1, d$t2, d$st))
res$net_disconnected <- grab(netmeta(c(-0.3, -0.2), c(0.1, 0.1), c("A", "C"), c("B", "D"), c("s1", "s2")))
res$net_same <- grab(netmeta(d$TE, d$seTE, d$t1, d$t1, d$st))
st <- c("p1", "p1", "p2", "p2", "p3", "p3", "p4", "p4")
tr <- c("A", "B", "A", "C", "B", "C", "A", "B")
ev <- c(10, 6, 0, 3, 0, 0, 5, 5); nn <- c(50, 48, 30, 32, 40, 42, 20, 20)
for (sm in c("OR", "RR", "RD")) res[[paste("pairwise", sm, sep = "_")]] <- grab(pairwise(treat = tr, event = ev, n = nn, studlab = st, sm = sm))
res$pairwise_allevents <- grab(pairwise(treat = tr, event = c(50, 48, 30, 32, 40, 42, 20, 20), n = nn, studlab = st, sm = "OR"))
res$pairwise_MD_sd0 <- grab(pairwise(treat = tr, mean = c(5, 4, 5, 4, 5, 4, 5, 4), sd = c(0, 1, 1, 1, 1, 1, 1, 1), n = nn, studlab = st, sm = "MD"))
res$netconnection <- grab(netconnection(c("A", "A", "C", "E", "F"), c("B", "C", "D", "F", "G"), paste0("x", 1:5)))
dc <- data.frame(stud = paste0("c", 1:9), t1 = c("A+B", "A+B", "A", "B", "A+C", "C", "A+C", "B+C", "A"),
                 t2 = c("P", "A", "P", "P", "P", "P", "A", "P", "B"), TE = c(-0.8, -0.35, -0.4, -0.45, -0.95, -0.25, -0.3, -0.2, 0.3),
                 seTE = c(0.2, 0.22, 0.18, 0.25, 0.21, 0.19, 0.24, 0.2, 0.23))
res$netcomb <- grab(netcomb(netmeta(dc$TE, dc$seTE, dc$t1, dc$t2, dc$stud, reference.group = "P"), inactive = "P"))
res$discomb <- grab(discomb(dc$TE, dc$seTE, dc$t1, dc$t2, dc$stud, inactive = "P"))
res$discomb_disc <- grab(discomb(c(-0.8, -0.4, -0.3), c(0.2, 0.2, 0.2), c("A+B", "A", "C"), c("P", "P", "D"), c("x1", "x2", "x3"), inactive = "P"))
# metamean: the order of the warnings of a negative mean (MLN) and an sd of 0
res$metamean_both <- grab(metamean(c(20, 30, 25), c(-5, 6, 5.5), c(1, 0, 1.2), sm = "MLN"))
res$metamean_both_same <- grab(metamean(c(20, 30, 25), c(-5, 6, 5.5), c(0, 1.5, 1.2), sm = "MLN"))
out$res <- res
cat(toJSON(out, auto_unbox = TRUE, digits = NA, pretty = TRUE))
