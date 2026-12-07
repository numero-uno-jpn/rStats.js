// The demo's sample files that R cannot write here (see scripts/demo-samples.R, which writes the others): the same
// survey as SPSS portable (.por: value labels, the user-defined missing value 99, variable labels, a date) and as
// Excel (.xlsx: an English and a Japanese sheet, dates as date cells), with the writers of the comparisons
// (oracle/io-por.mjs, oracle/io-xlsx.mjs). The values must stay those of demo-samples.R.
//
//   node scripts/demo-samples.mjs            (writes demo/samples/survey.por and survey.xlsx)
//
// Written for rStats.js (no ported code).
import { writeFileSync } from "node:fs";
import { dataset } from "../oracle/io-por.mjs";
import { workbook } from "../oracle/io-xlsx.mjs";

const OUT = new URL("../demo/samples/", import.meta.url);
const id = Array.from({ length: 12 }, (_, i) => i + 1);
const group = id.map((i) => "ABC"[(i - 1) % 3]);
const sex = [1, 2, 2, 1, 1, 2, 1, 2, 2, 1, 2, 1];
const age = [34, 41, 29, 99, 52, 38, 45, 27, 61, 33, 48, 56];
const score = [72.5, 81, 64.5, 90, null, 77.5, 68, 85.5, 59, 74, 88, 70.5];
const visit = [0, 3, 7, 10, 14, 17, 21, 24, 28, 31, 35, 38].map((d) => Date.parse("2026-04-01T00:00:00Z") / 86400000 + d);

// SPSS portable: dates are seconds from 1582-10-14
const SPSS_EPOCH_DAYS = 141428;
const por = dataset([
  { name: "id", width: 0, fmt: [5, 8, 0], label: "Respondent" },
  { name: "group", width: 1, label: "Group" },
  { name: "sex", width: 0, fmt: [5, 8, 0], label: "Sex", labels: [[1, "Male"], [2, "Female"]] },
  { name: "age", width: 0, fmt: [5, 8, 0], label: "Age (99 means refused)", missing: { values: [99] }, labels: [[99, "Refused"]] },
  { name: "score", width: 0, fmt: [5, 8, 1], label: "Test score" },
  { name: "visit", width: 0, fmt: [20, 11, 0], label: "Date of visit" },
], id.map((_, i) => [id[i], group[i], sex[i], age[i], score[i], (visit[i] + SPSS_EPOCH_DAYS) * 86400]));
writeFileSync(new URL("survey.por", OUT), por);

// Excel: a date is the days from 1899-12-30 with a date format (14: m/d/yyyy)
const EXCEL_EPOCH_DAYS = -25569;
const date = (d) => ({ date: d - EXCEL_EPOCH_DAYS, fmt: 14 });
const rows = (header, sexNames) => [header, ...id.map((_, i) => [id[i], group[i], sexNames[sex[i] - 1], age[i] === 99 ? null : age[i], score[i], date(visit[i])])];
writeFileSync(new URL("survey.xlsx", OUT), workbook([
  { name: "survey", rows: rows(["id", "group", "sex", "age", "score", "visit"], ["Male", "Female"]) },
  { name: "日本語", rows: rows(["ID", "群", "性別", "年齢", "得点", "来院日"], ["男性", "女性"]) },
]));
console.log("wrote survey.por and survey.xlsx to demo/samples");
