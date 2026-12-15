import type { Block, Text } from "./ir.js";
import { type FormatLocale } from "./locale.js";
export declare function resolve(t: Text, locale: FormatLocale): string;
/** Columns a string takes in a monospaced font (East Asian wide and fullwidth characters take two) */
export declare function displayWidth(s: string): number;
export declare function renderText(blocks: readonly Block[], locale: FormatLocale): string;
export declare function renderMarkdown(blocks: readonly Block[], locale: FormatLocale): string;
