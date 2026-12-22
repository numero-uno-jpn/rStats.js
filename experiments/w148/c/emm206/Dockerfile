# The oracle image with emmeans 2.0.6, the GitHub development version (2026-12-01; CRAN has 2.0.5 of 2026-11-23) at the
# commit ChatGPT c's answer read (section A), for running the experiments of D1548, D1549 and D1554 again before they
# are reported. Only emmeans is replaced (installed from the commit's archive; no compiled code); every other package
# stays at the 4.6.2-w147b image's version (the build prints the packages whose version changed and fails if any
# other did). The fixtures keep their own tags.
#
#   docker build --platform linux/amd64 -f experiments/w148/c/emm206/Dockerfile -t rstats-oracle-amd64:4.6.2-emm206 experiments/w148/c/emm206

FROM rstats-oracle-amd64:4.6.2-w147b
ARG COMMIT=b141220a0940ac49e3d6c863b160f8ff2d904b9b
RUN Rscript -e 'before <- installed.packages()[, "Version"]; \
                install.packages("https://github.com/rvlenth/emmeans/archive/'"${COMMIT}"'.tar.gz", repos = NULL, type = "source"); \
                after <- installed.packages()[, "Version"]; \
                ch <- names(after)[is.na(before[names(after)]) | before[names(after)] != after]; \
                cat(sprintf("changed: %s %s -> %s\n", ch, before[ch], after[ch]), sep = ""); \
                cat("emmeans", as.character(packageVersion("emmeans")), "\n"); \
                if (!identical(ch, "emmeans") || packageVersion("emmeans") != "2.0.6") quit(status = 1)'
