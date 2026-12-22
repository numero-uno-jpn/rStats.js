import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { translatePatternForTest, translateWarning, warningPatternCaptureCountForTest, warningPatternMatchCountForTest, warningPatternMatchIdForTest, warningTemplates } from "../src/format/warningCatalog.js";
import type { FormatLocale } from "../src/entries/format.js";
import { enWarnings } from "../src/format/warnings/en.js";
import { jaWarnings } from "../src/format/warnings/ja.js";
import { zhWarnings } from "../src/format/warnings/zh.js";
import { koWarnings } from "../src/format/warnings/ko.js";
import { esWarnings } from "../src/format/warnings/es.js";
import { deWarnings } from "../src/format/warnings/de.js";
import { frWarnings } from "../src/format/warnings/fr.js";
import { ptWarnings } from "../src/format/warnings/pt.js";

type InventoryRecord = {
  file: string;
  line: number;
  function: string | null;
  kind: "literal" | "template" | "variable";
  text: string;
};

const inventory = JSON.parse(
  readFileSync(new URL("../experiments/w147/warnings-inventory.json", import.meta.url), "utf8"),
) as InventoryRecord[];

type VariableClassification = {
  file: string;
  line: number;
  function: string | null;
  kind: "variable";
  text: string;
  classification: string;
  targetWarningIds: string[];
  rationale: string;
};
const variableClassification = JSON.parse(
  readFileSync(new URL("../experiments/w147/a/warning-variable-classification.json", import.meta.url), "utf8"),
) as { recordCount: number; classificationCounts: Record<string, number>; records: VariableClassification[] };

type SourceClassificationRecord = InventoryRecord & {
  classification: string;
  targetWarningIds: string[];
  rationale: string;
};
const sourceClassification = JSON.parse(
  readFileSync(new URL("../experiments/w147/a/warning-source-classification.json", import.meta.url), "utf8"),
) as {
  recordCount: number;
  kindCounts: Record<string, number>;
  classificationCounts: Record<string, number>;
  records: SourceClassificationRecord[];
};

type SupplementalClassificationRecord = InventoryRecord & {
  classification: string;
  targetWarningIds: string[];
  rationale: string;
};
const warningSupplement = JSON.parse(
  readFileSync(new URL("../experiments/w147/a/warning-catalog-supplement.json", import.meta.url), "utf8"),
) as { recordCount: number; records: SupplementalClassificationRecord[] };

function decodeSourceLiteral(text: string): string {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== "\\") { out += text[i]!; continue; }
    const escaped = text[++i];
    if (escaped === undefined) { out += "\\"; break; }
    switch (escaped) {
      case "n": out += "\n"; break;
      case "r": out += "\r"; break;
      case "t": out += "\t"; break;
      case "b": out += "\b"; break;
      case "f": out += "\f"; break;
      case "v": out += "\v"; break;
      case "0": out += "\0"; break;
      case "\\": out += "\\"; break;
      case "'": out += "'"; break;
      case '"': out += '"'; break;
      case "\n": break;
      case "\r": if (text[i + 1] === "\n") i++; break;
      case "x": {
        const hex = text.slice(i + 1, i + 3);
        if (/^[0-9a-fA-F]{2}$/.test(hex)) { out += String.fromCharCode(Number.parseInt(hex, 16)); i += 2; }
        else out += "x";
        break;
      }
      case "u": {
        if (text[i + 1] === "{") {
          const end = text.indexOf("}", i + 2);
          const hex = end < 0 ? "" : text.slice(i + 2, end);
          if (end >= 0 && /^[0-9a-fA-F]{1,6}$/.test(hex)) { out += String.fromCodePoint(Number.parseInt(hex, 16)); i = end; }
          else out += "u";
        } else {
          const hex = text.slice(i + 1, i + 5);
          if (/^[0-9a-fA-F]{4}$/.test(hex)) { out += String.fromCharCode(Number.parseInt(hex, 16)); i += 4; }
          else out += "u";
        }
        break;
      }
      default: out += escaped;
    }
  }
  return out;
}
const warningAuditLocales: FormatLocale[] = [
  { tag: "en", labels: {}, messages: {}, terms: {} },
  { tag: "ja", labels: {}, messages: {}, terms: {} },
  { tag: "zh-Hans", labels: {}, messages: {}, terms: {} },
  { tag: "ko", labels: {}, messages: {}, terms: {} },
  { tag: "es", labels: {}, messages: {}, terms: {} },
  { tag: "de", labels: {}, messages: {}, terms: {} },
  { tag: "fr", labels: {}, messages: {}, terms: {} },
  { tag: "pt-BR", labels: {}, messages: {}, terms: {} },
];

