# oracle-platform: amd64
# Public outputs of WeightIt 2.1.0 (lm_weightit, glm_weightit and coxph_weightit with vcov "asympt" and "HC0") for
# test/fixtures/weightitModels.json, on a synthetic data set of 240 units. The behaviour is in
# oracle/weightit-models-behaviour.md; the experiments are in experiments/weightit-asympt/. Public calls only.
library(jsonlite)
suppressPackageStartupMessages({ library(WeightIt); library(survival) })
run <- function(expr) {
  warns <- character(0); msgs <- character(0)
  value <- withCallingHandlers(
    tryCatch(expr, error = function(e) structure(list(message = conditionMessage(e)), class = "caught")),
    warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") },
    message = function(m) { msgs <<- c(msgs, conditionMessage(m)); invokeRestart("muffleMessage") })
  if (inherits(value, "caught")) return(list(error = value$message, warnings = warns, messages = msgs))
  list(value = value, warnings = warns, messages = msgs)
}
d <- data.frame(
  treat = c(0, 0, 1, 1, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 0, 1, 1, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 1, 1, 1, 1, 0, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0),
  age = c(67, 66, 58, 75, 76, 45, 83, 72, 58, 70, 66, 57, 71, 55, 50, 57, 54, 72, 62, 54, 52, 71, 71, 54, 73, 57, 52, 72, 75, 54, 73, 45, 77, 62, 67, 58, 65, 67, 59, 60, 63, 59, 58, 71, 76, 49, 71, 60, 50, 73, 69, 60, 66, 54, 59, 60, 68, 65, 61, 69, 69, 63, 48, 60, 68, 70, 60, 74, 75, 63, 71, 73, 70, 50, 85, 72, 42, 75, 79, 73, 61, 65, 63, 71, 68, 63, 71, 43, 73, 66, 52, 63, 58, 40, 70, 65, 56, 53, 74, 53, 55, 63, 57, 62, 56, 63, 71, 57, 74, 65, 64, 49, 49, 52, 59, 67, 40, 74, 64, 58, 59, 72, 66, 45, 67, 65, 64, 62, 60, 56, 79, 63, 74, 81, 63, 65, 52, 62, 63, 69, 66, 73, 58, 88, 68, 62, 67, 73, 62, 78, 67, 44, 55, 56, 75, 62, 75, 44, 59, 67, 65, 63, 64, 88, 65, 65, 71, 52, 84, 49, 76, 72, 69, 74, 61, 60, 67, 70, 69, 54, 57, 66, 62, 76, 51, 67, 68, 71, 71, 51, 53, 60, 74, 66, 61, 58, 62, 67, 51, 67, 49, 74, 67, 66, 67, 77, 60, 64, 64, 78, 60, 54, 45, 52, 70, 63, 73, 58, 59, 51, 56, 57, 68, 56, 61, 62, 44, 75, 67, 67, 66, 66, 56, 66, 53, 67, 65, 75, 74, 52),
  sex = c("female", "female", "male", "female", "male", "male", "male", "male", "female", "female", "female", "female", "male", "male", "female", "male", "female", "male", "female", "female", "female", "female", "female", "male", "female", "female", "female", "female", "female", "female", "female", "male", "male", "male", "female", "female", "male", "male", "male", "male", "female", "female", "male", "female", "male", "male", "male", "female", "male", "female", "male", "female", "female", "female", "male", "male", "female", "female", "female", "female", "female", "female", "female", "female", "female", "male", "female", "female", "female", "female", "male", "female", "female", "female", "female", "male", "male", "male", "male", "male", "male", "male", "male", "male", "male", "female", "male", "female", "female", "female", "female", "female", "female", "male", "male", "female", "female", "female", "female", "female", "male", "male", "male", "female", "female", "male", "female", "male", "female", "male", "female", "male", "female", "female", "male", "female", "male", "male", "male", "female", "female", "female", "male", "female", "male", "female", "female", "male", "female", "female", "male", "male", "male", "male", "female", "female", "female", "female", "male", "male", "male", "male", "male", "male", "male", "female", "male", "female", "female", "female", "male", "female", "female", "female", "female", "female", "female", "female", "female", "male", "female", "male", "male", "female", "male", "female", "female", "female", "male", "male", "female", "male", "female", "female", "male", "male", "female", "male", "male", "female", "male", "female", "male", "female", "male", "male", "female", "male", "female", "female", "male", "female", "male", "female", "male", "male", "female", "male", "female", "female", "male", "male", "male", "female", "male", "female", "female", "female", "female", "female", "male", "male", "female", "male", "female", "male", "female", "male", "female", "female", "male", "female", "female", "female", "male", "female", "male", "female", "male", "male", "male", "male", "female", "male", "male", "male", "female", "male", "male", "male"),
  bmi = c(22.7, 26.8, 32.9, 23.4, 29.4, 24.7, 25.2, 23.1, 17, 26.7, 23.4, 29.9, 21.2, 25.7, 24.6, 20.9, 23.3, 27.8, 25.1, 23, 27.6, 24.8, 30.7, 27.7, 23.5, 24.8, 27.6, 29.9, 22.1, 24.9, 26.6, 30.3, 20, 31, 22.2, 29.5, 20.9, 20.4, 18.8, 22.6, 21.5, 24.3, 24, 24.6, 25.6, 25.6, 28.8, 23.1, 29.6, 33.9, 24.1, 17, 22.3, 30.6, 27.6, 27.4, 20.5, 29.7, 24.4, 26.9, 25.8, 28.9, 29.6, 26.4, 22.2, 20.6, 22.8, 23.4, 26.8, 32.1, 23.9, 26.6, 27.5, 25.5, 23.7, 21, 27.8, 26.4, 30.6, 31, 30.5, 28.2, 23.1, 23.6, 22.8, 18.4, 21.7, 21.8, 17.7, 25.7, 24.4, 28.1, 21.4, 20.3, 26, 23.1, 18.4, 18.8, 27.3, 20.6, 30.4, 17.3, 21.5, 31.6, 25.2, 28.3, 19.1, 24.2, 20, 21.3, 27, 30.4, 20.4, 23.4, 27.1, 21, 21.4, 25.2, 19.3, 26.3, 28.5, 26, 24.2, 27.9, 24.5, 28.8, 25.9, 24.9, 27.4, 25.5, 29.2, 34.1, 20.7, 24.9, 31.4, 17.9, 30.1, 21.9, 23.5, 28.4, 28.3, 25.5, 28.1, 25.8, 22.5, 34.6, 22.2, 26.2, 21.4, 25, 26.3, 20.9, 26.1, 26.6, 24.1, 24.6, 25.9, 28.5, 20.6, 27.7, 26, 26.2, 25.6, 24, 30.3, 27.1, 23.5, 28.5, 26.6, 25.3, 19.1, 23.8, 23.8, 24.4, 27.4, 25.6, 30.2, 20.8, 26.6, 23.4, 21.7, 23.4, 25.5, 28.5, 23.1, 30.1, 27.1, 23.9, 25, 21.5, 27.1, 32.1, 26.9, 20.5, 20.3, 26.9, 19.7, 26.5, 30.4, 24.4, 25.4, 24.6, 26.1, 24.4, 26.1, 23.4, 24.9, 28.5, 26.4, 26, 23.7, 26.4, 26.7, 25, 24.6, 22.7, 17, 23.1, 21.1, 28, 29.5, 26.6, 21.7, 21.2, 20.9, 20.7, 21.8, 28.8, 23.9, 29, 27.6, 23.2, 26.5, 22.1, 26.9, 26, 25.3, 26.3, 22.1, 27.7),
  diabetes = c("yes", "yes", "yes", "yes", "no", "no", "no", "no", "no", "yes", "no", "yes", "no", "yes", "no", "no", "no", "yes", "no", "no", "no", "no", "no", "no", "no", "no", "no", "yes", "no", "no", "no", "no", "no", "yes", "no", "yes", "yes", "no", "no", "no", "no", "no", "no", "no", "no", "no", "yes", "no", "no", "yes", "no", "no", "yes", "no", "no", "yes", "no", "yes", "yes", "no", "no", "no", "no", "no", "no", "yes", "no", "yes", "no", "no", "yes", "yes", "no", "yes", "no", "no", "yes", "yes", "no", "yes", "no", "no", "yes", "no", "yes", "no", "yes", "no", "no", "no", "no", "no", "no", "yes", "no", "no", "no", "no", "yes", "no", "no", "no", "no", "no", "no", "no", "yes", "yes", "no", "no", "no", "no", "no", "no", "yes", "no", "no", "yes", "no", "yes", "no", "yes", "yes", "no", "no", "no", "no", "no", "no", "yes", "no", "no", "no", "no", "no", "no", "no", "no", "no", "no", "no", "no", "no", "yes", "no", "no", "yes", "no", "yes", "no", "no", "no", "no", "no", "no", "no", "no", "no", "yes", "no", "no", "no", "no", "no", "yes", "yes", "no", "yes", "yes", "no", "no", "yes", "yes", "no", "no", "no", "yes", "no", "no", "no", "no", "no", "no", "no", "no", "yes", "yes", "no", "no", "no", "no", "no", "no", "no", "no", "yes", "no", "no", "no", "no", "no", "no", "yes", "yes", "yes", "yes", "no", "yes", "no", "yes", "no", "no", "yes", "yes", "no", "yes", "yes", "yes", "no", "no", "no", "yes", "no", "no", "no", "yes", "no", "yes", "no", "no", "no", "no", "no", "no", "no", "yes", "no", "no", "no", "no"),
  systolic = c(147, 104, 116, 142, 135, 118, 153, 107, 133, 146, 131, 157, 122, 111, 140, 113, 119, 118, 114, 133, 114, 115, 129, 93, 136, 139, 147, 136, 141, 142, 112, 133, 124, 131, 147, 122, 119, 121, 126, 116, 110, 118, 110, 121, 127, 95, 145, 115, 147, 162, 126, 105, 135, 118, 123, 133, 128, 136, 113, 124, 109, 134, 138, 132, 133, 143, 127, 140, 129, 112, 136, 146, 120, 127, 147, 119, 115, 138, 153, 129, 122, 138, 138, 102, 132, 125, 145, 137, 111, 146, 144, 133, 116, 117, 104, 96, 121, 125, 129, 123, 147, 132, 127, 125, 123, 124, 112, 106, 108, 121, 132, 138, 127, 110, 133, 120, 135, 115, 127, 123, 133, 115, 137, 120, 147, 106, 143, 105, 104, 129, 134, 107, 126, 148, 124, 121, 116, 136, 115, 135, 128, 149, 122, 126, 130, 155, 142, 103, 142, 142, 125, 118, 127, 121, 106, 111, 128, 126, 102, 130, 133, 134, 120, 152, 133, 138, 130, 123, 131, 122, 123, 114, 124, 114, 114, 102, 111, 117, 117, 142, 119, 114, 139, 129, 137, 150, 111, 119, 131, 123, 128, 118, 102, 117, 111, 138, 115, 129, 133, 113, 106, 141, 111, 120, 124, 126, 131, 103, 122, 143, 127, 119, 103, 109, 156, 123, 130, 113, 111, 141, 119, 110, 142, 105, 118, 118, 113, 147, 131, 123, 131, 119, 119, 91, 141, 118, 120, 123, 138, 129),
  pressure = c(127, 134, 133, 128, 141, 136, 139, 142, 124, 132, 138, 127, 140, 141, 127, 137, 119, 133, 142, 127, 133, 129, 136, 137, 132, 134, 134, 135, 144, 123, 133, 134, 130, 137, 141, 130, 141, 129, 133, 137, 130, 136, 124, 136, 141, 123, 134, 143, 121, 143, 124, 133, 143, 126, 136, 144, 134, 141, 127, 133, 145, 126, 132, 125, 130, 144, 128, 141, 144, 127, 142, 126, 137, 137, 139, 136, 137, 137, 142, 132, 130, 144, 131, 142, 123, 134, 144, 121, 141, 140, 127, 139, 125, 125, 140, 131, 130, 121, 137, 136, 125, 136, 141, 126, 136, 126, 137, 139, 134, 138, 145, 121, 129, 123, 133, 139, 121, 137, 126, 131, 139, 132, 137, 136, 133, 140, 122, 129, 140, 122, 138, 145, 137, 147, 122, 136, 138, 125, 133, 128, 134, 145, 126, 141, 141, 131, 136, 131, 134, 143, 131, 130, 137, 130, 145, 127, 140, 135, 129, 140, 127, 133, 141, 139, 132, 145, 135, 130, 135, 129, 147, 133, 140, 144, 132, 139, 124, 138, 146, 122, 136, 127, 133, 141, 124, 138, 146, 135, 138, 122, 131, 136, 129, 139, 124, 131, 135, 130, 126, 140, 120, 138, 128, 135, 143, 130, 131, 145, 132, 141, 126, 131, 135, 126, 136, 125, 132, 139, 127, 126, 141, 124, 141, 124, 133, 141, 122, 137, 146, 129, 141, 129, 132, 139, 126, 140, 126, 138, 145, 124),
  relapse = c(0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 0, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0),
  months = c(2, 18.4, 10.8, 27.2, 7.6, 24, 10.4, 26.7, 13.1, 35.5, 21.9, 2.3, 18.7, 5.1, 21.5, 7.9, 30.3, 16.7, 27.1, 13.4, 29.8, 16.2, 2.6, 19, 5.4, 21.8, 14.2, 24.6, 11, 27.4, 19.8, 30.1, 22.5, 2.9, 25.3, 5.7, 22.1, 8.5, 24.9, 17.3, 27.7, 14.1, 30.5, 16.8, 9.2, 19.6, 12, 22.4, 14.8, 25.2, 17.6, 28, 14.4, 30.8, 17.2, 3.5, 19.9, 6.3, 22.7, 15.1, 25.5, 17.9, 28.3, 14.7, 37.1, 17.5, 3.9, 20.2, 12.6, 29, 9.4, 31.8, 12.2, 28.6, 15, 37.4, 17.8, 4.2, 26.6, 6.9, 29.3, 9.7, 26.1, 12.5, 34.9, 15.3, 31.7, 18.1, 4.5, 26.9, 7.3, 23.6, 10, 26.4, 18.8, 29.2, 21.6, 2, 18.4, 4.8, 21.2, 7.6, 24, 16.4, 26.7, 13.1, 29.5, 15.9, 2.3, 18.7, 5.1, 27.5, 13.9, 24.3, 10.7, 33.1, 13.4, 35.8, 16.2, 2.6, 19, 5.4, 21.8, 8.2, 24.6, 11, 33.4, 19.8, 30.1, 22.5, 8.9, 19.3, 5.7, 22.1, 14.5, 24.9, 11.3, 33.7, 20.1, 30.5, 16.8, 3.2, 19.6, 12, 28.4, 8.8, 31.2, 11.6, 28, 20.4, 30.8, 17.2, 9.5, 19.9, 6.3, 22.7, 9.1, 25.5, 11.9, 28.3, 14.7, 31.1, 17.5, 3.9, 26.2, 6.6, 23, 15.4, 25.8, 12.2, 28.6, 15, 31.4, 23.8, 4.2, 20.6, 12.9, 23.3, 9.7, 32.1, 12.5, 28.9, 15.3, 37.7, 18.1, 4.5, 20.9, 7.3, 29.6, 10, 26.4, 18.8, 35.2, 15.6, 2, 18.4, 10.8, 21.2, 13.6, 30, 16.4, 32.7, 13.1, 29.5, 15.9, 8.3, 24.7, 5.1, 21.5, 13.9, 24.3, 10.7, 27.1, 13.4, 35.8, 16.2, 8.6, 19, 5.4, 27.8, 8.2, 30.6, 11, 27.4, 13.8, 30.1, 16.5, 8.9, 19.3, 11.7, 22.1, 8.5, 24.9, 17.3, 27.7, 14.1, 30.5, 16.8, 3.2, 19.6),
  died = c(0, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1))
