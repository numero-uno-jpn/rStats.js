// The demo's sample files (demo/samples/, written by scripts/demo-samples.R and scripts/demo-samples.mjs) read to the
// same survey in every format: the Data files tab offers them for download and reads them.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { asFactor, excelSheets, readCsv, readDelim, readDta, readPor, readSas, readSav, readXlsx, readXpt } from "../../src/entries/io.js";

const dir = new URL("../../demo/samples/", import.meta.url);
const bytes = (name: string) => new Uint8Array(readFileSync(new URL(name, dir)));

const ID = Array.from({ length: 12 }, (_, i) => i + 1);
const GROUP = ID.map((i) => "ABC"[(i - 1) % 3]!);
const SEX = [1, 2, 2, 1, 1, 2, 1, 2, 2, 1, 2, 1];
const AGE = [34, 41, 29, null, 52, 38, 45, 27, 61, 33, 48, 56];
const SCORE = [72.5, 81, 64.5, 90, null, 77.5, 68, 85.5, 59, 74, 88, 70.5];
const DAYS = [0, 3, 7, 10, 14, 17, 21, 24, 28, 31, 35, 38].map((d) => Date.parse("2026-04-01T00:00:00Z") / 86400000 + d);
const ISO = DAYS.map((d) => new Date(d * 86400000).toISOString().slice(0, 10));
const sexText = (names: readonly [string, string]) => SEX.map((s) => names[s - 1]!);

const TEXT_EN = { id: ID, group: GROUP, sex: sexText(["Male", "Female"]), age: AGE, score: SCORE, visit: ISO };
const TEXT_JA = { ID: ID, 群: GROUP, 性別: sexText(["男性", "女性"]), 年齢: AGE, 得点: SCORE, 来院日: ISO };
const CODED = { id: ID, group: GROUP, sex: SEX, age: AGE, score: SCORE, visit: DAYS };

describe("the demo's sample files", () => {
  it("are the files the tab lists", () => {
    expect(readdirSync(dir).sort()).toEqual([
      "survey-ja-sjis.csv", "survey-ja.csv", "survey-ja.dta", "survey-ja.sav", "survey.csv", "survey.dta", "survey.por",
      "survey.sas7bdat", "survey.sav", "survey.tsv", "survey.xlsx", "survey.xpt", "survey.zsav",
    ]);
  });

  it("CSV and TSV, English and Japanese (UTF-8 and Shift_JIS)", () => {
    expect(readCsv(bytes("survey.csv")).data).toEqual(TEXT_EN);
    expect(readDelim(bytes("survey.tsv")).data).toEqual(TEXT_EN);
    expect(readCsv(bytes("survey-ja.csv")).data).toEqual(TEXT_JA);
    const sjis = readCsv(bytes("survey-ja-sjis.csv"));
    expect(sjis.data).toEqual(TEXT_JA);
    expect(sjis.encoding).toBe("shift_jis");
    expect(sjis.warnings).toEqual(["the text was read as Shift_JIS (it is not valid UTF-8); if the text is not Japanese (Chinese or Korean, say), give its encoding (\"GB18030\", \"Big5\", \"EUC-KR\")"]);
    expect(readCsv(bytes("survey-ja-sjis.csv"), { encoding: "CP932" }).warnings).toEqual([]);
  });

  it("SPSS (.sav, .zsav, .por): codes, value labels, the user-defined missing value, a date", () => {
    for (const [name, read] of [["survey.sav", readSav], ["survey.zsav", readSav], ["survey.por", readPor]] as const) {
      const r = read(bytes(name));
      expect(r.data, name).toEqual(CODED);
      expect(r.variables.map((v) => v.label), name).toEqual(["Respondent", "Group", "Sex", "Age (99 means refused)", "Test score", "Date of visit"]);
      expect(asFactor(r).data.sex, name).toEqual(sexText(["Male", "Female"]));
      expect(read(bytes(name), { userNa: true }).data.age, name).toEqual(AGE.map((a) => a ?? 99));
    }
    const ja = readSav(bytes("survey-ja.sav"));
    expect(ja.data).toEqual(CODED);
    expect(ja.variables.map((v) => v.label)).toEqual(["回答者", "群", "性別", "年齢 (99 は回答拒否)", "得点", "来院日"]);
    expect(asFactor(ja).data.sex).toEqual(sexText(["男性", "女性"]));
  });

  it("SAS (.xpt, .sas7bdat): codes and a date", () => {
    expect(readXpt(bytes("survey.xpt")).data).toEqual(CODED);
    expect(readSas(bytes("survey.sas7bdat")).data).toEqual(CODED);
    expect(readSas(bytes("survey.sas7bdat"), { dates: "iso" }).data.visit).toEqual(ISO);
  });

  it("Stata (.dta): codes, value labels, the refused age as .a with its label, a date", () => {
    for (const [name, sexNames, refused] of [["survey.dta", ["Male", "Female"], "Refused"], ["survey-ja.dta", ["男性", "女性"], "回答拒否"]] as const) {
      const r = readDta(bytes(name));
      expect(r.data, name).toEqual(CODED);
      expect(r.variables.find((v) => v.name === "age")!.missingTags, name).toEqual(AGE.map((a) => (a === null ? "a" : null)));
      const f = asFactor(r);
      expect(f.data.sex, name).toEqual(sexText(sexNames));
      expect(f.data.age, name).toEqual(AGE.map((a) => (a === null ? refused : String(a))));
      expect(readDta(bytes(name), { dates: "iso" }).data.visit, name).toEqual(ISO);
    }
    expect(readDta(bytes("survey-ja.dta")).variables.map((v) => v.label)).toEqual(["回答者", "群", "性別", "年齢 (99 は回答拒否)", "得点", "来院日"]);
  });

  it("Excel (.xlsx): two sheets, dates as date-times", () => {
    const file = bytes("survey.xlsx");
    expect(excelSheets(file)).toEqual(["survey", "日本語"]);
    const seconds = DAYS.map((d) => d * 86400);
    expect(readXlsx(file).data).toEqual({ ...TEXT_EN, visit: seconds });
    expect(readXlsx(file, { sheet: "日本語" }).data).toEqual({ ...TEXT_JA, 来院日: seconds });
  });
});
