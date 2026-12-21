# cluster138 probe 19: why e1071's bclust fails on one fuzz case (values near 1e8, base.centers 3): the base stage
# replayed with public calls (bootstrap samples, kmeans with 3 centers), each kmeans' error or warnings, and bclust's
# own message. Black box. Written for rStats.js (no ported code).
suppressMessages(library(e1071))
x <- c(100000004.104,100000002.413,100000004.183,100000004.23199999,100000002.704,100000002.538,100000039.413,100000001.36499999,100000002.69499999,100000003.653,100000004.185,100000000.442,100000001.17,100000009.53399999,100000002.56299999,100000003.43799999,100000001.292,100000000.535,100000000.273,100000001.742,100000003.579,100000002.12,100000009.186,100000312.70416,100000000.515,100000000.485,100000003.336,100000004.71600001,100000007.641,100000003.97400001,100000003.34100001,100000029.634,100000002.832,100000007.244,100000001.01100001,100000000.595,100000003.244,100000001.92299999,100000004.101,100000001.293)
set.seed(1853)
for (b in 1:10) {
  xb <- x[sample(length(x), replace = TRUE)]
  for (t in 1:3) {
    w <- character(0)
    r <- withCallingHandlers(tryCatch({ k <- kmeans(xb, 3); paste("ok, sizes", paste(k$size, collapse = ","), "ifault", k$ifault) },
      error = function(e) paste("ERROR", conditionMessage(e))), warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") })
    cat("sample", b, "try", t, ":", r, if (length(w)) paste("| warnings:", paste(w, collapse = "; ")) else "", "\n")
    if (startsWith(r, "ok")) break
  }
}
set.seed(1853); r <- tryCatch(bclust(x, 7, base.centers = 3, hclust.method = "ward.D2", verbose = FALSE), error = function(e) conditionMessage(e))
cat("bclust:", if (is.character(r)) r else "ok", "\n")
