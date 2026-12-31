import type { RCodeFunction } from "./types.js";
type Entry = RCodeFunction & {
    arity: number;
};
export declare const TIMESERIES: Record<string, Entry>;
export {};
