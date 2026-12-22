// From a value to the blocks of the intermediate form: the layout of its family where one fits (recognised by its
// shape, src/format/families.ts) and the generic walk for the rest (src/format/generic.ts). Nothing is tagged on the
// results: any value can be formatted, and a layout that fails on an unexpected value falls back to the generic walk.
// Written for rStats.js (no ported code).
import { withoutStateFields } from "../internal/fitState.js";
import { isMarkedData, markData } from "../internal/dataMark.js";
import type { Block } from "./ir.js";
import { FAMILIES, htestExplanations, networkOnScale } from "./families.js";
import { dataUsageOf, generic, LIST_KEYS, matrixBlock, objectTable, rowsBlock, usageLine } from "./generic.js";
import { type Ctx, type Obj, type WalkOptions, isMatrix, isNumArray, isObj, isScalar, makeCtx, scalarText } from "./shape.js";

export type { WalkOptions } from "./shape.js";

/** Rows of a data frame or table shown without `full` */
const TOP_ROWS = 50;

export function walk(x0: unknown, o: WalkOptions): Block[] {
  const ctx = makeCtx(o);
  // (a Map's keys are data, as split()'s groups: shown as they are)
  const x = x0 instanceof Map ? markData(Object.fromEntries(x0)) : x0 instanceof Set ? Array.from(x0) : x0;
  // (a matrix, a vector, an array or a scalar: no layout uses exponentiate)
  if (isMatrix(x) || Array.isArray(x) || isNumArray(x) || !isObj(x)) checkExponentiate(o, ctx);
  if (isMatrix(x)) return [matrixBlock(x, undefined, undefined, ctx)];
  if (isNumArray(x)) return [{ type: "line", text: Array.from(x, ctx.num).join("  ") }];
  if (Array.isArray(x)) {
    if (x.length > 0 && x.every(isObj)) return limitRows(rowsBlock(x as Obj[], ctx), o.full);
    return [{ type: "line", text: { join: x.map((v) => scalarText(v, ctx)), sep: "  " } }];
  }
  if (!isObj(x)) return [{ type: "line", text: isScalar(x) || x === null || x === undefined ? scalarText(x, ctx) : String(x) }];
  ctx.seen.add(x);
  // the layouts and tables see the result without its fields of state (src/internal/fitState.ts), as before they were
  // fields
  const y = stateless(x);
  const blocks = walkObject(networkOnScale(y, ctx) ?? y, o, ctx);
  checkExponentiate(o, ctx);
  return blocks;
}

/**
 * `exponentiate` given as "always" or "never" to a value none of whose layouts uses it: an error (1.48.0, rStats
 * Studio's feedback on 1.47.0), not a text that looks the same either way. The meta-analyses (meta's, metacum, metainf,
 * subgroups, trimfill) and the network ones (netmeta, netsplit) use it; metareg and metabias have no estimate on a
 * ratio scale (meta's help of metareg: "results are not back-transformed"), nor have tests, models or tables
 */
function checkExponentiate(o: WalkOptions, ctx: Ctx): void {
  if (o.exponentiateExplicit === true && ctx.exponentiateUsed !== true) {
    throw new RangeError(`'exponentiate' ("${o.exponentiate}") applies to meta-analyses (meta's results, metacum, metainf, subgroups, trimfill, netmeta, netsplit) only; leave it out for this result`);
  }
}

/** The result without its fields of state; the user's data as it is (a column may have a state field's name) */
const stateless = (x: Obj): Obj => (isMarkedData(x) ? x : withoutStateFields(x));

