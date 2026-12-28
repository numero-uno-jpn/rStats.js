import type { GlmFamilyName } from "../models/glmFamily.js";
import type { Draft, RCodeFunction } from "./types.js";
export declare const CONTRASTS: Set<string>;
/** The link as an argument of the family function; undefined where the draft refuses it */
export declare function linkCode(name: GlmFamilyName, link: unknown, option: string, draft: Draft): string | undefined;
interface FamilyCode {
    /** undefined for an R expression */
    name?: GlmFamilyName;
    /** The argument of glm; undefined when neither a family nor a link is given */
    text?: string;
    /** The gaussian family with the identity link: no iterations */
    linear?: boolean;
}
export declare function familyCode(family: unknown, linkGiven: unknown, draft: Draft): FamilyCode | undefined;
/** glm(formula, data, options) */
export declare const glmCode: RCodeFunction;
export {};
