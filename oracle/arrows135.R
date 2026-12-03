# issue: none (1.35.0, the comparison arrows of plot(emm, comparisons = TRUE))
# oracle-platform: amd64
# Public outputs of emmeans 2.0.4 (R 4.6.2) for test/fixtures/arrows135.json (1.35.0): the cases of
# experiments/feat135-arrows1.R and -arrows2.R (experiments 1-2 of experiments/feat135-arrows-log.md), whose
# comparison arrows (designed means and covariances with emmobj) fix the rule of emmPlotData's arrows. Each is a copy
# of its experiment (oracle/_arrows135-*.R, checked with scripts/r-experiment-check.mjs as the experiments) with its
# final cat() replaced, so that the fixture holds exactly the values of the experiments. The arrows of fitted models
# (lm, glm, by groups, adjust, alpha) are those of experiment 3 of feat135-emmeans-log.md in emmeans135.json.
library(jsonlite)
fixture <- list(R = R.version.string, arch = R.version$arch)
cat <- function(...) invisible(NULL)
for (nm in c("1", "2")) {
  sys.source(file.path("/oracle", paste0("_arrows135-", nm, ".R")), envir = globalenv())
  fixture[[paste0("exp", nm)]] <- out
}
writeLines(toJSON(fixture, auto_unbox = TRUE, digits = I(17), null = "null", na = "string"), "/out/arrows135.json")
