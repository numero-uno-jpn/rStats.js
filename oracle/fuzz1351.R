# oracle-platform: amd64
# R's values of the experiments of 1.35.1 (random inputs on covering arrays of options and input axes:
# briefs/check-1.35.1.ja.md) for test/fixtures/fuzz1351/<area>.json, read by the tests test/fuzz1351-*.test.ts through
# test/helpers/fuzz.ts. Each experiment experiments/fuzz1351-<area>[-<part>].R is copied unchanged to
# oracle/_fuzz1351-<area>[-<part>].R, and so is the shared part experiments/fuzz1351-lib.R (oracle/_fuzz1351-lib.R);
# an experiment does not source() the shared part (scripts/r-experiment-check.mjs refuses it), so each is run here as
# it was run then, the shared part and the experiment as one script (x86_64 R 4.6.2, LANGUAGE=en), each in a process
# of its own. Its output, one JSON document, goes unchanged under "experiments" into the file of its area (the word
# after "fuzz1351-"). The sample fuzz1351-smoke has no fixture (its test reads its output).
NAMES <- sub("^_(.*)\\.R$", "\\1", sort(list.files("/oracle", pattern = "^_fuzz1351-.*\\.R$")))
NAMES <- NAMES[!NAMES %in% c("fuzz1351-lib", "fuzz1351-smoke")]
rscript <- file.path(R.home("bin"), "Rscript")
lib <- readLines("/oracle/_fuzz1351-lib.R")
area_of <- function(nm) sub("-.*$", "", sub("^fuzz1351-", "", nm))
docs_of <- list()
for (nm in NAMES) {
  script <- tempfile(fileext = ".R")
  writeLines(c(lib, readLines(file.path("/oracle", paste0("_", nm, ".R")))), script)
  txt <- system2(rscript, c("--vanilla", script), stdout = TRUE, env = "LANGUAGE=en")
  if (!is.null(attr(txt, "status"))) stop(nm, ": exit status ", attr(txt, "status"))
  docs <- trimws(unlist(strsplit(paste(txt, collapse = "\n"), "\n")))
  docs <- docs[docs != ""]
  if (length(docs) != 1) stop(nm, ": ", length(docs), " documents (one JSON document expected)")
  docs_of[[nm]] <- docs
  cat(sprintf("%s: 1 document\n", nm))
}
pk <- c("jsonlite", "TOSTER", "pROC", "clinfun", "powerSurvEpi", "epiR", "survival", "cmprsk", "survivalROC", "mcr", "psych",
  "metafor", "lme4", "emmeans")
packages <- vapply(pk, function(p) as.character(packageVersion(p)), "")
tj <- function(x) jsonlite::toJSON(x, auto_unbox = TRUE, digits = NA)
dir.create("/out/fuzz1351", showWarnings = FALSE)
for (area in unique(vapply(NAMES, area_of, ""))) {
  nms <- NAMES[vapply(NAMES, area_of, "") == area]
  parts <- vapply(nms, function(nm) sprintf("    %s: %s", as.character(tj(nm)), docs_of[[nm]]), "")
  lines <- c(
    "{",
    sprintf('  "function": %s,', tj(paste0("fuzz1351-", area))),
    sprintf('  "r_version": %s,', tj(R.version.string)),
    sprintf('  "arch": %s,', tj(R.version$arch)),
    sprintf('  "packages": %s,', tj(as.list(packages))),
    sprintf('  "generated": %s,', tj(format(Sys.time(), "%Y-%m-%dT%H:%M:%S%z"))),
    sprintf('  "sources": %s,', tj(as.list(setNames(paste0("experiments/", nms, ".R"), nms)))),
    '  "experiments": {',
    paste0(parts, c(rep(",", length(parts) - 1), "")),
    "  }",
    "}"
  )
  out <- sprintf("/out/fuzz1351/%s.json", area)
  writeLines(lines, out)
  cat(sprintf("fuzz1351-%s: %d experiments -> %s (%s)\n", area, length(nms), out, R.version.string))
}
