# dta137 probe 4: which strL files of oracle/io-dta.mjs haven 2.5.5 reads (it refused the synthetic strL files): one
# feature per file (an empty strL, a shared one, a binary one, a long one, two strL columns). Black box: read_dta on
# files given in /out/io/dta/probe. Written for rStats.js (no ported code).
suppressMessages(library(haven))
for (k in c("plain", "empty", "ref", "binary", "binarynonul", "japanese", "long", "twostrl", "label")) {
  r <- tryCatch(read_dta(file.path("/out/io/dta/probe", paste0(k, ".dta"))), error = function(e) conditionMessage(e))
  cat(sprintf("%-12s %s\n", k, if (is.character(r)) r else paste(vapply(r, function(x) paste(x, collapse = "|"), ""), collapse = " ; ")))
}
