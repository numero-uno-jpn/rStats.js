import type { RCodeFunction } from "./types.js";
type Entry = RCodeFunction & {
    arity: number;
};
export declare const DATA_TOOLS: Record<string, Entry>;
export {};
