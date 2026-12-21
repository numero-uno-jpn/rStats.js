# The oracle image with forecast 9.1.0 (CRAN 2026-12-10: the fixes of R008 / R044, forecast#1339 and #1340, and of
# dm.test's sample size with missing errors, #1342), for comparing D0801 and D1442 again (W3 of 1.47.0). Only forecast
# is replaced; every other package stays at the 4.6.2-w147 image's version (the build prints the packages whose
# version changed and fails if any other did). The fixtures keep their own tags.
#
#   docker build --platform linux/amd64 -f experiments/w147/w3/forecast91/Dockerfile -t rstats-oracle-amd64:4.6.2-w147b experiments/w147/w3/forecast91

FROM rstats-oracle-amd64:4.6.2-w147
ARG FORECAST_SNAPSHOT=2026-12-17
RUN Rscript -e 'before <- installed.packages()[, "Version"]; \
                install.packages("forecast", repos = "https://p3m.dev/cran/__linux__/resolute/'"${FORECAST_SNAPSHOT}"'", dependencies = FALSE); \
                after <- installed.packages()[, "Version"]; \
                ch <- names(after)[is.na(before[names(after)]) | before[names(after)] != after]; \
                cat(sprintf("changed: %s %s -> %s\n", ch, before[ch], after[ch]), sep = ""); \
                suppressPackageStartupMessages(library(forecast)); \
                cat("forecast", as.character(packageVersion("forecast")), "\n"); \
                if (!identical(ch, "forecast") || packageVersion("forecast") != "9.1.0") quit(status = 1)'
