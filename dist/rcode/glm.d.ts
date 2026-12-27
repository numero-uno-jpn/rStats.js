import type { GlmFamilyName } from "../models/glmFamily.js";
import type { Draft, RCodeFunction } from "./types.js";
/** The link as an argument of the family function; undefined where the draft refuses it */
export declare function linkCode(name: GlmFamilyName, link: unknown, option: string, draft: Draft): string | undefined;
/** glm(formula, data, options) */
export declare const glmCode: RCodeFunction;
