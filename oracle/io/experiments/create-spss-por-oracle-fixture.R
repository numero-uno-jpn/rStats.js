args <- commandArgs(trailingOnly = TRUE)
if (length(args) != 1L) stop("Usage: Rscript create-spss-por-oracle-fixture.R OUTPUT_DIR")
out_dir <- args[[1L]]
dir.create(out_dir, recursive = TRUE, showWarnings = FALSE)

if (!requireNamespace("haven", quietly = TRUE)) stop("haven is required")
if (!nzchar(Sys.which("pspp-convert"))) stop("pspp-convert is required")

data <- data.frame(
  ID = as.integer(c(1L, 2L, 3L, 4L)),
  SCORE = c(1.5, -2.5, NA_real_, 0.5),
  GROUP = haven::labelled(
    c(1, 2, 1, NA_real_),
    labels = c("Control" = 1, "Treatment" = 2),
    label = "Study group"
  ),
  TEXT = c("alpha", "beta", "gamma", "delta"),
  stringsAsFactors = FALSE,
  check.names = FALSE
)
attr(data$SCORE, "label") <- "Test score"

source_sav <- file.path(out_dir, "source.sav")
portable_por <- file.path(out_dir, "pspp-generated.por")
roundtrip_sav <- file.path(out_dir, "roundtrip.sav")
expected_tsv <- file.path(out_dir, "expected.tsv")

haven::write_sav(data, source_sav)

convert <- function(input, output) {
  result <- system2(
    "pspp-convert",
    args = c(shQuote(input), shQuote(output)),
    stdout = TRUE,
    stderr = TRUE
  )
  status <- attr(result, "status")
  if (!is.null(status) && status != 0L) {
    stop(paste(c("pspp-convert failed:", result), collapse = "\n"))
  }
}
convert(source_sav, portable_por)
if (!file.exists(portable_por) || file.info(portable_por)$size < 200L) {
  stop("PSPP did not produce a plausible portable file")
}
convert(portable_por, roundtrip_sav)

roundtrip <- haven::read_sav(roundtrip_sav)
if (!identical(names(roundtrip), c("ID", "SCORE", "GROUP", "TEXT"))) {
  stop(sprintf("Unexpected round-trip variable names: %s", paste(names(roundtrip), collapse = ", ")))
}
to_text <- function(column) {
  if (is.numeric(column)) {
    return(ifelse(is.na(column), NA_character_, sprintf("%.17g", as.numeric(column))))
  }
  ifelse(is.na(column), NA_character_, as.character(column))
}
expected <- as.data.frame(
  lapply(roundtrip, to_text),
  stringsAsFactors = FALSE,
  check.names = FALSE
)
write.table(
  expected,
  file = expected_tsv,
  sep = "\t",
  quote = FALSE,
  row.names = FALSE,
  na = "<NA>"
)
cat(sprintf(
  "Generated PSPP portable file with pspp-convert %s; round-trip oracle has %d rows x %d columns.\n",
  paste(system2("pspp-convert", "--version", stdout = TRUE, stderr = TRUE), collapse = " "),
  nrow(roundtrip),
  ncol(roundtrip)
))
