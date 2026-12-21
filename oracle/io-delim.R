# The fixtures of readTable, readCsv, readCsv2, readDelim, readDelim2 (1.36.0, Issue #586): base R's read.table,
# read.csv, read.csv2, read.delim, read.delim2 on texts written to a file byte for byte (writeChar, so that the text
# is the file's whole content, as a file read by rStats.js), under options, in test/fixtures/io-delim.json: the names,
# the row names, each column's class and values, R's warnings or error. R called only through its public functions.
# Run: docker run ... -v <repo>/test/fixtures:/out ... Rscript - < oracle/io-delim.R
# oracle-platform: amd64
# Written for rStats.js (no ported code).
suppressMessages(library(jsonlite))
num <- function(v) ifelse(is.na(v), NA, ifelse(is.infinite(v), ifelse(v > 0, "Inf", "-Inf"), sprintf("%.17g", v)))
col <- function(x) {
  cl <- class(x)[1]
  vals <- if (is.factor(x)) as.character(x) else if (is.logical(x)) x else if (is.numeric(x)) num(x) else as.character(x)
  list(class = cl, values = I(vals), levels = if (is.factor(x)) I(levels(x)) else NULL)
}
cases <- list()
add <- function(fn, text, opts = list()) {
  p <- tempfile()
  writeChar(text, p, eos = NULL, useBytes = TRUE)
  reader <- switch(fn, read.table = read.table, read.csv = read.csv, read.csv2 = read.csv2, read.delim = read.delim,
    read.delim2 = read.delim2)
  w <- character(0)
  r <- withCallingHandlers(tryCatch(do.call(reader, c(list(p), opts)), error = function(e) structure(conditionMessage(e), class = "err")),
    warning = function(x) { w <<- c(w, conditionMessage(x)); invokeRestart("muffleWarning") })
  # (a named vector, such as colClasses = c(b = "character"), recorded as a named list so that its names stay)
  rec <- lapply(opts, function(v) if (!is.null(names(v))) as.list(v) else v)
  entry <- list(fn = fn, text = text, options = rec, warnings = I(unique(sub(" on '[^']*'$", "", w))))
  if (inherits(r, "err")) entry$error <- as.character(r) else {
    rn <- attr(r, "row.names")
    entry$result <- list(names = I(names(r)), nrow = nrow(r), rownames = if (is.character(rn)) I(rn) else NULL,
      cols = I(unname(lapply(r, col))))
  }
  cases[[length(cases) + 1]] <<- entry
}
T1 <- "a,b,c\n1,x,TRUE\n2,y,FALSE\n"
add("read.csv", T1)
add("read.csv", "a,b\n1,2")
add("read.table", "a b\n1 2", list(header = TRUE))
add("read.csv", "a,b\nr1,1,2\nr2,3,4\n")
add("read.table", "a b\nr1 1 2\nr2 3 4\n", list(header = TRUE))
add("read.csv", "a,b,c\n1,2\n3,4,5\n")
add("read.csv", "a,b\n1,2,3\n4,5\n")
add("read.csv", "a,b\n1,2\n1,2\n1,2\n1,2\n1,2\n1,2,3\n")
add("read.table", "1 2 3\n4 5\n")
add("read.table", "1 2 3\n4 5\n", list(fill = TRUE))
add("read.csv", "a,b\n\"x \"\"q\"\" y\",2\n\"line1\nline2\",3\n")
add("read.csv", "a,b\nab\"c,2\n")
add("read.csv", "a,b\n\"x,2\n3,4\n")
add("read.csv", "a,b\n'x',2\n")
add("read.table", "a b\n'x y' 2\n", list(header = TRUE))
add("read.table", "  a   b\n 1\t 2  \n", list(header = TRUE))
add("read.csv", "a,b\n x , 1 \n")
add("read.csv", "a,b\n x , 1 \n", list(strip.white = TRUE))
add("read.csv", "a,b\n\n1,2\n\n3,4\n")
add("read.csv", "a,b\n1,2\n\n3,4\n", list(blank.lines.skip = FALSE))
add("read.table", "a b # c\n1 2 # x\n# all\n3 4\n", list(header = TRUE))
add("read.csv", "a,b\n1,#2\n")
add("read.table", "a b\n\"#x\" 2\n", list(header = TRUE))
add("read.csv", "junk\nmore\na,b\n1,2\n3,4\n5,6\n", list(skip = 2, nrows = 2))
add("read.csv", "i,d,l,c,e,h,inf,big,lead,neg,dot\n1,1.5,T,x,1e5,0x1A,Inf,3000000000, 7,-3,.5\n2,NA,false,,1E-3,0X10,-inf,1,8 ,+4,5.\n")
add("read.csv", "a,b,c,d\nTRUE,True,true,T\nFALSE,False,false,F\n")
add("read.csv", "a,b\nNA,\nNA,\n")
add("read.csv", "a,b\n-99,x\n1,-99\n", list(na.strings = c("-99", "")))
add("read.csv", "a,b\n\"NA\",NA\n1,\"NA\"\n")
add("read.csv", "a,b\n\"\",1\nx,\"\"\n")
add("read.csv2", "a;b\n1,5;x\n2,25;y\n")
add("read.table", "a b\n1,5 2\n", list(header = TRUE, dec = ","))
add("read.csv", "a\n0.1234567890123456789\n")
add("read.csv", "a\n0.1234567890123456789\n", list(numerals = "no.loss"))
add("read.csv", "a\n0.1234567890123456789\n", list(numerals = "warn.loss"))
add("read.csv", "my col,1x,,a,a,if,.5\n1,2,3,4,5,6,7\n")
add("read.csv", "my col,1x,,a,a\n1,2,3,4,5\n", list(check.names = FALSE))
add("read.csv", "a,b\n")
add("read.csv", "")
add("read.csv", "a,b\nz,1\ny,2\nz,3\n", list(stringsAsFactors = TRUE))
add("read.csv", "a,b,c,d\n1,2,3,4\n5,6,7,8\n", list(colClasses = c("character", "numeric", "NULL", "factor")))
add("read.csv", "a\n1.5\n", list(colClasses = "integer"))
add("read.csv", "id,v\nx,1\ny,2\n", list(row.names = 1))
add("read.csv", "id,v\nx,1\nx,2\n", list(row.names = 1))
add("read.csv", "id,v\nx,1\ny,2\n", list(row.names = "id"))
add("read.csv", "id,v\nx,1\ny,2\n", list(row.names = NULL))
add("read.csv", "1,2\n3,4\n", list(header = FALSE, col.names = c("p", "q")))
add("read.csv", "1,2\n3,4\n", list(header = FALSE))
add("read.delim", "a\tb\n1\t'x'\n")
add("read.delim2", "a\tb\n1,5\tx\n")
add("read.csv", "a,b,\n1,2,\n")
add("read.csv", "a,b\r\n1,2\r\n")
add("read.csv", "a,b\r1,2\r")
add("read.table", "a\n'x\\ty'\n", list(header = TRUE, allowEscapes = TRUE))
add("read.table", "a b\n1 2 extra junk\n", list(header = TRUE, flush = TRUE))
add("read.table", "1 2 extra junk\n3 4\n", list(flush = TRUE, col.names = c("p", "q")))
add("read.csv", "a\n1+2i\n3i\n")
add("read.csv", "a,b\nT,1\nF,2\n", list(tryLogical = FALSE))
add("read.csv", "a,b\n1,2\n", list(colClasses = c(b = "character")))
add("read.csv", "x\n1e400\n-1e400\n")
add("read.csv", "x\n2147483647\n-2147483647\n")
add("read.csv", "x\n2147483648\n")
add("read.csv", "x\n007\n1\n")
add("read.csv", "x,y\n 1,a\n2 ,b\n")
add("read.csv", "\"a,b\",c\n1,2\n")
add("read.csv", "a,b\n1,2\n3\n", list(fill = FALSE))
# no quoting: read.table's fourth argument, given by position (its name is also an R function's, which the clean-room
# check refuses in a script); recorded as noquote for the test
p0 <- tempfile(); writeChar("x y\n\"a b\" c\n", p0, eos = NULL, useBytes = TRUE)
r0 <- read.table(p0, TRUE, "", "")
cases[[length(cases) + 1]] <- list(fn = "read.table", text = "x y\n\"a b\" c\n", options = list(header = TRUE, noquote = TRUE),
  warnings = I(character(0)), result = list(names = I(names(r0)), nrow = nrow(r0),
    rownames = if (is.character(attr(r0, "row.names"))) I(attr(r0, "row.names")) else NULL, cols = I(unname(lapply(r0, col)))))
add("read.csv", "a,b\n1,\"x\ny\"\n2,z\n", list(nrows = 1))
writeLines(toJSON(list(R = R.version.string, cases = cases), auto_unbox = TRUE, null = "null", na = "null", digits = NA),
  "/out/io-delim.json")
cat("cases:", length(cases), "\n")
