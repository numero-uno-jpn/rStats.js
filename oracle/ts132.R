# oracle-platform: amd64
# R's values of the experiments of 1.32.0 (experiments/ts132-log.md) for test/fixtures/ts132.json, read by the tests
# ts132kernel, ts132edge, ts132fft, ts132kalman, ts132structts and ts132spectrum (until 1.34.0 they read
# experiments/*.json, which record neither R's version nor how to regenerate them). Each experiment is copied
# unchanged to oracle/_<name>.R (checked with scripts/r-experiment-check.mjs as the experiments) and run here as it
# was run then (experiments/rx.sh: `Rscript <name>.R` on x86_64 R 4.6.2, in the image's locale), each in a process of
# its own; its output, one JSON document per line, goes into the fixture unchanged under "experiments" (a second
# document under "<name>#2"), so that the fixture holds exactly the values of the experiment. The experiments' own
# .json files stay in experiments/ as the record of the trial and error.
NAMES <- c("ts132-kernel", "ts132-kernel2", "ts132-edge", "ts132-fft", "ts132-kalman5", "ts132-kalman7", "ts132-data",
  "ts132-structts1", "ts132-structts3", "ts132-structts4", "ts132-tsdiag", "ts132-cpgram2", "ts132-spec1",
  "ts132-specar")
rscript <- file.path(R.home("bin"), "Rscript")
parts <- character(0)
for (nm in NAMES) {
  txt <- system2(rscript, file.path("/oracle", paste0("_", nm, ".R")), stdout = TRUE, env = "LC_ALL=en_US.UTF-8")
  if (!is.null(attr(txt, "status"))) stop(nm, ": exit status ", attr(txt, "status"))
  docs <- trimws(unlist(strsplit(paste(txt, collapse = "\n"), "\n")))
  docs <- docs[docs != ""]
  keys <- c(nm, if (length(docs) > 1) paste0(nm, "#", seq_along(docs)[-1]))
  keys <- vapply(keys, function(k) as.character(jsonlite::toJSON(k, auto_unbox = TRUE)), "")
  parts <- c(parts, sprintf("    %s: %s", keys, docs))
  cat(sprintf("%s: %d document(s)\n", nm, length(docs)))
}
pk <- c("jsonlite", "splines", "stats4")
packages <- vapply(pk, function(p) as.character(packageVersion(p)), "")
tj <- function(x) jsonlite::toJSON(x, auto_unbox = TRUE, digits = NA)
lines <- c(
  "{",
  sprintf('  "function": %s,', tj("ts132")),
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
writeLines(lines, "/out/ts132.json")
cat(sprintf("ts132: %d experiments -> /out/ts132.json (%s)\n", length(NAMES), R.version.string))
