# issue: none (1.35.0, the unresolved mixed-model cases explained with the outside reader's answer:
# briefs/features-1.35/mixfix-done.ja.md)
# oracle-platform: amd64
# Public outputs of lme4, lmerTest, emmeans and pbkrtest (R 4.6.2) for test/fixtures/mixfix135.json: the cases of
# experiments/feat135-mixfix-*.R (experiments/feat135-mixfix-log.md). Each is a copy of its experiment
# (oracle/_mixfix135-*.R, checked with scripts/r-experiment-check.mjs as the experiments), run in the global environment
# (cleared between the copies) with its final cat() replaced, so that the fixture holds exactly the values of the
# experiments.
library(jsonlite)
suppressPackageStartupMessages({ library(lme4) })
fixture <- list(R = R.version.string, arch = R.version$arch, lme4 = as.character(packageVersion("lme4")))
NAMES <- c("kr1", "slope1", "agq1")
for (nm in NAMES) {
  assign("cat", function(...) invisible(NULL), envir = globalenv())
  sys.source(file.path("/oracle", paste0("_mixfix135-", nm, ".R")), envir = globalenv())
  fixture[[nm]] <- get("out", envir = globalenv())
  rm(list = setdiff(ls(globalenv()), c("fixture", "nm", "NAMES")), envir = globalenv())
}
writeLines(toJSON(fixture, auto_unbox = TRUE, digits = I(17), null = "null", na = "null"), "/out/mixfix135.json")
