# Second reading: src/io/*

Scripts (this folder): t1-t10.mjs; writers sav.mjs, por.mjs, xpt.mjs, xl.mjs. Run: fnm exec --using=v24.19.0 -- node tN.mjs (from this folder).

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| IO1 | sas-xpt-v5.ts:110 (inferRowCount), readXptV5 | XPT file with 2+ members: next member's headers and data returned as rows of the first | confirmed (V5); V8 suspected | high |
| IO2 | spss-por.ts:339 | POR: missing range followed by a discrete value: range lost | confirmed | high |
| IO3 | spss-sav.ts:556,595,850,973; spss-por.ts:241 | string values with leading blanks: user-missing not applied, value labels not matched | confirmed (SAV, POR) | high |
| IO4 | xlsx.ts:906 | rows without r="" are placed two rows apart: null rows interleaved | confirmed | medium |
| IO5 | xlsx.ts:410,471 | OOXML _xHHHH_ escapes not decoded | confirmed | medium |
| IO6 | readxl.ts:280,365 | duplicate names in colNames array: a column is silently lost | confirmed | medium |
| IO7 | haven.ts:346-353 | date/date-time columns: value labels and userMissing stay in file units; asFactor never applies them | confirmed (SAV, DTA) | medium |
| IO8 | spss-sav.ts:866 | long-string (width>8) value labels reordered when values look like integers | confirmed | low |
| IO9 | haven.ts:258 | dates:"iso": fraction rounding to 1000 ms drops a second | confirmed | low |
| IO10 | readxl.ts:365; delim.ts (checkNames:false) | column named "__proto__" missing from data (listed in columns) | confirmed | low |
| IO11 | readxl.ts:~273 | colNames array with colTypes "skip": only names of kept columns rejected (readxl's help allows them, from memory) | suspected | low |

## Details

IO1  t6.mjs: readXpt(xpt(member A: x=[1,2], member B: y=[3]))
  got nrow 91: x=[1,2,3.69e-40,...,3] ; with a character column: ["a","b","",...,"HEADER R","ECORD***","****MEMB",...], only the generic "blank rows" warning.
  expected 2 rows (docs: "the first member's data"), or an error. Cause: everything after OBS header is taken as observations; no search for the next "HEADER RECORD*******MEMBER".

IO2  t4.mjs: POR X with "B"(5,7) then "8"(99); data 6,5,99 -> [6,null,null], userMissing {values:[5,7,99]}.
  "9"(LO THRU 0) then "8"(99); data -5,0,3,99 -> [-5,null,3,null].
  expected [null,null,null] and [null,null,3,null] (SPSS allows a range plus one value; readSav handles it). Cause: case "8" pushes and sets missingKind="discrete", so isMissing compares the endpoints only.

IO3  t3.mjs: SAV A2 column data " 1"," 2"," 9"; missing ' 9'; labels ' 1'=yes, ' 2'=no.
  got data [" 1"," 2"," 9"], labels for "1","2", userMissing ["9"]; asFactor levels [" 1"," 2"," 9","yes","no"].
  expected data [" 1"," 2",null], factor yes/no. Cause: data use trimEndField (leading blanks kept), labels/missing use trimField (leading blanks removed). Same in POR (t4: readConvertedString trims both ends). " a" and "a" labels also collapse into one.

IO4  t8.mjs: sheet <row><c t="inlineStr">x</c></row><row><c><v>1</v></c></row>... (r is optional in ECMA-376)
  got {x:[null,1,null,2,null,3]}; expected {x:[1,2,3]}. Cause: rowNumber = maxRow + 2, right only for the first row (maxRow=-1); later rows need maxRow + 1.

IO5  t5.mjs: cell text "line1_x000D_\nline2" returned literally; shared string "a_x005F_x000D_b_x0009_c" literally.
  expected "line1\r\nline2", "a_x000D_b\tc" (ECMA-376 ST_Xstring; Excel writes _x000D_ for CR).

IO6  t5.mjs: readXlsx(2x2 sheet, {colNames:['a','a']}) -> data {"a":["y","2"]}, columns [a,a]. Column 1 ["x","1"] gone. Expected repaired names or an error.

IO7  t3.mjs/t9.mjs: DTA %td column value 1 labelled "special": data [-3653,-3652,null], valueLabels [{value:1}]; asFactor levels ["-3653","-3652","special"] - the row holding 1 (= -3652) is not "special".
  SAV DATE: data [100,101], valueLabels value 12228105600, userMissing [12228019200] -> same. Cause: finish() converts data only (SAS/SPSS/Stata epoch shift), not labels or missing values.

IO8  t3.mjs: width-10 column, labels in file order "b","10","2" -> valueLabels order "2","10","b"; asFactor levels:"labels" -> [two,ten,bee]; documented "in the file's order". Cause: Object.entries of a plain object.

IO9  t8.mjs: SAV TIME value 59.9999999, dates:"iso" -> "00:00:59"; expected "00:01:00" (fraction() returns "" for ms=1000 without carrying). Same for date-times.

IO10 t2/t5: readCsv('__proto__,b\n1,2\n',{checkNames:false}).data has only b; readXlsx header "__proto__" likewise (data[name]= on a plain object).

## Coverage
Read completely: encoding.ts, binary.ts, civil-date.ts, ibm-hex-float.ts, readxl.ts, delim.ts.
Read in large part: haven.ts, xlsx.ts (from ZIP64 parsing on), stata-dta.ts, sas7bdat.ts, spss-sav.ts, spss-por.ts, sas-xpt-v5/v8.ts, sas-compression.ts, spss-compression.ts.
Not read: errors.ts, types.ts, inflate.ts (fuzzed instead: 150 random xlsx against zlib, levels/strategies: no fault).
Run: readTable, readCsv, readCsv2, readDelim, readDelim2, readXlsx, excelSheets, readSav, readPor, readSas (fixtures: row selection consistent), readXpt, readDta (format 115), asFactor.
Not covered: compressed SAS/ZSAV files of my own, big-endian files, very long strings, strL, DTA 117+ of my own.
In delim.ts no fault found beyond IO10.

Confirmed: 3 high, 4 medium, 3 low (IO11 suspected, low).
