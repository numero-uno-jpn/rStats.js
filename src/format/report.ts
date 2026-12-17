// APA-style result sentences from values already present in rStats.js result objects.
// This module formats only; it does not calculate tests, intervals, or effect sizes.
import type { FormatLocale } from "./locale.js";
import { localeEn } from "./locale.js";
import { exponentiatedMeasureLabel, shouldExponentiate } from "./exponentiation.js";
import { messages as en } from "./report/en.js";
import { messages as ja } from "./report/ja.js";
import { messages as zh } from "./report/zh.js";
import { messages as ko } from "./report/ko.js";
import { messages as es } from "./report/es.js";
import { messages as de } from "./report/de.js";
import { messages as fr } from "./report/fr.js";
import { messages as pt } from "./report/pt.js";
import type { CohensDResult, AnovaEffectSizeTable } from "../htest/effectSize.js";

/** The citation style used to format statistical results. */
export type ReportStyle = "apa";
/** An explicitly supplied effect-size result; never inferred from the primary test. */
export type ReportEffectSize = CohensDResult | AnovaEffectSizeTable;

/**
 * Options of {@link report}.
 *
 * @category Output
 */
export interface ReportOptions {
  /** APA 7 result wording and number conventions. Default "apa". */
  style?: ReportStyle;
  /** One of the eight bundled locales. Other locale tags use English report wording. Default English. */
  locale?: FormatLocale;
  /** Plain text (default) or Markdown with statistical symbols italicized. */
  as?: "text" | "markdown";
  /** Decimal places for statistics, estimates and confidence limits (1–8; default 2). */
  digits?: number;
  /** Decimal places for exact p-values (2 or 3; default 3). */
  pDigits?: 2 | 3;
  /** Required for MetaResult: choose the common- or random-effects estimate. */
  pooled?: "common" | "random";
  /** An effect-size result explicitly associated by the caller with the primary result. */
  effectSize?: ReportEffectSize;
  /** Exponentiation of meta-analysis TE and confidence limits. Default auto. */
  exponentiate?: "auto" | "always" | "never";
}

type Dict = typeof en;
type Obj = Record<string, unknown>;
const dictionaries: Record<string, Dict> = { en, ja, zh, ko, es, de, fr, pt };
const isObj = (x: unknown): x is Obj => typeof x === "object" && x !== null && !Array.isArray(x);
const isNum = (x: unknown): x is number => typeof x === "number";
const isPValue = (x: unknown): x is number => isNum(x) && Number.isFinite(x) && x >= 0 && x <= 1;
const isNums = (x: unknown): x is number[] => Array.isArray(x) && x.every(isNum);
const isStrings = (x: unknown): x is string[] => Array.isArray(x) && x.every((v) => typeof v === "string");
const get = (x: Obj, key: string): number | undefined => isNum(x[key]) ? x[key] as number : undefined;

