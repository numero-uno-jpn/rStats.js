args <- commandArgs(trailingOnly = TRUE)
if (length(args) != 2L) stop("Usage: Rscript read-sas-community-sample.R INPUT_SAS7BDAT OUTPUT_TSV")
input_path <- args[[1L]]
output_path <- args[[2L]]
data <- haven::read_sas(input_path)
to_raw_character <- function(column) {
  if (inherits(column, "Date")) {
    return(ifelse(is.na(column), NA_character_, as.character(as.numeric(column) + 3653)))
  }
  if (inherits(column, "POSIXct")) {
    return(ifelse(is.na(column), NA_character_, as.character(as.numeric(column) + 315619200)))
  }
  if (inherits(column, "difftime")) {
    return(ifelse(is.na(column), NA_character_, as.character(as.numeric(column, units = "secs"))))
  }
  if (is.numeric(column)) {
    return(ifelse(is.na(column), NA_character_, as.character(unclass(column))))
  }
  ifelse(is.na(column), NA_character_, as.character(column))
}
expected <- as.data.frame(lapply(data, to_raw_character), stringsAsFactors = FALSE, check.names = FALSE)
write.table(expected, file = output_path, sep = "\t", quote = FALSE,
            row.names = FALSE, na = "<NA>")
cat(sprintf("Read SAS-distributed sample through haven %s: %d rows x %d columns.\n",
            as.character(utils::packageVersion("haven")), nrow(data), ncol(data)))
