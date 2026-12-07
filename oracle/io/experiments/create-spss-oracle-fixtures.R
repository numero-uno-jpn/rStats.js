args <- commandArgs(trailingOnly = TRUE)
if (length(args) != 1L) stop("Usage: Rscript create-spss-oracle-fixtures.R OUTPUT_DIR")
out_dir <- args[[1L]]
dir.create(out_dir, recursive = TRUE, showWarnings = FALSE)

score <- haven::labelled_spss(
  c(1, 2, 95, 99, NA_real_),
  labels = c(Low = 1, High = 2),
  na_values = 99,
  na_range = c(90, 100)
)
attr(score, "label") <- "Score variable"
group <- haven::labelled(
  c("A", "B", "NA", "C", "D"),
  labels = c(Alpha = "A", Beta = "B")
)
attr(group, "label") <- "Group variable"
data <- data.frame(score = score, group = group)
attr(data, "label") <- "Oracle SAV"

for (compression in c("none", "byte", "zsav")) {
  extension <- if (compression == "zsav") ".zsav" else ".sav"
  filename <- paste0("haven-spss-", compression, extension)
  path <- file.path(out_dir, filename)
  haven::write_sav(data, path, compress = compression)
  oracle <- haven::read_sav(path, user_na = FALSE)
  expected <- data.frame(
    score = as.character(oracle$score),
    group = as.character(oracle$group),
    stringsAsFactors = FALSE
  )
  write.table(expected, file = file.path(out_dir, paste0(filename, ".tsv")),
              sep = "\t", quote = FALSE, row.names = FALSE, na = "<NA>")
}
cat("Generated and round-tripped SPSS SAV byte/none and ZSAV files using haven public APIs.\n")