function number(v: number, digits: number, omitZero = false): string {
  if (Number.isNaN(v)) return "NA";
  if (v === Infinity) return "∞";
  if (v === -Infinity) return "−∞";
  let s = v.toFixed(digits);
  if (omitZero && s.startsWith("0.")) s = s.slice(1);
  if (omitZero && s.startsWith("-0.")) s = "-" + s.slice(2);
  return s;
}
function dfNumber(v: number): string { return Number.isInteger(v) ? String(v) : number(v, 2); }
function pText(p: number, digits: number, d: Dict, markdown = false): string {
  const prefix = (v: string): string => markdown ? v.replace(/^p/, "*p*") : v;
  return p < 0.001 ? prefix(d.pLess) : prefix(d.pEqual) + number(p, digits, true);
}
function ciText(lo: number, hi: number, level: number | undefined, digits: number, d: Dict): string {
  const lower = number(lo, digits), upper = number(hi, digits);
  const left = lo === -Infinity ? "(" : "[";
  const right = hi === Infinity ? ")" : "]";
  return level === undefined
    ? d.ciNoLevel.replace("[", left).replace("]", right).replace("{lower}", lower).replace("{upper}", upper)
    : d.ci.replace("{level}", number(level * 100, 0)).replace("[", left).replace("]", right).replace("{lower}", lower).replace("{upper}", upper);
}
function statName(raw: string, markdown: boolean): string {
  const names: Record<string, string> = { "X-squared": "χ²", "Chi-squared": "χ²", F: "F", t: "t", z: "z", W: "W", V: "V", U: "U", Q: "Q", rho: "ρ", tau: "τ", r: "r" };
  const n = names[raw] ?? raw;
  return markdown && !["χ²", "ρ", "τ"].includes(n) ? "*" + n + "*" : n;
}
function italic(name: string, markdown: boolean): string {
  return markdown ? "*" + name + "*" : name;
}
function finish(s: string, d: Dict): string {
  return s.trim().replace(/[.。]+$/, "") + d.period;
}
function withP(s: string, p: number, pDigits: number, d: Dict, markdown = false): string {
  return s + d.comma + pText(p, pDigits, d, markdown);
}
function validate(o: ReportOptions): void {
  if (o.style !== undefined && o.style !== "apa") throw new RangeError("report(): style must be apa");
  if (o.as !== undefined && o.as !== "text" && o.as !== "markdown") throw new RangeError("report(): as must be text or markdown");
  if (o.digits !== undefined && (!Number.isInteger(o.digits) || o.digits < 1 || o.digits > 8)) throw new RangeError("report(): digits must be an integer from 1 to 8");
  if (o.pDigits !== undefined && o.pDigits !== 2 && o.pDigits !== 3) throw new RangeError("report(): pDigits must be 2 or 3");
  if (o.pooled !== undefined && o.pooled !== "common" && o.pooled !== "random") throw new RangeError("report(): pooled must be common or random");
  if (o.exponentiate !== undefined && !["auto", "always", "never"].includes(o.exponentiate)) throw new RangeError("report(): exponentiate must be auto, always, or never");
  if (o.locale !== undefined && (!isObj(o.locale) || typeof o.locale.tag !== "string")) throw new TypeError("report(): locale must be a FormatLocale");
}
function effectText(effect: unknown, digits: number, markdown: boolean, d: Dict): string[] {
  if (!isObj(effect)) throw new TypeError("report(): effectSize must be a CohensDResult or AnovaEffectSizeTable");
  if ((effect.name === "Cohens_d" || effect.name === "Hedges_g") && isNum(effect.value) && Number.isFinite(effect.value)) {
    const name = effect.name === "Cohens_d" ? "d" : "g";
    const out = [italic(name, markdown) + " = " + number(effect.value, digits)];
    if (isNum(effect.ciLow) && isNum(effect.ciHigh) && !Number.isNaN(effect.ciLow) && !Number.isNaN(effect.ciHigh)) {
      const level = get(effect, "ci");
      const lower = number(effect.ciLow, digits), upper = number(effect.ciHigh, digits);
      let interval = (level === undefined ? d.effectCiNoLevel : d.effectCi).replace("{name}", name)
        .replace("{level}", number((level ?? 0) * 100, 0)).replace("{lower}", lower).replace("{upper}", upper);
      // One-sided effect-size intervals are open at the infinite endpoint.
      if (effect.ciLow === -Infinity) interval = interval.replace("[", "(");
      if (effect.ciHigh === Infinity) interval = interval.replace(/\]$/, ")");
      out.push(interval);
    }
    return out;
  }
  throw new TypeError("report(): effectSize must be a CohensDResult or AnovaEffectSizeTable");
}

