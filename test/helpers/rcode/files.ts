// The cases of the readers of files (src/rcode/files.ts) and of the data of emmeans' plots. R reads the files of
// test/fixtures as /out (scripts/oracle.sh).
//
// Written for rStats.js.

import { readFileSync } from "node:fs";
import { ref, type AreaCase, type Columns } from "./area.js";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
interface Pair { r: string; js: (r: Any) => unknown }
const c = (fn: string, name: string, args: unknown[], pair: Pair, more: Partial<AreaCase> = {}): AreaCase => ({ id: `${fn}-${name}`, fn, args, ...pair, ...more });
/** Texts as numbers: their lengths and characters */
const CODES = "function(v) if (!is.character(v) && !is.factor(v)) as.numeric(v) else unlist(lapply(as.character(v), function(s) if (is.na(s)) NA else utf8ToInt(s)))";
const ALL: Pair = {
  r: `function(x) { codes <- ${CODES}; c(dim(x), codes(names(x)), unlist(lapply(x, codes))) }`,
  js: (f) => {
    const codes = (v: Any[]): Any[] => v.map((s) => (typeof s === "string" ? Array.from(s, (ch) => ch.codePointAt(0)!) : s));
    const names: string[] = Object.keys(f.data);
    const data: Any[][] = names.map((n) => f.data[n]);
    return [data[0]?.length ?? 0, names.length, codes(names), data.map(codes)];
  },
};
const file = (path: string, options?: Record<string, unknown>): { args: unknown[]; more: Partial<AreaCase> } => {
  const rest = options === undefined ? [] : [options];
  return { args: [new Uint8Array(readFileSync(`test/fixtures/io/${path}`)), ...rest], more: { codeArgs: [ref(`"/out/io/${path}"`), ...rest] } };
};
const read = (fn: string, name: string, path: string, options?: Record<string, unknown>): AreaCase => {
  const { args, more } = file(path, options);
  return c(fn, name, args, ALL, more);
};

const d: Columns = { y: [5, 7, 6, 9, 11, 10, 8, 12, 9, 13, 10, 15], a: ["p", "p", "q", "q", "p", "p", "q", "q", "p", "p", "q", "q"], b: ["u", "v", "u", "v", "u", "v", "u", "v", "u", "v", "u", "v"], x: [1, 3, 2, 5, 4, 6, 7, 5, 8, 9, 7, 12] };
const lm = { frames: { d }, made: { fit: { fn: "lm", args: ["y ~ a * b + x", ref("d")] } } };
const means = { frames: { d }, made: { ...lm.made, m: { fn: "emmeans", args: [ref("fit"), "a", { by: "b" }] } }, tolerance: 1e-8 };

const labelled: Partial<AreaCase> = { made: { f: { fn: "readSav", args: file("haven/labels.sav").args, r: 'haven::read_sav("/out/io/haven/labels.sav")' } } };

