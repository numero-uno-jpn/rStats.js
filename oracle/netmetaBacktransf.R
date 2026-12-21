# oracle-platform: amd64
# netmeta's back transformation (backtransf) on rStats Studio's example with sm "OR", for test/fixtures/
# netmetaBacktransf.json (1.48.0 B9; the experiments experiments/w148/b9/03-netmeta-backtransf.R and 03b): the
# league tables' cells with backtransf TRUE and FALSE (rStats.js's defaults digits 2, "(", " to " and netmeta's), the
# exponentiated network matrices as print.netmeta shows them, and netsplit's exponentiated estimates and limits (its
# printout's nma, direct, indir. and RoR). test/netmetaExponentiate.test.ts checks rStats.js against them.
suppressPackageStartupMessages({ library(netmeta); library(jsonlite) })
g <- function(v) sprintf("%.17g", v)
TE <- c(0.2, 0.4, 0.1, 0.3); seTE <- c(0.1, 0.12, 0.15, 0.11)
t1 <- c("A", "A", "B", "A"); t2 <- c("B", "C", "C", "C"); s <- c("s1", "s2", "s3", "s4")
fit <- netmeta(TE, seTE, t1, t2, s, sm = "OR", reference.group = "A")
cells <- function(d) unname(lapply(seq_len(nrow(d)), function(i) unname(as.character(unlist(d[i, ])))))
out <- list(sm = fit$sm, sm_default = netmeta(TE, seTE, t1, t2, s)$sm, league = list())
for (bt in c(TRUE, FALSE)) {
  key <- if (bt) "bt" else "nobt"
  out$league[[paste0("random_", key)]] <- cells(netleague(fit, common = FALSE, random = TRUE, backtransf = bt, digits = 2, bracket = "(", separator = " to ")$random)
  out$league[[paste0("common_", key)]] <- cells(netleague(fit, common = TRUE, random = FALSE, backtransf = bt)$common)
}
out$exp <- lapply(setNames(nm = c("TE.common", "lower.common", "upper.common", "TE.random", "lower.random", "upper.random",
  "lower.predict", "upper.predict", "TE.direct.common", "TE.direct.random")), function(k) lapply(seq_len(nrow(fit[[k]])), function(i) g(exp(fit[[k]][i, ]))))
sp <- netsplit(fit)
part <- function(p) list(comparison = p$comparison, TE = g(exp(p$TE)), lower = g(exp(p$lower)), upper = g(exp(p$upper)), z = g(p$z), p = g(p$p))
out$netsplit <- lapply(setNames(nm = c("direct.random", "indirect.random", "compare.random", "direct.common", "indirect.common", "compare.common")), function(k) part(sp[[k]]))
writeLines(toJSON(out, auto_unbox = TRUE, digits = NA), file.path("/out", "netmetaBacktransf.json"))
