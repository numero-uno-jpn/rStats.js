// The R code of the readers of files (rCode): read.table and its forms, readxl and haven.
//
// Written for rStats.js (no ported code) from the help pages of utils (read.table), readxl and haven.
import { callOf, isObject, optionsOf } from "./options.js";
import { flag, kindCode, num, oneOf } from "./simple.js";
import { isRef, isVector, rArg, rCall, rName, rString, rVector } from "./text.js";
const BYTES = "R reads a file: pass its name as an R expression, ref('\"data.csv\"')";
const names = (name) => ({ kind: "names", name });
const string = (name) => ({ kind: "string", name });
function written(table, options, draft) {
    return Object.entries(table).filter(([k]) => options[k] !== undefined).map(([k, a]) => {
        if (options[k] === null)
            return rArg(a.name, "NULL");
        const text = kindCode(options[k], a.kind, k, draft, k);
        return text === undefined ? undefined : rArg(a.name, a.code === undefined ? text : a.code(text, options[k]));
    });
}
/** "auto" and the default look at the bytes; R has to be told */
function encodingOption(options, name, draft) {
    const { encoding } = options;
    if (encoding === "auto")
        return draft.refuse("not-in-r", "R does not find out the encoding of a file: give its name", { option: "encoding" });
    return encoding === undefined ? "" : ((c) => c && rArg(name, c))(kindCode(encoding, "string", "encoding", draft, "encoding"));
}
const TEXT = {
    header: flag("header"), sep: string("sep"), quote: string("quote"), dec: string("dec"), numerals: oneOf("numerals", "allow.loss", "warn.loss", "no.loss"), rowNames: { kind: "values", name: "row.names" }, colNames: names("col.names"), naStrings: names("na.strings"),
    nrows: num("nrows"), skip: num("skip"), checkNames: flag("check.names"), fill: flag("fill"), stripWhite: flag("strip.white"), blankLinesSkip: flag("blank.lines.skip"), commentChar: string("comment.char"), allowEscapes: flag("allowEscapes"), flush: flag("flush"),
    stringsAsFactors: flag("stringsAsFactors"), tryLogical: flag("tryLogical"),
};
const textFile = (r) => ({
    arity: 2, data: [0], optionsAt: () => 1, nullable: ["rowNames"],
    options: Object.fromEntries([...Object.keys(TEXT), "colClasses", "encoding", "strict"].map((k) => [k, "written"])),
    write([input, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { colClasses, strict, encoding } = options;
        let source;
        if (isRef(input))
            source = input.text;
        else if (typeof input !== "string")
            return draft.refuse("form", BYTES);
        else if (encoding !== undefined)
            return draft.refuse("option", "a string has no encoding any more: 'encoding' goes with a file", { option: "encoding" });
        else
            source = rArg("text", rString(input));
        let classes = "";
        if (isObject(colClasses) && !isRef(colClasses)) {
            const parts = Object.entries(colClasses).map(([k, v]) => (typeof v === "string" ? rArg(rName(k), rString(v)) : undefined));
            if (parts.includes(undefined))
                return draft.refuse("value", "'colClasses' must hold the names of classes", { option: "colClasses" });
            classes = rArg("colClasses", rCall("c", parts));
        }
        else if (colClasses !== undefined) {
            const code = kindCode(colClasses, "names", "colClasses", draft, "colClasses");
            if (code === undefined)
                return undefined;
            classes = rArg("colClasses", code);
        }
        if (strict !== true)
            draft.note("different-in-r", "broken text (a quote left open, a line with too few or too many fields) stops R or loses data; rStats.js reads on with a warning.", { difference: "D1383" });
        return callOf(r, [source, ...written(TEXT, options, draft), classes, encodingOption(options, "fileEncoding", draft)]);
    },
});
const SELECT = { colSelect: names("col_select"), skip: num("skip"), nMax: num("n_max") };
/** A reader of haven or readxl; `encoding`: whether it takes one ("refused": rStats.js does, R not) */
const dataFile = (r, table, encoding, own = []) => ({
    arity: 2, data: [0], optionsAt: () => 1,
    options: { ...Object.fromEntries([...Object.keys(table), "dates", ...own].map((k) => [k, "written"])), ...(encoding === false ? {} : { encoding: encoding === true ? "written" : "refused" }) },
    write([file, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        if (encoding === "refused" && options.encoding !== undefined)
            return draft.refuse("option", `${r} has no argument for the encoding`, { option: "encoding" });
        if (!isRef(file))
            return draft.refuse("form", BYTES.replace("data.csv", r.startsWith("readxl") ? "data.xlsx" : "data.sav"));
        const { dates, colNames, colTypes } = options;
        if (dates !== undefined && dates !== "number" && dates !== "iso")
            return draft.refuse("value", "unknown 'dates'", { option: "dates" });
        if (dates === "iso")
            draft.note("different-in-r", "R gives the dates as Date and POSIXct, not as strings.", { option: "dates" });
        draft.packages.add(r.split("::")[0]);
        if (r === "haven::read_dta")
            draft.note("different-in-r", "R drops the blanks at the end of strings, rStats.js keeps them.", { difference: "D1384" });
        const more = own.length === 0 ? [] : [
            colNames === undefined ? "" : ((c) => c && rArg("col_names", c))(kindCode(colNames, typeof colNames === "boolean" ? "boolean" : "names", "colNames", draft, "colNames")),
            colTypes === undefined ? "" : ((c) => c && rArg("col_types", c))(kindCode(colTypes, "names", "colTypes", draft, "colTypes")),
        ];
        return callOf(r, [file.text, ...written(table, options, draft), ...more, encoding === true ? encodingOption(options, "encoding", draft) : ""]);
    },
});
const XLSX = { sheet: { kind: "scalar", name: "sheet" }, range: string("range"), na: names("na"), trimWs: flag("trim_ws"), skip: num("skip"), nMax: num("n_max"), guessMax: num("guess_max") };
const USER_NA = { userNa: flag("user_na") };
export const FILES = {
    readTable: textFile("read.table"),
    readCsv: textFile("read.csv"),
    readCsv2: textFile("read.csv2"),
    readDelim: textFile("read.delim"),
    readDelim2: textFile("read.delim2"),
    readSav: dataFile("haven::read_sav", { ...SELECT, ...USER_NA }, true),
    readPor: dataFile("haven::read_por", { ...SELECT, ...USER_NA }, false),
    readDta: dataFile("haven::read_dta", SELECT, true),
    readSas: dataFile("haven::read_sas", SELECT, true),
    readXpt: dataFile("haven::read_xpt", SELECT, "refused"),
    readXlsx: dataFile("readxl::read_excel", XLSX, false, ["colNames", "colTypes"]),
    excelSheets: {
        arity: 1, options: {}, data: [0],
        write([file], draft) {
            if (!isRef(file))
                return draft.refuse("form", BYTES.replace("data.csv", "data.xlsx"));
            draft.packages.add("readxl");
            return rCall("readxl::excel_sheets", [file.text]);
        },
    },
    asFactor: {
        arity: 2, data: [0], optionsAt: () => 1, options: { columns: "written", levels: "written" },
        write([file, given], draft) {
            const options = optionsOf(given, draft);
            if (options === undefined)
                return undefined;
            if (!isRef(file))
                return draft.refuse("value", "pass the R expression of the data, ref(\"data\"), not the result object");
            const { columns, levels } = options;
            draft.packages.add("haven");
            const more = levels === undefined ? "" : ((c) => c && rArg("levels", c))(kindCode(levels, ["default", "labels", "values", "both"], "levels", draft, "levels"));
            if (more === undefined)
                return undefined;
            if (columns === undefined)
                return callOf("haven::as_factor", [file.text, more]);
            if (!isRef(columns) && !isVector(columns))
                return draft.refuse("value", "'columns' must be an array of names", { option: "columns" });
            const chosen = isRef(columns) ? columns.text : rVector(columns);
            return `local({ d <- ${file.text}; d[${chosen}] <- lapply(d[${chosen}], haven::as_factor${more === "" ? "" : `, ${more}`}); d })`;
        },
    },
};
