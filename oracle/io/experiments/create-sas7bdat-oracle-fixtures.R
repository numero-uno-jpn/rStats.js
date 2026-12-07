args <- commandArgs(trailingOnly = TRUE)
if (length(args) != 1L) stop("Usage: Rscript create-sas7bdat-oracle-fixtures.R OUTPUT_DIR")
out_dir <- args[[1L]]
dir.create(out_dir, recursive = TRUE, showWarnings = FALSE)

if (!requireNamespace("haven", quietly = TRUE)) stop("haven is required")
if (utils::packageVersion("haven") < "2.6.0") {
  stop(sprintf("haven >= 2.6.0 is required for the restored write_sas() public API; found %s",
               as.character(utils::packageVersion("haven"))))
}

data <- data.frame(
  score = c(12.5, -3.25, NA_real_, 0),
  visits = as.integer(c(1L, 2L, 3L, 4L)),
  group = c("alpha", "beta", "gamma", "delta"),
  stringsAsFactors = FALSE
)
attr(data$score, "label") <- "Score value"
attr(data$group, "label") <- "Group name"

path <- file.path(out_dir, "haven-sas7bdat.sas7bdat")
haven::write_sas(data, path)
roundtrip <- haven::read_sas(path)
expected <- as.data.frame(lapply(roundtrip, function(column) {
  ifelse(is.na(column), NA_character_, as.character(column))
}), stringsAsFactors = FALSE)
write.table(expected, file = file.path(out_dir, "haven-sas7bdat.tsv"),
            sep = "\t", quote = FALSE, row.names = FALSE, na = "<NA>")
cat(sprintf("Generated and round-tripped SAS7BDAT via haven %s public write_sas()/read_sas() API.\n",
            as.character(utils::packageVersion("haven"))))
