# The demo's sample files (demo/samples/, offered for download on the Data files tab): one small survey, written by
# R and haven in the formats they write: CSV (UTF-8, and a Japanese one in UTF-8 and in Shift_JIS), TSV, SPSS .sav and
# .zsav (value labels, a user-defined missing value, variable labels, a date), SAS transport .xpt (version 5) and
# .sas7bdat, Stata .dta (format 118; the refused age as the extended missing value .a, its label "Refused"). scripts/demo-samples.mjs writes the same survey as SPSS portable (.por) and Excel (.xlsx), which R cannot
# write here; the two scripts must keep the same values (test/io/demoSamples.test.ts reads every file).
#   docker run --rm -i --network none --platform linux/amd64 -e LANGUAGE=en -e LC_ALL=C.UTF-8 \
#     -v "$PWD/demo/samples":/out --entrypoint Rscript rstats-oracle-amd64:4.6.2 - < scripts/demo-samples.R
# Written for rStats.js (no ported code).
suppressMessages(library(haven))
id <- 1:12
group <- rep(c("A", "B", "C"), 4)
sex <- c(1, 2, 2, 1, 1, 2, 1, 2, 2, 1, 2, 1)
age <- c(34, 41, 29, 99, 52, 38, 45, 27, 61, 33, 48, 56)
score <- c(72.5, 81, 64.5, 90, NA, 77.5, 68, 85.5, 59, 74, 88, 70.5)
visit <- as.Date("2026-04-01") + c(0, 3, 7, 10, 14, 17, 21, 24, 28, 31, 35, 38)

# CSV and TSV: the sex as its label, the age 99 as NA (a text file has no user-defined missing values)
sexText <- c("Male", "Female")[sex]
ageNA <- ifelse(age == 99, NA, age)
plain <- data.frame(id = id, group = group, sex = sexText, age = ageNA, score = score, visit = format(visit))
write.csv(plain, "/out/survey.csv", row.names = FALSE, na = "")
write.table(plain, "/out/survey.tsv", sep = "\t", row.names = FALSE, na = "")
ja <- data.frame(ID = id, "群" = group, "性別" = c("男性", "女性")[sex], "年齢" = ageNA, "得点" = score, "来院日" = format(visit),
  check.names = FALSE)
write.csv(ja, "/out/survey-ja.csv", row.names = FALSE, na = "", fileEncoding = "UTF-8")
write.csv(ja, "/out/survey-ja-sjis.csv", row.names = FALSE, na = "", fileEncoding = "CP932")

# SPSS: value labels on sex, 99 a user-defined missing value of age, variable labels; English and Japanese labels
spss <- function(sexLabels, refused, labels) {
  d <- data.frame(id = id, group = group)
  d$sex <- labelled(sex, sexLabels)
  d$age <- labelled_spss(age, setNames(99, refused), na_values = 99)
  d$score <- score
  d$visit <- visit
  for (n in names(labels)) attr(d[[n]], "label") <- labels[[n]]
  d
}
en <- spss(c(Male = 1, Female = 2), "Refused", list(id = "Respondent", group = "Group", sex = "Sex", age = "Age (99 means refused)",
  score = "Test score", visit = "Date of visit"))
write_sav(en, "/out/survey.sav")
write_sav(en, "/out/survey.zsav", compress = "zsav")
jp <- spss(c("男性" = 1, "女性" = 2), "回答拒否", list(id = "回答者", group = "群", sex = "性別", age = "年齢 (99 は回答拒否)",
  score = "得点", visit = "来院日"))
write_sav(jp, "/out/survey-ja.sav")

# SAS: no value labels in the file (SAS keeps them in a format catalog); the age 99 as a missing value
sas <- data.frame(id = id, group = group, sex = sex, age = ageNA, score = score, visit = visit)
for (n in names(sas)) attr(sas[[n]], "label") <- attr(en[[n]], "label")
write_xpt(sas, "/out/survey.xpt", version = 5)
suppressWarnings(write_sas(sas, "/out/survey.sas7bdat"))

# Stata: value labels on sex, the refused age as .a with its label (Stata's extended missing values), variable labels
stata <- function(sexLabels, refused, labels) {
  d <- data.frame(id = id, group = group)
  d$sex <- labelled(sex, sexLabels)
  d$age <- labelled(ifelse(age == 99, tagged_na("a"), age), setNames(tagged_na("a"), refused))
  d$score <- score
  d$visit <- visit
  for (n in names(labels)) attr(d[[n]], "label") <- labels[[n]]
  d
}
write_dta(stata(c(Male = 1, Female = 2), "Refused", lapply(en, attr, "label")), "/out/survey.dta", version = 14)
write_dta(stata(c("男性" = 1, "女性" = 2), "回答拒否", lapply(jp, attr, "label")), "/out/survey-ja.dta", version = 14)
cat("wrote 11 files\n")
