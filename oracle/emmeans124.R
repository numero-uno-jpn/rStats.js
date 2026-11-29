# issue: 574
# oracle-platform: amd64
# Public outputs of emmeans 2.0.4 (R 4.6.2) for test/fixtures/emmeans124.json (1.24.0): the cases of
# experiments/emmeans124-delta.R, -delta2.R, -nest.R, -nest2.R, -excl.R, -edge.R and -edge2.R (experiments 1-3, 5 and 5b of
# experiments/emmeans124-log.md), whose behaviour they fix. Each is a copy of its experiment (oracle/_emmeans124-*.R,
# checked with scripts/r-experiment-check.mjs as the experiments), run in its own environment with its final cat()
# replaced, so that the fixture holds exactly the values of the experiments.
library(jsonlite)
fixture <- list(R = R.version.string, arch = R.version$arch)
for (nm in c("delta", "delta2", "nest", "nest2", "excl", "edge", "edge2")) {
  env <- new.env()
  env$cat <- function(...) invisible(NULL)
  sys.source(file.path("/oracle", paste0("_emmeans124-", nm, ".R")), envir = env)
  fixture[[nm]] <- env$out
}
writeLines(toJSON(fixture, auto_unbox = TRUE, digits = I(17), null = "null", na = "string"), "/out/emmeans124.json")
