# supsmu(trace = TRUE) on cars (tied x) and on cars with distinct x: what R prints per span (2026-12-01, guide 8)
sp <- cars$speed; d <- cars$dist
cat("== cars\n"); invisible(supsmu(sp, d, trace = TRUE))
cat("== jittered\n"); invisible(supsmu(sp + (seq_along(sp) %% 7) * 1e-3, d, trace = TRUE))
