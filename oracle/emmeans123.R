# issue: 573
# oracle-platform: amd64
# Public outputs of emmeans 2.0.4, pbkrtest and lmerTest (R 4.6.2) for test/fixtures/emmeans123.json (1.23.0): the
# cases of experiments/emmeans123-grid.R, -contrast.R, -glm.R, -lmer.R, -joint2.R and -misc.R (experiments 1-6 of
# experiments/emmeans123-log.md), whose behaviour they fix. Each is a copy of its experiment (oracle/_emmeans123-*.R,
# checked with scripts/r-experiment-check.mjs as the experiments), run in its own environment with its final cat()
# replaced, so that the fixture holds exactly the values of the experiments.
library(jsonlite)
fixture <- list(R = R.version.string, arch = R.version$arch)
for (nm in c("grid", "contrast", "glm", "lmer", "joint2", "misc")) {
  env <- new.env()
  env$cat <- function(...) invisible(NULL)
  sys.source(file.path("/oracle", paste0("_emmeans123-", nm, ".R")), envir = env)
  fixture[[nm]] <- env$out
}
writeLines(toJSON(fixture, auto_unbox = TRUE, digits = I(17), null = "null", na = "string"), "/out/emmeans123.json")
