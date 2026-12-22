import type { Obj } from "./shape.js";
/** The label of a property, with the key of the sense meant when it is not the usual one */
export type Label = {
    label: string;
    sense?: string;
};
/** The label of the property `name` of `x`, whose value is `v` */
export declare function labelOf(x: Obj, name: string, v?: unknown): Label;