function htest(x: Obj, o: ReportOptions, d: Dict, digits: number, pDigits: number, markdown: boolean): string {
  const estimateName = Array.isArray(x.estimateNames) ? x.estimateNames.join(" ") :
    typeof x.estimateNames === "string" ? x.estimateNames : "";
  if (typeof x.method === "string" && /fisher/i.test(x.method) && /odds ratio/i.test(estimateName) &&
      isNum(x.estimate) && isPValue(x.pValue)) {
    let s = "OR = " + number(x.estimate, digits);
    s = withP(s, x.pValue, pDigits, d, markdown);
    if (isNums(x.confInt) && x.confInt.length === 2 && !Number.isNaN(x.confInt[0]!) && !Number.isNaN(x.confInt[1]!)) s += d.comma + ciText(x.confInt[0]!, x.confInt[1]!, get(x, "confLevel"), digits, d);
    return finish(s, d);
  }
  if (!isNum(x.statistic) || !Number.isFinite(x.statistic) || typeof x.statisticName !== "string" || !isPValue(x.pValue)) throw new TypeError(d.unsupported);
  const corrName = estimateName;
  const correlation = typeof x.method === "string" && /correlation/i.test(x.method) &&
    isNum(x.estimate) && ["cor", "correlation", "rho", "tau"].includes(corrName);
  if (correlation) {
    const symbol = corrName === "rho" ? "ρ" : corrName === "tau" ? "τ" : "r";
    let s = statName(symbol, markdown) + ((corrName === "cor" || corrName === "correlation") && x.parameterName === "df" && isNum(x.parameter) ? "(" + dfNumber(x.parameter) + ")" : "") +
      " = " + number(x.estimate as number, digits, true);
    s = withP(s, x.pValue, pDigits, d, markdown);
    if (isNums(x.confInt) && x.confInt.length === 2 && !Number.isNaN(x.confInt[0]!) && !Number.isNaN(x.confInt[1]!)) s += d.comma + ciText(x.confInt[0]!, x.confInt[1]!, get(x, "confLevel"), digits, d);
    return finish(s, d);
  }
  const symbol = statName(x.statisticName, markdown);
  const rawParameters = Array.isArray(x.parameter) ? x.parameter.filter(isNum) : isNum(x.parameter) ? [x.parameter] : [];
  const rawNames = Array.isArray(x.parameterName) ? x.parameterName : [x.parameterName];
  const parametersAreDfs = rawParameters.length > 0 && rawNames.length === rawParameters.length &&
    rawNames.every((name) => typeof name === "string" && /^(df|df1|df2|numerator df|denominator df)$/i.test(name));
  const dfs = parametersAreDfs ? "(" + rawParameters.map(dfNumber).join(", ") + ")" : "";
  const method = typeof x.method === "string" && /welch/i.test(x.method) ? d.welch : "";
  let sentence = method + symbol + dfs + " = " + number(x.statistic, digits);
  sentence = withP(sentence, x.pValue, pDigits, d, markdown);
  if (isNums(x.confInt) && x.confInt.length === 2 && !Number.isNaN(x.confInt[0]!) && !Number.isNaN(x.confInt[1]!)) {
    const paired = typeof x.method === "string" && /paired/i.test(x.method);
    const meanDifference = paired || /difference/i.test(estimateName);
    if (meanDifference) {
      let interval = (get(x, "confLevel") === undefined ? d.meanDiffCiNoLevel : d.meanDiffCi)
        .replace("{level}", number((get(x, "confLevel") ?? 0) * 100, 0))
        .replace("[", x.confInt[0] === -Infinity ? "(" : "[")
        .replace("]", x.confInt[1] === Infinity ? ")" : "]")
        .replace("{lower}", number(x.confInt[0]!, digits)).replace("{upper}", number(x.confInt[1]!, digits));
      sentence += d.comma + interval;
    } else sentence += d.comma + ciText(x.confInt[0]!, x.confInt[1]!, get(x, "confLevel"), digits, d);
  }
  if (o.effectSize !== undefined && (!isObj(o.effectSize) || (o.effectSize.name !== "Cohens_d" && o.effectSize.name !== "Hedges_g"))) throw new TypeError("report(): an HTest requires a CohensDResult as effectSize");
  const effects = o.effectSize === undefined ? [] : effectText(o.effectSize, digits, markdown, d);
  if (effects.length) sentence += d.comma + effects.join(d.comma);
  return finish(sentence, d);
}

