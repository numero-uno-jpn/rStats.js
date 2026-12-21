# io136 probe 5: when haven 2.5.5 writes the decimals of an SPSS format ("F8.0" but "N8"): formats written without
# and with decimals, read back. Written for rStats.js (no ported code).
suppressMessages(library(haven))
for (f in c("F8", "F8.0", "F8.3", "COMMA9", "DOLLAR10", "PCT8", "DOT9", "E10", "E10.0", "N8", "N8.2", "Z8", "Z8.1",
            "CCA8", "IB8.2", "P8.1", "DATE11", "TIME8", "TIME11.2", "DATETIME20", "DATETIME23.2", "DTIME13.1",
            "MTIME8.1", "YMDHMS22.1", "ADATE10", "PIB8.1", "RB8.2", "PK8.1")) {
  x <- c(1, 2); attr(x, "format.spss") <- f; p <- tempfile(fileext = ".sav")
  r <- tryCatch({ write_sav(data.frame(x = x), p); attr(read_sav(p)$x, "format.spss") }, error = function(e) paste("ERROR", conditionMessage(e)))
  cat(sprintf("%-14s -> %s\n", f, r))
}