f <- treat ~ age + sex + bmi + diabetes + systolic
res <- function(fit) {
  s <- summary(fit, ci = TRUE)$coefficients
  list(type = fit$vcov_type, coef = unname(coef(fit)), names = names(coef(fit)), vcov = unname(vcov(fit)),
       table = unname(s), columns = colnames(s))
}
out <- list(data = d, R = R.version.string, versions = sapply(c("WeightIt", "survival"), function(p) as.character(packageVersion(p))))
w <- list()
cases <- list(c("glm", "ATE"), c("glm", "ATT"), c("glm", "ATC"), c("glm", "ATO"), c("cbps", "ATE"), c("cbps", "ATT"),
              c("cbps", "ATC"), c("cbps", "ATO"), c("ipt", "ATE"), c("ipt", "ATT"), c("ipt", "ATC"), c("ebal", "ATE"),
              c("ebal", "ATT"), c("ebal", "ATC"))
for (k in cases) {
  id <- paste(k, collapse = "_")
  w <- weightit(f, data = d, method = k[1], estimand = k[2])
  for (v in c("asympt", "HC0")) {
    # the treatment alone, and with covariates in the outcome model
    out[[paste(id, "gaussian", v, sep = "_")]] <- run(res(lm_weightit(pressure ~ treat, data = d, weightit = w, vcov = v)))
    out[[paste(id, "gaussian3", v, sep = "_")]] <- run(res(lm_weightit(pressure ~ treat + age + bmi, data = d, weightit = w, vcov = v)))
    out[[paste(id, "binomial", v, sep = "_")]] <- run(res(glm_weightit(relapse ~ treat, data = d, weightit = w, family = binomial, vcov = v)))
    out[[paste(id, "binomial3", v, sep = "_")]] <- run(res(glm_weightit(relapse ~ treat + age + bmi, data = d, weightit = w, family = binomial, vcov = v)))
    out[[paste(id, "quasipoisson", v, sep = "_")]] <- run(res(glm_weightit(relapse ~ treat, data = d, weightit = w, family = quasipoisson, vcov = v)))
    out[[paste(id, "quasipoisson3", v, sep = "_")]] <- run(res(glm_weightit(relapse ~ treat + age + bmi, data = d, weightit = w, family = quasipoisson, vcov = v)))
    out[[paste(id, "cox", v, sep = "_")]] <- run(res(coxph_weightit(Surv(months, died) ~ treat, data = d, weightit = w, vcov = v)))
    out[[paste(id, "cox3", v, sep = "_")]] <- run(res(coxph_weightit(Surv(months, died) ~ treat + age + bmi, data = d, weightit = w, vcov = v)))
    # many tied deaths
    d$m5 <- ceiling(d$months / 5)
    out[[paste(id, "coxtied", v, sep = "_")]] <- run(res(coxph_weightit(Surv(m5, died) ~ treat, data = d, weightit = w, vcov = v)))
    out[[paste(id, "coxtiedbreslow", v, sep = "_")]] <- run(res(coxph_weightit(Surv(m5, died) ~ treat, data = d, weightit = w, vcov = v, ties = "breslow")))
  }
}
# stabilised weights
w <- weightit(f, data = d, method = "glm", estimand = "ATE", stabilize = TRUE)
for (v in c("asympt", "HC0")) {
  out[[paste("stab_gaussian", v, sep = "_")]] <- run(res(lm_weightit(pressure ~ treat, data = d, weightit = w, vcov = v)))
  out[[paste("stab_gaussian3", v, sep = "_")]] <- run(res(lm_weightit(pressure ~ treat + age + bmi, data = d, weightit = w, vcov = v)))
  out[[paste("stab_cox", v, sep = "_")]] <- run(res(coxph_weightit(Surv(months, died) ~ treat, data = d, weightit = w, vcov = v)))
}
# trimmed weights: asympt, and the default
w0 <- weightit(f, data = d, method = "glm", estimand = "ATE")
wt <- suppressMessages(trim(w0, at = 0.95))
out$trim_asympt <- run(res(lm_weightit(pressure ~ treat, data = d, weightit = wt, vcov = "asympt")))
out$trim_default <- run(res(lm_weightit(pressure ~ treat, data = d, weightit = wt)))
out$trim_HC0 <- run(res(lm_weightit(pressure ~ treat, data = d, weightit = wt, vcov = "HC0")))
# missing outcomes
dm <- d; dm$pressure[c(3, 40, 77, 120)] <- NA; dm$relapse[c(3, 40, 77, 120)] <- NA; dm$months[c(3, 40, 77, 120)] <- NA
for (v in c("asympt", "HC0")) {
  out[[paste("miss_gaussian", v, sep = "_")]] <- run(res(lm_weightit(pressure ~ treat, data = dm, weightit = w0, vcov = v)))
  out[[paste("miss_binomial", v, sep = "_")]] <- run(res(glm_weightit(relapse ~ treat, data = dm, weightit = w0, family = binomial, vcov = v)))
  out[[paste("miss_cox", v, sep = "_")]] <- run(res(coxph_weightit(Surv(months, died) ~ treat, data = dm, weightit = w0, vcov = v)))
}
# an aliased covariate in the outcome model; no event in one group; no event at all; one outcome value in one group
d$age2 <- 2 * d$age
out$alias <- run(res(lm_weightit(pressure ~ treat + age + age2, data = d, weightit = w0, vcov = "asympt")))
d$dz <- ifelse(d$treat == 1, 0, d$died)
out$cox_onegroup <- run(res(coxph_weightit(Surv(months, dz) ~ treat, data = d, weightit = w0, vcov = "asympt")))
d$d0 <- 0
out$cox_none <- run(res(coxph_weightit(Surv(months, d0) ~ treat, data = d, weightit = w0, vcov = "asympt")))
d$rz <- ifelse(d$treat == 1, 0, d$relapse)
out$binomial_sep <- run(res(glm_weightit(rz ~ treat, data = d, weightit = w0, family = binomial, vcov = "asympt")))
# a propensity score model that separates the groups
d$sep <- d$treat * 10 + d$age / 100
ws <- run(weightit(treat ~ sep, data = d, method = "glm", estimand = "ATE"))
out$ps_sep_warnings <- ws$warnings
out$ps_sep <- run(res(lm_weightit(pressure ~ treat, data = d, weightit = ws$value, vcov = "asympt")))
write(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string"), "/out/weightitModels.json")
