# 1.35.1 P2g: cacoord's map types (the first row of each side) and what rows and cols return (TRUE, FALSE, NA each)
suppressPackageStartupMessages(library(ca))
set.seed(1)
m <- matrix(sample(1:20, 20, TRUE), 5, 4, dimnames = list(paste0("r", 1:5), paste0("c", 1:4)))
f <- ca(m)
cat("sv", format(f$sv, digits = 15), "\n")
cat("rowcoord[1,]", format(f$rowcoord[1, ], digits = 15), "colcoord[1,]", format(f$colcoord[1, ], digits = 15), "\n")
cat("rowmass[1]", format(f$rowmass[1], digits = 15), "colmass[1]", format(f$colmass[1], digits = 15), "\n")
for (ty in c("standard", "principal", "symmetric", "rowprincipal", "colprincipal", "symbiplot", "rowgab", "colgab", "rowgreen", "colgreen")) {
  v <- cacoord(f, type = ty)
  cat(ty, "rows:", format(v$rows[1, ], digits = 15), " columns:", format(v$columns[1, ], digits = 15), "\n")
}
v <- cacoord(f)
cat("default type rows:", format(v$rows[1, ], digits = 15), "\n")
for (r in list(NA, TRUE, FALSE)) for (cc in list(NA, TRUE, FALSE)) {
  v <- cacoord(f, rows = r, cols = cc)
  cat("rows", r, "cols", cc, "=>", if (is.list(v)) paste("list", paste(names(v), collapse = ",")) else paste("matrix", paste(rownames(v), collapse = ",")), "\n")
}
v <- tryCatch(cacoord(f, dim = 2), error = function(e) conditionMessage(e))
cat("dim 2 =>", if (is.character(v)) v else "value", "\n")
v <- tryCatch(cacoord(f, dim = 2, rows = TRUE), error = function(e) conditionMessage(e))
cat("dim 2 rows =>", if (is.character(v)) v else format(v, digits = 15), "\n")
