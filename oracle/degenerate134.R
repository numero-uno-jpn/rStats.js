# oracle-platform: amd64
# oracle-image: rstats-oracle-amd64:4.6.2-w147b
# (forecast 9.1.0 since 1.48.0, experiments/w148/a1/log.md)
# R's values of the experiments of 1.34.0 X3 (degenerate data: experiments/check134-X3-log.md) for
# test/fixtures/degenerate134.json, read by the tests test/degenerate134-*.test.ts through test/helpers/degenerate.ts.
# As oracle/rest133.R: each experiment is copied unchanged to oracle/_<name>.R (checked with
# scripts/r-experiment-check.mjs as the experiments) and run here as it was run then (x86_64 R 4.6.2, LANGUAGE=en), each
# in a process of its own; its output, one JSON document, goes into the fixture unchanged under "experiments". Every
# call of an experiment records R's value (numbers as "%.17g" strings, "NA", "NaN", "Inf"), its warnings, or its error.
NAMES <- c("degenerate134-lmglm", "degenerate134-models2", "degenerate134-survival", "degenerate134-ts",
  "degenerate134-descriptive", "degenerate134-mvsmooth", "degenerate134-htest", "degenerate134-mixmeta", "degenerate134-followups")
rscript <- file.path(R.home("bin"), "Rscript")
parts <- character(0)
for (nm in NAMES) {
  txt <- system2(rscript, file.path("/oracle", paste0("_", nm, ".R")), stdout = TRUE, env = "LANGUAGE=en")
  if (!is.null(attr(txt, "status"))) stop(nm, ": exit status ", attr(txt, "status"))
  docs <- trimws(unlist(strsplit(paste(txt, collapse = "\n"), "\n")))
  docs <- docs[docs != ""]
  if (length(docs) != 1) stop(nm, ": ", length(docs), " documents (one JSON document expected)")
  parts <- c(parts, sprintf("    %s: %s", as.character(jsonlite::toJSON(nm, auto_unbox = TRUE)), docs))
  cat(sprintf("%s: 1 document\n", nm))
}
pk <- c("jsonlite", "MASS", "quantreg", "nnet", "geepack", "glmnet", "betareg", "AER", "ordinal", "survival", "forecast",
  "tseries", "DescTools", "qcc", "splines", "lme4", "metafor", "meta")
packages <- vapply(pk, function(p) as.character(packageVersion(p)), "")
tj <- function(x) jsonlite::toJSON(x, auto_unbox = TRUE, digits = NA)
lines <- c(
  "{",
  sprintf('  "function": %s,', tj("degenerate134")),
  sprintf('  "r_version": %s,', tj(R.version.string)),
  sprintf('  "arch": %s,', tj(R.version$arch)),
  sprintf('  "packages": %s,', tj(as.list(packages))),
  sprintf('  "generated": %s,', tj(format(Sys.time(), "%Y-%m-%dT%H:%M:%S%z"))),
  sprintf('  "sources": %s,', tj(as.list(setNames(paste0("experiments/", NAMES, ".R"), NAMES)))),
  '  "experiments": {',
  paste0(parts, c(rep(",", length(parts) - 1), "")),
  "  }",
  "}"
)
writeLines(lines, "/out/degenerate134.json")
cat(sprintf("degenerate134: %d experiments -> /out/degenerate134.json (%s)\n", length(NAMES), R.version.string))
