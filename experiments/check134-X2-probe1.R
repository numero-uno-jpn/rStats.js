# 1.34.0 X2 probe 1: what the plotting functions of metafor and meta return (for funnelPlotData's contourCentre and
# labbePlotData's plim), and boxplot.stats' do.conf / do.out. Public calls and their documented return values only.
suppressPackageStartupMessages({ library(metafor); library(meta); library(jsonlite) })
out <- list()
pdf(NULL)
e <- escalc(measure = "RR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = dat.bcg)
u <- rma(yi, vi, data = e)
f1 <- funnel(u, level = c(90, 95, 99), refline = 0.2)
out$metafor_funnel_class <- class(f1)
out$metafor_funnel_names <- names(f1)
out$metafor_funnel <- f1
m <- metagen(e$yi, sqrt(e$vi))
f2 <- funnel(m, contour.levels = c(0.9, 0.95, 0.99), ref = 0.2)
out$meta_funnel_class <- class(f2)
out$meta_funnel_names <- names(f2)
l1 <- labbe(rma.mh(ai = tpos, bi = tneg, ci = cpos, di = cneg, data = dat.bcg, measure = "RR"), plim = c(1, 5))
out$labbe_class <- class(l1)
out$labbe_names <- names(l1)
out$labbe <- l1
l2 <- labbe(rma.mh(ai = tpos, bi = tneg, ci = cpos, di = cneg, data = dat.bcg, measure = "RR"))
out$labbe_default <- l2
x <- c(1, 2, 3, 4, 5, 6, 7, 8, 30)
out$bs_noconf <- boxplot.stats(x, do.conf = FALSE)
out$bs_noout <- boxplot.stats(x, do.out = FALSE)
dev.off()
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "string", force = TRUE))
