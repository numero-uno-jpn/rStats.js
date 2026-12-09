# edgeall smooth probe 1: R's smooth (Tukey's running medians) on data with infinite values, twiceit and not
# (rStats.js's tukeySmooth did not return on c(Inf, 1, -Inf, 2, Inf, 3) with 3RSR and twiceit). Public calls only.
# Written for rStats.js (no ported code).
for (x in list(c(Inf, 1, -Inf, 2, Inf, 3), c(1, Inf, 3, 2, 5), c(Inf, 1, 1, 2, -Inf))) for (kind in c("3RSR", "3RS3R", "3R", "3RSS", "S")) for (tw in c(FALSE, TRUE)) {
  r <- tryCatch(as.numeric(smooth(x, kind = kind, twiceit = tw)), error = function(e) paste("error:", conditionMessage(e)))
  cat(sprintf("%s %s twiceit=%s: %s\n", paste(x, collapse = ","), kind, tw, paste(r, collapse = ",")))
}
# endrule "copy" (rStats.js's case): the ends keep an infinite value, so twicing's residual there is Inf - Inf
for (kind in c("3RSR", "3RS3R", "3R", "3RSS", "3")) {
  r <- tryCatch(as.numeric(smooth(c(Inf, 1, -Inf, 2, Inf, 3), kind = kind, twiceit = TRUE, endrule = "copy")), error = function(e) paste("error:", conditionMessage(e)))
  cat(sprintf("Inf,1,-Inf,2,Inf,3 %s twiceit endrule=copy: %s\n", kind, paste(r, collapse = ",")))
}
