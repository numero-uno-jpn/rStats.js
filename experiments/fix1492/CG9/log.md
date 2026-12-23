# CG9: the third term of Mauchly's expansion
Applied 2026-12-23 (J10's patch). It is 3p, p the dimension tested; R has 3k, k the number of measurements. R's own numbers are reproduced with 3k to 1e-11
in every differing case (01-reference-3p.py), so nothing else differs. 5 cases of mauchlyTest, 24 cells of aovEz and one case of the covering array are
registered as known differences, with references of 40 digits. Largest change of p there: 1.7e-3. With two or three measurements (p <= 2) nothing changes.
To do with the records: differences (new entry), CHANGELOG, bugs.json, a report to R (the outside reader first).
