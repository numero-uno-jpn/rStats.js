# b9 item 1: where to report to outliers (its DESCRIPTION's fields: maintainer, bug reports, URL, version, date)
d <- packageDescription("outliers")
for (f in c("Package", "Version", "Date", "Maintainer", "BugReports", "URL", "License", "Packaged", "Date/Publication")) cat(f, ": ", if (is.null(d[[f]])) "(none)" else d[[f]], "\n", sep = "")