const warningAuditDictionaries: Readonly<Record<string, string>>[] = [
  enWarnings, jaWarnings, zhWarnings, koWarnings, esWarnings, deWarnings, frWarnings, ptWarnings,
];

const warningTemplateIds: ReadonlySet<string> = new Set(Object.keys(warningTemplates));
const runtimeAuditWarningIds = new Set([
  "models.clm.scale-gradient-nonconvergence",
  "models.levels.unknown-key",
  "htest.chisq.approximation-may-be-incorrect",
  "htest.fisher.mean-relative-difference",
  "htest.fisher.mean-absolute-difference",
  "models.mixed.bootstrap-runs-failed",
  "linalg.lu.exact-singular-matrix",
  "models.warning.counted",
  "models.mixed.predictor-scale-warning",
  "linalg.matrix.length-rows",
  "linalg.matrix.length-columns",
  "linalg.matrix.length-dimensions",
  "linalg.bind.rows-length-mismatch",
  "linalg.bind.columns-length-mismatch",
  "models.contrasts.variable-absent",
  "models.warning.prefixed",
  "models.clm.gradient-nonconvergence",
  "models.clm.degenerate-hessian",
  "models.sandwich.hc-singular-hat-values",
  "models.sandwich.hc-unstable-hat-values",
  "models.lmer.zero-eigenvalues",
  "models.lmer.zero-eigenvalue",
  "models.rq.non-positive-fis",
  "models.rlm.deterministic-search-incomplete",
  "meta.observations-dropped-missing",
  "linalg.chol.rank-deficient-not-positive",
  "multivariate.class-intervals.jittering",
  "meta.netmeta.missing-te",
  "multivariate.dist.na-coercion",
  "timeseries.ets.frequency-too-high",
  "timeseries.ets.not-enough-data-for-damping",
  "timeseries.pvalue-greater-than-printed",
  "timeseries.pvalue-smaller-than-printed",
  "timeseries.essentially-perfect-fit",
  "htest.free1way.confidence-interval-failed",
  "models.glm.zero-weight-dispersion",
  "linalg.kappa.one-norm-approximation",
  "htest.ks.approximate-pvalue-ties",
  "htest.ks.ties-not-allowed-one-sample",
  "htest.conover.ties-quantiles-corrected",
  "htest.nemenyi.ties-pvalues-uncorrected",
  "htest.nemenyi.ties-chisq-corrected",
  "htest.mcreg.resampling-x-identical",
  "htest.mcreg.resampling-x-or-y-identical",
  "htest.mcreg.analytical-intercept-undefined",
  "htest.mcreg.analytical-slope-undefined",
  "htest.tost.standardized-difference-undefined",
  "models.loglin.nonconvergence",
  "htest.multiple-comparisons.ties-z-quantiles-corrected",
  "multivariate.lda.empty-group",
  "linalg.matrix.nonempty-zero-extent",
  "models.aov-ez.singular-error-ssp",
  "timeseries.holt.damped-requires-optimal-init",
  "linalg.kappa.norm-fallback",
  "models.aov-ez.multiple-observations-aggregated",
  "optim.nlminb.na-function-evaluation",
  "timeseries.structts.optim-convergence-problem",
  "descriptive.omega.ultra-heywood",
  "descriptive.omega.one-factor-not-meaningful",
  "meta.metagen.zero-seTE-replaced",
  "models.nls.iteration-limit",
  "models.nls.step-factor-minimum",
  "multivariate.princomp.x-and-covmat",
  "models.polr.rank-deficient-design",
  "meta.rma.mv.v-not-positive-definite",
  "models.survreg.exponential-fixed-scale",
  "distributions.multivariate.corr-and-sigma",
  "htest.polyserial.y-fewer-than-two-levels",
  "io.sasxpt.trailing-blanks-padding",
  "models.rlm.minimum-c",
  "meta.rma-glmm.model-not-relevant",
  "meta.rma-glmm.experimental-measure",
  "meta.rma-mv.nonpositive-sampling-variance",
  "descriptive.medpolish.nonconvergence-one-iteration",
  "descriptive.medpolish.nonconvergence-iterations",
  "meta.rma.redundant-predictors-dropped",
  "meta.rma.intercept-coerced",
  "htest.cronbach.items-negatively-correlated",
  "htest.logtost.equivalence-interval-excludes-one",
  "timeseries.arima.na-delta-disabled",
  "timeseries.nsdiffs.frequency-too-low",
  "smoothing.supsmu.nonfinite-observation-deleted",
  "multivariate.cmdscale.insufficient-positive-eigenvalues",
  "meta.discomb.components-not-identifiable",
  "numerics.integrate.nan-replaced-positive",
  "numerics.integrate.inf-replaced-positive",
  "numerics.integrate.neg-inf-replaced-negative",
  "numerics.integrate.not-converged-one-iteration",
  "numerics.integrate.not-converged-iterations",
  "smoothing.spline.endpoint-y-mismatch",
  "models.lm.complete-loss-accuracy-modulus",
  "htest.diagnostic.no-nonmissing-max",
  "linalg.cov2cor.nonfinite-diagonal",
  "htest.equivalence.true-difference-null-side",
  "meta.escalc.large-smd",
  "htest.kendallw.coefficient-ties",
  "models.anova.perfect-fit-unreliable",
  "smoothing.supsmu.nonfinite-observations-deleted",
]);
const warningTemplatesById: Readonly<Record<string, string>> = warningTemplates;

