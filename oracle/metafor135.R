# issue: none (1.35.0, the remaining parts of metafor)
# oracle-platform: amd64
# Public outputs of metafor 5.2.1 and metadat 1.6.0 (R 4.6.2) for test/fixtures/metafor135.json (1.35.0): the cases of
# experiments/feat135-metafor-*.R (the experiments of experiments/feat135-metafor-log.md) and of
# experiments/feat135-cr2-1.R (as cr2x1; experiments/feat135-cr2-log.md), whose behaviour they fix.
# Each is a copy of its experiment (oracle/_metafor135-*.R, checked with scripts/r-experiment-check.mjs as the
# experiments), run in the global environment (cleared between the copies) with its final cat() replaced, so that the
# fixture holds exactly the values of the experiments.
library(jsonlite)
suppressPackageStartupMessages({ library(metafor); library(sandwich) })
fixture <- list(R = R.version.string, arch = R.version$arch, metafor = as.character(packageVersion("metafor")))
NAMES <- c("est1", "est2", "est3", "est4", "vcalc1", "cr1", "cr2", "glmm1", "glmm2", "glmm3", "cr2x1")
for (nm in NAMES) {
  assign("cat", function(...) invisible(NULL), envir = globalenv())
  sys.source(file.path("/oracle", paste0("_metafor135-", nm, ".R")), envir = globalenv())
  fixture[[nm]] <- get("out", envir = globalenv())
  rm(list = setdiff(ls(globalenv()), c("fixture", "nm", "NAMES")), envir = globalenv())
}
writeLines(toJSON(fixture, auto_unbox = TRUE, digits = I(17), null = "null", na = "null"), "/out/metafor135.json")
