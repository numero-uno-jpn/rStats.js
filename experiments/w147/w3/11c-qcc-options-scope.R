# UNRESOLVED-qcc-1: where qcc.options(run.length = ...) set inside a function takes effect. Public calls only.
suppressPackageStartupMessages(library(qcc))
x12 <- c(5.1, 4.2, 6.3, 5.5, 4.9, 5.0, 6.1, 5.2, 4.8, 5.6, 5.3, 5.9)
runs <- function() qcc(x12, type = "xbar.one", center = 1, plot = FALSE)$violations$violating.runs
f_lit <- function() { qcc.options(run.length = 16); r <- runs(); qcc.options(run.length = 7); r }
f_var <- function(rl) { qcc.options(run.length = rl); r <- runs(); qcc.options(run.length = 7); r }
f_show <- function(rl) { qcc.options(run.length = rl); o <- unlist(qcc.options("run.length")); qcc.options(run.length = 7); o }
f_prom <- function(rl, expr) { qcc.options(run.length = rl); on.exit(qcc.options(run.length = 7)); expr }
cat("literal inside:", f_lit(), "\n")
cat("variable inside:", f_var(16), "\n")
cat("option seen inside:", f_show(16), "\n")
cat("promise:", f_prom(16, runs()), "\n")
cat("promise, forced value:", f_prom(16, { r <- runs(); r }), "\n")
cat("global 16:", { qcc.options(run.length = 16); r <- runs(); qcc.options(run.length = 7); r }, "\n")
