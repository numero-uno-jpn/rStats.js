# oracle-platform: amd64
# R's values of the experiments of 1.35.1 (random inputs on covering arrays of options and input axes:
# briefs/check-1.35.1.ja.md) for test/fixtures/fuzz1351/<area>.json, read by the tests test/fuzz1351-*.test.ts through
# test/helpers/fuzz.ts. Each experiment experiments/fuzz1351-<area>[-<part>].R is copied unchanged to
# oracle/_fuzz1351-<area>[-<part>].R, and so is the shared part experiments/fuzz1351-lib.R (oracle/_fuzz1351-lib.R);
# an experiment does not source() the shared part (scripts/r-experiment-check.mjs refuses it), so each is run here as
# it was run then, the shared part and the experiment as one script (x86_64 R 4.6.2, LANGUAGE=en), each in a process
# of its own. Its output, one JSON document, goes unchanged under "experiments" into the file of its area (the word
# after "fuzz1351-"), except the cases of the axis largeN, which go to <area>-large.json.gz (see split_large below).
# The sample fuzz1351-smoke has no fixture (its test reads its output).
#
# The environment variable FUZZ1351_ONLY (a regular expression; scripts/oracle.sh passes it into the container) runs
# only the experiments whose names match it, e.g.
#   FUZZ1351_ONLY='^fuzz1351-(tests-|emmeans-new$|mixed-new$)' npm run oracle -- fuzz1351
# Unset or empty, every experiment runs (as before). The file of an area is written whole from the experiments run, so
# the expression must take every experiment of an area or none of it (an area left half would lose the others from
# its file): it stops before running R otherwise. The files of the areas it leaves out are not touched.
NAMES <- sub("^_(.*)\\.R$", "\\1", sort(list.files("/oracle", pattern = "^_fuzz1351-.*\\.R$")))
NAMES <- NAMES[!NAMES %in% c("fuzz1351-lib", "fuzz1351-smoke")]
area_of <- function(nm) sub("-.*$", "", sub("^fuzz1351-", "", nm))
ONLY <- Sys.getenv("FUZZ1351_ONLY")
if (nzchar(ONLY)) {
  keep <- grepl(ONLY, NAMES)
  if (!any(keep)) stop("FUZZ1351_ONLY='", ONLY, "' matches no experiment (", paste(NAMES, collapse = ", "), ")")
  half <- unique(vapply(NAMES, area_of, "")[keep])
  half <- half[vapply(half, function(a) !all(keep[vapply(NAMES, area_of, "") == a]), NA)]
  if (length(half) > 0) stop("FUZZ1351_ONLY='", ONLY, "' takes part of the area(s) ", paste(half, collapse = ", "),
    " (", paste(NAMES[!keep & vapply(NAMES, area_of, "") %in% half], collapse = ", "), " left out)")
  NAMES <- NAMES[keep]
  cat(sprintf("FUZZ1351_ONLY: %s\n", paste(NAMES, collapse = ", ")))
}
# The areas with an experiment that loads forecast (na and timeseries) are R's values under forecast 9.1.0 (1.48.0 A1:
# experiments/w148/a1/log.md), the image rstats-oracle-amd64:4.6.2-w147b (experiments/w147/w3/forecast91/Dockerfile),
# while the other areas keep the 4.6.2 image. On an image with an older forecast those areas are left out whole (their
# files not touched), so that they are made only as
#   RSTATS_ORACLE_AMD64_IMAGE=rstats-oracle-amd64:4.6.2-w147b FUZZ1351_ONLY='^fuzz1351-(na|timeseries)-' npm run oracle -- fuzz1351
loads_forecast <- vapply(NAMES, function(nm) any(grepl("library\\(forecast\\)|forecast::", readLines(file.path("/oracle", paste0("_", nm, ".R"))))), NA)
if (any(loads_forecast) && packageVersion("forecast") < "9.1.0") {
  old <- unique(vapply(NAMES[loads_forecast], area_of, ""))
  cat(sprintf("forecast %s (9.1.0 wanted): the area(s) %s left out\n", as.character(packageVersion("forecast")), paste(old, collapse = ", ")))
  NAMES <- NAMES[!vapply(NAMES, area_of, "") %in% old]
  if (length(NAMES) == 0) stop("forecast ", as.character(packageVersion("forecast")), ": every experiment chosen needs forecast 9.1.0 (the image rstats-oracle-amd64:4.6.2-w147b)")
}
rscript <- file.path(R.home("bin"), "Rscript")
lib <- readLines("/oracle/_fuzz1351-lib.R")
docs_of <- list()
for (nm in NAMES) {
  script <- tempfile(fileext = ".R")
  writeLines(c(lib, readLines(file.path("/oracle", paste0("_", nm, ".R")))), script)
  # The script goes in on standard input, as the experiments are run (Rscript --vanilla -): R's last bits of some
  # results (subnormal numbers, a few searches) depend on how the process is started (briefs/check-1.35.1.ja.md 6)
  txt <- system2(rscript, c("--vanilla", "-"), stdin = script, stdout = TRUE, env = "LANGUAGE=en")
  if (!is.null(attr(txt, "status"))) stop(nm, ": exit status ", attr(txt, "status"))
  docs <- trimws(unlist(strsplit(paste(txt, collapse = "\n"), "\n")))
  docs <- docs[docs != ""]
  if (length(docs) != 1) stop(nm, ": ", length(docs), " documents (one JSON document expected)")
  docs_of[[nm]] <- docs
  cat(sprintf("%s: 1 document\n", nm))
}
pk <- c("jsonlite", "TOSTER", "pROC", "clinfun", "powerSurvEpi", "epiR", "survival", "cmprsk", "survivalROC", "mcr", "psych",
  "metafor", "lme4", "emmeans", "lmerTest", "pbkrtest", "boot", "MASS", "Matrix", "expm", "numDeriv", "pracma", "deSolve", "ca",
  "splines", "Matching", "cobalt", "WeightIt", "tableone", "interactions", "mediation", "sandwich", "ordinal", "forecast")
