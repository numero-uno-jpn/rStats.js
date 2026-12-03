# issue: none (1.35.0, the fixes of the errors left by the areas: briefs/features-1.35/fixes-done.ja.md)
# oracle-platform: amd64
# Public outputs of lme4 (R 4.6.2) for test/fixtures/fixes135.json: the cases of experiments/feat135-fixes-glmer*.R
# (experiments/feat135-fixes-log.md). Each is a copy of its experiment (oracle/_fixes135-*.R, checked with
# scripts/r-experiment-check.mjs as the experiments), run in the global environment (cleared between the copies) with
# its final cat() replaced, so that the fixture holds exactly the values of the experiments.
library(jsonlite)
suppressPackageStartupMessages({ library(lme4) })
fixture <- list(R = R.version.string, arch = R.version$arch, lme4 = as.character(packageVersion("lme4")))
NAMES <- c("glmer1", "glmer2", "glmer3")
for (nm in NAMES) {
  assign("cat", function(...) invisible(NULL), envir = globalenv())
  sys.source(file.path("/oracle", paste0("_fixes135-", nm, ".R")), envir = globalenv())
  fixture[[nm]] <- get("out", envir = globalenv())
  rm(list = setdiff(ls(globalenv()), c("fixture", "nm", "NAMES")), envir = globalenv())
}
writeLines(toJSON(fixture, auto_unbox = TRUE, digits = I(17), null = "null", na = "null"), "/out/fixes135.json")
