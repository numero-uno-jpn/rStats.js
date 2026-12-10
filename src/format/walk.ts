// From a value to the blocks of the intermediate form: the layout of its family where one fits (recognised by its
// shape, src/format/families.ts) and the generic walk for the rest (src/format/generic.ts). Nothing is tagged on the
// results: any value can be formatted, and a layout that fails on an unexpected value falls back to the generic walk.
// Written for rStats.js (no ported code).
import { withoutStateFields } from "../internal/fitState.js";
import type { Block } from "./ir.js";
import { FAMILIES, htestExplanations } from "./families.js";
import { generic, matrixBlock, objectTable, rowsBlock } from "./generic.js";
import { type Ctx, type Obj, type WalkOptions, isMatrix, isNumArray, isObj, isScalar, makeCtx, scalarText } from "./shape.js";

export type { WalkOptions } from "./shape.js";

/** Rows of a data frame or table shown without `full` */
const TOP_ROWS = 50;

export function walk(x0: unknown, o: WalkOptions): Block[] {
  const ctx = makeCtx(o);
  const x = x0 instanceof Map ? Object.fromEntries(x0) : x0 instanceof Set ? Array.from(x0) : x0;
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
  return walkObject(withoutStateFields(x), o, ctx);
}

function walkObject(x: Obj, o: WalkOptions, ctx: Ctx): Block[] {
  // a table on its own (a data frame, an analysis-of-variance table, a named matrix)
  const t = objectTable(x, ctx);
  if (t !== undefined) return limitRows(t, o.full);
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
  return generic(x, new Set(), ctx, { brief: false, depth: 0 });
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