function walkObject(x0: Obj, o: WalkOptions, ctx: Ctx, showUsage = true): Block[] {
  // The counts of the observations used and left out (dataUsage, 1.46.0): one line at the end of the result's text
  // (before its lists of warnings and the hints for the programmer). The result is laid out as it was without them
  // (a result made of columns stays a table, a list of results a list)
  const usage = dataUsageOf(x0);
  const x = usage === undefined ? x0 : Object.fromEntries(Object.entries(x0).filter(([k]) => k !== "dataUsage"));
  const line = showUsage && usage !== undefined ? usageLine(usage) : undefined;
  const ended = (blocks: Block[]): Block[] => (line === undefined ? blocks : withLineAtEnd(blocks, line));
  const shown = usage !== undefined;
  // a table on its own (a data frame, an analysis-of-variance table, a named matrix)
  // Warning/message/note arrays are sentences, not table columns. Keep them out of table recognition so they
  // retain their list blocks even when they are the only array-valued properties.
  // (a column of numbers, or any column of the user's data, keeps such a name: a column "notes" was lost; 1.47.0's review)
  const tableInput = !isMarkedData(x) && Object.keys(x).some((key) => LIST_KEYS.has(key))
    ? Object.fromEntries(Object.entries(x).filter(([key, value]) => !LIST_KEYS.has(key) || isNumArray(value)))
    : x;
  const t = objectTable(tableInput, ctx);
  if (t !== undefined) {
    // (with its warnings and messages, which a table built from the rest of the object leaves out; 1.44.2)
    const lists: Block[] = [];
    for (const k of LIST_KEYS) {
      const v = x[k];
      const items = Array.isArray(v) ? v.filter((w): w is string => typeof w === "string" && w !== "") : typeof v === "string" && v !== "" ? [v] : [];
      if (items.length > 0 && !inTable(t, k)) lists.push({ type: "list", title: { label: k }, items });
    }
    return ended([...limitRows(t, o.full), ...lists]);
  }
  for (const f of FAMILIES) {
    let fits = false;
    try {
      fits = f.test(x);
    } catch {
      fits = false;
    }
    if (!fits) continue;
    try {
      const l = f.layout(x, ctx);
      // (the counts' line before the explanations)
      const blocks = ended([...l.head, ...generic(x, l.used, ctx, { brief: true, depth: 0, usageShown: shown, ...(l.only !== undefined && { only: l.only }) }), ...(l.tail ?? [])]);
      if (o.explain && f.name === "htest") blocks.push(htestExplanations(x));
      return moveNoteLast(blocks);
    } catch {
      break;
    }
  }
  // A list of results (emmeans' { emmeans, contrasts }): each part as it is shown alone, under its name. Before
  // 1.44.2 such a list printed nothing in brief (its parts are objects, which brief leaves out)
  const parts = Object.keys(x).filter((k) => x[k] !== undefined && x[k] !== null);
  if (parts.length > 0 && parts.length <= 8 && parts.every((k) => isResult(x[k], ctx))) {
    // (the parts' counts once at the end when they are the same, as the grids and contrasts of one fit; each part's
    // line otherwise)
    const counts = parts.map((k) => dataUsageOf(x[k] as Obj)).filter((u) => u !== undefined);
    const once = line === undefined && counts.length > 0 && counts.every((u) => JSON.stringify(u) === JSON.stringify(counts[0]));
    const blocks = parts.flatMap((k): Block[] => {
      const v = x[k] as Obj;
      ctx.seen.add(v);
      return [{ type: "fields", title: isMarkedData(x) ? k : { label: k }, rows: [] }, ...walkObject(stateless(v), o, ctx, !once && line === undefined)];
    });
    return once ? withLineAtEnd(blocks, usageLine(counts[0]!)) : ended(blocks);
  }
  return ended(generic(x, new Set(), ctx, { brief: false, depth: 0, usageShown: shown }));
}

/** The blocks with `line` put after the result's text: before the lists (warnings, messages) and the hints at the end */
function withLineAtEnd(blocks: Block[], line: Block): Block[] {
  let i = blocks.length;
  const after = (b: Block): boolean => b.type === "list" || (b.type === "note" && b.developer === true);
  while (i > 0 && after(blocks[i - 1]!)) i--;
  return [...blocks.slice(0, i), line, ...blocks.slice(i)];
}

/** Whether v is a result that a layout of its own shows (a family's: a list of plain tables stays as before) */
function isResult(v: unknown, ctx: Ctx): boolean {
  if (!isObj(v) || ctx.seen.has(v)) return false;
  const y = stateless(v);
  return FAMILIES.some((f) => {
    try {
      return f.test(y);
    } catch {
      return false;
    }
  });
}

/** A long table cut to its first rows, with a note of how many more there are */
function limitRows(t: Extract<Block, { type: "table" }>, full: boolean): Block[] {
  if (full || t.cells.length <= TOP_ROWS) return [t];
  const more = t.cells.length - TOP_ROWS;
  // (that rows were left out is part of the result, in the locale's words; how to show them is a hint for the programmer)
  return [
    { ...t, cells: t.cells.slice(0, TOP_ROWS), ...(t.rowNames !== undefined && { rowNames: t.rowNames.slice(0, TOP_ROWS) }) },
    { type: "note", text: { msg: "moreRows", params: { n: String(more) } } },
    { type: "note", developer: true, text: "format(x, { full: true }) shows all the rows" },
  ];
}

/** The hints for the programmer (what was not shown) go after a layout's tail */
function moveNoteLast(blocks: Block[]): Block[] {
  const notes = blocks.filter((b) => b.type === "note" && b.developer === true);
  return [...blocks.filter((b) => !notes.includes(b)), ...notes];
}

/** Whether the table shows property k as a column (a column "warnings" of the data is the data's) */
function inTable(t: Extract<Block, { type: "table" }>, k: string): boolean {
  return t.columns.some((c) => c === k || (typeof c === "object" && "label" in c && c.label === k));
}
