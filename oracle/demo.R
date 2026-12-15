# oracle-platform: amd64
# R's results for the demo examples (demo/examples.R, generated from demo/examples.json by
# scripts/demo-examples.mjs), written to demo/r-results.json. x86_64 R because the random
# examples need it (see oracle/_random.R); that image has no jsonlite, so the JSON is written by hand.
source("/oracle/_random.R")

if (!requireNamespace("MASS", quietly = TRUE)) stop("package MASS is required (ginv)")

.rstats_oracle <- TRUE
# The examples of the sample datasets read them from their published URL (scripts/demo-examples.mjs); the container is
# offline, so read.csv reads the same file of datasets/, mounted read-only at /datasets (scripts/oracle.sh). Each file
# and options is read once: the examples get the same data frame.
.datasets_url <- "https://numero-uno-jpn.github.io/rStats.js/datasets/"
.datasets_read <- new.env()
read.csv <- function(file, ...) {
  if (startsWith(file, .datasets_url)) file <- paste0("/datasets/", substring(file, nchar(.datasets_url) + 1))
  key <- paste(file, deparse(list(...)), collapse = "")
  if (is.null(.datasets_read[[key]])) .datasets_read[[key]] <- utils::read.csv(file, ...)
  .datasets_read[[key]]
}
source("/demo/examples.R")

# DEMO_ONLY (in the container's environment): only some examples are computed, the others keep their line of the
# current demo/r-results.json. A comma-separated list of ids, or "missing" for the examples without a result yet; an
# example without a result is computed either way. Unset or empty: every example (as before).
only <- Sys.getenv("DEMO_ONLY")
old <- character(0)
if (nzchar(only) && file.exists("/demo/r-results.json")) {
  # this script's own format: one entry per line, '    "<id>": <value>' with a trailing comma but on the last
  lines0 <- readLines("/demo/r-results.json")
  m <- regmatches(lines0, regexec('^    "([^"]+)": (.*?),?$', lines0))
  for (x in m) if (length(x) == 3) old[x[2]] <- x[3]
}
wanted <- if (nzchar(only) && only != "missing") trimws(strsplit(only, ",")[[1]]) else character(0)
unknown <- setdiff(wanted, vapply(examples, function(ex) ex$id, ""))
if (length(unknown)) stop("DEMO_ONLY names no example: ", paste(unknown, collapse = ", "))
computed <- 0L

entries <- vapply(examples, function(ex) {
  if (nzchar(only) && !(ex$id %in% wanted) && !is.na(old[ex$id])) return(sprintf("    %s: %s", jstr(ex$id), old[ex$id]))
  computed <<- computed + 1L
  value <- tryCatch(jarr(num2str(as.numeric(unlist(suppressWarnings(ex$value()))))),
    error = function(e) sprintf('{"error": %s}', jstr(gsub("[\r\n]+", " ", conditionMessage(e)))))
  if (startsWith(value, "{")) message(sprintf("%s: %s", ex$id, value))
  sprintf("    %s: %s", jstr(ex$id), value)
}, character(1))

lines <- c("{",
  sprintf('  "r_version": %s,', jstr(R.version.string)),
  sprintf('  "platform": %s,', jstr(R.version$platform)),
  sprintf('  "generated": %s,', jstr(format(Sys.time(), "%Y-%m-%dT%H:%M:%S%z"))),
  '  "results": {',
  paste0(entries, c(rep(",", length(entries) - 1), "")),
  "  }", "}")
writeLines(lines, "/demo/r-results.json")
cat(sprintf("demo: %d examples (%d computed) -> /demo/r-results.json (%s, %s)\n", length(examples), computed, R.version.string, R.version$platform))
