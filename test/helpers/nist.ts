// NIST's Statistical Reference Datasets (test/fixtures/nist/<group>/<name>.dat, scripts/nist-fetch.mjs): the data and
// the certified values read from NIST's files, the models as formulas, and the log relative error (LRE), the number of
// correct significant digits, as in the studies of the accuracy of statistical software (McCullough 1998, 1999):
// LRE = -log10(|x - c| / |c|) (-log10 |x - c| when c = 0), capped at the digits NIST gives, 0 below 0 and for a
// missing or non-finite estimate.
import { readFileSync } from "node:fs";

export type NistGroup = "univ" | "anova" | "lls" | "nls";

export interface NistDataset {
  group: NistGroup;
  name: string;
  /** The data columns by the names in NIST's header line ("Data: y x") */
  columns: Record<string, number[]>;
  /** The column names in order */
  names: string[];
  /** The certified values by name (B0, b1, sd_b1, s, ybar, r1, rsd, r2, df_between, ss_between, ...) */
  certified: Record<string, number>;
  /** The digits of each certified value as NIST wrote it (the cap of its LRE) */
  digits: Record<string, number>;
  /** nls: the two starting values of each parameter */
  start1?: Record<string, number>;
  start2?: Record<string, number>;
  /** The model: lls and nls as a formula of rStats.js (and R); anova "y ~ group" */
  formula?: string;
}

/** The datasets of each group, and where NIST keeps them (scripts/nist-fetch.mjs) */
export const NIST: Record<NistGroup, { path: string; names: string[] }> = {
  univ: { path: "univ/data", names: ["PiDigits", "Lottery", "Lew", "Mavro", "Michelso", "NumAcc1", "NumAcc2", "NumAcc3", "NumAcc4"] },
  anova: { path: "anova", names: ["SiRstv", "SmLs01", "SmLs02", "SmLs03", "AtmWtAg", "SmLs04", "SmLs05", "SmLs06", "SmLs07", "SmLs08", "SmLs09"] },
  lls: { path: "lls/data/LINKS/DATA", names: ["Norris", "Pontius", "NoInt1", "NoInt2", "Filip", "Longley", "Wampler1", "Wampler2", "Wampler3", "Wampler4", "Wampler5"] },
  nls: {
    path: "nls/data/LINKS/DATA",
    names: ["Misra1a", "Chwirut2", "Chwirut1", "Lanczos3", "Gauss1", "Gauss2", "DanWood", "Misra1b", "Kirby2", "Hahn1", "Nelson", "MGH17", "Lanczos1", "Lanczos2", "Gauss3", "Misra1c", "Misra1d", "Roszman1", "ENSO", "MGH09", "Thurber", "BoxBOD", "Rat42", "MGH10", "Eckerle4", "Rat43", "Bennett5"],
  },
};

const NUM = String.raw`[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?`;

/** The number of significant digits of a number as written */
function sigDigits(s: string): number {
  const m = s.replace(/^[-+]/, "").replace(/[eE].*$/, "").replace(".", "").replace(/^0+/, "");
  return Math.max(1, m.length);
}

