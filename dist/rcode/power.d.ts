import type { RCodeFunction } from "./types.js";
type Entry = RCodeFunction & {
    arity: number;
};
export declare const POWER: Record<string, Entry>;
export {};