export const filesCases: AreaCase[] = [
  ...(["readTable", "readCsv", "readCsv2", "readDelim", "readDelim2"] as const).flatMap((fn) => {
    const [sep, dec] = { readTable: [" ", "."], readCsv: [",", "."], readCsv2: [";", ","], readDelim: ["\t", "."], readDelim2: ["\t", ","] }[fn]!;
    const text = `a,b,c\n1,x,2.5\n2,NA,3\n\n3,'y z',4 # end\n`.replace(/[,.]/g, (ch) => (ch === "," ? sep! : dec!)).replace(" # end", "# end");
    const names = { commentChar: "#", header: true };
    return [
      c(fn, "plain", [text, { ...names, quote: "'" }], ALL),
      c(fn, "options", [text, { header: false, skip: 1, nrows: 2, colNames: ["u", "v", "w"], naStrings: ["NA", "x"], blankLinesSkip: true, fill: true, checkNames: false, stringsAsFactors: false, quote: "'", dec, sep, commentChar: "#", numerals: "allow.loss", strict: true }], ALL),
      c(fn, "classes", [text, { ...names, quote: "'", colClasses: { a: "character", c: "numeric" }, rowNames: null, flush: true, allowEscapes: true, tryLogical: true, stripWhite: true }], ALL),
      c(fn, "one-class", [text, { ...names, quote: "'", colClasses: "character" }], ALL),
      c(fn, "file", [new TextEncoder().encode(text), { ...names, quote: "'", encoding: "UTF-8" }], ALL, { codeArgs: [ref(`local({ f <- tempfile(); writeBin(charToRaw(${JSON.stringify(text)}), f); f })`), { ...names, quote: "'", encoding: "UTF-8" }] }),
    ];
  }),
  c("readTable", "latin1", [new Uint8Array([0x61, 0x2c, 0x62, 0x0a, 0x31, 0x2c, 0xe9, 0x0a]), { header: true, sep: ",", encoding: "latin1" }], ALL, { codeArgs: [ref("local({ f <- tempfile(); writeBin(as.raw(c(0x61, 0x2c, 0x62, 0x0a, 0x31, 0x2c, 0xe9, 0x0a)), f); f })"), { header: true, sep: ",", encoding: "latin1" }] }),
  read("readSav", "plain", "haven/basic.sav"),
  read("readSav", "options", "haven/labels.sav", { colSelect: ["str", "id"], skip: 1, nMax: 2, userNa: true, encoding: "UTF-8", dates: "number" }),
  read("readPor", "columns", "por/labels.por", { colSelect: ["yn", "st"] }),
  read("readPor", "plain", "por/labels.por", { userNa: true, skip: 0, nMax: 3, dates: "number" }),
  read("readDta", "columns", "dta/haven/basic-v14.dta", { colSelect: ["id", "num"] }),
  read("readDta", "plain", "dta/haven/basic-v14.dta", { skip: 3, nMax: 2, encoding: "UTF-8", dates: "number" }),
  read("readSas", "plain", "haven/basic.sas7bdat", { colSelect: ["stamp", "int"], skip: 1, nMax: 2, encoding: "UTF-8", dates: "number" }),
  read("readXpt", "columns", "haven/basic-v8.xpt", { colSelect: ["int", "chr"] }),
  read("readXpt", "plain", "haven/basic-v8.xpt", { skip: 1, nMax: 2, dates: "number" }),
  read("readXlsx", "plain", "xlsx/na.xlsx"),
  read("readXlsx", "options", "xlsx/guess.xlsx", { sheet: 1, skip: 1, nMax: 3, colNames: false, colTypes: "text", na: ["", "NA"], trimWs: true, guessMax: 10 }),
  read("readXlsx", "range", "xlsx/guess.xlsx", { range: "A1:B3", dates: "number" }),
  c("excelSheets", "plain", file("xlsx/layout.xlsx").args, { r: `function(x) (${CODES})(x)`, js: (f) => f.map((s: string) => Array.from(s, (ch) => ch.codePointAt(0)!)) }, file("xlsx/layout.xlsx").more),
  c("asFactor", "plain", [ref("f")], ALL, labelled),
  c("asFactor", "options", [ref("f"), { columns: ["str"], levels: "values" }], ALL, labelled),
  c("emmipData", "plain", [ref("fit"), "b ~ a", { CIs: true, level: 0.9 }], { r: "function(x) c(x$yvar, x$SE, x$df, x$LCL, x$UCL)", js: (f) => ["yvar", "SE", "df", "LCL", "UCL"].map((k) => f.layers.lines.map((v: Any) => v[k])) }, { ...lm, tolerance: 1e-8 }),
  c("emmipData", "at", [ref("fit"), "~ a | b", { at: { x: [4] }, type: "response" }], { r: "function(x) c(x$yvar, x$SE)", js: (f) => ["yvar", "SE"].map((k) => f.layers.lines.map((v: Any) => v[k])) }, { ...lm, tolerance: 1e-8 }),
  c("emmPlotData", "plain", [ref("m")], { r: "function(x) c(x$the.emmean, x$SE, x$lower.CL, x$upper.CL)", js: (f) => ["the.emmean", "SE", "lower.CL", "upper.CL"].map((k) => f.layers.means.map((v: Any) => v[k])) }, means),
  c("emmPlotData", "options", [ref("m"), { level: 0.9, type: "response", adjust: "bonferroni", comparisons: true, comparisonAdjust: "none", alpha: 0.1 }], { r: "function(x) c(x$lower.CL, x$upper.CL, x$lcmpl, x$rcmpl)", js: (f) => ["lower.CL", "upper.CL", "lcmpl", "rcmpl"].map((k) => f.layers.means.map((v: Any) => v[k])) }, means),
];
