for (p in c("forecast", "tseries", "ordinal", "metafor")) cat(p, as.character(packageVersion(p)), system.file(package = p), "\n")