/** NIST's model text of an nls file turned into a formula: ** to ^, [ ] to ( ), arctan to atan, pi to its value */
function nlsFormula(text: string): string {
  let s = text.replace(/\s+/g, " ").replace(/^.*?(?=(log\[y\]|\by) = )/, "");
  s = s.replace(/\+ e\s*$/, "").replace(/\*\*/g, "^").replace(/\[/g, "(").replace(/\]/g, ")").replace(/arctan/g, "atan");
  s = s.replace(/\bpi\b/g, "3.141592653589793").replace(/\(-\./g, "(-0.");
  return s.replace(" = ", " ~ ").trim();
}

/** The linear models of the lls files */
const LLS: Record<string, string> = {
  Norris: "y ~ x",
  Pontius: "y ~ x + I(x^2)",
  NoInt1: "y ~ 0 + x",
  NoInt2: "y ~ 0 + x",
  Filip: `y ~ x + ${Array.from({ length: 9 }, (_, i) => `I(x^${i + 2})`).join(" + ")}`,
  Longley: "y ~ x1 + x2 + x3 + x4 + x5 + x6",
  ...Object.fromEntries([1, 2, 3, 4, 5].map((k) => [`Wampler${k}`, "y ~ x + I(x^2) + I(x^3) + I(x^4) + I(x^5)"])),
};

export function readNist(group: NistGroup, name: string): NistDataset {
  const text = readFileSync(new URL(`../fixtures/nist/${group}/${name}.dat`, import.meta.url), "utf8");
  const lines = text.split("\n");
  const range = text.match(/Data\s*:?\s*\(?\s*lines\s+(\d+)\s+to\s+(\d+)/i);
  if (!range) throw new Error(`${name}: no data range`);
  const from = Number(range[1]);
  const to = Number(range[2]);
  // the names: the "Data:" line before the data (univariate files name only y)
  const head = lines.slice(0, from - 1).reverse().find((l) => /^\s*Data\s*:/.test(l)) ?? "Data: y";
  const names = head.replace(/^\s*Data\s*:\s*/, "").trim().split(/\s+/);
  const columns: Record<string, number[]> = Object.fromEntries(names.map((n) => [n, []]));
  for (const l of lines.slice(from - 1, to)) {
    const v = l.trim().split(/\s+/).map(Number);
    if (v.length !== names.length || v.some((x) => !Number.isFinite(x))) throw new Error(`${name}: bad data line "${l}"`);
    names.forEach((n, j) => columns[n]!.push(v[j]!));
  }
  const certified: Record<string, number> = {};
  const digits: Record<string, number> = {};
  // (a value NIST marks exact, a whole degree of freedom and a certified 0 have no rounding: their cap is 15 digits)
  const put = (key: string, s: string, exact = false): void => {
    certified[key] = Number(s);
    digits[key] = exact || key.startsWith("df_") || Number(s) === 0 ? 15 : sigDigits(s);
  };
  const body = lines.slice(0, from - 1);
  const ds: NistDataset = { group, name, columns, names, certified, digits };
  if (group === "univ") {
    for (const l of body) {
      let m;
      const exact = /\(exact\)/.test(l);
      if ((m = l.match(new RegExp(String.raw`ybar:\s+(${NUM})`)))) put("ybar", m[1]!, exact);
      if ((m = l.match(new RegExp(String.raw`\bs:\s+(${NUM})`)))) put("s", m[1]!, exact);
      if ((m = l.match(new RegExp(String.raw`r\(1\):\s+(${NUM})`)))) put("r1", m[1]!, exact);
    }
  } else if (group === "anova") {
    for (const l of body) {
      let m;
      if ((m = l.match(new RegExp(String.raw`^Between\D*?(\d+)\s+(${NUM})\s+(${NUM})\s+(${NUM})\s*$`)))) {
        put("df_between", m[1]!), put("ss_between", m[2]!), put("ms_between", m[3]!), put("f", m[4]!);
      }
      if ((m = l.match(new RegExp(String.raw`^Within\D*?(\d+)\s+(${NUM})\s+(${NUM})\s*$`)))) put("df_within", m[1]!), put("ss_within", m[2]!), put("ms_within", m[3]!);
      if ((m = l.match(new RegExp(String.raw`R-Squared\s+(${NUM})`)))) put("r2", m[1]!);
      if ((m = l.match(new RegExp(String.raw`Standard Deviation\s+(${NUM})\s*$`)))) put("rsd", m[1]!);
    }
    ds.formula = `${names[1]} ~ ${names[0]}`;
  } else if (group === "lls") {
    for (const l of body) {
      let m;
      if ((m = l.match(new RegExp(String.raw`^\s*B(\d+)\s+(${NUM})\s+(${NUM})\s*$`)))) put(`B${m[1]}`, m[2]!), put(`sd_B${m[1]}`, m[3]!);
      if ((m = l.match(new RegExp(String.raw`Standard Deviation\s+(${NUM})\s*$`)))) put("rsd", m[1]!);
      if ((m = l.match(new RegExp(String.raw`R-Squared\s+(${NUM})`)))) put("r2", m[1]!);
    }
    ds.formula = LLS[name]!;
  } else {
    ds.start1 = {};
    ds.start2 = {};
    for (const l of body) {
      let m;
      if ((m = l.match(new RegExp(String.raw`^\s*(b\d+)\s*=\s*(${NUM})\s+(${NUM})\s+(${NUM})\s+(${NUM})\s*$`)))) {
        ds.start1[m[1]!] = Number(m[2]);
        ds.start2[m[1]!] = Number(m[3]);
        put(m[1]!, m[4]!), put(`sd_${m[1]}`, m[5]!);
      }
      if ((m = l.match(new RegExp(String.raw`Residual Sum of Squares:\s+(${NUM})`)))) put("rss", m[1]!);
      if ((m = l.match(new RegExp(String.raw`Residual Standard Deviation:\s+(${NUM})`)))) put("rsd", m[1]!);
    }
    const model = text.slice(text.indexOf("\nModel:"));
    const eq = model.split("\n").slice(1).join("\n").match(/^[\s\S]*?(?:log\[y\]|\by)\s+=\s+[\s\S]*?\+\s*e\b/);
    if (!eq) throw new Error(`${name}: no model`);
    ds.formula = nlsFormula(eq[0]);
  }
  return ds;
}

/** The log relative error of an estimate against a certified value, capped at `cap` digits */
export function lre(x: number | undefined, c: number, cap: number): number {
  if (x === undefined || !Number.isFinite(x)) return 0;
  if (x === c) return cap;
  const e = c === 0 ? Math.abs(x) : Math.abs(x - c) / Math.abs(c);
  return Math.max(0, Math.min(cap, -Math.log10(e)));
}
