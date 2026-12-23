# Block J9: departures from R (new or changed)

- readXlsx, text of a formula with `_xHHHH_` escapes: readxl 1.6.0 leaves "a_x000D_b" (03-readxl.txt) but undoes it for shared strings; ECMA-376 types both as ST_Xstring. rStats.js undoes both.
- readXlsx, range "'John''s'!A1:A3": readxl 1.6.0 stops ("length(parsed$ref_v) %in% 1:2 is not TRUE", 02-readxl.txt); rStats.js reads it as Excel writes it.
- readSav, character code 2 or 3 without an encoding record: haven reads windows-1252 (its documentation); rStats.js reads UTF-8 or Japanese, with a warning, where the strings plainly are.
- qcc, np chart, equal calibration sizes and new groups of another size (04-qcc-np.txt): qcc 2.7 keeps the calibration centre 6 for groups of 100 (n p-bar is 12), draws their limits about it (0 to 14.88; right: 2.25 to 21.75) and so reports the violating runs 17, 18, 19. rStats.js centres every group on its size times the calibration proportion and reports none. (Its limits were right before; the centre and the runs are new.)