packages <- vapply(pk, function(p) as.character(packageVersion(p)), "")
tj <- function(x) jsonlite::toJSON(x, auto_unbox = TRUE, digits = NA)
# The cases of the axis largeN (one per function, some hundreds of KB each: briefs/check-1.35.1.ja.md section 4, the
# owner's decision of 2026-12-04) go to a gzip file of their own, /out/fuzz1351/<area>-large.json.gz, the experiment's
# entry there holding those cases and their 0-based positions among all its cases (`at`), so that test/helpers/fuzz.ts
# puts them back in the order the experiment wrote them; the other cases stay in <area>.json, not compressed (so that
# git shows their differences). An experiment with no largeN case is written as it came; one with such cases is
# parsed and written again without them (the same JSON values: lists stay arrays, the numbers are strings).
is_large <- function(case) "largeN" %in% unlist(case$axes)
tjd <- function(x) jsonlite::toJSON(x, auto_unbox = TRUE, digits = NA, null = "null", na = "string")
split_large <- function(doc) {
  if (!grepl('"largeN"', doc, fixed = TRUE)) return(list(main = doc, large = NULL))
  d <- jsonlite::fromJSON(doc, simplifyVector = FALSE)
  big <- vapply(d$cases, is_large, NA)
  if (!any(big)) return(list(main = doc, large = NULL))
  large <- list(at = I(which(big) - 1L), cases = d$cases[big])
  d$cases <- d$cases[!big]
  list(main = as.character(tjd(d)), large = as.character(tjd(large)))
}
header <- function(name, nms) c(
  "{",
  sprintf('  "function": %s,', tj(name)),
  sprintf('  "r_version": %s,', tj(R.version.string)),
  sprintf('  "arch": %s,', tj(R.version$arch)),
  sprintf('  "packages": %s,', tj(as.list(packages))),
  sprintf('  "generated": %s,', tj(format(Sys.time(), "%Y-%m-%dT%H:%M:%S%z"))),
  sprintf('  "sources": %s,', tj(as.list(setNames(paste0("experiments/", nms, ".R"), nms)))),
  '  "experiments": {'
)
body <- function(nms, texts) {
  parts <- vapply(seq_along(nms), function(i) sprintf("    %s: %s", as.character(tj(nms[i])), texts[[i]]), "")
  c(paste0(parts, c(rep(",", length(parts) - 1), "")), "  }", "}")
}
dir.create("/out/fuzz1351", showWarnings = FALSE)
for (area in unique(vapply(NAMES, area_of, ""))) {
  nms <- NAMES[vapply(NAMES, area_of, "") == area]
  split <- lapply(nms, function(nm) split_large(docs_of[[nm]]))
  out <- sprintf("/out/fuzz1351/%s.json", area)
  writeLines(c(header(paste0("fuzz1351-", area), nms), body(nms, lapply(split, `[[`, "main"))), out)
  cat(sprintf("fuzz1351-%s: %d experiments -> %s (%s)\n", area, length(nms), out, R.version.string))
  has <- !vapply(split, function(s) is.null(s$large), NA)
  gz <- sprintf("/out/fuzz1351/%s-large.json.gz", area)
  if (any(has)) {
    con <- gzfile(gz, "w")
    writeLines(c(header(paste0("fuzz1351-", area, "-large"), nms[has]), body(nms[has], lapply(split[has], `[[`, "large"))), con)
    close(con)
    cat(sprintf("fuzz1351-%s: the largeN cases of %d experiments -> %s\n", area, sum(has), gz))
  } else if (file.exists(gz)) {
    # (a file of an earlier run whose cases are gone would be merged into the new ones)
    unlink(gz)
    cat(sprintf("fuzz1351-%s: no largeN case; %s removed\n", area, gz))
  }
}
