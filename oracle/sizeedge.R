# oracle-platform: amd64
# oracle-image: rstats-oracle-amd64:4.6.2-w147b
# (forecast 9.1.0 since 1.48.0, experiments/w148/a1/log.md)
# R's values of the size-edge experiments (experiments/edgeall-log.md, 1) for test/fixtures/sizeedge.json, read by
# test/sizeedge.test.ts. Each experiment is copied unchanged to oracle/_<name>.R
# (checked with scripts/r-experiment-check.mjs as the experiments) and run here as it was run then (experiments/rx.sh:
# `Rscript <name>.R` on x86_64 R 4.6.2, in the image's locale), each in a process of its own; its output, one JSON
# document per line, goes into the fixture unchanged under "experiments" (a second document under "<name>#2"), so that
# the fixture holds exactly the values of the experiment. The experiments' own .json files stay in experiments/ as the
# record of the trial and error.
NAMES <- c("sizeedge-tests", "sizeedge-models")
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
pk <- c("jsonlite", "forecast", "coxme", "MASS")
packages <- vapply(pk, function(p) as.character(packageVersion(p)), "")
tj <- function(x) jsonlite::toJSON(x, auto_unbox = TRUE, digits = NA)
lines <- c(
  "{",
  sprintf('  "function": %s,', tj("sizeedge")),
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
writeLines(lines, "/out/sizeedge.json")
cat(sprintf("sizeedge: %d experiments -> /out/sizeedge.json (%s)\n", length(NAMES), R.version.string))
