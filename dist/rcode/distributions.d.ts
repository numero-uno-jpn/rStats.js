import type { RCodeFunction } from "./types.js";
type Entry = RCodeFunction & {
    arity: number;
};
export declare const DISTRIBUTIONS: Record<string, Entry>;
export declare const SPECIAL: Record<string, Entry>;
export {};
