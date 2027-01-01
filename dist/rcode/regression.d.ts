import type { RCodeFunction } from "./types.js";
type Entry = RCodeFunction & {
    arity: number;
};
export declare const REGRESSION: Record<string, Entry>;
export {};
