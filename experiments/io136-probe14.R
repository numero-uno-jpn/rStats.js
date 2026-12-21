# io136 probe 14: the class of a column with no values or only missing ones when fileEncoding is given.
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
for (enc in c("", "UTF-8", "CP932")) {
  cat("-- fileEncoding", enc, "\n")
  rd("header only", "a,b\n", fileEncoding = enc)
  rd("header only nrows2", "a,b\n", fileEncoding = enc, nrows = 2)
  rd("skip all colnames", "a,b\n", skip = 1, header = FALSE, col.names = c("p", "q"), fileEncoding = enc)
  rd("blank", "a,b\n,1\n,2\n", fileEncoding = enc)
  rd("blank nrows2", "a,b\n,1\n,2\n", fileEncoding = enc, nrows = 2)
  rd("blank nrows5", "a,b\n,1\n,2\n", fileEncoding = enc, nrows = 5)
  rd("NA", "a,b\nNA,1\nNA,2\n", fileEncoding = enc)
  rd("text", "a,b\nx,1\nNA,2\n", fileEncoding = enc)
}