const warningSampleValues: Readonly<Record<string, string>> = {
  value: "37", iterations: "7", parameter: "parameter_x", cell: "A1", text: "text_x",
  cluster: "cluster_x", arguments: "arg_a, arg_b", encoding: "UTF-16LE", term: "23", count: "13",
  ids: "id_a, id_b", variables: "var_a, var_b", message: "Model failed to converge: degenerate Hessian with negative eigenvalues", group: "group_x",
  coefficients: "coef_a, coef_b", complete: "17", total: "19", family: "family_x", method: "methodX", norm: "E",
  weight: "0.375", steps: "29", variable: "variable_x", k: "31", names: "name_a, name_b",
  release: "18", lines: "line_x", column: "column_x", fields: "37", namesCount: "41",
  missing: "missing_x", columns: "43", added: "added_x", type: "HC0", observations: "1, 2", changes: "changes_x",
  more: "47", values: "value_a, value_b", iteration: "53", model: "59", df: "61",
  focal: "focal_x", errorCode: "67", pmax: "71", lambda: "73", dose: "79", ratio: "0.125",
  classes: "class_a, class_b", nmax: "83", rows: "rows_x", code: "89", first: "first_x", ignored: "x", argument: "c", measure: "OR", matrix: "V", function: "spline", index: "1L", token: "a",
  second: "second_x", target: "0.25", graph: "0.5", n: "97", responses: "response_a, response_b",
  which: "which_x", nth: "second", rounding: "Mean relative difference: 2.5", initial: "-0.5", bounded: "0.9999", omitted: "101",
};

