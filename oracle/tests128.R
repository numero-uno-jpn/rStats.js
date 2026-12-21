# issue: 578
# oracle-platform: amd64
# oracle-memory: 2048m
# Public outputs of PMCMRplus 1.9.12, irr 0.85, DescTools 0.99.60 and pROC 1.19.1 (R 4.6.2) for
# test/fixtures/tests128.json (1.28.0): the cases of experiments/tests128-mc1.R ... (the experiments of
# experiments/tests128-log.md), whose behaviour they fix. Each is a copy of its experiment (oracle/_tests128-*.R,
# checked with scripts/r-experiment-check.mjs as the experiments), run in the global environment (cleared between the
# copies) with its final cat() replaced, so that the fixture holds exactly the values of the experiments.
library(jsonlite)
suppressPackageStartupMessages({ library(PMCMRplus); library(irr); library(DescTools); library(pROC) })
fixture <- list(R = R.version.string, arch = R.version$arch, PMCMRplus = as.character(packageVersion("PMCMRplus")),
  irr = as.character(packageVersion("irr")), DescTools = as.character(packageVersion("DescTools")), pROC = as.character(packageVersion("pROC")))
NAMES <- c("mc1", "will1", "will2", "shw1", "kw1", "mc2", "roc1", "roc2", "roc3", "roc4", "roc5")
# (the copies use nm as a variable of their own: the loop runs in a local environment)
local(for (fixtureName in NAMES) {
  assign("cat", function(...) invisible(NULL), envir = globalenv())
  sys.source(file.path("/oracle", paste0("_tests128-", fixtureName, ".R")), envir = globalenv())
  fixture[[fixtureName]] <<- get("out", envir = globalenv())
  rm(list = setdiff(ls(globalenv()), c("fixture", "NAMES")), envir = globalenv())
})
# (na = "string": "NA", "NaN", "Inf" and "-Inf" stay distinct)
writeLines(toJSON(fixture, auto_unbox = TRUE, digits = I(17), null = "null", na = "string"), "/out/tests128.json")
