# io136 probe 8: readxl 1.6.0's na against boolean, number and date cells (na.xlsx of oracle/io-xlsx.mjs), and the
# rounding of date-times. Written for rStats.js (no ported code).
suppressMessages(library(readxl))
f <- "/out/xlsx/na.xlsx"
for (na in list("TRUE", "1", "0", "FALSE", "46363", "1e5", "100000", "1.50", " 0")) {
  r <- read_excel(f, na = na)
  cat(sprintf("na=%-8s n=%s b=%s d=%s t=%s\n", paste0("'", na, "'"), paste(r$n, collapse = ","), paste(r$b, collapse = ","),
    paste(as.numeric(r$d), collapse = ","), paste(r$t, collapse = ",")))
}
r <- read_excel("/out/xlsx/types.xlsx")
cat(sprintf("%.17g\n", as.numeric(r$datetime)))
cat(sprintf("%.17g\n", as.numeric(r$time)))
