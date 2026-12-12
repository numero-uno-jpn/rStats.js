// From a value to the blocks of the intermediate form: the layout of its family where one fits (recognised by its
// shape, src/format/families.ts) and the generic walk for the rest (src/format/generic.ts). Nothing is tagged on the
// results: any value can be formatted, and a layout that fails on an unexpected value falls back to the generic walk.
// Written for rStats.js (no ported code).
import { withoutStateFields } from "../internal/fitState.js";
import { isMarkedData, markData } from "../internal/dataMark.js";
import type { Block } from "./ir.js";
import { FAMILIES, htestExplanations } from "./families.js";
import { generic, LIST_KEYS, matrixBlock, objectTable, rowsBlock } from "./generic.js";
import { type Ctx, type Obj, type WalkOptions, isMatrix, isNumArray, isObj, isScalar, makeCtx, scalarText } from "./shape.js";

export type { WalkOptions } from "./shape.js";

/** Rows of a data frame or table shown without `full` */
const TOP_ROWS = 50;

export function walk(x0: unknown, o: WalkOptions): Block[] {
  const ctx = makeCtx(o);
  // (a Map's keys are data, as split()'s groups: shown as they are)
  const x = x0 instanceof Map ? markData(Object.fromEntries(x0)) : x0 instanceof Set ? Array.from(x0) : x0;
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
  return walkObject(stateless(x), o, ctx);
}

/** The result without its fields of state; the user's data as it is (a column may have a state field's name) */
const stateless = (x: Obj): Obj => (isMarkedData(x) ? x : withoutStateFields(x));

function walkObject(x: Obj, o: WalkOptions, ctx: Ctx): Block[] {
  // a table on its own (a data frame, an analysis-of-variance table, a named matrix)
  const t = objectTable(x, ctx);
  if (t !== undefined) {
    // (with its warnings and messages, which a table built from the rest of the object leaves out; 1.44.2)
    const lists: Block[] = [];
    for (const k of LIST_KEYS) {
      const v = x[k];
      const items = Array.isArray(v) ? v.filter((w): w is string => typeof w === "string" && w !== "") : typeof v === "string" && v !== "" ? [v] : [];
      if (items.length > 0 && !inTable(t, k)) lists.push({ type: "list", title: { label: k }, items });
    }
    return [...limitRows(t, o.full), ...lists];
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
      const blocks = [...l.head, ...generic(x, l.used, ctx, { brief: true, depth: 0, ...(l.only !== undefined && { only: l.only }) }), ...(l.tail ?? [])];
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
    return parts.flatMap((k): Block[] => {
      const v = x[k] as Obj;
      ctx.seen.add(v);
      return [{ type: "fields", title: isMarkedData(x) ? k : { label: k }, rows: [] }, ...walkObject(stateless(v), o, ctx)];
    });
  }
  return generic(x, new Set(), ctx, { brief: false, depth: 0 });
}

/** Whether v is a result that a layout of its own shows (a family's, or a table's) */
function isResult(v: unknown, ctx: Ctx): boolean {
  if (!isObj(v) || ctx.seen.has(v)) return false;
  const y = stateless(v);
  if (objectTable(y, ctx) !== undefined) return true;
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
