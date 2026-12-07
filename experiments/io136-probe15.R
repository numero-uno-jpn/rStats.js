# io136 probe 15: the class of a column with no values or only missing ones when row.names is given.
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
rd("header only", "a,b\n")
rd("header only rnNULL", "a,b\n", row.names = NULL)
rd("header only rn1", "a,b\n", row.names = 1)
rd("header only rn2", "a,b,c\n", row.names = 2)
rd("header only rnvec0", "a,b\n", row.names = character(0))
rd("skip all rnNULL", "a,b\n", skip = 1, header = FALSE, col.names = c("p", "q"), row.names = NULL)
rd("skip all rn2", "a,b\n", skip = 1, header = FALSE, col.names = c("p", "q", "r"), row.names = 2)
rd("skip all rn2 cc", "a,b\n", skip = 1, header = FALSE, col.names = c("p", "q", "r"), row.names = 2, colClasses = c(NA, "NULL", "logical"))
rd("blank rnNULL", "a,b\n,1\n,2\n", row.names = NULL)
rd("alpha rnNULL", "a,b\nalpha,1\nalpha,2\n", row.names = NULL, na.strings = "alpha")
rd("blank rn2", "a,b,c\n,x,1\n,y,2\n", row.names = 2)
rd("blank rnvec", "a,b\n,1\n,2\n", row.names = c("r1", "r2"))
rd("text rnNULL", "a,b\nx,1\ny,2\n", row.names = NULL)
rd("lgl rnNULL", "a,b\nT,1\nF,2\n", row.names = NULL)
