import type { RCodeFunction } from "./types.js";
type Entry = RCodeFunction & {
    arity: number;
};
export declare const LINALG: Record<string, Entry>;
export declare const NUMERICS: Record<string, Entry>;
export {};
