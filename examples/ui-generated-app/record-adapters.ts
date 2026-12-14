import type { UiWidgetAdapter } from "@numero-uno-jpn/rstats/ui";

type JsonRecord = Record<string, unknown>;
type PivotValue = string | number | boolean | null;

function parseJsonRecord(source: string): JsonRecord {
  const value: unknown = JSON.parse(source);
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError("JSON object を入力してください。");
  }
  return value as JsonRecord;
}

function createRecordAdapter(
  parse: (source: string) => unknown,
  emptyValue: unknown = {},
  ariaSuffix = "（JSON object）",
): UiWidgetAdapter {
  return ({ document, control, value, disabled, onChange }) => {
    const textarea = document.createElement("textarea");
    textarea.rows = 7;
    textarea.disabled = disabled;
    textarea.value = JSON.stringify(value ?? emptyValue, null, 2);
    textarea.setAttribute("aria-label", control.label + ariaSuffix);
    textarea.addEventListener("change", () => {
      try {
        const parsed = parse(textarea.value);
        textarea.setCustomValidity("");
        onChange(parsed);
      } catch (error) {
        textarea.setCustomValidity(error instanceof Error ? error.message : "入力形式が不正です。");
        textarea.reportValidity();
      }
    });
    return textarea;
  };
}

/** Generic JSON-compatible record; the normal argument builder remains authoritative for the declared shape. */
export const jsonRecordAdapter: UiWidgetAdapter = createRecordAdapter(parseJsonRecord);

/** aggregate.by: preserve the named grouping map without guessing its domain-specific semantics. */
export const groupingLabelsAdapter: UiWidgetAdapter = createRecordAdapter(parseJsonRecord, {}, "（grouping map）");

/** distSummary.params, mediate.options.covariates, and nls.options.start. */
export function numericRecordAdapter(label = "（有限な数値 map）"): UiWidgetAdapter {
  return createRecordAdapter((source) => {
    const record = parseJsonRecord(source);
    for (const [key, value] of Object.entries(record)) {
      if (typeof value !== "number" || !Number.isFinite(value)) {
        throw new TypeError("値「" + key + "」は有限な数値にしてください。");
      }
    }
    return record;
  }, {}, label);
}

/** btm.options.contestCovariates: each named entry is a pair of strings. */
export const stringPairRecordAdapter: UiWidgetAdapter = createRecordAdapter((source) => {
  const record = parseJsonRecord(source);
  for (const [key, value] of Object.entries(record)) {
    if (!Array.isArray(value) || value.length !== 2 ||
        !value.every((part) => typeof part === "string")) {
      throw new TypeError("値「" + key + "」は文字列2個の配列にしてください。");
    }
  }
  return record;
}, {}, "（文字列ペア map）");

/**
 * pivotLonger.namesTransform: JSON stores callback registry keys, not functions.
 * The adapter resolves each key to the original application-owned callback.
 */
export function namesTransformAdapter(
  callbacks: Readonly<Record<string, (part: string) => PivotValue>>,
): UiWidgetAdapter {
  return createRecordAdapter((source) => {
    const record = parseJsonRecord(source);
    const resolved: Record<string, (part: string) => PivotValue> = {};
    for (const [name, callbackId] of Object.entries(record)) {
      if (typeof callbackId !== "string" || !Object.hasOwn(callbacks, callbackId)) {
        throw new TypeError("「" + name + "」には登録済み callback ID を指定してください。");
      }
      resolved[name] = callbacks[callbackId]!;
    }
    return resolved;
  }, {}, "（callback registry keys）");
}

/** rmaMv.options.R: each value is a named, square numeric matrix. */
export const namedMatrixRecordAdapter: UiWidgetAdapter = createRecordAdapter((source) => {
  const record = parseJsonRecord(source);
  for (const [key, raw] of Object.entries(record)) {
    if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
      throw new TypeError("「" + key + "」は names / values を持つ行列 object にしてください。");
    }
    const matrix = raw as { names?: unknown; values?: unknown };
    if (!Array.isArray(matrix.names) || !matrix.names.every((name) =>
      typeof name === "string" || typeof name === "number") ||
      !Array.isArray(matrix.values) || matrix.values.length !== matrix.names.length) {
      throw new TypeError("「" + key + "」の names と values の行数が一致しません。");
    }
    const size = matrix.names.length;
    if (!matrix.values.every((row) => Array.isArray(row) && row.length === size &&
        row.every((cell) => typeof cell === "number" && Number.isFinite(cell)))) {
      throw new TypeError("「" + key + "」は names と同じ次数の有限な数値正方行列にしてください。");
    }
  }
  return record;
}, {}, "（named matrix map）");

/**
 * tmerge.options.ops: map UI operation names to application-owned operation values.
 * Operation values are not serialized; their shape is owned by the application adapter registry.
 */
export function timeOperationRegistryAdapter(
  operations: Readonly<Record<string, unknown>>,
): UiWidgetAdapter {
  return createRecordAdapter((source) => {
    const record = parseJsonRecord(source);
    const resolved: Record<string, unknown> = {};
    for (const [name, operationId] of Object.entries(record)) {
      if (typeof operationId !== "string" || !Object.hasOwn(operations, operationId)) {
        throw new TypeError("「" + name + "」には登録済み operation ID を指定してください。");
      }
      resolved[name] = operations[operationId];
    }
    return resolved;
  }, {}, "（operation registry keys）");
}
