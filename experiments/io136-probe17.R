# io136 probe 17: a UTF-8 byte-order mark at the start of the file; Shift_JIS bytes without fileEncoding.
rd <- function(tag, text, reader = read.csv, ...) {
  p <- tempfile(); writeChar(text, p, eos = NULL, useBytes = TRUE)
  w <- character(0)
  r <- withCallingHandlers(tryCatch(reader(p, ...), error = function(e) paste("ERROR", conditionMessage(e))),
    warning = function(x) { w <<- c(w, sub(" on '.*'$", "", conditionMessage(x))); invokeRestart("muffleWarning") })
  if (is.character(r)) cat(sprintf("%-30s %s\n", tag, r)) else
    cat(sprintf("%-30s %dx%d names=[%s] cls=[%s] rn=[%s] warn=[%s]\n", tag, nrow(r), ncol(r), paste(names(r), collapse = ","),
      paste(vapply(r, function(x) class(x)[1], ""), collapse = ","),
      if (.row_names_info(r) > 0) paste(rownames(r), collapse = ",") else "auto", paste(w, collapse = " // ")))
}
cat("-- empty\n")
bom <- rawToChar(as.raw(c(0xef, 0xbb, 0xbf)))
rd("bom", paste0(bom, "a,b\n1,2\n"))
rd("bom UTF-8", paste0(bom, "a,b\n1,2\n"), fileEncoding = "UTF-8")
rd("bom UTF-8-BOM", paste0(bom, "a,b\n1,2\n"), fileEncoding = "UTF-8-BOM")
rd("bom check.names F", paste0(bom, "a,b\n1,2\n"), check.names = FALSE)
p <- tempfile(); writeChar(paste0(bom, "a,b\n1,2\n"), p, eos = NULL, useBytes = TRUE)
cat("first name bytes:", as.character(charToRaw(names(read.csv(p, check.names = FALSE))[1])), "\n")
sj <- rawToChar(as.raw(c(0x8e, 0x81, 0x96, 0xbc, 0x2c, 0x62, 0x0a, 0x82, 0xa0, 0x2c, 0x31, 0x0a)))
# (writeChar refuses bytes invalid in the locale: written with writeBin)
p2 <- tempfile(); writeBin(charToRaw(sj), p2)
cat("sjis no enc:", tryCatch(paste(names(read.csv(p2)), collapse = ","), error = function(e) paste("ERROR", conditionMessage(e))), "\n")
cat("sjis no enc, check.names F: first value bytes:", tryCatch(as.character(charToRaw(read.csv(p2, check.names = FALSE)[[1]])), error = function(e) paste("ERROR", conditionMessage(e))), "\n")
r2 <- read.csv(p2, fileEncoding = "CP932"); cat("sjis CP932: names", names(r2), "| a:", r2[[1]], "\n")
