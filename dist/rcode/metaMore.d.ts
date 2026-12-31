import type { RCodeFunction } from "./types.js";
type Entry = RCodeFunction & {
    arity: number;
};
export declare const META_MORE: Record<string, Entry>;
export {};
