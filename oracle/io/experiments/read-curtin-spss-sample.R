args <- commandArgs(trailingOnly = TRUE)
if (length(args) != 2L) stop("Usage: Rscript read-curtin-spss-sample.R INPUT_SAV OUTPUT_TSV")
input_path <- args[[1L]]
output_path <- args[[2L]]
data <- haven::read_sav(input_path, user_na = FALSE)
expected <- as.data.frame(lapply(data, function(column) {
  ifelse(is.na(column), NA_character_, as.character(column))
}), stringsAsFactors = FALSE)
write.table(expected, file = output_path, sep = "\t", quote = FALSE,
            row.names = FALSE, na = "<NA>")
cat(sprintf("Read external Curtin SPSS tutorial sample via haven %s: %d rows x %d columns.\n",
            as.character(utils::packageVersion("haven")), nrow(data), ncol(data)))
