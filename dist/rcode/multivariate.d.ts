import type { RCodeFunction } from "./types.js";
type Entry = RCodeFunction & {
    arity: number;
};
export declare const MULTIVARIATE: Record<string, Entry>;
export {};
