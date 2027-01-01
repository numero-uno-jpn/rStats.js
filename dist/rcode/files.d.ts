import type { RCodeFunction } from "./types.js";
type Entry = RCodeFunction & {
    arity: number;
};
export declare const FILES: Record<string, Entry>;
export {};
