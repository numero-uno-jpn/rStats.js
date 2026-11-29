# issue: 577
# oracle-platform: amd64
# oracle-memory: 2048m
# Public outputs of metafor 5.2.1, metadat 1.6.0, meta 8.5.0, lme4, BiasedUrn and emmeans (R 4.6.2) for
# test/fixtures/meta127.json (1.27.0): the cases of experiments/meta127-mh1.R ... (the experiments of
# experiments/meta127-log.md), whose behaviour they fix. Each is a copy of its experiment (oracle/_meta127-*.R, checked
# with scripts/r-experiment-check.mjs as the experiments), run in the global environment (cleared between the copies)
# with its final cat() replaced, so that the fixture holds exactly the values of the experiments; the data sets they
# use come with them.
library(jsonlite)
suppressPackageStartupMessages({ library(metafor); library(meta); library(lme4); library(BiasedUrn); library(emmeans) })
fixture <- list(R = R.version.string, arch = R.version$arch, metafor = as.character(packageVersion("metafor")),
  meta = as.character(packageVersion("meta")), lme4 = as.character(packageVersion("lme4")))
NAMES <- c("mh1", "mv1", "mv2", "glmm1", "misc1", "edge1")
for (nm in NAMES) {
  assign("cat", function(...) invisible(NULL), envir = globalenv())
  sys.source(file.path("/oracle", paste0("_meta127-", nm, ".R")), envir = globalenv())
  fixture[[nm]] <- get("out", envir = globalenv())
  rm(list = setdiff(ls(globalenv()), c("fixture", "nm", "NAMES")), envir = globalenv())
}
writeLines(toJSON(fixture, auto_unbox = TRUE, digits = I(17), null = "null", na = "null"), "/out/meta127.json")