function anova(x: Obj, o: ReportOptions, d: Dict, digits: number, pDigits: number, markdown: boolean): string {
  if (!isStrings(x.colNames) || !isStrings(x.rowNames) || !Array.isArray(x.table)) throw new TypeError(d.unsupported);
  if (o.effectSize !== undefined && (!isObj(o.effectSize) || !isStrings(o.effectSize.colNames) || !isStrings(o.effectSize.rowNames) || !Array.isArray(o.effectSize.table))) throw new TypeError("report(): an ANOVA result requires an AnovaEffectSizeTable as effectSize");
  const cols = x.colNames as string[], rows = x.rowNames as string[], table = x.table as unknown[];
  const dfCol = cols.indexOf("Df"), fCol = cols.indexOf("F value"), pCol = cols.indexOf("Pr(>F)");
  const normalizedCols = cols.map((v) => v.toLowerCase().replace(/[^a-z0-9]/g, ""));
  const numeratorCol = normalizedCols.findIndex((v) => ["numdf", "numeratordf", "df1"].includes(v));
  const denominatorCol = normalizedCols.findIndex((v) => ["dendf", "denominatordf", "df2"].includes(v));
  const residual = rows.findIndex((r) => r.toLowerCase() === "residuals");
  if (fCol < 0 || pCol < 0 || (dfCol < 0 && (numeratorCol < 0 || denominatorCol < 0)) ||
      (residual < 0 && denominatorCol < 0) || (residual >= 0 && !Array.isArray(table[residual]))) throw new TypeError(d.unsupported);
  const residualDf = residual >= 0 && dfCol >= 0 ? (table[residual] as number[])[dfCol] : undefined;
  const sentences: string[] = [];
  rows.forEach((term, i) => {
    if (i === residual || !Array.isArray(table[i])) return;
    const row = table[i] as number[];
    const df1 = dfCol >= 0 ? row[dfCol] : numeratorCol >= 0 ? row[numeratorCol] : undefined;
    const df2 = residualDf ?? (denominatorCol >= 0 ? row[denominatorCol] : undefined);
    const f = row[fCol], p = row[pCol];
    if (![df1, df2, f].every((v) => isNum(v) && Number.isFinite(v)) || !isPValue(p)) return;
    let s = d.forTerm.replace("{term}", term) + statName("F", markdown) + "(" + dfNumber(df1!) + ", " + dfNumber(df2!) + ") = " + number(f!, digits);
    s = withP(s, p!, pDigits, d, markdown);
    if (o.effectSize !== undefined && isObj(o.effectSize) && isStrings(o.effectSize.colNames) &&
        isStrings(o.effectSize.rowNames) && Array.isArray(o.effectSize.table)) {
      const effect = o.effectSize as unknown as { colNames: string[]; rowNames: string[]; table: number[][] };
      const matches = effect.rowNames.map((v, j) => v === term ? j : -1).filter((j) => j >= 0);
      if (matches.length === 1) {
        const row = effect.table[matches[0]!]!;
        for (const pair of [["Eta2_partial", "η²p"], ["Eta2", "η²"], ["Omega2", "ω²"], ["Epsilon2", "ε²"]] as const) {
          const k = effect.colNames.indexOf(pair[0]);
          if (k >= 0 && isNum(row[k]) && Number.isFinite(row[k])) {
            s += d.comma + pair[1] + " = " + number(row[k]!, digits, true);
            const levelCol = effect.colNames.indexOf("CI"), lowCol = effect.colNames.indexOf("CI_low"), highCol = effect.colNames.indexOf("CI_high");
            if (levelCol >= 0 && lowCol >= 0 && highCol >= 0 && isNum(row[levelCol]) && Number.isFinite(row[levelCol]) && isNum(row[lowCol]) && !Number.isNaN(row[lowCol]) && isNum(row[highCol]) && !Number.isNaN(row[highCol])) {
              s += d.comma + d.effectCi.replace("{name}", pair[1]).replace("{level}", number(row[levelCol]!, 0)).replace("{lower}", number(row[lowCol]!, digits)).replace("{upper}", number(row[highCol]!, digits));
            }
          }
        }
      }
    }
    sentences.push(finish(s, d));
  });
  if (!sentences.length) throw new TypeError(d.unsupported);
  return sentences.join(" ");
}

