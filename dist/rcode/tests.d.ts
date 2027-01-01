import type { RCodeFunction } from "./types.js";
type Entry = RCodeFunction & {
    arity: number;
};
export declare const TESTS: Record<string, Entry>;
export {};
