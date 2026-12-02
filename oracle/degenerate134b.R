# oracle-platform: amd64
# R's values of the experiments of 1.34.0 X3b (degenerate data, the owner's decisions on X3's findings and the model
# areas X3 left: experiments/check134-X3b-log.md) for test/fixtures/degenerate134b.json, read by the tests
# test/degenerate134b-*.test.ts through test/helpers/degenerate.ts. As oracle/degenerate134.R: each experiment is copied
# unchanged to oracle/_<name>.R (checked with scripts/r-experiment-check.mjs as the experiments) and run here as it was
# run then (x86_64 R 4.6.2, LANGUAGE=en), each in a process of its own; its output, one JSON document, goes into the
# fixture unchanged under "experiments". Every call of an experiment records R's value (numbers as "%.17g" strings,
# "NA", "NaN", "Inf"), its warnings, or its error.
NAMES <- c("degenerate134b-models", "degenerate134b-causal", "degenerate134b-emmeans", "degenerate134b-netmeta", "degenerate134b-followups")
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
pk <- c("jsonlite", "MASS", "ordinal", "quantreg", "AER", "survival", "lme4", "glmnet", "Matching", "cobalt", "WeightIt", "tableone",
  "interactions", "mediation", "emmeans", "pbkrtest", "netmeta", "coxme", "stats4")
packages <- vapply(pk, function(p) as.character(packageVersion(p)), "")
tj <- function(x) jsonlite::toJSON(x, auto_unbox = TRUE, digits = NA)
lines <- c(
  "{",
  sprintf('  "function": %s,', tj("degenerate134b")),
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
writeLines(lines, "/out/degenerate134b.json")
cat(sprintf("degenerate134b: %d experiments -> /out/degenerate134b.json (%s)\n", length(NAMES), R.version.string))
