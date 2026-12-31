import type { RCodeFunction } from "./types.js";
type Entry = RCodeFunction & {
    arity: number;
};
export declare const SMOOTHING: Record<string, Entry>;
export {};
