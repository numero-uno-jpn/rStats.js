// Functions of rCode whose arguments and options go into the R call one by one: a table entry each says where, and what
// kind of value is allowed (briefs/r-code-1.51.ja.md).
//
// Written for rStats.js (no ported code).
import { columnsCode, sampleCode } from "./data.js";
import { isObject, optionsOf } from "./options.js";
import { matrixCode } from "./tables.js";
import { isRef, isVector, operand, rArg, rCall, rName, rScalar, rString, rVector } from "./text.js";
const isPlain = (v) => v === null || ["number", "string", "boolean", "undefined"].includes(typeof v);
/** A value of a kind as R code; undefined where the draft refuses it */
export function kindCode(v, kind, what, draft, option) {
    const no = (message) => draft.refuse("value", `'${what}' ${message}`, option === undefined ? {} : { option });
    if (isRef(v))
        return v.text;
    if (typeof kind !== "string") {
        const hits = typeof v === "string" ? kind.filter((k) => k === v) : [];
        const near = typeof v === "string" && v !== "" ? kind.filter((k) => k.startsWith(v)) : [];
        const hit = hits[0] ?? (near.length === 1 ? near[0] : undefined);
        return hit === undefined ? no(`must be one of ${kind.map((k) => `"${k}"`).join(", ")}`) : rString(hit);
    }
    switch (kind) {
        case "number":
            return typeof v === "number" ? rScalar(v) : no("must be a number or an R expression");
        case "numbers":
            return typeof v === "number" ? rScalar(v) : sampleCode(v, what, draft);
        case "sample":
            return sampleCode(v, what, draft);
        case "vector":
            return isVector(v) && Array.prototype.every.call(v, isPlain) ? rVector(v) : no("must be an array of numbers, strings or booleans, or an R expression");
        case "values":
            if (isVector(v))
                return kindCode(v, "vector", what, draft, option);
            return isPlain(v) ? rScalar(v) : no("must be a number, a string, a boolean or an array of them");
        case "scalar":
            return isPlain(v) ? rScalar(v) : no("must be a number, a string or a boolean");
        case "matrix":
            return matrixCode(v, draft, `'${what}'`, () => true)?.code;
        case "table":
            return isVector(v) && v.length > 0 && isVector(v[0]) ? matrixCode(v, draft, `'${what}'`, () => true)?.code : sampleCode(v, what, draft);
        case "operand":
            return typeof v === "number" || typeof v === "boolean" ? rScalar(v) : kindCode(v, "table", what, draft, option);
        case "frame":
            return isObject(v) ? columnsCode(v, Object.keys(v), draft) : no("must be an object of columns or an R expression");
        case "contingency":
            return isObject(v) ? contingencyCode(v, what, draft) : kindCode(v, "table", what, draft, option);
        case "names":
            return isVector(v) ? (v.length === 0 ? "character(0)" : kindCode(v, "vector", what, draft, option)) : kindCode(v, "string", what, draft, option);
        case "columns":
            return kindCode(v, isObject(v) ? "frame" : "table", what, draft, option);
        case "data":
            return kindCode(v, isObject(v) ? "frame" : "vector", what, draft, option);
        case "functions":
        case "scalars": {
            const each = kind === "functions" ? "function" : "scalar";
            if (!isObject(v))
                return kindCode(v, each, what, draft, option);
            const list = Object.entries(v).map(([k, w]) => ({ k, code: kindCode(w, each, `${what}.${k}`, draft, option) }));
            return list.some(({ code }) => code === undefined) ? undefined : rCall("list", list.map(({ k, code }) => rArg(rName(k), code)));
        }
        case "function":
            return draft.refuse("option", `'${what}': a function of JavaScript has no R code: give an R function as an R expression, as in ref("function(x) x^2")`, option === undefined ? {} : { option });
        case "boolean":
            return typeof v === "boolean" ? rScalar(v) : no("must be true or false");
        case "string":
            return typeof v === "string" ? rString(v) : no("must be a string");
        default:
            return draft.refuse("form", `'${what}' must be an R expression, the name of the object in R, as in ref("fit")`);
    }
}
/** A table { counts, dim, names, levels } as array() */
function contingencyCode({ counts, dim, names, levels }, what, draft) {
    if (!isVector(counts) || !isVector(dim))
        return draft.refuse("form", `'${what}' must have counts and dim, or be an R expression`);
    const count = dim.length;
    if ((names !== undefined && !isVector(names)) || (levels !== undefined && !isVector(levels)))
        return draft.refuse("value", `the names and levels of '${what}' must be arrays`);
    const labels = Array.from({ length: count }, (_, i) => {
        const given = levels?.[i];
        const values = isVector(given) ? Array.from(given, String) : Array.from({ length: Number(dim[i]) }, (__, j) => String(j + 1));
        const name = names?.[i];
        return typeof name === "string" && name !== "" ? rArg(rName(name), rVector(values)) : rVector(values);
    });
    return rCall("as.table", [rCall("array", [rVector(counts), rArg("dim", rVector(dim)), rArg("dimnames", rCall("list", labels))])]);
}
/** The options with the abbreviated choices in full: what the checks compare */
export const inFull = (table, options) => Object.fromEntries(Object.entries(options).map(([k, v]) => {
    const o = Object.hasOwn(table, k) ? table[k] : undefined;
    if (typeof v !== "string" || v === "" || o === undefined || !("kind" in o) || typeof o.kind === "string" || o.kind.includes(v))
        return [k, v];
    const near = o.kind.filter((c) => c.startsWith(v));
    return [k, near.length === 1 ? near[0] : v];
}));
const argumentOf = (a) => (typeof a === "object" && "kind" in a ? a : { kind: a });
/** The entry of a function from its specification; its options come after the arguments */
export function simple(spec) {
    const list = spec.args.map(argumentOf);
    const options = spec.options ?? {};
    const required = list.filter((a) => a.optional !== true).length;
    const hasOptions = Object.keys(options).length > 0;
    // (an optional argument may be left out, the options in its place: f(x, options))
    const optionsAt = spec.optionsAt ?? ((args) => {
        for (let i = required; i < list.length; i++)
            if (isObject(args[i]))
                return i;
        return list.length;
    });
    return {
        arity: spec.rest === undefined ? list.length + (hasOptions ? 1 : 0) : Infinity,
        options: Object.fromEntries(Object.entries(options).flatMap(([k, o]) => [
            [k, "refused" in o ? "refused" : "written"],
            ...("nested" in o ? Object.entries(o.nested).map(([inner, i]) => [`${k}.${inner}`, "refused" in i ? "refused" : "written"]) : []),
        ])),
        ...(spec.nullable === undefined ? {} : { nullable: spec.nullable }),
        ...(spec.data === undefined ? {} : { data: spec.data }),
        ...(hasOptions ? { optionsAt } : {}),
        write(args, draft) {
            const at = hasOptions ? optionsAt(args) : list.length;
            const all = spec.rest === undefined ? optionsOf(args[at], draft) : {};
            if (all === undefined)
                return undefined;
            const given = inFull(options, all);
            const out = [];
            const add = (v, a, what, option, to = out) => {
                const code = v === null && option !== undefined ? "NULL" : kindCode(v, a.kind, what, draft, option);
                const text = code === undefined || a.code === undefined ? code : a.code(code, v);
                to.push(text === undefined || a.name === undefined ? text : rArg(a.name, text));
            };
            list.forEach((a, i) => {
                const v = i < at ? args[i] : undefined;
                if (v === undefined && a.optional === true)
                    return;
                // (an argument by place after one left out needs its name)
                add(v, a, a.name ?? `argument ${i + 1}`);
            });
            if (spec.rest !== undefined)
                for (const v of args.slice(at))
                    add(v, { kind: spec.rest }, "argument");
            const addOption = (v, o, key, to) => {
                if (v === undefined || "ignored" in o)
                    return;
                if ("refused" in o)
                    draft.refuse(o.code ?? "option", o.refused, { option: key, ...(o.difference === undefined ? {} : { difference: o.difference }) });
                else if (!("nested" in o))
                    add(v, o, key, key, to);
                else if (isRef(v))
                    to.push(rArg(o.name, v.text));
                else if (!isObject(v))
                    draft.refuse("value", `'${key}' must be an object or an R expression`, { option: key });
                else {
                    const inner = [];
                    for (const k of Object.keys(v)) {
                        const known = o.nested[k];
                        if (known === undefined)
                            draft.refuse("option", `unknown option '${key}.${k}'`, { option: `${key}.${k}` });
                        else
                            addOption(v[k], known, `${key}.${k}`, inner);
                    }
                    to.push(inner.includes(undefined) ? undefined : rArg(o.name, rCall("list", inner)));
                }
            };
            const grouped = [];
            for (const [key, o] of Object.entries(options))
                addOption(given[key], o, key, spec.group?.keys.includes(key) === true ? grouped : out);
            if (grouped.length > 0)
                out.push(grouped.includes(undefined) ? undefined : rArg(spec.group.name, rCall("list", grouped)));
            if (spec.check?.(args, given, draft) === false || out.includes(undefined) || draft.unsupported.length > 0)
                return undefined;
            const colon = spec.r.indexOf("::");
            if (colon > 0)
                draft.packages.add(spec.r.slice(0, colon));
            for (const p of spec.packages ?? [])
                draft.packages.add(p);
            draft.setup.push(...(spec.setup ?? []));
            for (const { code = "different-in-r", message, ...more } of spec.notes ?? [])
                draft.note(code, message, more);
            const call = rCall(spec.r, [...out, ...(spec.always ?? [])]);
            return spec.wrap === undefined ? call : spec.wrap(call, given);
        },
    };
}
/** Options that are true or false, or numbers, under R's names */
export const flag = (name) => ({ kind: "boolean", name });
export const num = (name, code) => ({ kind: "number", name, ...(code === undefined ? {} : { code: (c, v) => code(isRef(v) ? operand(c) : c) }) });
export const oneOf = (name, ...choices) => ({ kind: choices, name });
/** A function that always refuses */
export const none = (arity, options, message, more = {}) => ({
    arity,
    options: Object.fromEntries(options.map((o) => [o, "refused"])),
    write: (_args, draft) => draft.refuse(more.code ?? "not-in-r", message, more.difference === undefined ? {} : { difference: more.difference }),
});
