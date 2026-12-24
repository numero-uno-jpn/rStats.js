# Block J9: new messages

- readXlsx (RangeError): "XLSX: sheet \"Chart1\" is a chart sheet or another sheet without cells; the worksheets are \"S\"."
- coefPlotData (TypeError): "coefPlotData needs a fit of lm or aov, ..." (the end as predictionBandData's)
- readSav, code 2 or 3 (existing warnings, new condition): "the file does not declare its character encoding; its strings were read as Shift_JIS (they are not valid UTF-8)" and the same for EUC-JP
- readSav, "UTF-8" in capitals, and readSas with two broken names (existing warning, new condition): "the file declares UTF-8 but its strings are not valid UTF-8; ..."