function regression(x: Obj, d: Dict, digits: number, pDigits: number, markdown: boolean): string {
  const rawNames = isStrings(x.coefNames) ? x.coefNames : isStrings(x.names) ? x.names : undefined;
  const table = isObj(x.coefTable) ? x.coefTable : undefined;
  const names = table && rawNames && isNums(x.coefficients) && rawNames.length === x.coefficients.length
    ? rawNames.filter((_, i) => Number.isFinite(x.coefficients![i]!))
    : rawNames;
  const estimates = isNums(x.estimate) ? x.estimate : isNums(table?.estimate) ? table.estimate : isNums(x.coefficients) ? x.coefficients : undefined;
  const ses = isNums(x.stdError) ? x.stdError : isNums(table?.stdError) ? table.stdError : isNums(x.se) ? x.se : undefined;
  const stats = isNums(x.statistic) ? x.statistic : isNums(table?.tValue) ? table.tValue : isNums(x.z) ? x.z : undefined;
  const ps = isNums(x.pValue) ? x.pValue : isNums(table?.pValue) ? table.pValue : isNums(x.p) ? x.p : undefined;
  const lows = isNums(x.lower) ? x.lower : isNums(table?.lower) ? table.lower : undefined;
  const highs = isNums(x.upper) ? x.upper : isNums(table?.upper) ? table.upper : undefined;
  if (!names || !estimates || !ses || !stats || !ps || ![estimates, ses, stats, ps].every((a) => a.length === names.length)) throw new TypeError(d.unsupported);
  const hasCi = lows !== undefined && highs !== undefined && lows.length === names.length && highs.length === names.length;
  const kind = x.statisticName === "z value" || Array.isArray(x.z) ? "z" : "t";
  const df0 = get(x, "dfResidual");
  const df = df0 !== undefined && Number.isFinite(df0) ? df0 : undefined;
  const valid = names.map((_, i) => i).filter((i) => Number.isFinite(estimates[i]!) &&
    Number.isFinite(ses[i]!) && Number.isFinite(stats[i]!) && isPValue(ps[i]!));
  if (!valid.length) throw new TypeError(d.unsupported);
  return valid.map((i) => {
    const name = names[i]!;
    let s = d.regression.replace("{term}", name) + italic("b", markdown) + " = " + number(estimates[i]!, digits) +
      d.comma + "SE = " + number(ses[i]!, digits) + d.comma +
      statName(kind, markdown) + (kind === "t" && df !== undefined ? "(" + dfNumber(df) + ")" : "") + " = " + number(stats[i]!, digits);
    s = withP(s, ps[i]!, pDigits, d, markdown);
    if (hasCi && !Number.isNaN(lows![i]!) && !Number.isNaN(highs![i]!)) s += d.comma + ciText(lows![i]!, highs![i]!, get(x, "confLevel"), digits, d);
    return finish(s, d);
  }).join(" ");
}

function meta(x: Obj, o: ReportOptions, d: Dict, digits: number, pDigits: number, markdown: boolean): string {
  if (o.pooled === undefined) throw new RangeError(d.pooledRequired);
  const p = o.pooled, sm = typeof x.sm === "string" ? x.sm : undefined;
  const mode = o.exponentiate ?? "auto";
  const transform = shouldExponentiate(sm, mode);
  const label = exponentiatedMeasureLabel(sm, mode);
  const te = get(x, "TE." + p), se = get(x, "seTE." + p), lo = get(x, "lower." + p), hi = get(x, "upper." + p);
  const statistic = get(x, "statistic." + p), pv = get(x, "pval." + p);
  if ([te, se, lo, hi, statistic, pv].some((v) => v === undefined) || !Number.isFinite(te!) || !Number.isFinite(se!) || Number.isNaN(lo!) || Number.isNaN(hi!) || !Number.isFinite(statistic!) || !isPValue(pv)) throw new TypeError(d.unsupported);
  const conv = (v: number): number => transform ? Math.exp(v) : v;
  const df = p === "random" ? x["df.random"] : null;
  const stat = p === "random" && isNum(df) && Number.isFinite(df) ? "t(" + dfNumber(df) + ")" : "z";
  const level = get(x, "levelMa");
  const k = get(x, "k");
  if (k === undefined || !Number.isInteger(k) || k < 1) throw new TypeError(d.unsupported);
  let s = label + " = " + number(conv(te!), digits) + d.comma + "SE = " + number(se!, digits) + d.comma + "k = " + number(k, 0) +
    d.comma + statName(stat, markdown) + " = " + number(statistic!, digits);
  s = withP(s, pv!, pDigits, d, markdown);
  s += d.comma + ciText(conv(lo!), conv(hi!), level, digits, d);
  return finish(s, d);
}

