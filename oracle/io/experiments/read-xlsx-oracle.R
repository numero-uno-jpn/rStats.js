args <- commandArgs(trailingOnly = TRUE)
if (length(args) != 1L) stop("Usage: Rscript read-xlsx-oracle.R ARTIFACT_DIR")
out_dir <- args[[1L]]
path <- readxl::readxl_example("datasets.xlsx")
copy_path <- file.path(out_dir, "readxl-datasets.xlsx")
if (!file.copy(path, copy_path, overwrite = TRUE)) stop("Could not copy the readxl example workbook")
data <- readxl::read_excel(path, sheet = "chickwts")
expected <- as.data.frame(lapply(data, as.character), stringsAsFactors = FALSE)
write.table(expected, file = file.path(out_dir, "readxl-datasets.tsv"),
            sep = "\t", quote = FALSE, row.names = FALSE, na = "<NA>")
cat(sprintf("readxl::read_excel() read datasets.xlsx / chickwts: %d rows x %d columns\n", nrow(data), ncol(data)))
