import type { RCodeFunction } from "./types.js";
type Entry = RCodeFunction & {
    arity: number;
};
export declare const CAUSAL: Record<string, Entry>;
export {};
