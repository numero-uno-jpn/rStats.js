# F2 (1.34.0 demo examples): data sets and signs to check before writing new demo examples
w <- ordinal::wine
cat("wine rating:", paste(as.character(w$rating), collapse = ""), "\n")
cat("wine temp:", paste(substr(as.character(w$temp), 1, 1), collapse = ""), "\n")
cat("wine contact:", paste(substr(as.character(w$contact), 1, 1), collapse = ""), "\n")
cat("wine judge:", paste(as.character(w$judge), collapse = ","), "\n")
g <- ca::wg93[1:40, 1:4]
cat("wg93 rows:", apply(g, 1, function(r) paste(r, collapse = "")), "\n")
print(sapply(g, function(v) table(v)))
m <- ca::mjca(droplevels(g))
print(m$sv); print(m$inertia.t); print(m$colpcoord[, 1:2])
z <- ca::ca(ca::smoke)
print(ca::cacoord(z, type = "principal"))
d <- dist(USArrests[1:12, ])
s <- MASS::isoMDS(d, trace = FALSE)
print(s$stress); print(s$points[1:4, ])
