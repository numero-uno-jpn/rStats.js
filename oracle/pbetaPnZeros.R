# The expansion for large a and small b of the incomplete beta function (src/special/incbetLargeA.ts) near the zeros
# of its coefficients (fixtures pbetaPnZeros, pfPnZeros).
#
# The coefficients p_n of (sinh(w)/w)^(b - 1) are polynomials in b with real zeros: p_2 at b = 7/5, p_4 at 9/5, p_6 at
# 1.98899, p_7 at 2.53111, ... Near one of them the term p_n J_n of the expansion is far below its neighbours, and
# before 1.44.0 the sum stopped there as if the rest were as small: pbeta(x, a, 1.4) was off by up to 3e-9 and
# pbeta(x, a, 1.8) by up to 4e-14, in b within up to 3e-4 and 6e-4 of the zeros (experiments/pbeta144-log.md). The
# cases put b on the zeros and at offsets around them that cross the edges of that band, with a from 15 to 1000 and
# 1 - x from 0.01
# (u = -(a + (b - 1)/2) log x below the median of Gamma(b, 1) for a = 15 and 25.9: the other side of the expansion)
# to 0.25, in both tails and on the log scale; b = 1.5 and 1.75 are controls away from the zeros. pfPnZeros: the F
# distribution with df1 = 2.8 and 3.6 (b = 1.4 and 1.8 in the frame of df2/2), among them wp.rmanova's case that
# showed the defect (df 2.8 and 51.8 at R's qf(0.05, 2.8, 51.8, lower.tail = FALSE)).
#
# Every case has a reference value (<name>.ref.json, written here as in oracle/largea.R): ref_betainc of
# oracle/_common.R, both tails each by its positive-term series at 256 bits (the other tail from 1300 bits or more
# where it is the difference from 1). It is also registered for scripts/refresh-references.sh.
source("/oracle/_common.R")
suppressMessages(library(Rmpfr))

# Writes <name>.ref.json with a reference value for every finite case (format of oracle/_reference.R).
# Skipped when oracle/_reference.R sources this file
write_references <- function(name, grid, ref) {
  if (exists("ORACLE_REF_MODE") && isTRUE(ORACLE_REF_MODE)) return(invisible(NULL))
  res <- list()
  for (i in seq_len(nrow(grid))) {
    row <- as.list(grid[i, , drop = FALSE])
    r <- asNumeric(ref(row))
    if (length(r) == 1 && !is.na(r)) {
      args <- lapply(row, function(v) if (is.logical(v)) v else num2str(v))
      res[[length(res) + 1]] <- list(args = args, reference = num2str(r))
    }
  }
  tj <- function(x) jsonlite::toJSON(x, auto_unbox = TRUE, digits = NA)
  lines <- c("[", if (length(res)) paste0("  ", vapply(res, tj, character(1)),
                                            c(rep(",", length(res) - 1), "")), "]")
  writeLines(lines, file.path("/out", paste0(name, ".ref.json")))
  cat(sprintf("%s: reference values for %d / %d cases\n", name, length(res), nrow(grid)))
}

# ---- pbeta ----

offsets <- c(0, -1e-6, 5e-5, -2e-4, 2e-4, -1e-3, 1e-3)
b <- c(1.4 + offsets, 1.8 + offsets, 1.9889855740014508, 2.531112707050324, 1.5, 1.75)
bgrid <- grid_of(y = c(0.01, 0.05, 0.1, 0.2, 0.25), shape1 = c(15, 25.9, 100, 1000), shape2 = b)
bgrid <- data.frame(q = 1 - bgrid$y, shape1 = bgrid$shape1, shape2 = bgrid$shape2)
bgrid <- with_tails(bgrid)
rownames(bgrid) <- NULL
ref_pbeta <- function(r) ref_betainc(r$shape1, r$shape2, r$q, r$lowerTail, r$logP)
write_fixture("pbetaPnZeros", bgrid, function(r)
  pbeta(r$q, r$shape1, r$shape2, lower.tail = r$lowerTail, log.p = r$logP), ref_pbeta)
write_references("pbetaPnZeros", bgrid, ref_pbeta)

# ---- pf ----

# pf(x, m, n) = I_z(m/2, n/2) with z = m x / (n + m x), formed at 6500 bits from the double x
ref_pf <- function(r) {
  M <- Rmpfr::mpfr(r$df1, 6500); N <- Rmpfr::mpfr(r$df2, 6500); X <- Rmpfr::mpfr(r$q, 6500)
  ref_betainc(r$df1 / 2, r$df2 / 2, M * X / (N + M * X), r$lowerTail, r$logP, xc = N / (N + M * X))
}
fgrid <- rbind(grid_of(q = c(0.5, 1, 2, 3, 5), df1 = c(2.8, 3.6), df2 = c(30, 51.8, 200)),
               data.frame(q = qf(c(0.05, 0.01), 2.8, 51.8, lower.tail = FALSE), df1 = 2.8, df2 = 51.8))
fgrid <- with_tails(fgrid)
rownames(fgrid) <- NULL
write_fixture("pfPnZeros", fgrid, function(r)
  pf(r$q, r$df1, r$df2, lower.tail = r$lowerTail, log.p = r$logP), ref_pf)
write_references("pfPnZeros", fgrid, ref_pf)
