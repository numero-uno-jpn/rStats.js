args <- commandArgs(trailingOnly = TRUE)
if (length(args) != 2L) stop("Usage: Rscript read-microsoft-financial-sample.R INPUT_XLSX OUTPUT_TSV")
input_path <- args[[1L]]
output_path <- args[[2L]]
data <- readxl::read_excel(input_path, sheet = 1, .name_repair = "minimal")
expected <- as.data.frame(lapply(data, function(column) {
  ifelse(is.na(column), NA_character_, as.character(column))
}), stringsAsFactors = FALSE, check.names = FALSE)
write.table(expected, file = output_path, sep = "\t", quote = FALSE,
            row.names = FALSE, na = "<NA>")
cat(sprintf("Read Microsoft Financial Sample through readxl %s: %d rows x %d columns.\n",
            as.character(utils::packageVersion("readxl")), nrow(data), ncol(data)))