describe("warning inventory baseline (WA6)", () => {
  it("decodes source escapes without conflating escaped backslashes", () => {
    expect(decodeSourceLiteral("first\\nsecond")).toBe("first\nsecond");
    expect(decodeSourceLiteral("first\\\\nsecond")).toBe("first\\nsecond");
  });

  it("maps catalogued warnings to source literals or audited concatenations", () => {
    const sourceMessages = new Set(inventory.filter((item) => item.kind === "literal").map((item) => decodeSourceLiteral(item.text)));
    const concatenatedMessages = new Set([
      "Propensity scores numerically equal to 0 or 1 were estimated, indicating perfect separation. These may yield problems with inference. See `?method_glm` (`?WeightIt::method_glm()`) for details.",
      'accuracy loss in conversion from "{value}" to numeric',
      "geeglm did not converge in {iterations} iterations",
      "profile confidence limits are unavailable for parameter '{parameter}'",
      "profile confidence limit could not be found for '{parameter}'",
      "'rlm' failed to converge in {iterations} steps",
    ]);
    const literalRecords = sourceClassification.records.filter((item) => item.classification === "catalogued-literal");
    for (const item of literalRecords) {
      const sourceMessage = decodeSourceLiteral(item.text);
      expect(item.targetWarningIds.length).toBeGreaterThan(0);
      for (const id of item.targetWarningIds) expect(warningTemplatesById[id]).toBe(sourceMessage);
    }
    const auditedSourceIds = new Set([
      ...sourceClassification.records
        .filter((item) => item.kind !== "literal" || item.classification === "concatenated-source-fragment")
        .flatMap((item) => item.targetWarningIds),
      ...warningSupplement.records.flatMap((item) => item.targetWarningIds),
    ]);
    expect(Object.entries(warningTemplates).every(([id, message]) =>
      sourceMessages.has(message) || concatenatedMessages.has(message) || auditedSourceIds.has(id) || runtimeAuditWarningIds.has(id),
    )).toBe(true);

    const sourceFragments = new Set([
      "Propensity scores numerically equal to 0 or 1 were estimated, indicating perfect separation. These ",
      'accuracy loss in conversion from "',
      "geeglm did not converge in ",
      "profile confidence limits are unavailable for parameter '",
      "profile confidence limit could not be found for '",
      "'rlm' failed to converge in ",
    ]);
    const unclassifiedLiterals = [...sourceMessages].filter(
      (message) => !(Object.values(warningTemplates) as readonly string[]).includes(message) && !sourceFragments.has(message),
    );
    expect(unclassifiedLiterals).toEqual([]);
    expect([...sourceFragments].filter((message) => !sourceMessages.has(message))).toEqual([]);
  });

  it("registers the first WA6 runtime-audit warning families", () => {
    expect(runtimeAuditWarningIds.size).toBe(98);
    for (const id of runtimeAuditWarningIds) expect(warningTemplateIds.has(id)).toBe(true);
    expect(warningTemplates["models.levels.unknown-key"]).toContain("'{parameter}'");
    expect(warningTemplates["models.clm.scale-gradient-nonconvergence"]).toContain("{value}");
  });

  it("keeps the audited source-position inventory complete and internally consistent", () => {
    expect(inventory).toHaveLength(365);
    expect(inventory.filter((item) => item.kind === "literal")).toHaveLength(189);
    expect(inventory.filter((item) => item.kind === "template")).toHaveLength(88);
    expect(inventory.filter((item) => item.kind === "variable")).toHaveLength(88);

    const positions = inventory.map(({ file, line, function: fn, kind, text }) =>
      [file, line, fn, kind, text].join("\0"),
    );
    expect(new Set(positions).size).toBe(inventory.length);

    const distinct = (kind: "literal" | "template") =>
      new Set(inventory.filter((item) => item.kind === kind).map((item) => item.text)).size;
    expect(distinct("literal")).toBe(166);
    expect(distinct("template")).toBe(84);
  });
  it("classifies every variable-origin inventory position exactly once", () => {
    const expected = inventory.filter((item) => item.kind === "variable");
    const actual = variableClassification.records;
    const actualCounts = Object.fromEntries(
      [...new Set(actual.map((item) => item.classification))].sort().map((classification) => [
        classification,
        actual.filter((item) => item.classification === classification).length,
      ]),
    );
    expect(actualCounts).toEqual(variableClassification.classificationCounts);
    expect(variableClassification.recordCount).toBe(expected.length);
    expect(actual).toHaveLength(expected.length);
    const key = (item: { file: string; line: number; function: string | null; text: string }) =>
      [item.file, item.line, item.function, item.text].join("\\0");
    expect(new Set(actual.map(key)).size).toBe(actual.length);
    expect(actual.map(key).sort()).toEqual(expected.map(key).sort());
    const allowed = new Set([
      "forwarded-warning",
      "constant-warning-reference",
      "dynamic-warning-reference",
      "branch-selector",
      "variable-held-fixed-warning",
      "non-warning-documentation",
      "non-warning-api-parameter",
    ]);
    for (const item of actual) {
      expect(allowed.has(item.classification)).toBe(true);
      for (const id of item.targetWarningIds) expect(warningTemplateIds.has(id)).toBe(true);
      if (item.classification === "forwarded-warning") expect(item.targetWarningIds).toHaveLength(0);
      if (item.classification.startsWith("non-warning")) expect(item.targetWarningIds).toHaveLength(0);
      expect(item.rationale.length).toBeGreaterThan(0);
    }
  });

  it("classifies all 365 warning inventory source positions exactly once", () => {
    const actual = sourceClassification.records;
    const actualCounts = Object.fromEntries(
      [...new Set(actual.map((item) => item.classification))].sort().map((classification) => [
        classification,
        actual.filter((item) => item.classification === classification).length,
      ]),
    );
    expect(actualCounts).toEqual(sourceClassification.classificationCounts);
    expect(sourceClassification.recordCount).toBe(365);
    expect(actual).toHaveLength(365);
    expect(sourceClassification.kindCounts).toEqual({ literal: 189, template: 88, variable: 88 });
    const key = (item: InventoryRecord) =>
      [item.file, item.line, item.function, item.kind, item.text].join("\\0");
    expect(new Set(actual.map(key)).size).toBe(365);
    expect(actual.map(key).sort()).toEqual(inventory.map(key).sort());
    const allowed = new Set([
      "catalogued-literal",
      "concatenated-source-fragment",
      "typed-template",
      "intentional-passthrough",
      "forwarded-warning",
      "constant-warning-reference",
      "dynamic-warning-reference",
      "branch-selector",
      "variable-held-fixed-warning",
      "non-warning-documentation",
      "non-warning-api-parameter",
    ]);
    for (const item of actual) {
      expect(allowed.has(item.classification)).toBe(true);
      expect(item.rationale.length).toBeGreaterThan(0);
      for (const id of item.targetWarningIds) expect(warningTemplateIds.has(id)).toBe(true);
      if (item.classification === "intentional-passthrough" ||
          item.classification === "forwarded-warning" ||
          item.classification.startsWith("non-warning")) {
        expect(item.targetWarningIds).toHaveLength(0);
      } else {
        expect(item.targetWarningIds.length).toBeGreaterThan(0);
      }
    }
  });

  it("preserves every typed warning placeholder in all eight locale dictionaries", () => {
    const dictionaries = [enWarnings, jaWarnings, zhWarnings, koWarnings, esWarnings, deWarnings, frWarnings, ptWarnings];
    const ids = Object.keys(warningTemplates).sort();
    const names = (message: string) =>
      [...new Set([...message.matchAll(/\{([A-Za-z][A-Za-z0-9]*)\}/g)].map((match) => match[1]!))].sort();
    for (const dictionary of dictionaries) {
      expect(Object.keys(dictionary).sort()).toEqual(ids);
      for (const id of ids) {
        expect(dictionary[id]?.trim().length).toBeGreaterThan(0);
        expect(names(dictionary[id]!)).toEqual(names(warningTemplates[id as keyof typeof warningTemplates]));
      }
    }
  });


  // placeholders whose patterns accept only some forms: a value of that form (Claude, check-15)
  const SAMPLE_VALUES: Record<string, string> = { type: "HC0", observations: "1, 2", function: "spline", index: "1L", method: "Deming", nth: "second" };
  it("requires every typed warning template to match exactly one pattern with one capture per placeholder", () => {
    for (const [id, template] of Object.entries(warningTemplates)) {
      const placeholderNames = [...new Set([...template.matchAll(/\{([A-Za-z][A-Za-z0-9]*)\}/g)].map((match) => match[1]!))];
      const sample = template.replace(/\{([A-Za-z][A-Za-z0-9]*)\}/g, (_match, name: string) => name === "encoding" ? "UTF-16LE" : name === "variable" ? "x1" : name === "message" ? "Model failed to converge: degenerate Hessian with negative eigenvalues" : (SAMPLE_VALUES[name] ?? "2"));
      const matches = warningPatternMatchCountForTest(sample);
      if (placeholderNames.length > 0 || matches > 0) {
        expect(matches).toBe(1);
        expect(warningPatternMatchIdForTest(sample)).toBe(id);
        expect(warningPatternCaptureCountForTest(sample)).toBe(placeholderNames.length);
      }
    }
  });


  it("limits intentional English-only warning templates to the arbitrary CLM optimizer message", () => {
    const dictionaries = [jaWarnings, zhWarnings, koWarnings, esWarnings, deWarnings, frWarnings, ptWarnings];
    for (const dictionary of dictionaries) {
      const structuralTemplates = new Set(["models.warning.prefixed"]);
      const unchanged = Object.keys(enWarnings).filter((id) => dictionary[id] === enWarnings[id] && !structuralTemplates.has(id)).sort();
      expect(unchanged).toEqual(["models.clm.iteration-warning"]);
    }
  });


  it("accounts for every catalog ID in the baseline ledger or its audited supplement", () => {
    expect(warningSupplement.recordCount).toBe(warningSupplement.records.length);
    const keys = warningSupplement.records.map((item) =>
      [item.file, item.line, item.function, item.kind, item.text].join("\\0"),
    );
    expect(new Set(keys).size).toBe(keys.length);
    const baselineKeys = new Set(sourceClassification.records.map((item) =>
      [item.file, item.line, item.function, item.kind, item.text].join("\\0"),
    ));
    expect(keys.filter((key) => baselineKeys.has(key))).toEqual([]);
    const allowed = new Set([
      "typed-template",
      "constant-warning-reference",
      "dynamic-warning-reference",
      "runtime-audit-catalog-entry",
    ]);
    for (const item of warningSupplement.records) {
      expect(allowed.has(item.classification)).toBe(true);
      expect(item.rationale.length).toBeGreaterThan(0);
      expect(item.targetWarningIds.length).toBeGreaterThan(0);
      const source = readFileSync(new URL(`../${item.file}`, import.meta.url), "utf8").split(/\r?\n/);
      // the line is a hint (edits above it move it): the text must be on it or within 200 lines of it (1.47.0's
      // completion moved such lines several times; before, every move failed this test)
      const near = source.slice(Math.max(0, item.line - 201), item.line + 200).map((l) => decodeSourceLiteral(l));
      expect(near.some((l) => l.includes(item.text)), `${item.file}:${item.line} ${item.text}`).toBe(true);
      for (const id of item.targetWarningIds) expect(warningTemplateIds.has(id)).toBe(true);
    }
    const referenced = new Set([
      ...sourceClassification.records.flatMap((item) => item.targetWarningIds),
      ...warningSupplement.records.flatMap((item) => item.targetWarningIds),
    ]);
    expect(Object.keys(warningTemplates).filter((id) => !referenced.has(id))).toEqual([]);
  });


  it("returns the original warning when multiple patterns match", () => {
    const message = "synthetic warning";
    const patterns = [
      { id: "io.delim.lossy-numeric-conversion", expression: /^synthetic warning$/, placeholders: [] },
      { id: "models.gee.nonconvergence-iterations", expression: /^synthetic warning$/, placeholders: [] },
    ] as const;
    const dictionary = {
      "io.delim.lossy-numeric-conversion": "first translation",
      "models.gee.nonconvergence-iterations": "second translation",
    };
    expect(translatePatternForTest(message, dictionary, patterns)).toBe(message);
    expect(translatePatternForTest(message, dictionary, [patterns[0]])).toBe("first translation");
  });

  it("validates signed integer placeholders without changing their text", () => {
    const pattern = {
      id: "models.gee.nonconvergence-iterations",
      expression: /^integer: (.+)$/,
      placeholders: [{ name: "iterations", kind: "integer" }],
    } as const;
    const dictionary = { "models.gee.nonconvergence-iterations": "iterations = {iterations}" };
    expect(translatePatternForTest("integer: 0", dictionary, [pattern])).toBe("iterations = 0");
    expect(translatePatternForTest("integer: 1", dictionary, [pattern])).toBe("iterations = 1");
    expect(translatePatternForTest("integer: -2", dictionary, [pattern])).toBe("iterations = -2");
    expect(translatePatternForTest("integer: +3", dictionary, [pattern])).toBe("iterations = +3");
    expect(translatePatternForTest("integer: 1.5", dictionary, [pattern])).toBe("integer: 1.5");
  });

  it("translates every catalog entry in all eight locales and preserves every placeholder value", () => {
    for (const [id, template] of Object.entries(warningTemplates)) {
      const values: Record<string, string> = Object.create(null) as Record<string, string>;
      const sample = template.replace(/\{([A-Za-z][A-Za-z0-9]*)\}/g, (_match, name: string) => {
        const value = warningSampleValues[name];
        expect(value).toBeDefined();
        values[name] = value!;
        return value!;
      });
      const patternMatches = warningPatternMatchCountForTest(sample);
      if (Object.keys(values).length > 0 || patternMatches > 0) {
        expect(patternMatches).toBe(1);
        expect(warningPatternMatchIdForTest(sample)).toBe(id);
        expect(warningPatternCaptureCountForTest(sample)).toBe(Object.keys(values).length);
      }
      for (let localeIndex = 0; localeIndex < warningAuditLocales.length; localeIndex++) {
        const locale = warningAuditLocales[localeIndex]!;
        const dictionary = warningAuditDictionaries[localeIndex]!;
        const localizedTemplate = dictionary[id];
        expect(localizedTemplate).toBeDefined();
        const nestedWarningNames = id === "models.warning.counted" || id === "models.warning.prefixed" ? new Set(["message"]) : id === "htest.fisher.rounded-counts" ? new Set(["rounding"]) : new Set<string>();
        const expected = localizedTemplate!.replace(/\{([A-Za-z][A-Za-z0-9]*)\}/g, (match, name: string) => values[name] === undefined ? match : nestedWarningNames.has(name) ? translateWarning(values[name]!, locale) : values[name]!);
        const translated = translateWarning(sample, locale);
        expect(translated).toBe(expected);
        expect(translated.length).toBeGreaterThan(0);
        if (locale.tag !== "en" && id !== "models.clm.iteration-warning") expect(translated).not.toBe(sample);
        for (const [name, value] of Object.entries(values)) if (!nestedWarningNames.has(name)) expect(translated).toContain(value);
      }
    }
  });

});
