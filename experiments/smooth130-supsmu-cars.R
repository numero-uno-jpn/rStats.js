# supsmu on cars (many tied x): fixed spans against the default "cv", and the same x made distinct (2026-12-01, guide 8)
library(jsonlite)
sp <- cars$speed; d <- cars$dist
spans <- c(0.05, 0.2, 0.5, 0.3)
fixed <- lapply(spans, function(s) supsmu(sp, d, span = s)$y)
jit <- sp + (seq_along(sp) %% 7) * 1e-3
cvj <- supsmu(jit, d)
cat(toJSON(list(spans = spans, fixed = fixed, cv = supsmu(sp, d)$y, ux = supsmu(sp, d)$x,
  jitx = jit, cvJit = list(x = cvj$x, y = cvj$y), bass5 = supsmu(sp, d, bass = 5)$y), digits = I(17)), "\n")