function survival(x: Obj, d: Dict, digits: number, pDigits: number, markdown: boolean): string {
  if (!isNum(x.chisq) || !Number.isFinite(x.chisq) || !isNum(x.df) || !Number.isFinite(x.df) || !isPValue(x.pValue ?? x.pvalue)) throw new TypeError(d.unsupported);
  return finish(d.logrank + statName("X-squared", markdown) + "(" + dfNumber(x.df as number) + ") = " + number(x.chisq as number, digits) +
    d.comma + pText((x.pValue ?? x.pvalue) as number, pDigits, d, markdown), d);
}

function cox(x: Obj, d: Dict, digits: number, pDigits: number, markdown: boolean): string {
  const coef = isNums(x.coefficients) ? x.coefficients : undefined;
  const names = isStrings(x.coefNames) ? x.coefNames : isStrings(x.names) ? x.names : coef?.map((_, i) => "coefficient " + (i + 1));
  const se = isNums(x.robustSe) ? x.robustSe : isNums(x.se) ? x.se : undefined;
  const z = isNums(x.z) ? x.z : undefined, p = isNums(x.p) ? x.p : undefined;
  const lo = isNums(x.lower) ? x.lower : undefined, hi = isNums(x.upper) ? x.upper : undefined;
  if (!names || !coef || !se || !z || !p || !lo || !hi || ![se,z,p,lo,hi].every((a) => a.length === names.length)) throw new TypeError(d.unsupported);
  const valid = names.map((_, i) => i).filter((i) => Number.isFinite(coef[i]!) && Number.isFinite(se[i]!) && Number.isFinite(z[i]!) && isPValue(p[i]!));
  if (!valid.length) throw new TypeError(d.unsupported);
  return valid.map((i) => {
    const name = names[i]!;
    let s = d.regression.replace("{term}", name) + "HR = " + number(Math.exp(coef[i]!), digits);
    if (!Number.isNaN(lo[i]!) && !Number.isNaN(hi[i]!)) s += d.comma + ciText(lo[i]!, hi[i]!, get(x, "confLevel"), digits, d);
    s += d.comma + statName("z", markdown) + " = " + number(z[i]!, digits);
    return finish(withP(s, p[i]!, pDigits, d, markdown), d);
  }).join(" ");
}

/**
 * Turn a supported statistical result into an APA-style sentence. This function formats stored results only; it never
 * infers an effect size from a test estimate or recomputes a statistic.
 *
 * @throws RangeError for invalid options or a meta-analysis without an explicit pooled model.
 * @throws TypeError when the result shape is unsupported or lacks the fields needed for a truthful report.
 * @category Output
 */
export function report(result: unknown, options: ReportOptions = {}): string {
  validate(options);
  if (!isObj(result)) throw new TypeError("report(): result must be a supported result object");
  const digits = options.digits ?? 2, pDigits = options.pDigits ?? 3, markdown = options.as === "markdown";
  const locale = options.locale ?? localeEn();
  const d = dictionaries[locale.tag.split("-")[0]!] ?? en;
  if (typeof result.method === "string" && isNum(result.statistic) && isNum(result.pValue)) return htest(result, options, d, digits, pDigits, markdown);
  if (isStrings(result.colNames) && isStrings(result.rowNames) && Array.isArray(result.table)) return anova(result, options, d, digits, pDigits, markdown);
  if (isNum(result.chisq) && isNum(result.df) && (isNum(result.pValue) || isNum(result.pvalue))) return survival(result, d, digits, pDigits, markdown);
  if (isNum(result["TE.common"]) || isNum(result["TE.random"])) return meta(result, options, d, digits, pDigits, markdown);
  if (isNums(result.coefficients) && isNums(result.lower) && isNums(result.upper)) return cox(result, d, digits, pDigits, markdown);
  if (isNums(result.estimate) || isNums(result.coefficients)) return regression(result, d, digits, pDigits, markdown);
  throw new TypeError(d.unsupported);
}
