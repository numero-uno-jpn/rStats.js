// Reading data files (rStats.js/io, from 1.36.0): SAS (.sas7bdat), SAS transport (.xpt V5 and V8), SPSS (.sav,
// .zsav, .por) and Stata (.dta, from 1.37.0) as R's haven reads them, Excel (.xlsx) as readxl reads it, and delimited text (CSV, TSV) as read.table does. From the file's bytes, so that it works in browsers and Node alike. Not in
// dist/rstats.js, as the other areas from 1.7.0 on.
export { readSas, readXpt, readSav, readPor, readDta, asFactor, } from "../io/haven.js";
export { readXlsx, excelSheets, } from "../io/readxl.js";
export { readTable, readCsv, readCsv2, readDelim, readDelim2, } from "../io/delim.js";
