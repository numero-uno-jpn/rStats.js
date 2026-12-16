import type { Block, Text } from "./ir.js";
import { type Ctx, type Obj } from "./shape.js";
type TableBlock = Extract<Block, {
    type: "table";
}>;
/** Lists of sentences shown as lists */
export declare const LIST_KEYS: Set<string>;
export interface GenericOptions {
    /** A family's layout came first: show only scalars, short vectors and small tables of what is left */
    brief: boolean;
    /** Show only these properties (the rest listed by name), unless `full` */
    only?: ReadonlySet<string>;
    /** Depth of nesting (0 at the top) */
    depth: number;
}
/** The blocks of the properties of `x` not in `used` */
export declare function generic(x: Obj, used: ReadonlySet<string>, ctx: Ctx, g: GenericOptions): Block[];
export declare function anovaColumns(keys: readonly string[], rows: number): boolean;
/** A table of parallel columns */
export declare function columnsBlock(x: Obj, keys: readonly string[], n: number, rowNames: string[] | undefined, ctx: Ctx, title?: Text): TableBlock;
export declare function matrixBlock(v: readonly ArrayLike<number>[], rowNames: readonly string[] | undefined, colNames: readonly string[] | undefined, ctx: Ctx, title?: string): TableBlock;
/** A table from an object: an analysis-of-variance table, a named matrix, or a table given by columns */
export declare function objectTable(v: Obj, ctx: Ctx, title?: string): TableBlock | undefined;
/** A table from an array of row objects (the union of their keys; nested values shortly) */
export declare function rowsBlock(rows: readonly Obj[], ctx: Ctx, title?: string): TableBlock;
export {};
