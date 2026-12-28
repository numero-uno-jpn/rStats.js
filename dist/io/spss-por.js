import { BinaryFormatRangeError, BinaryFormatSyntaxError } from "./errors.js";
const PORTABLE_CODEPOINTS = new Uint16Array(256);
// the published character set from place 64 (the digits) to 155 (the double quote); 156 on: portableExtended
const portableAscii = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz .<(+|&[]!$*);^-/|,%_>?`:#@'=\"";
for (let i = 0; i < portableAscii.length; i++)
    PORTABLE_CODEPOINTS[64 + i] = portableAscii.charCodeAt(i);
const portableExtended = [
    0x2264, 0x25a1, 0x00b1, 0x25a0, 0x00b0, 0x2020, 0x007e, 0x2013, 0x2514, 0x250c,
    0x2265, 0x2070, 0x00b9, 0x00b2, 0x00b3, 0x2074, 0x2075, 0x2076, 0x2077, 0x2078,
    0x2079, 0x2518, 0x2510, 0x2260, 0x2014, 0x207d, 0x207e, 0x2e38, 0x007b, 0x007d,
    0x005c, 0x00a2, 0x2022
];
for (let i = 0; i < portableExtended.length; i++)
    PORTABLE_CODEPOINTS[156 + i] = portableExtended[i];
PORTABLE_CODEPOINTS[131] = 0x007c;
PORTABLE_CODEPOINTS[143] = 0x007c;
PORTABLE_CODEPOINTS[149] = 0x0060;
function bytesOf(input) {
    return input instanceof ArrayBuffer ? new Uint8Array(input) : new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
}
function decodePortable(bytes, map) {
    let result = "";
    for (const byte of bytes) {
        const cp = map[byte] || 0xfffd;
        result += String.fromCodePoint(cp);
    }
    return result;
}
function trim(value) { return value.replace(/[\0 ]+$/g, "").replace(/^[ ]+/g, ""); }
/** A string value (of the data, a missing value or a labelled value): trailing blanks and NULs dropped, leading kept */
function trimEnd(value) { return value.replace(/[\0 ]+$/g, ""); }
function porSyntax(message, code, section, offset) {
    return new BinaryFormatSyntaxError(message, { format: "SPSS POR", code, section, ...(offset === undefined ? {} : { offset }) });
}
function digit30(c, offset) {
    const code = c.charCodeAt(0);
    if (code >= 48 && code <= 57)
        return code - 48;
    if (code >= 65 && code <= 84)
        return code - 55;
    throw porSyntax("SPSS POR: invalid base-30 digit.", "INVALID_BASE30_DIGIT", "numeric-token", offset);
}
function bitLength(value) { return value.toString(2).length; }
function roundQuotientEven(numerator, denominator) {
    const quotient = numerator / denominator;
    const remainder = numerator % denominator;
    const twice = remainder * 2n;
    if (twice > denominator || (twice === denominator && (quotient & 1n) === 1n))
        return quotient + 1n;
    return quotient;
}
function rationalToDouble(numerator, denominator, negative) {
    if (numerator === 0n)
        return negative ? -0 : 0;
    let exponent = bitLength(numerator) - bitLength(denominator);
    if (exponent >= 0) {
        if (numerator < (denominator << BigInt(exponent)))
            exponent--;
    }
    else if ((numerator << BigInt(-exponent)) < denominator) {
        exponent--;
    }
    let value;
    if (exponent > 1023)
        value = Number.POSITIVE_INFINITY;
    else if (exponent < -1075)
        value = 0;
    else if (exponent >= -1022) {
        const shift = 52 - exponent;
        const scaledNumerator = shift >= 0 ? numerator << BigInt(shift) : numerator;
        const scaledDenominator = shift >= 0 ? denominator : denominator << BigInt(-shift);
        let significand = roundQuotientEven(scaledNumerator, scaledDenominator);
        if (significand >= (1n << 53n)) {
            significand >>= 1n;
            exponent++;
        }
        value = exponent > 1023 ? Number.POSITIVE_INFINITY : Number(significand) * Math.pow(2, exponent - 52);
    }
    else {
        const significand = roundQuotientEven(numerator << 1074n, denominator);
        value = Number(significand) * Number.MIN_VALUE;
    }
    return negative ? -value : value;
}
function parseBase30(token, offset) {
    const source = token.trim();
    if (source === "*.")
        return Number.NaN;
    const match = /^(-)?((?:[0-9A-T]+(?:\.[0-9A-T]*)?)|(?:\.[0-9A-T]+))([+-][0-9A-T]+)?\/$/.exec(source);
    if (!match)
        throw porSyntax(`SPSS POR: invalid base-30 number ${JSON.stringify(source)}.`, "INVALID_BASE30_NUMBER", "numeric-token", offset);
    const negative = Boolean(match[1]);
    const mantissa = match[2];
    const expText = match[3] ?? "";
    const dot = mantissa.indexOf(".");
    const fractionalDigits = dot < 0 ? 0 : mantissa.length - dot - 1;
    const digitsText = mantissa.replace(".", "");
    let integer = 0n;
    for (const c of digitsText)
        integer = integer * 30n + BigInt(digit30(c, offset));
    let exponent = -fractionalDigits;
    if (expText) {
        const expNegative = expText[0] === "-";
        let expValue = 0;
        for (const c of expText.slice(1))
            expValue = Math.min(100_000, expValue * 30 + digit30(c, offset));
        exponent += expNegative ? -expValue : expValue;
    }
    if (integer === 0n)
        return negative ? -0 : 0;
    const significantDigits = digitsText.replace(/^0+/, "");
    const magnitude = significantDigits.length + exponent;
    if (magnitude >= 210)
        return negative ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY;
    if (magnitude <= -225)
        return negative ? -0 : 0;
    if (exponent > 2000)
        return negative ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY;
    if (exponent < -2000)
        return negative ? -0 : 0;
    const power = 30n ** BigInt(Math.abs(exponent));
    return exponent < 0
        ? rationalToDouble(integer, power, negative)
        : rationalToDouble(integer * power, 1n, negative);
}
class PorCursor {
    bytes;
    map = new Uint16Array(256);
    offset = 0;
    linePosition = 0;
    paddingSpaces = 0;
    lastSourceOffset;
    space = 0x20;
    maxStringLength;
    constructor(bytes, maxStringLength) { this.bytes = bytes; this.maxStringLength = maxStringLength; }
    get position() { return this.offset; }
    get lastReadOffset() { return this.lastSourceOffset; }
    readBytes(length) {
        if (!Number.isSafeInteger(length) || length < 0 || length > this.bytes.length)
            throw new BinaryFormatRangeError("SPSS POR: invalid byte length.", { format: "SPSS POR", code: "INVALID_READ_LENGTH", offset: this.offset, section: "portable-token-stream" });
        const output = new Uint8Array(length);
        let written = 0;
        let firstSourceOffset;
        while (written < length) {
            if (this.paddingSpaces > 0) {
                output[written++] = this.space;
                this.paddingSpaces--;
                continue;
            }
            if (this.offset >= this.bytes.length)
                break;
            const byte = this.bytes[this.offset++];
            if (byte === 0x0d)
                continue;
            if (byte === 0x0a) {
                if (this.linePosition < 80)
                    this.paddingSpaces = 80 - this.linePosition;
                this.linePosition = 0;
                continue;
            }
            if (firstSourceOffset === undefined)
                firstSourceOffset = this.offset - 1;
            output[written++] = byte;
            this.linePosition++;
        }
        if (written !== length)
            throw new BinaryFormatRangeError("SPSS POR: unexpected end of file.", { format: "SPSS POR", code: "TRUNCATED_INPUT", offset: this.offset, section: "portable-token-stream" });
        this.lastSourceOffset = firstSourceOffset;
        return output;
    }
    readTag() {
        const byte = this.readBytes(1)[0];
        return String.fromCodePoint(this.map[byte] || 0xfffd);
    }
    readDoubleWithPeek(peek, tokenOffset = this.lastSourceOffset) {
        const second = this.readBytes(1)[0];
        const a = this.map[peek] || 0xfffd, b = this.map[second] || 0xfffd;
        if (a === 0x2a && b === 0x2e)
            return Number.NaN;
        const chars = [String.fromCodePoint(a), String.fromCodePoint(b)];
        if (b === 0x2f)
            return parseBase30(chars.join(""), tokenOffset);
        while (chars.length < 128) {
            const next = this.readBytes(1)[0];
            const cp = this.map[next] || 0xfffd;
            chars.push(String.fromCodePoint(cp));
            if (cp === 0x2f)
                return parseBase30(chars.join(""), tokenOffset);
        }
        throw porSyntax("SPSS POR: base-30 numeric token is too long.", "BASE30_TOKEN_TOO_LONG", "numeric-token", tokenOffset);
    }
    readDouble() { const first = this.readBytes(1)[0]; const tokenOffset = this.lastSourceOffset; return this.readDoubleWithPeek(first, tokenOffset); }
    maybeReadDouble() {
        const peek = this.readBytes(1)[0];
        const tokenOffset = this.lastSourceOffset;
        if ((this.map[peek] || 0xfffd) === 0x5a)
            return { value: Number.NaN, finished: true };
        return { value: this.readDoubleWithPeek(peek, tokenOffset), finished: false };
    }
    readInteger(min, max) {
        const fieldOffset = this.offset;
        const value = this.readDouble();
        if (!Number.isFinite(value) || !Number.isInteger(value) || value < min || value > max)
            throw porSyntax("SPSS POR: integer field is outside its permitted range.", "INTEGER_FIELD_OUT_OF_RANGE", "dictionary-field", fieldOffset);
        return value;
    }
    maybeReadString() {
        const lengthOffset = this.offset;
        const length = this.maybeReadDouble();
        if (length.finished)
            return { value: "", finished: true };
        if (!Number.isFinite(length.value) || !Number.isInteger(length.value) || length.value < 0 || length.value > this.maxStringLength)
            throw new BinaryFormatRangeError("SPSS POR: invalid or excessive string length.", { format: "SPSS POR", code: "STRING_LENGTH_LIMIT", offset: lengthOffset, section: "string-length" });
        const raw = this.readBytes(length.value);
        return { value: decodePortable(raw, this.map), finished: false };
    }
    readString() {
        const result = this.maybeReadString();
        if (result.finished)
            throw porSyntax("SPSS POR: unexpected end-of-data marker in dictionary.", "UNEXPECTED_END_MARKER", "dictionary", this.lastSourceOffset);
        return result.value;
    }
    readConvertedString() { return trim(this.readString()); }
    readValueString() { return trimEnd(this.readString()); }
}
function isMissing(variable, value) {
    if (variable.missingKind === "range" && variable.missingValues.length >= 2) {
        const [low, high] = variable.missingValues;
        if (typeof value === "number" && typeof low === "number" && typeof high === "number" && value >= low && value <= high)
            return true;
        if (typeof value === "string" && typeof low === "string" && typeof high === "string" && value >= low && value <= high)
            return true;
        return variable.missingValues.slice(2).includes(value);
    }
    return variable.missingValues.some(v => v === value);
}
function formatTriple(cursor) {
    let type = cursor.readInteger(0, 123);
    if (type > 82)
        type -= 82;
    return { type, width: cursor.readInteger(0, 20_000), decimals: cursor.readInteger(0, 100) };
}
/** Read an SPSS Portable (.por) file. This is an independent parser, not a SAV wrapper. */
export function readSpssPor(inputValue, options = {}) {
    const bytes = bytesOf(inputValue);
    const keepUserMissing = options.keepUserMissing === true;
    const maxRows = options.maxRows ?? 10_000_000;
    const maxColumns = options.maxColumns ?? 100_000;
    const maxStringLength = options.maxStringLength ?? 20_000;
    const maxDataBytes = options.maxDataBytes ?? 512 * 1024 * 1024;
    const maxCells = options.maxCells ?? Number.MAX_SAFE_INTEGER;
    for (const [key, value] of Object.entries({ maxRows, maxColumns, maxStringLength, maxDataBytes, maxCells }))
        if (!Number.isSafeInteger(value) || value < 0)
            throw new TypeError(`SPSS POR: ${key} must be a nonnegative safe integer.`);
    if (maxColumns < 1 || maxStringLength < 1)
        throw new TypeError("SPSS POR: maxColumns and maxStringLength must be positive.");
    if (bytes.length > maxDataBytes)
        throw new BinaryFormatRangeError("SPSS POR: file exceeds configured data byte limit.", { format: "SPSS POR", code: "INPUT_BYTE_LIMIT", offset: 0, section: "input" });
    const cursor = new PorCursor(bytes, maxStringLength);
    const vanity = cursor.readBytes(200);
    const fileLabel = trim(Array.from(vanity.subarray(60, 80), byte => String.fromCharCode(byte)).join(""));
    const reverse = cursor.readBytes(256);
    for (let i = 0; i < 256; i++) {
        const cp = PORTABLE_CODEPOINTS[i];
        if (cp && cursor.map[reverse[i]] === 0)
            cursor.map[reverse[i]] = cp;
    }
    cursor.map[reverse[64]] = PORTABLE_CODEPOINTS[64];
    cursor.space = reverse[126];
    const check = decodePortable(cursor.readBytes(8), cursor.map);
    if (check !== "SPSSPORT")
        throw new BinaryFormatSyntaxError("SPSS POR: portable signature check failed.", { format: "SPSS POR", code: "INVALID_SIGNATURE", offset: 456, section: "portable-signature" });
    const versionByte = cursor.readBytes(1)[0];
    const version = (cursor.map[versionByte] || 0) - 0x41;
    const dateOffset = cursor.position;
    const creationDate = cursor.readConvertedString();
    const timeOffset = cursor.position;
    const creationTime = cursor.readConvertedString();
    if (!/^\d{8}$/.test(creationDate))
        throw porSyntax("SPSS POR: invalid creation date.", "INVALID_CREATION_DATE", "file-header", dateOffset);
    if (creationTime && !/^\d{6}$/.test(creationTime))
        throw porSyntax("SPSS POR: invalid creation time.", "INVALID_CREATION_TIME", "file-header", timeOffset);
    let varCount = 0, varOffset = -1, base30Precision = 20, caseWeight = "";
    let labelsOffset = 0;
    const labelPositions = new Map(); // experiments/debug144-log.md I8
    const variables = [];
    const notes = [];
    const columns = {};
    let rows = 0, reachedData = false;
    const nameMap = new Map();
    while (!reachedData) {
        const tag = cursor.readTag();
        const tagOffset = cursor.lastReadOffset;
        switch (tag) {
            case "1":
            case "2":
            case "3":
                cursor.readString();
                break;
            case "4":
                if (varCount !== 0)
                    throw porSyntax("SPSS POR: duplicate variable-count record.", "DUPLICATE_VARIABLE_COUNT", "dictionary", tagOffset);
                varCount = cursor.readInteger(0, maxColumns);
                if (varCount < 1)
                    throw porSyntax("SPSS POR: empty variable dictionary.", "EMPTY_VARIABLE_DICTIONARY", "dictionary", tagOffset);
                break;
            case "5":
                base30Precision = cursor.readInteger(0, 100);
                break;
            case "6":
                caseWeight = cursor.readConvertedString();
                break;
            case "7": {
                if (!varCount)
                    throw porSyntax("SPSS POR: variable record precedes variable count.", "VARIABLE_BEFORE_COUNT", "dictionary", tagOffset);
                varOffset++;
                if (varOffset >= varCount)
                    throw porSyntax("SPSS POR: too many variable records.", "TOO_MANY_VARIABLE_RECORDS", "dictionary", tagOffset);
                const width = cursor.readInteger(0, 1_000_000);
                const name = cursor.readConvertedString();
                if (!name)
                    throw porSyntax("SPSS POR: variable name is empty.", "EMPTY_VARIABLE_NAME", "variable-record", tagOffset);
                const variable = {
                    name, label: "", type: width === 0 ? "numeric" : "string", width,
                    printFormat: formatTriple(cursor), writeFormat: formatTriple(cursor),
                    missingKind: null, missingValues: [], valueLabels: {}, valueLabelList: []
                };
                if (nameMap.has(name.toUpperCase()))
                    throw porSyntax("SPSS POR: duplicate variable name.", "DUPLICATE_VARIABLE_NAME", "variable-record", tagOffset);
                variables.push(variable);
                nameMap.set(name.toUpperCase(), variable);
                break;
            }
            case "8": {
                const v = variables[varOffset];
                if (!v || v.missingValues.length >= 3)
                    throw porSyntax("SPSS POR: invalid discrete missing-value record.", "INVALID_DISCRETE_MISSING_VALUE", "missing-value-record", tagOffset);
                v.missingValues.push(v.type === "numeric" ? cursor.readDouble() : cursor.readValueString());
                // (a range and one value may both be declared: the value follows the range's limits)
                v.missingKind = v.missingKind === "range" ? "range" : "discrete";
                break;
            }
            case "B": {
                const v = variables[varOffset];
                if (!v)
                    throw porSyntax("SPSS POR: missing-value range precedes variable.", "MISSING_RANGE_BEFORE_VARIABLE", "missing-value-record", tagOffset);
                const values = v.missingKind === "discrete" ? v.missingValues : [];
                v.missingKind = "range";
                v.missingValues = [v.type === "numeric" ? cursor.readDouble() : cursor.readValueString(), v.type === "numeric" ? cursor.readDouble() : cursor.readValueString(), ...values];
                break;
            }
            case "9": {
                const v = variables[varOffset];
                if (!v)
                    throw porSyntax("SPSS POR: low-range missing value precedes variable.", "LOW_RANGE_BEFORE_VARIABLE", "missing-value-record", tagOffset);
                const values = v.missingKind === "discrete" ? v.missingValues : [];
                v.missingKind = "range";
                v.missingValues = [v.type === "numeric" ? Number.NEGATIVE_INFINITY : "", v.type === "numeric" ? cursor.readDouble() : cursor.readValueString(), ...values];
                break;
            }
            case "A": {
                const v = variables[varOffset];
                if (!v)
                    throw porSyntax("SPSS POR: high-range missing value precedes variable.", "HIGH_RANGE_BEFORE_VARIABLE", "missing-value-record", tagOffset);
                const values = v.missingKind === "discrete" ? v.missingValues : [];
                v.missingKind = "range";
                v.missingValues = [v.type === "numeric" ? cursor.readDouble() : cursor.readValueString(), v.type === "numeric" ? Number.POSITIVE_INFINITY : "", ...values];
                break;
            }
            case "C": {
                const v = variables[varOffset];
                if (!v)
                    throw porSyntax("SPSS POR: variable label precedes variable.", "LABEL_BEFORE_VARIABLE", "variable-label-record", tagOffset);
                v.label = cursor.readConvertedString();
                break;
            }
            case "D": {
                const variableNames = cursor.readInteger(0, maxColumns);
                const associated = [];
                for (let i = 0; i < variableNames; i++) {
                    const name = cursor.readConvertedString();
                    const v = nameMap.get(name.toUpperCase());
                    if (v)
                        associated.push(v);
                }
                const labelCount = cursor.readInteger(0, 1_000_000);
                const type = associated[0]?.type ?? "numeric";
                if (associated.some(v => v.type !== type))
                    throw porSyntax("SPSS POR: value-label set mixes variable types.", "MIXED_VALUE_LABEL_TYPES", "value-label-record", tagOffset);
                const labelName = `labels${labelsOffset++}`;
                void labelName;
                const pairs = [];
                for (let i = 0; i < labelCount; i++) {
                    const key = type === "numeric" ? cursor.readDouble() : cursor.readValueString();
                    const label = cursor.readConvertedString();
                    pairs.push([key, label]);
                }
                // a linear merge, same result as findIndex with === (NaN never found) (experiments/debug144-log.md I8)
                for (const v of associated) {
                    let where = labelPositions.get(v);
                    if (!where) {
                        where = new Map();
                        for (let i = 0; i < v.valueLabelList.length; i++) {
                            const old = v.valueLabelList[i].value;
                            if (!where.has(old) && !Number.isNaN(old))
                                where.set(old, i);
                        }
                        labelPositions.set(v, where);
                    }
                    for (const [key, label] of pairs) {
                        v.valueLabels[String(key)] = label;
                        const at = where.get(key);
                        if (at !== undefined)
                            v.valueLabelList[at] = { value: key, label };
                        else {
                            if (!Number.isNaN(key))
                                where.set(key, v.valueLabelList.length);
                            v.valueLabelList.push({ value: key, label });
                        }
                    }
                }
                break;
            }
            case "E": {
                const count = cursor.readInteger(0, 1_000_000);
                for (let i = 0; i < count; i++)
                    notes.push(cursor.readConvertedString());
                break;
            }
            case "F":
                reachedData = true;
                break;
            default: throw porSyntax(`SPSS POR: unsupported or invalid record tag ${JSON.stringify(tag)}.`, "INVALID_RECORD_TAG", "dictionary", tagOffset);
        }
    }
    if (variables.length !== varCount)
        throw porSyntax("SPSS POR: variable count does not match dictionary.", "VARIABLE_COUNT_MISMATCH", "dictionary", cursor.position);
    const names = variables.map(v => v.name);
    for (const name of names)
        columns[name] = [];
    const append = (values) => {
        if (rows >= maxRows)
            throw new BinaryFormatRangeError("SPSS POR: row count exceeds configured limit.", { format: "SPSS POR", code: "ROW_LIMIT", section: "case-data" });
        if (!Number.isSafeInteger((rows + 1) * names.length) || (rows + 1) * names.length > maxCells)
            throw new BinaryFormatRangeError("SPSS POR: cell count exceeds configured limit.", { format: "SPSS POR", code: "CELL_LIMIT", section: "case-data" });
        for (let i = 0; i < names.length; i++)
            columns[names[i]].push(values[i] ?? null);
        rows++;
    };
    while (true) {
        const values = [];
        let finished = false;
        for (let i = 0; i < variables.length; i++) {
            const v = variables[i];
            if (v.type === "string") {
                const item = cursor.maybeReadString();
                if (item.finished) {
                    if (i !== 0)
                        throw porSyntax("SPSS POR: end marker encountered inside a case.", "END_MARKER_INSIDE_CASE", "case-data", cursor.lastReadOffset);
                    finished = true;
                    break;
                }
                const value = item.value.replace(/[\0 ]+$/g, "");
                values.push(!keepUserMissing && isMissing(v, value) ? null : value);
            }
            else {
                const item = cursor.maybeReadDouble();
                if (item.finished) {
                    if (i !== 0)
                        throw porSyntax("SPSS POR: end marker encountered inside a case.", "END_MARKER_INSIDE_CASE", "case-data", cursor.lastReadOffset);
                    finished = true;
                    break;
                }
                values.push(Number.isNaN(item.value) || (!keepUserMissing && isMissing(v, item.value)) ? null : item.value);
            }
        }
        if (finished)
            break;
        if (rows >= maxRows)
            throw new BinaryFormatRangeError("SPSS POR: row count exceeds configured limit.", { format: "SPSS POR", code: "ROW_LIMIT", section: "case-data" });
        append(values);
    }
    return {
        names, columns, nrow: rows, ncol: names.length,
        metadata: { format: "SPSS POR", formatVersion: version, fileLabel, creationDate, creationTime, caseWeight: caseWeight || null,
            base30Precision, notes, variables: variables.map(v => ({
                name: v.name, label: v.label, type: v.type, width: v.width, printFormat: v.printFormat, writeFormat: v.writeFormat,
                userMissing: v.missingKind ? { kind: v.missingKind, values: v.missingValues } : null, valueLabels: v.valueLabels, valueLabelList: v.valueLabelList
            })) }
    };
}
