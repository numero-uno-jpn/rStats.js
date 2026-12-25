/**
 * SPSS SAV/ZSAV reader. The selected dictionary, row-layout, and compression
 * semantics are adaptations of MIT-licensed ReadStat components; see
 * THIRD_PARTY_NOTICES.md for the pinned upstream files and required notice.
 */
import { encodingLabel } from "./encoding.js";
import { SpssSavCompressedStream, decompressSpssZsavData } from "./spss-compression.js";
import { BinaryFormatRangeError, BinaryFormatSyntaxError } from "./errors.js";
function savSyntax(message, code, offset, section, record) {
    return new BinaryFormatSyntaxError(message, { format: "SPSS SAV", code, offset, section, record });
}
function savRange(message, code, offset, section, record) {
    return new BinaryFormatRangeError(message, { format: "SPSS SAV", code, offset, section, record });
}
const DEFAULT_MISSING_BITS = 0xffefffffffffffffn;
const DEFAULT_LOWEST_BITS = 0xffeffffffffffffen;
const DEFAULT_HIGHEST_BITS = 0x7fefffffffffffffn;
const HEADER_SIZE = 176;
function bytesOf(input) {
    return input instanceof ArrayBuffer
        ? new Uint8Array(input)
        : new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
}
function ascii(bytes) {
    let value = "";
    for (let i = 0; i < bytes.length; i++)
        value += String.fromCharCode(bytes[i]);
    return value;
}
/** A string value of the data: trailing blanks and NULs dropped, leading blanks kept (as haven reads them) */
function trimEndField(value) {
    return value.replace(/[ \t\0]+$/g, "");
}
function trimField(value) {
    return value.replace(/\0+$/g, "").replace(/[ \t]+$/g, "").replace(/^[ \t]+/g, "");
}
function safeProduct(a, b, label) {
    const result = a * b;
    if (!Number.isSafeInteger(result) || result < 0)
        throw savRange(`SPSS SAV: invalid ${label} length.`, "INVALID_LENGTH", undefined, "file-layout");
    return result;
}
function encodingForCode(code) {
    const encodings = {
        1: "ibm037", 2: "windows-1252", 3: "windows-1252", 4: "shift_jis",
        437: "ibm437", 850: "ibm850", 852: "ibm852", 866: "ibm866",
        932: "shift_jis", 936: "gbk", 949: "euc-kr", 950: "big5",
        1200: "utf-16le", 1201: "utf-16be", 1250: "windows-1250",
        1251: "windows-1251", 1252: "windows-1252", 1253: "windows-1253",
        1254: "windows-1254", 1255: "windows-1255", 1256: "windows-1256",
        1257: "windows-1257", 1258: "windows-1258", 1361: "johab",
        20127: "us-ascii", 20866: "koi8-r", 20932: "euc-jp",
        21866: "koi8-u", 28591: "iso-8859-1", 28592: "iso-8859-2",
        28593: "iso-8859-3", 28594: "iso-8859-4", 28595: "iso-8859-5",
        28596: "iso-8859-6", 28597: "iso-8859-7", 28598: "iso-8859-8",
        28599: "iso-8859-9", 28603: "iso-8859-13", 28605: "iso-8859-15",
        50220: "iso-2022-jp", 50221: "iso-2022-jp", 50222: "iso-2022-jp",
        51932: "euc-jp", 51936: "gbk", 51949: "euc-kr", 54936: "gb18030",
        65001: "utf-8"
    };
    return encodings[code];
}
function readDouble(bytes, littleEndian, context) {
    if (bytes.length < 8)
        throw savRange("SPSS SAV: truncated numeric value.", "TRUNCATED_NUMERIC_FIELD", context?.offset, context?.section ?? "numeric-field", context?.record);
    return new DataView(bytes.buffer, bytes.byteOffset, 8).getFloat64(0, littleEndian);
}
function readBits(bytes, littleEndian, context) {
    if (bytes.length < 8)
        throw savRange("SPSS SAV: truncated 64-bit value.", "TRUNCATED_64BIT_FIELD", context?.offset, context?.section ?? "numeric-field", context?.record);
    return new DataView(bytes.buffer, bytes.byteOffset, 8).getBigUint64(0, littleEndian);
}
function decodeIbmHfp(bytes, littleEndian, context) {
    if (bytes.length < 8)
        throw savRange("SPSS SAV: truncated IBM hexadecimal float.", "TRUNCATED_IBM_HFP_FIELD", context?.offset, context?.section ?? "numeric-field", context?.record);
    const ordered = littleEndian ? bytes.subarray(0, 8).slice().reverse() : bytes.subarray(0, 8);
    const sign = (ordered[0] & 0x80) === 0 ? 1 : -1;
    const exponent = (ordered[0] & 0x7f) - 64;
    let fraction = 0;
    for (let i = 1; i < 8; i++)
        fraction = fraction * 256 + ordered[i];
    return sign * (fraction / 72057594037927936) * Math.pow(16, exponent);
}
function decodeVaxD(bytes, context) {
    if (bytes.length < 8)
        throw savRange("SPSS SAV: truncated VAX D-floating value.", "TRUNCATED_VAX_D_FIELD", context?.offset, context?.section ?? "numeric-field", context?.record);
    const view = new DataView(bytes.buffer, bytes.byteOffset, 8);
    // VAX stores each 16-bit word little-endian. The first word carries
    // sign/exponent and the seven most-significant stored fraction bits.
    const word0 = view.getUint16(0, true);
    const word1 = view.getUint16(2, true);
    const word2 = view.getUint16(4, true);
    const word3 = view.getUint16(6, true);
    const negative = (word0 & 0x8000) !== 0;
    const exponent = (word0 >>> 7) & 0xff;
    if (exponent === 0) {
        if (negative) {
            throw new BinaryFormatSyntaxError("SPSS SAV: VAX D-floating reserved operand encountered.", { format: "SPSS SAV", code: "VAX_D_RESERVED_OPERAND", ...context });
        }
        return 0;
    }
    const fraction = (BigInt(word0 & 0x7f) << 48n)
        | (BigInt(word1) << 32n)
        | (BigInt(word2) << 16n)
        | BigInt(word3);
    // The implicit leading bit gives a 56-bit significand in [2^55, 2^56).
    // BigInt-to-Number performs the one required binary64 rounding; scaling
    // by a power of two is exact throughout the VAX D exponent range.
    const significand = (1n << 55n) + fraction;
    const value = Number(significand) * Math.pow(2, exponent - 184);
    return negative ? -value : value;
}
function detectFloatingRepFromBias(bytes, littleEndian) {
    // SPSS uses the conventional compression bias 100.0 as a format marker
    // when the optional machine-integer-info record is absent.
    if (readDouble(bytes, littleEndian, { offset: 84, section: "file-header" }) === 100)
        return 1;
    if (decodeIbmHfp(bytes, littleEndian, { offset: 84, section: "file-header" }) === 100)
        return 2;
    if (littleEndian) {
        try {
            if (decodeVaxD(bytes) === 100)
                return 3;
        }
        catch {
            // A non-VAX byte pattern can be a reserved operand; it is not evidence
            // that the file uses VAX D-floating.
        }
    }
    return 1;
}
function decodeSpecialNumber(bytes, littleEndian, floatingRep, missingBits, lowestBits, highestBits, compressed, preferLowest = false, errorContext) {
    if (bytes.length !== 8) {
        throw new BinaryFormatSyntaxError("SPSS SAV: numeric field must contain exactly 8 bytes.", {
            format: "SPSS SAV",
            code: "INVALID_NUMERIC_FIELD_WIDTH",
            offset: errorContext?.offset,
            section: errorContext?.section ?? "numeric-field",
            record: errorContext?.record,
            variable: errorContext?.variable
        });
    }
    const bits = readBits(bytes, littleEndian, errorContext);
    // In SPSS 21 and later, LOWEST may share the SYSMIS bit pattern. Within
    // a numeric missing range, the first endpoint is LOWEST and must win.
    if (preferLowest && bits === lowestBits)
        return Number.NEGATIVE_INFINITY;
    if (bits === missingBits)
        return null;
    if (bits === lowestBits)
        return Number.NEGATIVE_INFINITY;
    if (bits === highestBits)
        return Number.POSITIVE_INFINITY;
    if (floatingRep === 2 && !compressed)
        return decodeIbmHfp(bytes, littleEndian, errorContext);
    if (floatingRep === 3 && !compressed)
        return decodeVaxD(bytes, errorContext);
    return readDouble(bytes, littleEndian, errorContext);
}
function formatInfo(value) {
    return {
        type: (value >>> 16) & 0xff,
        width: (value >>> 8) & 0xff,
        decimals: value & 0xff
    };
}
function parseVariableSets(info, decoder) {
    const records = info.filter((record) => record.subtype === 5);
    if (records.length > 1) {
        const duplicate = records[1];
        throw savSyntax("SPSS SAV: duplicate variable sets record.", "DUPLICATE_VARIABLE_SETS", duplicate.offset, "info-record:5", duplicate.record);
    }
    if (records.length === 0)
        return [];
    const record = records[0];
    if (record.size !== 1)
        throw savSyntax("SPSS SAV: malformed variable sets record (expected byte elements).", "INVALID_VARIABLE_SETS_ELEMENT_SIZE", record.offset, "info-record:5", record.record);
    const sets = [];
    const names = new Set();
    const text = decoder.decode(record.data);
    for (const line of text.split(/\r?\n/)) {
        if (!line)
            continue;
        const equals = line.indexOf("=");
        if (equals <= 0)
            throw savSyntax("SPSS SAV: malformed variable set line.", "MALFORMED_VARIABLE_SET_LINE", record.offset, "info-record:5", record.record);
        const name = line.slice(0, equals).trim();
        if (!name || names.has(name)) {
            throw savSyntax("SPSS SAV: invalid or duplicate variable set name.", "INVALID_VARIABLE_SET_NAME", record.offset, "info-record:5", record.record);
        }
        names.add(name);
        const members = line.slice(equals + 1).trim();
        sets.push({ name, variables: members ? members.split(/\s+/) : [] });
    }
    return sets;
}
function parseMultipleResponseSets(info, decoder) {
    const records = info.filter((record) => record.subtype === 7 || record.subtype === 19);
    const seen = new Set();
    const result = [];
    const decode = (bytes) => decoder.decode(bytes);
    for (const record of records) {
        if (seen.has(record.subtype))
            throw savSyntax("SPSS SAV: duplicate multiple-response set record.", "DUPLICATE_MULTIPLE_RESPONSE_SET", record.offset, `info-record:${record.subtype}`, record.record);
        seen.add(record.subtype);
        if (record.size !== 1)
            throw savSyntax("SPSS SAV: malformed multiple-response set record (expected byte elements).", "INVALID_MULTIPLE_RESPONSE_ELEMENT_SIZE", record.offset, `info-record:${record.subtype}`, record.record);
        const bytes = record.data;
        let lineStart = 0;
        while (lineStart < bytes.length) {
            let lineEnd = lineStart;
            while (lineEnd < bytes.length && bytes[lineEnd] !== 0x0a)
                lineEnd++;
            let end = lineEnd;
            if (end > lineStart && bytes[end - 1] === 0x0d)
                end--;
            if (end > lineStart) {
                let cursor = lineStart;
                const readToken = (description) => {
                    const start = cursor;
                    while (cursor < end && bytes[cursor] !== 0x20)
                        cursor++;
                    if (cursor === start || cursor >= end)
                        throw savSyntax(`SPSS SAV: malformed multiple-response set ${description}.`, "MALFORMED_MULTIPLE_RESPONSE_TOKEN", record.offset + start, `info-record:${record.subtype}`, record.record);
                    const value = decode(bytes.subarray(start, cursor));
                    cursor++;
                    return value;
                };
                const readCounted = (description) => {
                    const token = readToken(`${description} length`);
                    if (!/^(0|[1-9][0-9]*)$/.test(token))
                        throw savSyntax(`SPSS SAV: invalid multiple-response set ${description} length.`, "INVALID_MULTIPLE_RESPONSE_LENGTH", record.offset + cursor, `info-record:${record.subtype}`, record.record);
                    const length = Number(token);
                    if (!Number.isSafeInteger(length) || length > end - cursor) {
                        throw savRange(`SPSS SAV: truncated multiple-response set ${description}.`, "TRUNCATED_MULTIPLE_RESPONSE_VALUE", record.offset + cursor, `info-record:${record.subtype}`, record.record);
                    }
                    const value = decode(bytes.subarray(cursor, cursor + length));
                    cursor += length;
                    return value;
                };
                let equals = cursor;
                while (equals < end && bytes[equals] !== 0x3d)
                    equals++;
                if (equals === lineStart || equals >= end)
                    throw savSyntax("SPSS SAV: malformed multiple-response set name.", "MALFORMED_MULTIPLE_RESPONSE_NAME", record.offset + lineStart, `info-record:${record.subtype}`, record.record);
                const name = decode(bytes.subarray(lineStart, equals));
                if (!/^\$[^=\s]+$/.test(name))
                    throw savSyntax("SPSS SAV: invalid multiple-response set name.", "INVALID_MULTIPLE_RESPONSE_NAME", record.offset + lineStart, `info-record:${record.subtype}`, record.record);
                cursor = equals + 1;
                if (cursor >= end)
                    throw savSyntax("SPSS SAV: missing multiple-response set type.", "MISSING_MULTIPLE_RESPONSE_TYPE", record.offset + cursor, `info-record:${record.subtype}`, record.record);
                const type = String.fromCharCode(bytes[cursor++]);
                let kind;
                let categoryLabels;
                let labelSource = null;
                let countedValue = null;
                let label;
                if (record.subtype === 7 && type === "C") {
                    kind = "multiple-category";
                    categoryLabels = null;
                    if (cursor >= end || bytes[cursor++] !== 0x20)
                        throw savSyntax("SPSS SAV: malformed multiple-category set separator.", "INVALID_MULTIPLE_CATEGORY_SEPARATOR", record.offset + cursor, `info-record:${record.subtype}`, record.record);
                    label = readCounted("set label");
                }
                else if (record.subtype === 7 && type === "D") {
                    kind = "multiple-dichotomy";
                    categoryLabels = "variable-labels";
                    countedValue = readCounted("counted value");
                    if (cursor >= end || bytes[cursor++] !== 0x20)
                        throw savSyntax("SPSS SAV: malformed multiple-dichotomy label separator.", "INVALID_MULTIPLE_DICHOTOMY_SEPARATOR", record.offset + cursor, `info-record:${record.subtype}`, record.record);
                    label = readCounted("set label");
                }
                else if (record.subtype === 19 && type === "E") {
                    kind = "multiple-dichotomy";
                    categoryLabels = "counted-values";
                    if (cursor >= end || bytes[cursor++] !== 0x20)
                        throw savSyntax("SPSS SAV: malformed counted-values set separator.", "INVALID_COUNTED_VALUES_SEPARATOR", record.offset + cursor, `info-record:${record.subtype}`, record.record);
                    const source = readToken("label source");
                    if (source !== "1" && source !== "11")
                        throw savSyntax("SPSS SAV: unsupported multiple-response label source.", "UNSUPPORTED_MULTIPLE_RESPONSE_LABEL_SOURCE", record.offset + cursor, `info-record:${record.subtype}`, record.record);
                    labelSource = source === "11" ? "variable-label" : "value-label";
                    countedValue = readCounted("counted value");
                    if (cursor >= end || bytes[cursor++] !== 0x20)
                        throw savSyntax("SPSS SAV: malformed counted-values label separator.", "INVALID_COUNTED_VALUES_LABEL_SEPARATOR", record.offset + cursor, `info-record:${record.subtype}`, record.record);
                    label = readCounted("set label");
                }
                else {
                    throw savSyntax("SPSS SAV: unsupported multiple-response set type for its record subtype.", "UNSUPPORTED_MULTIPLE_RESPONSE_TYPE", record.offset + cursor - 1, `info-record:${record.subtype}`, record.record);
                }
                if (cursor >= end || bytes[cursor++] !== 0x20)
                    throw savSyntax("SPSS SAV: missing multiple-response set variable separator.", "MISSING_MULTIPLE_RESPONSE_VARIABLE_SEPARATOR", record.offset + cursor, `info-record:${record.subtype}`, record.record);
                const members = decode(bytes.subarray(cursor, end)).trim();
                const variables = members ? members.split(/ +/) : [];
                if (variables.some((variable) => !/^[\p{L}@][\p{L}\p{N}\p{M}#$_.]*$/u.test(variable))) {
                    throw savSyntax("SPSS SAV: invalid multiple-response set variable name.", "INVALID_MULTIPLE_RESPONSE_VARIABLE", record.offset + cursor, `info-record:${record.subtype}`, record.record);
                }
                result.push({ name, kind, categoryLabels, labelSource, countedValue, label: label || null, variables });
            }
            lineStart = lineEnd + 1;
        }
    }
    return result;
}
function parseExtraProductInfo(info, decoder) {
    const records = info.filter((record) => record.subtype === 10);
    if (records.length > 1) {
        const duplicate = records[1];
        throw savSyntax("SPSS SAV: duplicate extra product info record.", "DUPLICATE_EXTRA_PRODUCT_INFO", duplicate.offset, "info-record:10", duplicate.record);
    }
    if (records.length === 0)
        return null;
    const record = records[0];
    if (record.size !== 1)
        throw savSyntax("SPSS SAV: malformed extra product info record (expected byte elements).", "INVALID_EXTRA_PRODUCT_INFO_ELEMENT_SIZE", record.offset, "info-record:10", record.record);
    return decoder.decode(record.data);
}
function parseExtendedCaseCount(info, littleEndian) {
    const records = info.filter((record) => record.subtype === 16);
    if (records.length === 0)
        return null;
    if (records.length > 1) {
        const duplicate = records[1];
        throw savSyntax("SPSS SAV: duplicate extended number of cases record.", "DUPLICATE_EXTENDED_CASE_COUNT", duplicate.offset, "info-record:16", duplicate.record);
    }
    const record = records[0];
    if (record.size !== 8 || record.count !== 2 || record.data.length !== 16) {
        throw savSyntax("SPSS SAV: malformed extended number of cases record (expected size 8, count 2).", "INVALID_EXTENDED_CASE_COUNT_LAYOUT", record.offset, "info-record:16", record.record);
    }
    const view = new DataView(record.data.buffer, record.data.byteOffset, record.data.byteLength);
    if (view.getBigInt64(0, littleEndian) !== 1n)
        throw savSyntax("SPSS SAV: invalid extended number of cases marker.", "INVALID_EXTENDED_CASE_COUNT_MARKER", record.offset, "info-record:16", record.record);
    const count = view.getBigInt64(8, littleEndian);
    if (count < -1n)
        throw savSyntax("SPSS SAV: invalid negative extended number of cases.", "INVALID_EXTENDED_CASE_COUNT", record.offset + 8, "info-record:16", record.record);
    return count;
}
function parseAttributeRecords(info, decoder) {
    const fileRecords = info.filter((record) => record.subtype === 17);
    if (fileRecords.length > 1) {
        const duplicate = fileRecords[1];
        throw savSyntax("SPSS SAV: duplicate data file attributes record.", "DUPLICATE_DATA_FILE_ATTRIBUTES", duplicate.offset, "info-record:17", duplicate.record);
    }
    const validate = (record, label) => {
        if (record.size !== 1) {
            throw savSyntax(`SPSS SAV: malformed ${label} record (expected byte elements).`, "INVALID_INFO_RECORD_ELEMENT_SIZE", record.offset, `info-record:${record.subtype}`, record.record);
        }
        // Preserve the documented text payload byte-for-byte after decoding.
        // Attribute grammar is intentionally not normalized or reserialized.
        return decoder.decode(record.data);
    };
    const dataFileAttributes = fileRecords.length === 0
        ? null
        : validate(fileRecords[0], "data file attributes");
    const variableAttributes = info
        .filter((record) => record.subtype === 18)
        .map((record) => validate(record, "variable attributes"));
    return { dataFileAttributes, variableAttributes };
}
/**
 * A name as the dictionary's records are matched by it, letters' case aside. Names read as windows-1252 may still be
 * bytes of another encoding: beyond ASCII they are compared as they are (83 41 and 83 61, two kana in Shift_JIS, would
 * become one)
 */
function nameKey(name, decoder) {
    return decoder.encoding === "windows-1252" && /[^\x00-\x7f]/.test(name) ? name : name.toUpperCase();
}
function parseLongNames(info, decoder) {
    const names = new Map();
    for (const record of info) {
        if (record.subtype !== 13)
            continue;
        const text = decoder.decode(record.data).replace(/\0+$/g, "");
        for (const pair of text.split("\t")) {
            const equals = pair.indexOf("=");
            if (equals <= 0)
                continue;
            const key = nameKey(trimField(pair.slice(0, equals)), decoder);
            const value = trimField(pair.slice(equals + 1));
            if (key && value)
                names.set(key, value);
        }
    }
    return names;
}
function parseVeryLongStringWidths(info) {
    const widths = new Map();
    for (const record of info) {
        if (record.subtype !== 14)
            continue;
        if (record.size !== 1)
            throw savSyntax("SPSS SAV: very-long-string width record must use byte elements.", "INVALID_VLS_WIDTH_ELEMENT_SIZE", record.offset, "info-record:14", record.record);
        const text = ascii(record.data);
        for (const pair of text.split(/[\t\0]+/)) {
            const equals = pair.indexOf("=");
            if (equals <= 0)
                continue;
            const name = trimField(pair.slice(0, equals)).toUpperCase();
            const rawWidth = trimField(pair.slice(equals + 1));
            if (!name || !/^\d+$/.test(rawWidth))
                continue;
            const width = Number(rawWidth);
            if (!Number.isSafeInteger(width) || width < 1 || width > 2_147_483_647) {
                throw savRange("SPSS SAV: invalid very-long-string width.", "INVALID_VLS_WIDTH", record.offset, "info-record:14", record.record);
            }
            widths.set(name, width);
        }
    }
    return widths;
}
function readPascalString(data, offset, littleEndian, decoder, sourceOffset, record, section) {
    if (offset + 4 > data.length)
        throw savRange("SPSS SAV: truncated long-string variable name length.", "TRUNCATED_EXTENSION_NAME_LENGTH", sourceOffset + offset, section, record);
    const length = new DataView(data.buffer, data.byteOffset, data.byteLength).getUint32(offset, littleEndian);
    offset += 4;
    if (length > data.length - offset)
        throw savRange("SPSS SAV: truncated long-string variable name.", "TRUNCATED_EXTENSION_NAME", sourceOffset + offset, section, record);
    return { value: decoder.decode(data.subarray(offset, offset + length)), next: offset + length };
}
function parseLongStringValueLabels(info, decoder, littleEndian) {
    // (a Map keeps the file's order; an object puts keys such as "10" first)
    const result = new Map();
    for (const record of info) {
        if (record.subtype !== 21)
            continue;
        if (record.size !== 1)
            throw savSyntax("SPSS SAV: long-string value-label record must use byte elements.", "INVALID_LONG_STRING_LABEL_ELEMENT_SIZE", record.offset, "info-record:21", record.record);
        const data = record.data;
        let offset = 0;
        while (offset < data.length) {
            const parsedName = readPascalString(data, offset, littleEndian, decoder, record.offset, record.record, "info-record:21");
            const name = nameKey(parsedName.value, decoder);
            offset = parsedName.next;
            if (offset + 8 > data.length)
                throw savRange("SPSS SAV: truncated long-string value-label header.", "TRUNCATED_LONG_STRING_LABEL_HEADER", record.offset + offset, "info-record:21", record.record);
            offset += 4; // Reserved word between the variable name and label count.
            const labelCount = new DataView(data.buffer, data.byteOffset, data.byteLength).getUint32(offset, littleEndian);
            offset += 4;
            if (labelCount > 1_000_000)
                throw savRange("SPSS SAV: long-string value-label count exceeds limit.", "LONG_STRING_LABEL_LIMIT", record.offset + offset - 4, "info-record:21", record.record);
            const labels = result.get(name) ?? new Map();
            for (let i = 0; i < labelCount; i++) {
                if (offset + 4 > data.length)
                    throw savRange("SPSS SAV: truncated long-string label value length.", "TRUNCATED_LONG_STRING_VALUE_LENGTH", record.offset + offset, "info-record:21", record.record);
                const valueLength = new DataView(data.buffer, data.byteOffset, data.byteLength).getUint32(offset, littleEndian);
                offset += 4;
                if (valueLength > data.length - offset)
                    throw savRange("SPSS SAV: truncated long-string label value.", "TRUNCATED_LONG_STRING_VALUE", record.offset + offset, "info-record:21", record.record);
                const value = trimEndField(decoder.decode(data.subarray(offset, offset + valueLength)));
                offset += valueLength;
                if (offset + 4 > data.length)
                    throw savRange("SPSS SAV: truncated long-string label text length.", "TRUNCATED_LONG_STRING_LABEL_LENGTH", record.offset + offset, "info-record:21", record.record);
                const labelLength = new DataView(data.buffer, data.byteOffset, data.byteLength).getUint32(offset, littleEndian);
                offset += 4;
                if (labelLength > data.length - offset)
                    throw savRange("SPSS SAV: truncated long-string label text.", "TRUNCATED_LONG_STRING_LABEL", record.offset + offset, "info-record:21", record.record);
                labels.set(value, trimField(decoder.decode(data.subarray(offset, offset + labelLength))));
                offset += labelLength;
            }
            result.set(name, labels);
        }
    }
    return result;
}
function parseLongStringMissingValues(info, decoder, littleEndian) {
    const result = new Map();
    for (const record of info) {
        if (record.subtype !== 22)
            continue;
        if (record.size !== 1)
            throw savSyntax("SPSS SAV: long-string missing-value record must use byte elements.", "INVALID_LONG_STRING_MISSING_ELEMENT_SIZE", record.offset, "info-record:22", record.record);
        const data = record.data;
        let offset = 0;
        while (offset < data.length) {
            const parsedName = readPascalString(data, offset, littleEndian, decoder, record.offset, record.record, "info-record:22");
            const name = nameKey(parsedName.value, decoder);
            offset = parsedName.next;
            if (offset >= data.length)
                throw savRange("SPSS SAV: truncated long-string missing-value count.", "TRUNCATED_LONG_STRING_MISSING_COUNT", record.offset + offset, "info-record:22", record.record);
            const missingCount = data[offset++];
            if (missingCount < 1 || missingCount > 3)
                throw savSyntax("SPSS SAV: invalid long-string missing-value count.", "INVALID_LONG_STRING_MISSING_COUNT", record.offset + offset - 1, "info-record:22", record.record);
            if (offset + 4 > data.length)
                throw savRange("SPSS SAV: truncated long-string missing-value length.", "TRUNCATED_LONG_STRING_MISSING_LENGTH", record.offset + offset, "info-record:22", record.record);
            const valueLength = new DataView(data.buffer, data.byteOffset, data.byteLength).getUint32(offset, littleEndian);
            offset += 4;
            const values = [];
            for (let i = 0; i < missingCount; i++) {
                if (valueLength === 8 && offset + 4 <= data.length) {
                    const repeated = new DataView(data.buffer, data.byteOffset, data.byteLength).getUint32(offset, littleEndian);
                    if (repeated === 8)
                        offset += 4;
                }
                if (valueLength > data.length - offset)
                    throw savRange("SPSS SAV: truncated long-string missing value.", "TRUNCATED_LONG_STRING_MISSING_VALUE", record.offset + offset, "info-record:22", record.record);
                values.push(trimEndField(decoder.decode(data.subarray(offset, offset + valueLength))));
                offset += valueLength;
            }
            result.set(name, values);
        }
    }
    return result;
}
function parseRawDictionary(input, littleEndian, maxColumns) {
    const view = new DataView(input.buffer, input.byteOffset, input.byteLength);
    let offset = HEADER_SIZE;
    const variables = [];
    const valueLabelSets = [];
    const info = [];
    let dictionaryIndex = 0;
    let dictionaryRecord = 0;
    let terminated = false;
    const ensure = (length, label) => {
        if (!Number.isSafeInteger(length) || length < 0 || offset + length > input.length) {
            throw savRange(`SPSS SAV: truncated ${label} at offset ${offset}.`, "TRUNCATED_DICTIONARY_FIELD", offset, "dictionary-record", dictionaryRecord + 1);
        }
    };
    const readI32 = (label) => {
        ensure(4, label);
        const value = view.getInt32(offset, littleEndian);
        offset += 4;
        return value;
    };
    const readU32 = (label) => {
        ensure(4, label);
        const value = view.getUint32(offset, littleEndian);
        offset += 4;
        return value;
    };
    const readBytes = (length, label) => {
        ensure(length, label);
        const value = input.subarray(offset, offset + length);
        offset += length;
        return value;
    };
    while (offset < input.length) {
        const recordOffset = offset;
        const recordNumber = ++dictionaryRecord;
        const recordType = readI32("dictionary record type");
        if (recordType === 2) {
            const fixed = readBytes(28, "variable record");
            const fixedView = new DataView(fixed.buffer, fixed.byteOffset, fixed.byteLength);
            const type = fixedView.getInt32(0, littleEndian);
            const hasLabel = fixedView.getInt32(4, littleEndian) !== 0;
            const missingCount = fixedView.getInt32(8, littleEndian);
            if (missingCount === -1 || Math.abs(missingCount) > 3) {
                throw savSyntax("SPSS SAV: unsupported user-missing value count.", "UNSUPPORTED_USER_MISSING_COUNT", recordOffset + 12, "variable-record", recordNumber);
            }
            const print = fixedView.getUint32(12, littleEndian);
            const write = fixedView.getUint32(16, littleEndian);
            const nameBytes = fixed.subarray(20, 28);
            const nameOffset = recordOffset + 24;
            let labelBytes = new Uint8Array(0);
            if (hasLabel) {
                const labelLength = readU32("variable label length");
                const padded = Math.ceil(labelLength / 4) * 4;
                labelBytes = readBytes(padded, "variable label").subarray(0, labelLength);
            }
            const missingBytesOffset = offset;
            const missingBytes = readBytes(Math.abs(missingCount) * 8, "variable missing values").slice();
            if (type < 0) {
                if (variables.length === 0 || variables[variables.length - 1].type <= 0) {
                    throw savSyntax("SPSS SAV: string continuation record has no preceding string variable.", "ORPHAN_STRING_CONTINUATION", recordOffset, "variable-record", recordNumber);
                }
                dictionaryIndex++;
                continue;
            }
            if (variables.length >= maxColumns)
                throw savRange("SPSS SAV: variable count exceeds configured limit.", "COLUMN_LIMIT", recordOffset, "variable-record", recordNumber);
            if (type > 2_147_483_647)
                throw savRange("SPSS SAV: string width exceeds the supported integer range.", "STRING_WIDTH_LIMIT", recordOffset + 4, "variable-record", recordNumber);
            variables.push({ dictionaryIndex: ++dictionaryIndex, type, hasLabel, missingCount, print, write, nameBytes: nameBytes.slice(), nameOffset, labelBytes: labelBytes.slice(), missingBytes, missingBytesOffset, record: recordNumber });
        }
        else if (recordType === 3) {
            const labelCount = readU32("value-label count");
            if (labelCount > 1_000_000)
                throw savRange("SPSS SAV: value-label count exceeds limit.", "VALUE_LABEL_LIMIT", recordOffset + 4, "value-label-record", recordNumber);
            const entries = [];
            for (let i = 0; i < labelCount; i++) {
                const valueOffset = offset;
                const rawValue = readBytes(8, "value-label value").slice();
                const labelLength = readBytes(1, "value-label length")[0];
                const paddedLength = Math.ceil((labelLength + 1) / 8) * 8 - 1;
                const labelBytes = readBytes(paddedLength, "value-label text").subarray(0, labelLength).slice();
                entries.push({ rawValue, labelBytes, offset: valueOffset });
            }
            const associationType = readI32("value-label association record type");
            if (associationType !== 4)
                throw savSyntax("SPSS SAV: value-label record is not followed by association record type 4.", "INVALID_VALUE_LABEL_ASSOCIATION", offset - 4, "value-label-record", recordNumber);
            const variableCount = readU32("value-label variable count");
            if (variableCount > maxColumns)
                throw savRange("SPSS SAV: value-label variable count exceeds limit.", "VALUE_LABEL_VARIABLE_LIMIT", offset - 4, "value-label-record", recordNumber);
            const variableIndices = [];
            for (let i = 0; i < variableCount; i++)
                variableIndices.push(readU32("value-label variable index"));
            valueLabelSets.push({ entries, variableIndices, offset: recordOffset, record: recordNumber });
        }
        else if (recordType === 6) {
            const lineCount = readI32("document line count");
            if (lineCount < 0 || lineCount > 100_000)
                throw savSyntax("SPSS SAV: invalid document line count.", "INVALID_DOCUMENT_LINE_COUNT", offset - 4, "document-record", recordNumber);
            readBytes(lineCount * 80, "document record");
        }
        else if (recordType === 7) {
            const subtype = readU32("info record subtype");
            const size = readU32("info record element size");
            const count = readU32("info record element count");
            const dataLength = safeProduct(size, count, "info record");
            if (dataLength > 64 * 1024 * 1024)
                throw savRange("SPSS SAV: info record exceeds 64 MiB.", "INFO_RECORD_SIZE_LIMIT", offset, `info-record:${subtype}`, recordNumber);
            const dataOffset = offset;
            info.push({ subtype, size, count, data: readBytes(dataLength, "info record data").slice(), offset: dataOffset, record: recordNumber });
        }
        else if (recordType === 999) {
            readI32("dictionary termination filler");
            terminated = true;
            break;
        }
        else {
            throw savSyntax(`SPSS SAV: unsupported dictionary record type ${recordType}.`, "UNSUPPORTED_DICTIONARY_RECORD", recordOffset, "dictionary-record", recordNumber);
        }
    }
    // A file with no dictionary record at all has record 0, which is not a valid record number (experiments/debug144-log.md I1).
    if (!terminated)
        throw savSyntax("SPSS SAV: dictionary termination record 999 was not found.", "MISSING_DICTIONARY_TERMINATOR", offset, "dictionary", dictionaryRecord > 0 ? dictionaryRecord : undefined);
    return { variables, valueLabelSets, info, dataStart: offset };
}
function parseMachineInfo(info, littleEndian, headerBias) {
    const viewOf = (data) => new DataView(data.buffer, data.byteOffset, data.byteLength);
    let floatingRep = 1;
    let endiannessCode = 0;
    let charsetCode = 0;
    let charsetName;
    let missingBits = DEFAULT_MISSING_BITS;
    let highestBits = DEFAULT_HIGHEST_BITS;
    let lowestBits = DEFAULT_LOWEST_BITS;
    let hasMachineInfo = false;
    let hasFloatingInfo = false;
    let hasCharacterEncoding = false;
    for (const record of info) {
        const view = viewOf(record.data);
        if (record.subtype === 3) {
            if (hasMachineInfo)
                throw savSyntax("SPSS SAV: duplicate machine integer info record.", "DUPLICATE_MACHINE_INFO", record.offset, "info-record:3", record.record);
            if (record.size !== 4 || record.count !== 8 || record.data.length !== 32) {
                throw savSyntax("SPSS SAV: malformed machine integer info record (expected size 4, count 8).", "INVALID_MACHINE_INFO_LAYOUT", record.offset, "info-record:3", record.record);
            }
            hasMachineInfo = true;
            floatingRep = view.getInt32(16, littleEndian);
            endiannessCode = view.getInt32(24, littleEndian);
            charsetCode = view.getInt32(28, littleEndian);
        }
        else if (record.subtype === 4) {
            if (hasFloatingInfo)
                throw savSyntax("SPSS SAV: duplicate machine floating-point info record.", "DUPLICATE_FLOATING_INFO", record.offset, "info-record:4", record.record);
            if (record.size !== 8 || record.count !== 3 || record.data.length !== 24) {
                throw savSyntax("SPSS SAV: malformed machine floating-point info record (expected size 8, count 3).", "INVALID_FLOATING_INFO_LAYOUT", record.offset, "info-record:4", record.record);
            }
            hasFloatingInfo = true;
            missingBits = view.getBigUint64(0, littleEndian);
            highestBits = view.getBigUint64(8, littleEndian);
            lowestBits = view.getBigUint64(16, littleEndian);
        }
        else if (record.subtype === 20) {
            if (hasCharacterEncoding) {
                throw savSyntax("SPSS SAV: duplicate character encoding info record.", "DUPLICATE_CHARACTER_ENCODING", record.offset, "info-record:20", record.record);
            }
            hasCharacterEncoding = true;
            if (record.size !== 1 || record.count !== record.data.length || record.data.length === 0) {
                throw savSyntax("SPSS SAV: malformed character encoding info record (expected nonempty byte elements).", "INVALID_CHARACTER_ENCODING_LAYOUT", record.offset, "info-record:20", record.record);
            }
            const name = ascii(record.data).replace(/\0+$/g, "").trim();
            if (!name || name.includes("\0")) {
                throw savSyntax("SPSS SAV: character encoding info record has an empty or malformed name.", "INVALID_CHARACTER_ENCODING_NAME", record.offset, "info-record:20", record.record);
            }
            charsetName = name;
        }
    }
    if (!hasMachineInfo) {
        floatingRep = detectFloatingRepFromBias(headerBias, littleEndian);
        if (floatingRep === 3)
            endiannessCode = 2;
    }
    if (!hasFloatingInfo && floatingRep === 2) {
        // IBM hexadecimal defaults: largest negative, largest positive, and
        // second-largest negative values, represented as raw 64-bit HFP words.
        missingBits = 0xffffffffffffffffn;
        highestBits = 0x7fffffffffffffffn;
        lowestBits = 0xfffffffffffffffen;
    }
    else if (!hasFloatingInfo && floatingRep === 3) {
        // VAX D defaults, stored as the raw eight-byte VAX word sequence.
        missingBits = 0xffffffffffffffffn;
        highestBits = 0xffffffffffff7fffn;
        lowestBits = 0xfffeffffffffffffn;
    }
    return { floatingRep, endiannessCode, charsetCode, charsetName, missingBits, lowestBits, highestBits, hasMachineInfo };
}
function makeVariables(raw, info, decoder, littleEndian, missingBits, lowestBits, highestBits, floatingRep) {
    const longNames = parseLongNames(info, decoder);
    const longWidths = parseVeryLongStringWidths(info);
    const longMissing = parseLongStringMissingValues(info, decoder, littleEndian);
    const longLabels = parseLongStringValueLabels(info, decoder, littleEndian);
    const variables = [];
    for (let r = 0; r < raw.length; r++) {
        const record = raw[r];
        const shortName = trimField(decoder.decode(record.nameBytes));
        if (!shortName)
            throw savSyntax("SPSS SAV: variable has an empty name.", "EMPTY_VARIABLE_NAME", record.nameOffset, "variable-record", record.record);
        const width = record.type === 0 ? 0 : (longWidths.get(shortName.toUpperCase()) ?? record.type);
        const type = width === 0 ? "numeric" : "string";
        // A string wider than 255 bytes (a very long string) is stored as ceil(width / 252) string variables of their
        // own, the first ones 255 bytes wide (the last the rest of width - 252 per segment), each holding 255 bytes of the
        // string; their records follow the first's (the files of SPSS and haven; experiments/io136-log.md, 3). Their
        // slots are the variable's, and they are not columns of their own
        let segments = type === "numeric" ? 1 : Math.ceil(width / 8);
        let segmentSlots;
        if (width > 255) {
            const count = Math.ceil(width / 252);
            if (r + count > raw.length)
                throw savSyntax("SPSS SAV: a very long string has fewer segment variables than its width needs.", "MISSING_VLS_SEGMENTS", record.nameOffset, "variable-record", record.record);
            segmentSlots = [];
            for (let k = 0; k < count; k++) {
                const seg = raw[r + k];
                if (seg.type <= 0)
                    throw savSyntax("SPSS SAV: a segment of a very long string is not a string variable.", "INVALID_VLS_SEGMENT", seg.nameOffset, "variable-record", seg.record);
                segmentSlots.push(Math.ceil(seg.type / 8));
            }
            segments = segmentSlots.reduce((a, b) => a + b, 0);
            r += count - 1;
        }
        const name = longNames.get(nameKey(shortName, decoder)) ?? shortName;
        let missingValues = [];
        if (record.missingCount !== 0) {
            const count = Math.abs(record.missingCount);
            for (let i = 0; i < count; i++) {
                const bytes = record.missingBytes.subarray(i * 8, i * 8 + 8);
                if (type === "numeric") {
                    missingValues.push(decodeSpecialNumber(bytes, littleEndian, floatingRep, missingBits, lowestBits, highestBits, false, record.missingCount < 0 && i === 0, {
                        offset: record.missingBytesOffset + i * 8,
                        section: "variable-missing-values",
                        record: record.record,
                        variable: name
                    }));
                }
                else {
                    missingValues.push(trimEndField(decoder.decode(bytes)));
                }
            }
        }
        const extendedMissing = longMissing.get(nameKey(name, decoder)) ?? longMissing.get(nameKey(shortName, decoder));
        if (extendedMissing)
            missingValues = extendedMissing;
        variables.push({
            dictionaryIndex: record.dictionaryIndex,
            shortName, name,
            label: trimField(decoder.decode(record.labelBytes)),
            type, width, segments, ...(segmentSlots ? { segmentSlots } : {}),
            printFormat: formatInfo(record.print),
            writeFormat: formatInfo(record.write),
            missingKind: extendedMissing ? "discrete" : (record.missingCount < 0 ? "range" : (record.missingCount > 0 ? "discrete" : null)),
            missingValues,
            valueLabels: Object.fromEntries(longLabels.get(nameKey(name, decoder)) ?? longLabels.get(nameKey(shortName, decoder)) ?? []),
            valueLabelList: Array.from(longLabels.get(nameKey(name, decoder)) ?? longLabels.get(nameKey(shortName, decoder)) ?? [], ([value, label]) => ({ value, label })),
            display: null
        });
    }
    const names = new Set();
    for (const variable of variables) {
        if (names.has(variable.name)) {
            const sourceRecord = raw.find((record) => record.dictionaryIndex === variable.dictionaryIndex);
            throw savSyntax(`SPSS SAV: duplicate variable name ${variable.name}.`, "DUPLICATE_VARIABLE_NAME", sourceRecord?.nameOffset ?? 0, "variable-record", sourceRecord?.record);
        }
        names.add(variable.name);
    }
    return variables;
}
function applyVariableDisplayParameters(info, variables, littleEndian) {
    const records = info.filter((record) => record.subtype === 11);
    if (records.length > 1) {
        const duplicate = records[1];
        throw savSyntax("SPSS SAV: duplicate variable display parameter record.", "DUPLICATE_DISPLAY_PARAMETERS", duplicate.offset, "info-record:11", duplicate.record);
    }
    if (records.length === 0)
        return;
    const record = records[0];
    // one entry per variable record: a very long string has one per segment, the first of which is its own
    const entries = variables.reduce((n, v) => n + (v.segmentSlots?.length ?? 1), 0);
    if (record.size !== 4 || (record.count !== entries * 2 && record.count !== entries * 3)) {
        throw savSyntax("SPSS SAV: malformed variable display parameter record.", "INVALID_DISPLAY_PARAMETER_LAYOUT", record.offset, "info-record:11", record.record);
    }
    const hasWidth = record.count === entries * 3;
    const view = new DataView(record.data.buffer, record.data.byteOffset, record.data.byteLength);
    const measures = ["unknown", "nominal", "ordinal", "scale"];
    const alignments = ["left", "right", "center"];
    let offset = 0;
    for (const variable of variables) {
        const measureCode = view.getInt32(offset, littleEndian);
        offset += 4;
        const width = hasWidth ? view.getInt32(offset, littleEndian) : null;
        if (hasWidth)
            offset += 4;
        const alignmentCode = view.getInt32(offset, littleEndian);
        offset += 4;
        if (measureCode < 0 || measureCode >= measures.length) {
            throw savSyntax("SPSS SAV: invalid variable display measurement level.", "INVALID_DISPLAY_MEASURE", record.offset + offset - 4, "info-record:11", record.record);
        }
        if (alignmentCode < 0 || alignmentCode >= alignments.length) {
            throw savSyntax("SPSS SAV: invalid variable display alignment.", "INVALID_DISPLAY_ALIGNMENT", record.offset + offset - 4, "info-record:11", record.record);
        }
        if (width !== null && width < 0)
            throw savSyntax("SPSS SAV: invalid variable display width.", "INVALID_DISPLAY_WIDTH", record.offset + offset - (hasWidth ? 8 : 4), "info-record:11", record.record);
        variable.display = {
            measure: measures[measureCode],
            width,
            alignment: alignments[alignmentCode]
        };
        // the entries of the other segments of a very long string
        offset += ((variable.segmentSlots?.length ?? 1) - 1) * (hasWidth ? 12 : 8);
    }
}
function applyValueLabels(variables, sets, decoder, littleEndian, missingBits, lowestBits, highestBits, floatingRep) {
    // where each value is in a variable's valueLabelList: a linear merge, same result as findIndex (experiments/debug144-log.md I8)
    const positions = new Map();
    const positionsOf = (variable) => {
        let at = positions.get(variable);
        if (!at) {
            at = new Map();
            variable.valueLabelList.forEach((old, i) => { if (!at.has(old.value) && !Number.isNaN(old.value))
                at.set(old.value, i); });
            positions.set(variable, at);
        }
        return at;
    };
    for (const set of sets) {
        const byDictionaryIndex = new Map(variables.map((variable) => [variable.dictionaryIndex, variable]));
        const associated = set.variableIndices.map((index) => {
            const variable = byDictionaryIndex.get(index);
            if (!variable) {
                throw savSyntax("SPSS SAV: value-label association references an unknown or continuation variable index.", "UNKNOWN_VALUE_LABEL_VARIABLE", set.offset, "value-label-record", set.record);
            }
            return variable;
        });
        if (associated.length === 0)
            throw savSyntax("SPSS SAV: value-label set has no associated variables.", "EMPTY_VALUE_LABEL_ASSOCIATION", set.offset, "value-label-record", set.record);
        const type = associated[0].type;
        if (associated.some((variable) => variable.type !== type)) {
            throw savSyntax("SPSS SAV: one value-label set is associated with mixed variable types.", "MIXED_VALUE_LABEL_VARIABLE_TYPES", set.offset, "value-label-record", set.record);
        }
        const labels = {};
        const list = [];
        for (const entry of set.entries) {
            let key;
            if (type === "numeric") {
                const value = decodeSpecialNumber(entry.rawValue, littleEndian, floatingRep, missingBits, lowestBits, highestBits, false, false, {
                    offset: entry.offset,
                    section: "value-label-record",
                    record: set.record
                });
                key = value === null ? "<system-missing>" : String(value);
                if (value !== null)
                    list.push({ value, label: trimField(decoder.decode(entry.labelBytes)) });
            }
            else {
                key = trimEndField(decoder.decode(entry.rawValue));
                list.push({ value: key, label: trimField(decoder.decode(entry.labelBytes)) });
            }
            labels[key] = trimField(decoder.decode(entry.labelBytes));
        }
        for (const variable of associated) {
            Object.assign(variable.valueLabels, labels);
            const where = positionsOf(variable);
            for (const item of list) {
                const at = where.get(item.value);
                if (at !== undefined)
                    variable.valueLabelList[at] = item;
                else {
                    // (NaN is never found, as with findIndex and ===)
                    if (!Number.isNaN(item.value))
                        where.set(item.value, variable.valueLabelList.length);
                    variable.valueLabelList.push(item);
                }
            }
        }
    }
}
function isUserMissing(variable, value) {
    if (variable.missingKind === "range" && variable.type === "numeric" && variable.missingValues.length >= 2) {
        const lower = variable.missingValues[0];
        const upper = variable.missingValues[1];
        if (typeof value === "number" && typeof lower === "number" && typeof upper === "number" && value >= lower && value <= upper)
            return true;
        return variable.missingValues.length > 2 && variable.missingValues.slice(2).some((item) => item === value);
    }
    return variable.missingValues.some((item) => item === value);
}
/**
 * Read a standard SPSS .sav or .zsav file from browser-compatible in-memory bytes.
 *
 * Supports numeric and fixed/very-long string variables, extended long-string
 * value labels and missing values, variable/value labels, uncompressed rows,
 * byte-compressed rows, and ZSAV block compression.
 */
export function readSpssSav(inputValue, options = {}) {
    const input = bytesOf(inputValue);
    const keepUserMissing = options.keepUserMissing === true;
    if (input.length < HEADER_SIZE)
        throw new BinaryFormatRangeError("SPSS SAV: file is shorter than the 176-byte header.", { format: "SPSS SAV", code: "TRUNCATED_HEADER", offset: input.length, section: "file-header" });
    const view = new DataView(input.buffer, input.byteOffset, input.byteLength);
    const signature = ascii(input.subarray(0, 4));
    if (signature !== "$FL2" && signature !== "$FL3")
        throw new BinaryFormatSyntaxError("SPSS SAV: invalid $FL2/$FL3 file signature.", { format: "SPSS SAV", code: "INVALID_SIGNATURE", offset: 0, section: "file-header" });
    const layoutLittle = view.getInt32(64, true);
    const layoutBig = view.getInt32(64, false);
    const detectedEndian = layoutLittle === 2 || layoutLittle === 3
        ? true
        : (layoutBig === 2 || layoutBig === 3 ? false : null);
    if (detectedEndian === null)
        throw savSyntax("SPSS SAV: unsupported layout code.", "UNSUPPORTED_LAYOUT_CODE", 64, "file-header");
    const littleEndian = detectedEndian;
    const layoutCode = view.getInt32(64, littleEndian);
    const nominalCaseSize = view.getInt32(68, littleEndian);
    const compressionCode = view.getInt32(72, littleEndian);
    const caseCount = view.getInt32(80, littleEndian);
    if (![0, 1, 2].includes(compressionCode))
        throw new BinaryFormatSyntaxError(`SPSS SAV: unsupported compression code ${compressionCode}.`, { format: "SPSS SAV", code: "UNSUPPORTED_COMPRESSION", offset: 72, section: "file-header" });
    const maxColumns = options.maxColumns ?? 100_000;
    if (!Number.isSafeInteger(maxColumns) || maxColumns < 1 || maxColumns > 100_000) {
        throw new TypeError("maxColumns must be a safe integer between 1 and 100000.");
    }
    const raw = parseRawDictionary(input, littleEndian, maxColumns);
    const machine = parseMachineInfo(raw.info, littleEndian, input.subarray(84, 92));
    if (machine.floatingRep !== 1 && machine.floatingRep !== 2 && machine.floatingRep !== 3) {
        const machineInfo = raw.info.find((record) => record.subtype === 3);
        throw savSyntax(`SPSS SAV: unsupported floating-point representation ${machine.floatingRep}.`, "UNSUPPORTED_FLOATING_REPRESENTATION", machineInfo ? machineInfo.offset + 16 : 84, machineInfo ? "info-record:3" : "file-header", machineInfo?.record);
    }
    if (machine.floatingRep === 3 && (!littleEndian || machine.endiannessCode !== 2)) {
        const machineInfo = raw.info.find((record) => record.subtype === 3);
        throw savSyntax("SPSS SAV: VAX D-floating requires the VAX little-endian word layout.", "INVALID_VAX_WORD_LAYOUT", machineInfo ? machineInfo.offset + 24 : 64, machineInfo ? "info-record:3" : "file-header", machineInfo?.record);
    }
    if (machine.floatingRep === 3 && compressionCode !== 0) {
        throw savSyntax("SPSS SAV: VAX D-floating is currently supported only for uncompressed data.", "UNSUPPORTED_VAX_COMPRESSION", 72, "file-header");
    }
    // The header bias is itself a flt64 field and follows the file's floating-point representation.
    const bias = machine.floatingRep === 3
        ? decodeVaxD(input.subarray(84, 92), { offset: 84, section: "file-header" })
        : (machine.floatingRep === 2
            ? decodeIbmHfp(input.subarray(84, 92), littleEndian)
            : view.getFloat64(84, littleEndian));
    if (!Number.isFinite(bias))
        throw savSyntax("SPSS SAV: invalid compression bias.", "INVALID_COMPRESSION_BIAS", 84, "file-header");
    const declared = machine.charsetName ?? encodingForCode(machine.charsetCode);
    let encoding = options.encoding ?? declared ?? "windows-1252";
    let decoder;
    try {
        // (the names R and iconv give, "CP932" among them, as for the encoding option)
        decoder = new TextDecoder(encodingLabel(encoding, "SPSS SAV"));
    }
    catch {
        throw new TypeError(`SPSS SAV: unsupported character encoding ${encoding}.`);
    }
    const variables = makeVariables(raw.variables, raw.info, decoder, littleEndian, machine.missingBits, machine.lowestBits, machine.highestBits, machine.floatingRep);
    applyVariableDisplayParameters(raw.info, variables, littleEndian);
    applyValueLabels(variables, raw.valueLabelSets, decoder, littleEndian, machine.missingBits, machine.lowestBits, machine.highestBits, machine.floatingRep);
    if (variables.length === 0)
        throw savSyntax("SPSS SAV: no variables were found.", "NO_VARIABLES", raw.dataStart, "dictionary");
    const maxRows = options.maxRows ?? 10_000_000;
    const extendedCaseCount = parseExtendedCaseCount(raw.info, littleEndian);
    const maxRowLength = options.maxRowLength ?? 64 * 1024 * 1024;
    const maxCells = options.maxCells ?? Number.MAX_SAFE_INTEGER;
    const maxDataBytes = options.maxDataBytes ?? 512 * 1024 * 1024;
    if (!Number.isSafeInteger(maxRows) || maxRows < 0)
        throw new TypeError("maxRows must be a nonnegative safe integer.");
    if (!Number.isSafeInteger(maxRowLength) || maxRowLength < 8)
        throw new TypeError("maxRowLength must be a safe integer of at least 8.");
    if (!Number.isSafeInteger(maxCells) || maxCells < 0)
        throw new TypeError("maxCells must be a nonnegative safe integer.");
    if (!Number.isSafeInteger(maxDataBytes) || maxDataBytes < 0)
        throw new TypeError("maxDataBytes must be a nonnegative safe integer.");
    const rowLength = variables.reduce((sum, variable) => sum + variable.segments * 8, 0);
    if (!Number.isSafeInteger(rowLength) || rowLength < 8 || rowLength > maxRowLength) {
        throw savRange("SPSS SAV: row width exceeds the configured limit.", "ROW_WIDTH_LIMIT", raw.dataStart, "case-data-layout");
    }
    if (nominalCaseSize > 0 && nominalCaseSize !== rowLength / 8) {
        throw savSyntax(`SPSS SAV: dictionary row width ${rowLength / 8} disagrees with nominal case size ${nominalCaseSize}.`, "NOMINAL_CASE_SIZE_MISMATCH", 68, "file-header");
    }
    let rowCount = caseCount < 0 ? -1 : caseCount;
    if (extendedCaseCount !== null && extendedCaseCount >= 0n) {
        if (caseCount >= 0 && BigInt(caseCount) !== extendedCaseCount) {
            const caseRecord = raw.info.find((record) => record.subtype === 16);
            throw savSyntax("SPSS SAV: 32-bit header case count disagrees with the extended 64-bit case count.", "EXTENDED_CASE_COUNT_MISMATCH", caseRecord ? caseRecord.offset + 8 : 80, caseRecord ? "info-record:16" : "file-header", caseRecord?.record);
        }
        if (extendedCaseCount > BigInt(maxRows) || extendedCaseCount > BigInt(Number.MAX_SAFE_INTEGER)) {
            const caseRecord = raw.info.find((record) => record.subtype === 16);
            throw savRange(`SPSS SAV: case count exceeds limit ${maxRows}.`, "CASE_COUNT_LIMIT", caseRecord ? caseRecord.offset + 8 : 80, caseRecord ? "info-record:16" : "file-header", caseRecord?.record);
        }
        rowCount = Number(extendedCaseCount);
    }
    if (rowCount > maxRows)
        throw savRange(`SPSS SAV: case count exceeds limit ${maxRows}.`, "CASE_COUNT_LIMIT", 80, "file-header");
    let rowData;
    if (compressionCode === 2) {
        const zsavOptions = {
            byteOrder: littleEndian ? "little" : "big",
            ...(options.maxZsavBlockSize === undefined ? {} : { maxBlockSize: options.maxZsavBlockSize }),
            ...(options.maxZsavTotalSize === undefined ? {} : { maxTotalUncompressedSize: options.maxZsavTotalSize })
        };
        const result = decompressSpssZsavData(input, raw.dataStart, zsavOptions);
        rowData = result.data;
    }
    else {
        rowData = input.subarray(raw.dataStart);
    }
    if (rowData.length > maxDataBytes)
        throw savRange("SPSS SAV: data section exceeds the configured byte limit.", "DATA_SIZE_LIMIT", raw.dataStart, "case-data");
    if (rowCount >= 0 && rowCount * variables.length > maxCells) {
        throw new BinaryFormatRangeError(`SPSS SAV: cell count exceeds limit ${maxCells}.`, { format: "SPSS SAV", code: "CELL_LIMIT", section: "case-data" });
    }
    const columns = Object.fromEntries(variables.map((variable) => [variable.name, []]));
    let rowsDecoded = 0;
    const appendRow = (row) => {
        for (let i = 0; i < variables.length; i++)
            columns[variables[i].name].push(row[i] ?? null);
        rowsDecoded++;
    };
    if (compressionCode === 0) {
        if (rowCount < 0) {
            if (rowData.length % rowLength !== 0) {
                const trailingOffset = raw.dataStart + rowData.length - (rowData.length % rowLength);
                throw savRange("SPSS SAV: uncompressed data section is not row-aligned.", "UNALIGNED_CASE_DATA", trailingOffset, "case-data");
            }
            rowCount = rowData.length / rowLength;
        }
        if (rowCount > maxRows)
            throw savRange(`SPSS SAV: case count exceeds limit ${maxRows}.`, "CASE_COUNT_LIMIT", 80, "file-header");
        if (rowCount * variables.length > maxCells)
            throw new BinaryFormatRangeError(`SPSS SAV: cell count exceeds limit ${maxCells}.`, { format: "SPSS SAV", code: "CELL_LIMIT", section: "case-data" });
        const requiredBytes = rowCount * rowLength;
        if (!Number.isSafeInteger(requiredBytes))
            throw savRange("SPSS SAV: declared data size exceeds the safe integer range.", "DECLARED_DATA_SIZE_UNSAFE", 80, "file-header");
        if (requiredBytes > rowData.length)
            throw savRange("SPSS SAV: file contains fewer bytes than the declared case count.", "TRUNCATED_CASE_DATA", raw.dataStart + rowData.length, "case-data");
        for (let row = 0; row < rowCount; row++) {
            appendRow(decodeRow(rowData.subarray(row * rowLength, (row + 1) * rowLength), raw.dataStart + row * rowLength, row + 1));
        }
    }
    else {
        const stream = new SpssSavCompressedStream(rowData, {
            bias,
            byteOrder: littleEndian ? "little" : "big",
            missingValueBits: machine.missingBits,
            maxRowLength
        });
        while (rowCount < 0 || rowsDecoded < rowCount) {
            if (rowsDecoded >= maxRows)
                throw savRange(`SPSS SAV: decoded row count exceeds limit ${maxRows}.`, "DECODED_ROW_LIMIT", undefined, "case-data", rowsDecoded + 1);
            if ((rowsDecoded + 1) * variables.length > maxCells)
                throw new BinaryFormatRangeError(`SPSS SAV: cell count exceeds limit ${maxCells}.`, { format: "SPSS SAV", code: "CELL_LIMIT", section: "case-data" });
            const row = stream.readRow(rowLength);
            if (row === null)
                break;
            appendRow(decodeRow(row, undefined, rowsDecoded + 1));
        }
        if (rowCount >= 0 && rowsDecoded !== rowCount) {
            throw savRange(`SPSS SAV: decoded ${rowsDecoded} rows but header declares ${rowCount}.`, "DECODED_CASE_COUNT_MISMATCH", raw.dataStart + rowData.length, "case-data");
        }
        if (rowCount < 0)
            rowCount = rowsDecoded;
    }
    const variableMetadata = variables.map((variable) => ({
        name: variable.name,
        shortName: variable.shortName,
        label: variable.label,
        type: variable.type,
        width: variable.width,
        segments: variable.segments,
        printFormat: variable.printFormat,
        writeFormat: variable.writeFormat,
        userMissing: variable.missingKind ? { kind: variable.missingKind, values: variable.missingValues } : null,
        valueLabels: variable.valueLabels,
        valueLabelList: variable.valueLabelList,
        display: variable.display
    }));
    const attributes = parseAttributeRecords(raw.info, decoder);
    return {
        names: variables.map((variable) => variable.name),
        columns,
        nrow: rowsDecoded,
        ncol: variables.length,
        metadata: {
            format: "SPSS SAV",
            extraProductInfo: parseExtraProductInfo(raw.info, decoder),
            dataFileAttributes: attributes.dataFileAttributes,
            variableAttributes: attributes.variableAttributes,
            variableSets: parseVariableSets(raw.info, decoder),
            multipleResponseSets: parseMultipleResponseSets(raw.info, decoder),
            formatVersion: signature === "$FL2" ? "2" : "3",
            fileLabel: trimField(decoder.decode(input.subarray(109, 173))),
            creationDate: ascii(input.subarray(92, 101)).trim(),
            creationTime: ascii(input.subarray(101, 109)).trim(),
            compression: compressionCode === 0 ? "none" : (compressionCode === 1 ? "rows" : "zsav"),
            byteOrder: littleEndian ? "little" : "big",
            encoding,
            encodingDeclared: declared !== undefined,
            declaresUtf8: declared !== undefined && /^utf-?8$/i.test(declared),
            encodingUnspecific: machine.charsetName === undefined
                ? machine.charsetCode === 2 || machine.charsetCode === 3
                : /^(us-?ascii|ascii|ansi_x3\.4-1968)$/i.test(machine.charsetName),
            floatingPointRepresentation: machine.floatingRep === 1 ? "IEEE" : (machine.floatingRep === 2 ? "IBM" : "VAX D"),
            variables: variableMetadata
        }
    };
    function decodeRow(row, sourceOffset, recordNumber) {
        const values = [];
        let offset = 0;
        for (const variable of variables) {
            const field = row.subarray(offset, offset + variable.segments * 8);
            if (variable.type === "numeric") {
                const value = decodeSpecialNumber(field, littleEndian, machine.floatingRep, machine.missingBits, machine.lowestBits, machine.highestBits, compressionCode !== 0, false, {
                    offset: sourceOffset === undefined ? undefined : sourceOffset + offset,
                    section: "case-data", record: recordNumber, variable: variable.name
                });
                values.push(value === null || (!keepUserMissing && isUserMissing(variable, value)) ? null : value);
            }
            else {
                let value;
                if (variable.segmentSlots) {
                    // 255 bytes of the string from each segment (the number of segments counts 252 per segment)
                    const raw = new Uint8Array(variable.width);
                    let written = 0;
                    let start = 0;
                    for (const slots of variable.segmentSlots) {
                        const count = Math.min(255, variable.width - written);
                        if (start + count > field.length)
                            throw savRange("SPSS SAV: long-string row segment is truncated.", "TRUNCATED_LONG_STRING_ROW_SEGMENT", sourceOffset === undefined ? undefined : sourceOffset + offset + start, "case-data", recordNumber);
                        raw.set(field.subarray(start, start + count), written);
                        written += count;
                        start += slots * 8;
                    }
                    value = trimEndField(decoder.decode(raw));
                }
                else {
                    value = trimEndField(decoder.decode(field.subarray(0, variable.width)));
                }
                values.push(!keepUserMissing && isUserMissing(variable, value) ? null : value);
            }
            offset += variable.segments * 8;
        }
        return values;
    }
}
