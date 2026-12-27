import type { Block } from "./ir.js";
import { type Ctx, type Obj } from "./shape.js";
export interface Layout {
    /** Blocks before the generic rest */
    head: Block[];
    /** Blocks after it (a power calculation's note) */
    tail?: Block[];
    /** Properties the layout showed (or that are internal): not shown again */
    used: Set<string>;
    /** Show only these of the rest without `full` (the others are listed by name) */
    only?: ReadonlySet<string>;
}
export interface Family {
    name: string;
    test: (x: Obj) => boolean;
    layout: (x: Obj, ctx: Ctx) => Layout;
}
/** The explanations of the properties a test's layout shows */
export declare function htestExplanations(x: Obj): Block;
/** A netmeta or netsplit result on the scale `exponentiate` gives, labelled with its measure; undefined for any other value */
export declare function networkOnScale(x: Obj, ctx: Ctx): Obj | undefined;
export declare const FAMILIES: readonly Family[];
