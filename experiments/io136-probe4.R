# io136 probe 4: the SPSS format names that haven 2.5.5 writes, one column each, into /out/formats.sav; the reader
# then gives the type codes in the file (the map from code to name, black box). Also the same for string formats.
# Written for rStats.js (no ported code).
suppressMessages(library(haven))
num <- c("F8.2", "COMMA9.2", "DOLLAR10.2", "PCT8.2", "DOT9.2", "E10.3", "N8", "Z8", "IB8", "PIB8", "PIBHEX8", "P8",
  "PK8", "RB8", "RBHEX16", "CCA8.2", "CCB8.2", "CCC8.2", "CCD8.2", "CCE8.2", "DATE11", "TIME8", "DATETIME20", "ADATE10",
  "JDATE7", "DTIME13", "WKDAY9", "MONTH9", "MOYR8", "QYR8", "WKYR10", "EDATE10", "SDATE10", "MTIME8", "YMDHMS19")
d <- data.frame(row.names = 1:2)
ok <- character(0)
for (i in seq_along(num)) {
  x <- c(1, 2); attr(x, "format.spss") <- num[i]
  t <- data.frame(x = x); p <- tempfile(fileext = ".sav")
  r <- tryCatch({ write_sav(t, p); "ok" }, error = function(e) conditionMessage(e))
  if (r == "ok") { d[[paste0("v", i)]] <- x; ok <- c(ok, num[i]) } else cat(num[i], "not written:", r, "\n")
}
s <- c("A8", "AHEX16")
for (i in seq_along(s)) { x <- c("a", "b"); attr(x, "format.spss") <- s[i]; d[[paste0("s", i)]] <- x }
write_sav(d, "/out/formats.sav")
r <- read_sav("/out/formats.sav")
for (n in names(r)) cat(n, attr(r[[n]], "format.spss"), "\n")
