# Runs the R code of one area of rCode (oracle/_r-code-<area>.R, from scripts/r-code-areas.mjs) as it is and writes the
# numbers of every case to test/fixtures/r-code-<area>.json, for test/rCodeAreas.test.ts, with the MD5 of the cases run
# (the test compares it with that of today's code). oracle/r-code-<area>.R sets `area` and sources this file.
source("/oracle/_common.R")
source(sprintf("/oracle/_r-code-%s.R", area))

# as a script runs it, at the top level, and without what it made
run <- function(id) {
  before <- ls(globalenv(), all.names = TRUE)
  on.exit(rm(list = setdiff(ls(globalenv(), all.names = TRUE), before), envir = globalenv()))
  as.numeric(unlist(eval(body(cases[[id]]), globalenv())))
}

failed <- character(0)
results <- lapply(names(cases), function(id) {
  got <- tryCatch(with_warnings(function() run(id)), error = function(e) {
    failed <<- c(failed, paste0(id, ": ", conditionMessage(e)))
    list(value = NULL, warnings = I(character(0)))
  })
  list(id = id, warnings = got$warnings, values = I(num2str(got$value)))
})
if (length(failed) > 0) stop(length(failed), " cases stopped in R:\n", paste(failed, collapse = "\n"))

tj <- function(x) jsonlite::toJSON(x, auto_unbox = TRUE, digits = NA)
name <- paste0("r-code-", area)
lines <- c(
  "{",
  '  "function": "rCode",',
  sprintf('  "r_version": %s,', tj(R.version.string)),
  sprintf('  "cases_md5": %s,', tj(cases_md5)),
  '  "cases": [',
  paste0("    ", vapply(results, tj, character(1)), c(rep(",", length(results) - 1), "")),
  "  ]",
  "}"
)
writeLines(lines, sprintf("/out/%s.json", name), useBytes = TRUE)
cat(name, ":", length(results), "cases\n")
