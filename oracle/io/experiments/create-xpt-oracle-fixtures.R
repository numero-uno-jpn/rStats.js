args <- commandArgs(trailingOnly = TRUE)
if (length(args) != 1L) stop("Usage: Rscript create-xpt-oracle-fixtures.R OUTPUT_DIR")
out_dir <- args[[1L]]
dir.create(out_dir, recursive = TRUE, showWarnings = FALSE)

packages <- c("foreign", "haven", "readxl")
for (pkg in packages) {
  if (!requireNamespace(pkg, quietly = TRUE)) stop(sprintf("Required oracle package is not installed: %s", pkg))
  cat(sprintf("%s=%s\n", pkg, as.character(utils::packageVersion(pkg))))
}

v5 <- data.frame(
  score = c(1.25, -2.5, NA_real_),
  grp = c("alpha", "beta", ""),
  stringsAsFactors = FALSE
)
attr(v5$score, "label") <- "Score value"
attr(v5$grp, "label") <- "Group"
haven::write_xpt(v5, file.path(out_dir, "haven-v5.xpt"), version = 5, name = "RDATAIO", label = "V5 oracle")

v8 <- data.frame(
  long_variable_name = c("first", "second", "third"),
  score = c(10.5, -20.25, NA_real_),
  stringsAsFactors = FALSE
)
attr(v8$long_variable_name, "label") <- "A variable label that is deliberately longer than forty characters"
attr(v8$score, "label") <- "Numeric score"
haven::write_xpt(v8, file.path(out_dir, "haven-v8.xpt"), version = 8, name = "rDataIOV8", label = "V8 oracle")

cat("Generated haven-v5.xpt and haven-v8.xpt using documented haven::write_xpt() public API.\n")
