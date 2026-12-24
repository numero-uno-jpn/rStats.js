import { decompressSasRdc, decompressSasRle } from "./sas-compression.js";
import { BinaryFormatRangeError, BinaryFormatSyntaxError } from "./errors.js";
const MAGIC = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0xc2, 0xea, 0x81, 0x60, 0xb3, 0x14, 0x11, 0xcf, 0xbd, 0x92, 0x08, 0, 0x09, 0xc7, 0x31, 0x8c, 0x18, 0x1f, 0x10, 0x11];
const ALT_MAGIC = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0x18, 0x1f, 0x10, 0x11];
const SIGNATURE = {
    row: 0xf7f7f7f7, columns: 0xf6f6f6f6, counts: 0xfffffc00,
    format: 0xfffffbfe, attrs: 0xfffffffc, text: 0xfffffffd,
    list: 0xfffffffe, names: 0xffffffff
};
const COMPRESSION = { none: 0, trunc: 1, noneMoved: 2, reference: 3, row: 4, deleted: 5, rowMoved: 6, noneUnreferenced: 9, rowUnreferenced: 13 };
function view(bytes) { return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); }
function checked(bytes, offset, length, label, sourceOffset, section = "binary-field") {
    if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(length) || offset < 0 || length < 0 || offset + length > bytes.length) {
        const local = Number.isFinite(offset) ? Math.min(Math.max(offset, 0), bytes.length) : 0;
        throw new BinaryFormatRangeError(`SAS7BDAT: truncated or invalid ${label} at ${offset} (length ${length}).`, {
            format: "SAS7BDAT", code: "TRUNCATED_OR_INVALID_FIELD", offset: sourceOffset === undefined ? undefined : sourceOffset + local, section
        });
    }
}
function u16(b, o, le) { checked(b, o, 2, "uint16"); return view(b).getUint16(o, le); }
function u32(b, o, le) { checked(b, o, 4, "uint32"); return view(b).getUint32(o, le); }
function u64(b, o, le, sourceOffset = 0, section = "header-or-page-field") {
    checked(b, o, 8, "uint64", sourceOffset, section);
    const n = view(b).getBigUint64(o, le);
    if (n > BigInt(Number.MAX_SAFE_INTEGER))
        throw new BinaryFormatRangeError("SAS7BDAT: 64-bit offset exceeds JavaScript safe integer range.", { format: "SAS7BDAT", code: "INTEGER_OUT_OF_RANGE", offset: sourceOffset + o, section });
    return Number(n);
}
function ascii(b) { return Array.from(b, c => String.fromCharCode(c)).join(""); }
function trim(b) { return ascii(b).replace(/[\0 ]+$/g, "").replace(/^ +/, ""); }
function decoderFor(code, override) {
    const map = {
        20: "utf-8", 28: "us-ascii", 29: "iso-8859-1", 30: "iso-8859-2", 31: "iso-8859-3",
        32: "iso-8859-4", 33: "iso-8859-5", 34: "iso-8859-6", 35: "iso-8859-7",
        36: "iso-8859-8", 37: "iso-8859-9", 38: "iso-8859-10", 39: "iso-8859-11",
        40: "iso-8859-15", 41: "ibm437", 42: "ibm850", 43: "ibm852", 44: "ibm857",
        45: "ibm858", 46: "ibm862", 47: "ibm864", 48: "ibm865", 49: "ibm866",
        50: "ibm869", 51: "windows-874", 52: "ibm921", 53: "ibm922", 54: "ibm1129",
        55: "ibm720", 56: "ibm737", 57: "ibm775", 58: "ibm860", 59: "ibm863",
        60: "windows-1250", 61: "windows-1251", 62: "windows-1252", 63: "windows-1253",
        64: "windows-1254", 65: "windows-1255", 66: "windows-1256", 67: "windows-1257",
        68: "windows-1258", 69: "macintosh", 70: "x-mac-arabic", 71: "x-mac-hebrew",
        72: "x-mac-greek", 73: "x-mac-thai", 75: "x-mac-turkish", 76: "x-mac-ukrainian",
        118: "big5", 119: "euc-tw", 123: "big5", 125: "gb18030", 126: "gbk", 128: "gb2312",
        134: "euc-jp", 136: "shift_jis", 137: "shift_jis", 138: "shift_jis", 140: "euc-kr",
        141: "euc-kr", 142: "euc-kr", 163: "x-mac-icelandic", 167: "iso-2022-jp",
        168: "iso-2022-kr", 169: "iso-2022-cn", 172: "iso-2022-cn-ext",
        204: "windows-1252", 205: "gb18030", 227: "iso-8859-14", 242: "iso-8859-13",
        245: "x-mac-croatian", 246: "x-mac-cyrillic", 247: "x-mac-romanian", 248: "shift_jis"
    };
    const name = override ?? map[code] ?? (code === 0 ? "windows-1252" : "");
    // a code of the file that cannot be decoded is the library's error, not a TypeError (experiments/debug144-log.md I11)
    const unsupported = (what) => new BinaryFormatSyntaxError(`SAS7BDAT: unsupported SAS character-set ${what}; provide options.encoding.`, { format: "SAS7BDAT", code: "UNSUPPORTED_CHARACTER_SET", offset: 70, section: "header" });
    if (!name)
        throw unsupported(`code ${code}`);
    try {
        return { decoder: new TextDecoder(name), name };
    }
    catch {
        if (override === undefined)
            throw unsupported(`code ${code} (${name})`);
        throw new TypeError(`SAS7BDAT: unsupported encoding ${name}.`);
    }
}
function textRef(b, o, le) {
    return { index: u16(b, o, le), offset: u16(b, o + 2, le), length: u16(b, o + 4, le) };
}
function decodeRef(ref, blobs, decoder) {
    if (ref.length === 0)
        return "";
    const blob = blobs[ref.index];
    if (!blob || ref.offset + ref.length > blob.length)
        throw new BinaryFormatSyntaxError("SAS7BDAT: invalid text-blob reference.", { format: "SAS7BDAT", code: "INVALID_TEXT_REFERENCE", section: "text-blob" });
    return decoder.decode(blob.subarray(ref.offset, ref.offset + ref.length)).replace(/[\0 ]+$/g, "");
}
function subheaderType(b, o, is64, le) {
    if (is64 && le) {
        const signature = view(b).getBigUint64(o, true);
        if (signature === BigInt(SIGNATURE.row))
            return "row";
        if (signature === BigInt(SIGNATURE.columns))
            return "columns";
        if ((signature & 0xffffffff00000000n) === 0xffffffff00000000n) {
            const low = Number(signature & 0xffffffffn);
            if (low === SIGNATURE.counts)
                return "counts";
            if (low === SIGNATURE.format)
                return "format";
            if (low === SIGNATURE.attrs)
                return "attrs";
            if (low === SIGNATURE.text)
                return "text";
            if (low === SIGNATURE.list)
                return "list";
            if (low === SIGNATURE.names)
                return "names";
            return "unknown";
        }
        return "data";
    }
    const first = u32(b, o, le);
    if (first === SIGNATURE.row)
        return "row";
    if (first === SIGNATURE.columns)
        return "columns";
    if (!is64) {
        if (first === SIGNATURE.counts)
            return "counts";
        if (first === SIGNATURE.format)
            return "format";
        if (first === SIGNATURE.attrs)
            return "attrs";
        if (first === SIGNATURE.text)
            return "text";
        if (first === SIGNATURE.list)
            return "list";
        if (first === SIGNATURE.names)
            return "names";
        return (first & 0xfffffff8) === 0xfffffff8 ? "unknown" : "data";
    }
    // Big-endian 64-bit signatures put the row/column signatures in the first
    // word; the 0xFFFF family has an all-ones first word and a second-word tag.
    if (first !== SIGNATURE.names && first !== 0xffffffff)
        return "data";
    const low = u32(b, o + 4, le);
    if (low === SIGNATURE.counts)
        return "counts";
    if (low === SIGNATURE.format)
        return "format";
    if (low === SIGNATURE.attrs)
        return "attrs";
    if (low === SIGNATURE.text)
        return "text";
    if (low === SIGNATURE.list)
        return "list";
    if (low === SIGNATURE.names)
        return "names";
    return "unknown";
}
function parsePointer(b, o, is64, le, sourceOffset = 0) {
    return is64
        ? { offset: u64(b, o, le, sourceOffset, "page-subheader-pointer"), length: u64(b, o + 8, le, sourceOffset, "page-subheader-pointer"), compression: b[o + 16], compressedData: b[o + 17] }
        : { offset: u32(b, o, le), length: u32(b, o + 4, le), compression: b[o + 8], compressedData: b[o + 9] };
}
function validatePointer(p, pageSize, minimum) {
    if (p.offset < minimum || p.length === 0 || p.offset + p.length > pageSize)
        throw new BinaryFormatSyntaxError("SAS7BDAT: invalid page subheader pointer.", { format: "SAS7BDAT", code: "INVALID_SUBHEADER_POINTER", offset: p.sourceOffset, section: "page-subheader-pointer" });
}
function readHeader(input, options) {
    checked(input, 0, 164, "file header", 0, "file-header");
    const magic = input.subarray(0, 32);
    if (!MAGIC.every((x, i) => magic[i] === x) && !ALT_MAGIC.every((x, i) => magic[i] === x))
        throw new BinaryFormatSyntaxError("SAS7BDAT: invalid file signature.", { format: "SAS7BDAT", code: "INVALID_SIGNATURE", offset: 0, section: "file-header" });
    // the two alignment marks are 0x22 or 0x33 in the files of SAS and haven; another value (0x32 in a SAS Viya example)
    // is a layout this reader does not know, which it would read as garbage: stop, as haven does (experiments/io136-log.md, 7)
    for (const at of [32, 35]) {
        if (input[at] !== 0x22 && input[at] !== 0x33) {
            throw new BinaryFormatSyntaxError(`SAS7BDAT: unsupported header layout (byte ${at} is 0x${input[at].toString(16)}, not 0x22 or 0x33).`, { format: "SAS7BDAT", code: "UNSUPPORTED_HEADER_LAYOUT", offset: at, section: "file-header" });
        }
    }
    const is64 = input[32] === 0x33;
    const pad = input[35] === 0x33 ? 4 : 0;
    const le = input[37] === 1;
    if (!le && input[37] !== 0)
        throw new BinaryFormatSyntaxError("SAS7BDAT: invalid byte-order marker.", { format: "SAS7BDAT", code: "INVALID_BYTE_ORDER_MARKER", offset: 37, section: "file-header" });
    // the character set code is byte 70 of the header (byte 47 is 0 in the files of SAS and haven; experiments/io136-log.md, 3)
    const encodingCode = input[70];
    const { decoder, name } = decoderFor(encodingCode, options.encoding);
    const start = 164 + pad;
    checked(input, start, 48, "file header fields", 0, "file-header");
    const headerSize = u32(input, start + 32, le), pageSize = u32(input, start + 36, le);
    const pageCount = is64 ? u64(input, start + 40, le, start + 40, "file-header") : u32(input, start + 40, le);
    const expectedHeader = is64 ? 8192 : 1024;
    if (headerSize < expectedHeader || headerSize > 16 * 1024 * 1024 || pageSize < 1024 || pageSize > 16 * 1024 * 1024)
        throw new BinaryFormatSyntaxError("SAS7BDAT: implausible header or page size.", { format: "SAS7BDAT", code: "INVALID_HEADER_DIMENSIONS", offset: start + 32, section: "file-header" });
    if (pageCount > (options.maxPages ?? 1_000_000))
        throw new BinaryFormatRangeError("SAS7BDAT: page count exceeds configured limit.", { format: "SAS7BDAT", code: "PAGE_LIMIT", offset: start + 40, section: "file-header" });
    if (headerSize + pageCount * pageSize > input.length)
        throw new BinaryFormatRangeError("SAS7BDAT: declared pages exceed file length.", { format: "SAS7BDAT", code: "TRUNCATED_PAGE_DATA", offset: input.length, section: "pages" });
    const pageHeaderSize = is64 ? 40 : 24, pointerSize = is64 ? 24 : 12, sigSize = is64 ? 8 : 4;
    return { is64, le, headerSize, pageSize, pageCount, pageHeaderSize, pointerSize, sigSize, decoder, encoding: name, encodingDeclared: encodingCode !== 0, declaresUtf8: encodingCode === 20,
        tableName: decoder.decode(input.subarray(92, 124)).replace(/[\0 ]+$/g, "") };
}
function readPages(input, h) {
    const pages = [];
    for (let i = 0; i < h.pageCount; i++) {
        const start = h.headerSize + i * h.pageSize, b = input.subarray(start, start + h.pageSize);
        checked(b, h.pageHeaderSize - 8, 8, "page header", start, "page-header");
        const type = u16(b, h.pageHeaderSize - 8, h.le);
        const rowCount = (type & 0x0f00) === 0x0100 ? u16(b, h.pageHeaderSize - 6, h.le) : 0;
        const unused = h.is64 ? u64(b, 24, h.le, start, "page-header") : u32(b, 12, h.le);
        const count = (type & 0x0f00) === 0x0100 || (type & 0x9000) === 0x9000 ? 0 : u16(b, h.pageHeaderSize - 4, h.le);
        if (h.pageHeaderSize + count * h.pointerSize > b.length)
            throw new BinaryFormatRangeError("SAS7BDAT: subheader pointer table exceeds page.", { format: "SAS7BDAT", code: "TRUNCATED_POINTER_TABLE", offset: start + h.pageHeaderSize - 4, section: "page-header" });
        const pointers = [];
        for (let j = 0; j < count; j++)
            pointers.push({ ...parsePointer(b, h.pageHeaderSize + j * h.pointerSize, h.is64, h.le, start), sourceOffset: start + h.pageHeaderSize + j * h.pointerSize });
        const minimumPayloadOffset = h.pageHeaderSize + count * h.pointerSize;
        for (const pointer of pointers) {
            if (pointer.length > 0 && pointer.compression === COMPRESSION.none &&
                (!Number.isSafeInteger(pointer.offset) || !Number.isSafeInteger(pointer.length) ||
                    pointer.offset < minimumPayloadOffset || pointer.length > b.length ||
                    pointer.offset > b.length - pointer.length)) {
                throw new BinaryFormatSyntaxError("SAS7BDAT: invalid subheader or row-data pointer.", {
                    format: "SAS7BDAT", code: "INVALID_SUBHEADER_POINTER",
                    offset: pointer.sourceOffset, section: "page-subheader-pointer"
                });
            }
        }
        pages.push({ bytes: b, sourceOffset: start, type, pointers, rowCount, unused });
    }
    return pages;
}
function metadataPages(pages) {
    const ordered = [];
    let lastExamined = pages.length;
    for (let i = 0; i < pages.length; i++) {
        const page = pages[i];
        if ((page.type & 0x0f00) === 0x0100) {
            lastExamined = i;
            break;
        }
        if ((page.type & 0x9000) === 0x9000)
            continue;
        ordered.push(page);
    }
    let amdCount = 0;
    for (let i = pages.length - 1; i > lastExamined; i--) {
        const page = pages[i];
        if ((page.type & 0x0f00) === 0x0100) {
            if (amdCount > 0)
                break;
            continue;
        }
        if ((page.type & 0x9000) === 0x9000)
            continue;
        ordered.push(page);
        amdCount++;
    }
    return ordered;
}
function parseMetadata(pages, h, maxColumns) {
    const orderedPages = metadataPages(pages);
    const blobs = [];
    // Text blobs are collected before any references are resolved.
    for (const page of orderedPages) {
        if ((page.type & 0x0f00) === 0x0100 || (page.type & 0x9000) === 0x9000)
            continue;
        const min = h.pageHeaderSize + page.pointers.length * h.pointerSize;
        for (const p of page.pointers) {
            if (!p.length || p.compression !== COMPRESSION.none || p.offset + p.length > page.bytes.length)
                continue;
            if (p.offset < min)
                continue;
            if (subheaderType(page.bytes, p.offset, h.is64, h.le) === "text") {
                const b = page.bytes.subarray(p.offset, p.offset + p.length), sig = h.sigSize;
                if (b.length < sig + 2)
                    throw new BinaryFormatRangeError("SAS7BDAT: truncated column-text subheader.", { format: "SAS7BDAT", code: "TRUNCATED_COLUMN_TEXT_SUBHEADER", offset: page.sourceOffset + p.offset, section: "column-text-subheader" });
                const remainder = u16(b, sig, h.le);
                if (remainder !== b.length - (4 + 2 * sig))
                    throw new BinaryFormatSyntaxError("SAS7BDAT: invalid column-text subheader length.", { format: "SAS7BDAT", code: "INVALID_COLUMN_TEXT_LENGTH", offset: page.sourceOffset + p.offset + sig, section: "column-text-subheader" });
                blobs.push(b.subarray(sig).slice());
            }
        }
    }
    const cols = [];
    let declaredRows = 0, deletedRows = 0, rowLength = 0, pageRows = 0;
    let nameIndex = 0, attrIndex = 0, formatIndex = 0;
    let compression = "none", fileLabel = "";
    for (const page of orderedPages) {
        if ((page.type & 0x0f00) === 0x0100 || (page.type & 0x9000) === 0x9000)
            continue;
        const min = h.pageHeaderSize + page.pointers.length * h.pointerSize;
        for (const p of page.pointers) {
            if (!p.length || p.compression !== COMPRESSION.none || p.offset + p.length > page.bytes.length || p.offset < min)
                continue;
            const b = page.bytes.subarray(p.offset, p.offset + p.length);
            const kind = subheaderType(b, 0, h.is64, h.le);
            if (kind === "row") {
                const minLen = h.is64 ? 250 : 190;
                if (b.length < minLen)
                    throw new BinaryFormatRangeError("SAS7BDAT: truncated row-size subheader.", { format: "SAS7BDAT", code: "TRUNCATED_ROW_SIZE_SUBHEADER", offset: page.sourceOffset + p.offset, section: "row-size-subheader" });
                rowLength = h.is64 ? u64(b, 40, h.le, page.sourceOffset + p.offset + 40, "row-size-subheader") : u32(b, 20, h.le);
                declaredRows = h.is64 ? u64(b, 48, h.le, page.sourceOffset + p.offset + 48, "row-size-subheader") : u32(b, 24, h.le);
                deletedRows = h.is64 ? u64(b, 56, h.le, page.sourceOffset + p.offset + 56, "row-size-subheader") : u32(b, 28, h.le);
                pageRows = h.is64 ? u64(b, 120, h.le, page.sourceOffset + p.offset + 120, "row-size-subheader") : u32(b, 60, h.le);
                fileLabel = decodeRef(textRef(b, b.length - 130, h.le), blobs, h.decoder);
                const comp = decodeRef(textRef(b, b.length - 118, h.le), blobs, h.decoder);
                if (comp.startsWith("SASYZCR2"))
                    compression = "RDC";
                else if (comp.startsWith("SASYZCRL"))
                    compression = "RLE";
            }
            else if (kind === "columns") {
                const n = h.is64 ? u64(b, 8, h.le, page.sourceOffset + p.offset + 8, "column-size-subheader") : u32(b, 4, h.le);
                if (!Number.isSafeInteger(n) || n < 1 || n > maxColumns)
                    throw new BinaryFormatRangeError("SAS7BDAT: invalid column count.", { format: "SAS7BDAT", code: "INVALID_COLUMN_COUNT", offset: page.sourceOffset + p.offset + (h.is64 ? 8 : 4), section: "column-size-subheader" });
                if (cols.length && cols.length !== n)
                    throw new BinaryFormatSyntaxError("SAS7BDAT: conflicting column-size subheaders.", { format: "SAS7BDAT", code: "CONFLICTING_COLUMN_COUNTS", offset: page.sourceOffset + p.offset, section: "column-size-subheader" });
                while (cols.length < n)
                    cols.push({ nameRef: { index: 0, offset: 0, length: 0 }, labelRef: { index: 0, offset: 0, length: 0 }, formatRef: { index: 0, offset: 0, length: 0 }, informatRef: { index: 0, offset: 0, length: 0 }, offset: 0, width: 0, type: 0, formatWidth: 0, formatDigits: 0, informatWidth: 0, informatDigits: 0, attributeOffset: 0, columnOffsetField: 0, widthFieldOffset: 0 });
            }
            else if (kind === "names") {
                const cmax = Math.floor((b.length - (h.is64 ? 28 : 20)) / 8), off = h.sigSize + 8;
                for (let i = 0; i < cmax; i++) {
                    const index = nameIndex++;
                    if (index >= cols.length)
                        throw new BinaryFormatSyntaxError("SAS7BDAT: column-name count exceeds declared columns.", { format: "SAS7BDAT", code: "EXCESS_COLUMN_NAME_ENTRIES", offset: page.sourceOffset + p.offset + off + i * 8, section: "column-name-subheader" });
                    cols[index].nameRef = textRef(b, off + i * 8, h.le);
                }
            }
            else if (kind === "attrs") {
                const stride = h.is64 ? 16 : 12, cmax = Math.floor((b.length - (h.is64 ? 28 : 20)) / stride), off = h.sigSize + 8;
                for (let i = 0; i < cmax; i++) {
                    const c = cols[attrIndex++];
                    if (!c)
                        throw new BinaryFormatSyntaxError("SAS7BDAT: column-attribute count exceeds declared columns.", { format: "SAS7BDAT", code: "EXCESS_COLUMN_ATTRIBUTE_ENTRIES", offset: page.sourceOffset + p.offset + off + i * stride, section: "column-attribute-subheader" });
                    const at = off + i * stride, base = h.is64 ? 8 : 4;
                    c.attributeOffset = page.sourceOffset + p.offset + at;
                    c.columnOffsetField = page.sourceOffset + p.offset + at;
                    c.widthFieldOffset = page.sourceOffset + p.offset + at + base;
                    c.offset = h.is64 ? u64(b, at, h.le, page.sourceOffset + p.offset + at, "column-attributes") : u32(b, at, h.le);
                    c.width = u32(b, at + base, h.le);
                    const type = b[at + base + 6];
                    if (type !== 1 && type !== 2)
                        throw new BinaryFormatSyntaxError("SAS7BDAT: unknown column type.", { format: "SAS7BDAT", code: "UNKNOWN_COLUMN_TYPE", offset: page.sourceOffset + p.offset + at + base + 6, section: "column-attributes" });
                    c.type = type;
                }
            }
            else if (kind === "format") {
                const c = cols[formatIndex++];
                if (!c)
                    throw new BinaryFormatSyntaxError("SAS7BDAT: column-format count exceeds declared columns.", { format: "SAS7BDAT", code: "EXCESS_COLUMN_FORMAT_ENTRIES", offset: page.sourceOffset + p.offset, section: "column-format-subheader" });
                const base = h.is64 ? 24 : 12, ref = h.is64 ? 40 : 28;
                c.formatWidth = u16(b, base, h.le);
                c.formatDigits = u16(b, base + 2, h.le);
                c.informatWidth = u16(b, base + 4, h.le);
                c.informatDigits = u16(b, base + 6, h.le);
                c.informatRef = textRef(b, ref, h.le);
                c.formatRef = textRef(b, ref + 6, h.le);
                c.labelRef = textRef(b, ref + 12, h.le);
            }
        }
    }
    if (!rowLength || rowLength > 16 * 1024 * 1024 || !cols.length)
        throw new BinaryFormatSyntaxError("SAS7BDAT: required row-size or column-size metadata is missing or implausible.", { format: "SAS7BDAT", code: "MISSING_OR_IMPLAUSIBLE_LAYOUT_METADATA", section: "dataset-metadata" });
    for (const c of cols) {
        if (!c.width || c.offset + c.width > rowLength) {
            throw new BinaryFormatSyntaxError("SAS7BDAT: invalid column offset or width.", {
                format: "SAS7BDAT", code: "INVALID_COLUMN_LAYOUT",
                offset: c.columnOffsetField, section: "column-attributes"
            });
        }
        if (c.type === 1 && (c.width < 3 || c.width > 8)) {
            throw new BinaryFormatSyntaxError("SAS7BDAT: invalid numeric storage width.", {
                format: "SAS7BDAT", code: "INVALID_NUMERIC_STORAGE_WIDTH",
                offset: c.widthFieldOffset, section: "column-attributes"
            });
        }
        if (c.type === 2 && c.width > 32767) {
            throw new BinaryFormatRangeError("SAS7BDAT: string storage width exceeds the supported limit.", {
                format: "SAS7BDAT", code: "STRING_STORAGE_WIDTH_LIMIT",
                offset: c.widthFieldOffset, section: "column-attributes"
            });
        }
    }
    return { blobs, cols, rowLength, declaredRows, deletedRows, pageRows, compression, fileLabel };
}
function fmt(ref, width, digits, blobs, decoder) {
    let name = decodeRef(ref, blobs, decoder);
    if (name.includes("."))
        return name;
    if (width || digits)
        name += digits ? `${width}.${digits}` : `${width}.`;
    return name;
}
function numeric(bytes, le) {
    if (bytes.length < 1 || bytes.length > 8)
        throw new BinaryFormatRangeError("SAS7BDAT: invalid numeric storage width.", { format: "SAS7BDAT", code: "INVALID_NUMERIC_STORAGE_WIDTH", section: "numeric-field" });
    const full = new Uint8Array(8);
    // SAS stores the leading bytes of the IEEE representation; omitted
    // low-significance bytes are zero-filled at the end of the byte stream.
    if (le)
        full.set(bytes, 8 - bytes.length);
    else
        full.set(bytes, 0);
    const v = new DataView(full.buffer).getFloat64(0, le);
    return Number.isNaN(v) ? NaN : v;
}
function decodeRow(row, cols, h) {
    return cols.map(c => {
        const field = row.subarray(c.offset, c.offset + c.width);
        if (c.type === 1) {
            const n = numeric(field, h.le);
            return Number.isNaN(n) ? null : n;
        }
        return h.decoder.decode(field).replace(/[ \0]+$/g, "");
    });
}
function bitmapDeleted(bitmap, index) {
    return (bitmap[Math.floor(index / 8)] & (1 << (7 - index % 8))) !== 0;
}
function expandRow(input, length, compression) {
    return compression === "RDC" ? decompressSasRdc(input, length) : decompressSasRle(input, length);
}
/** Read a SAS7BDAT data set from an ArrayBuffer or typed-array view. */
export function readSas7bdat(input, options = {}) {
    const bytes = input instanceof ArrayBuffer ? new Uint8Array(input) : new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
    const maxRows = options.maxRows ?? 10_000_000, maxColumns = options.maxColumns ?? 100_000;
    const maxDataBytes = options.maxDataBytes ?? 512 * 1024 * 1024, maxPageSize = options.maxPageSize ?? 16 * 1024 * 1024;
    const maxPages = options.maxPages ?? 1_000_000;
    for (const [name, n] of Object.entries({ maxRows, maxColumns, maxDataBytes, maxPageSize, maxPages }))
        if (!Number.isSafeInteger(n) || n < 0)
            throw new TypeError(`SAS7BDAT: ${name} must be a nonnegative safe integer.`);
    if (maxColumns < 1 || maxColumns > 100_000 || maxPageSize < 1024 || maxPages < 1)
        throw new TypeError("SAS7BDAT: maxColumns, maxPageSize, and maxPages must be within their permitted option ranges.");
    const h = readHeader(bytes, options);
    if (h.pageSize > maxPageSize)
        throw new BinaryFormatRangeError("SAS7BDAT: page size exceeds configured limit.", { format: "SAS7BDAT", code: "PAGE_SIZE_LIMIT", offset: 200, section: "file-header" });
    const pages = readPages(bytes, h);
    const m = parseMetadata(pages, h, maxColumns);
    if (m.declaredRows > maxRows)
        throw new BinaryFormatRangeError("SAS7BDAT: declared row count exceeds configured limit.", { format: "SAS7BDAT", code: "DECLARED_ROW_LIMIT", section: "dataset-metadata" });
    if (!Number.isSafeInteger(m.declaredRows * m.rowLength) || m.declaredRows * m.rowLength > maxDataBytes)
        throw new BinaryFormatRangeError("SAS7BDAT: declared data size exceeds configured limit.", { format: "SAS7BDAT", code: "DECLARED_DATA_SIZE_LIMIT", section: "dataset-metadata" });
    const variables = m.cols.map(c => ({
        name: decodeRef(c.nameRef, m.blobs, h.decoder), label: decodeRef(c.labelRef, m.blobs, h.decoder),
        type: c.type === 1 ? "numeric" : "string", width: c.width,
        format: fmt(c.formatRef, c.formatWidth, c.formatDigits, m.blobs, h.decoder),
        informat: fmt(c.informatRef, c.informatWidth, c.informatDigits, m.blobs, h.decoder)
    }));
    const names = variables.map(v => v.name);
    // (SAS names ignore case; only ASCII letters are folded. Names read as windows-1252 may still be bytes to be decoded
    // ("auto"), where 83 41 and 83 61 are two kana of Shift_JIS: beyond ASCII they are compared as they are)
    const raw = h.decoder.encoding === "windows-1252";
    if (names.some(n => !n) || new Set(names.map(n => raw && /[^\x00-\x7f]/.test(n) ? n : n.replace(/[A-Z]/g, c => c.toLowerCase()))).size !== names.length)
        throw new BinaryFormatSyntaxError("SAS7BDAT: empty or duplicate variable names.", { format: "SAS7BDAT", code: "INVALID_VARIABLE_NAMES", section: "variable-metadata" });
    const columns = Object.fromEntries(names.map(n => [n, []]));
    let decoded = 0, deleted = 0, totalBytes = 0;
    const append = (row, sourceOffset) => { if (row.length !== m.rowLength)
        throw new BinaryFormatSyntaxError("SAS7BDAT: decoded row width does not match row-size metadata.", { format: "SAS7BDAT", code: "DECODED_ROW_WIDTH_MISMATCH", offset: sourceOffset, section: "row-data", record: decoded + 1 }); if (decoded >= maxRows)
        throw new BinaryFormatRangeError("SAS7BDAT: row count exceeds configured limit.", { format: "SAS7BDAT", code: "DECODED_ROW_LIMIT", offset: sourceOffset, section: "row-data", record: decoded + 1 }); totalBytes += m.rowLength; if (totalBytes > maxDataBytes)
        throw new BinaryFormatRangeError("SAS7BDAT: decoded data exceeds configured byte limit.", { format: "SAS7BDAT", code: "DECODED_DATA_SIZE_LIMIT", offset: sourceOffset, section: "row-data", record: decoded + 1 }); const vals = decodeRow(row, m.cols, h); for (let i = 0; i < names.length; i++)
        columns[names[i]].push(vals[i]); decoded++; };
    const parseCompressed = (p, page) => {
        checked(page.bytes, p.offset, p.length, "compressed row pointer", page.sourceOffset, "compressed-row-payload");
        const src = page.bytes.subarray(p.offset, p.offset + p.length);
        append(expandRow(src, m.rowLength, m.compression === "none" ? "RLE" : m.compression));
    };
    for (let pi = 0; pi < pages.length; pi++) {
        const page = pages[pi], type = page.type & 0x0f00;
        if (type === 0x0100) {
            const start = h.pageHeaderSize, rows = page.rowCount;
            const rowBytes = rows * m.rowLength;
            checked(page.bytes, start, rowBytes, "data page rows", page.sourceOffset, "data-page-rows");
            const deletedFlag = (page.type & 0x0080) !== 0;
            let bitmap, bitmapRows = 0;
            if (deletedFlag) {
                bitmapRows = Math.min(rows, m.declaredRows);
                const bitmapOffset = start + bitmapRows * m.rowLength + page.unused;
                const bitmapLength = Math.ceil(bitmapRows / 8);
                checked(page.bytes, bitmapOffset, bitmapLength, "deleted-row bitmap", page.sourceOffset, "deleted-row-bitmap");
                bitmap = page.bytes.subarray(bitmapOffset, bitmapOffset + bitmapLength);
            }
            for (let r = 0; r < rows; r++) {
                const row = page.bytes.subarray(start + r * m.rowLength, start + (r + 1) * m.rowLength);
                if (bitmap && r >= bitmapRows)
                    throw new BinaryFormatSyntaxError("SAS7BDAT: deleted-row bitmap does not cover every row.", { format: "SAS7BDAT", code: "INCOMPLETE_DELETED_ROW_BITMAP", offset: page.sourceOffset + start + r * m.rowLength, section: "deleted-row-bitmap", record: r + 1 });
                if (bitmap && bitmapDeleted(bitmap, r)) {
                    deleted++;
                    continue;
                }
                append(row, page.sourceOffset + start + r * m.rowLength);
            }
        }
        else if (type !== 0x0100 && (page.type & 0x9000) !== 0x9000) {
            for (const p of page.pointers) {
                if (!p.length || p.compression === COMPRESSION.trunc || p.compression === COMPRESSION.deleted) {
                    if (p.compression === COMPRESSION.deleted)
                        deleted++;
                    continue;
                }
                if (p.compression === COMPRESSION.reference) {
                    const refPage = p.offset - 1, refIndex = p.length - 1;
                    const target = pages[refPage];
                    if (!target || refIndex >= target.pointers.length)
                        throw new BinaryFormatSyntaxError("SAS7BDAT: invalid moved-row reference.", { format: "SAS7BDAT", code: "INVALID_MOVED_ROW_REFERENCE", offset: p.sourceOffset, section: "moved-row-pointer" });
                    const rp = target.pointers[refIndex];
                    if (!rp)
                        throw new BinaryFormatSyntaxError("SAS7BDAT: moved-row reference points to a missing pointer.", { format: "SAS7BDAT", code: "MISSING_MOVED_ROW_POINTER", offset: p.sourceOffset, section: "moved-row-pointer" });
                    if (rp.compression === COMPRESSION.noneMoved) {
                        if (!rp.compressedData || rp.offset + rp.length > target.bytes.length || rp.length !== m.rowLength)
                            throw new BinaryFormatSyntaxError("SAS7BDAT: invalid moved-row data pointer.", { format: "SAS7BDAT", code: "INVALID_MOVED_ROW_DATA_POINTER", offset: rp.sourceOffset, section: "moved-row-pointer" });
                        const data = target.bytes.subarray(rp.offset, rp.offset + rp.length);
                        append(data, target.sourceOffset + rp.offset);
                    }
                    else if (rp.compression === COMPRESSION.rowMoved) {
                        if (rp.offset + rp.length > target.bytes.length)
                            throw new BinaryFormatSyntaxError("SAS7BDAT: invalid compressed moved-row pointer.", { format: "SAS7BDAT", code: "INVALID_COMPRESSED_MOVED_ROW_POINTER", offset: rp.sourceOffset, section: "moved-row-pointer" });
                        parseCompressed(rp, target);
                    }
                    else
                        throw new BinaryFormatSyntaxError("SAS7BDAT: unsupported moved-row pointer.", { format: "SAS7BDAT", code: "UNSUPPORTED_MOVED_ROW_POINTER", offset: rp.sourceOffset, section: "moved-row-pointer" });
                }
                else if (p.compression === COMPRESSION.none && p.compressedData) {
                    // A set data flag is also used on metadata subheader pointers in
                    // mixed pages. Only opaque payloads, not recognized subheaders,
                    // represent a directly stored row here.
                    if (subheaderType(page.bytes, p.offset, h.is64, h.le) !== "data")
                        continue;
                    const data = page.bytes.subarray(p.offset, p.offset + p.length);
                    if (p.length !== m.rowLength)
                        throw new BinaryFormatSyntaxError("SAS7BDAT: row width mismatch.", { format: "SAS7BDAT", code: "ROW_WIDTH_MISMATCH", offset: p.sourceOffset, section: "row-pointer" });
                    append(data, page.sourceOffset + p.offset);
                }
                else if (p.compression === COMPRESSION.row)
                    parseCompressed(p, page);
                else if (p.compression === COMPRESSION.noneMoved || p.compression === COMPRESSION.rowMoved || p.compression === COMPRESSION.noneUnreferenced || p.compression === COMPRESSION.rowUnreferenced) {
                    // Moved rows are emitted through their reference entry, not twice.
                }
                else if (p.compression !== COMPRESSION.none)
                    throw new BinaryFormatSyntaxError(`SAS7BDAT: unsupported page compression marker ${p.compression}.`, { format: "SAS7BDAT", code: "UNSUPPORTED_PAGE_COMPRESSION_MARKER", offset: p.sourceOffset + (h.is64 ? 16 : 8), section: "page-subheader-pointer" });
            }
            if (type === 0x0200 && m.pageRows > 0) {
                let dataOffset = h.pageHeaderSize + page.pointers.length * h.pointerSize;
                if (dataOffset % 8 === 4 && dataOffset + 4 <= page.bytes.length) {
                    const pad = page.bytes.subarray(dataOffset, dataOffset + 4);
                    if (pad.every(v => v === 0) || pad.every(v => v === 0x20))
                        dataOffset += 4;
                }
                // page_row_count is the page capacity; the final page may contain
                // fewer observations than that capacity (notably when total_rows is
                // small). Never decode beyond the file header's declared row count.
                const remainingRows = Math.max(0, m.declaredRows - decoded - deleted);
                const rowsOnPage = Math.min(m.pageRows, remainingRows);
                const dataLength = rowsOnPage * m.rowLength;
                checked(page.bytes, dataOffset, dataLength, "mixed-page row data", page.sourceOffset, "mixed-page-row-data");
                let bitmap, bitmapRows = 0;
                if ((page.type & 0x0080) !== 0) {
                    bitmapRows = rowsOnPage;
                    const bitmapOffset = dataOffset + bitmapRows * m.rowLength + page.unused;
                    const bitmapLength = Math.ceil(bitmapRows / 8);
                    checked(page.bytes, bitmapOffset, bitmapLength, "mixed-page deleted-row bitmap", page.sourceOffset, "mixed-page-deleted-row-bitmap");
                    bitmap = page.bytes.subarray(bitmapOffset, bitmapOffset + bitmapLength);
                }
                for (let r = 0; r < rowsOnPage; r++) {
                    const row = page.bytes.subarray(dataOffset + r * m.rowLength, dataOffset + (r + 1) * m.rowLength);
                    if (bitmap && r >= bitmapRows)
                        throw new BinaryFormatSyntaxError("SAS7BDAT: mixed-page deleted-row bitmap does not cover every row.", { format: "SAS7BDAT", code: "INCOMPLETE_MIXED_PAGE_DELETED_BITMAP", offset: page.sourceOffset + dataOffset + r * m.rowLength, section: "deleted-row-bitmap", record: r + 1 });
                    if (bitmap && bitmapDeleted(bitmap, r))
                        deleted++;
                    else
                        append(row, page.sourceOffset + dataOffset + r * m.rowLength);
                }
            }
        }
    }
    const declaredLive = m.declaredRows - m.deletedRows;
    if (deleted !== m.deletedRows)
        throw new BinaryFormatRangeError(`SAS7BDAT: found ${deleted} deleted rows; header declares ${m.deletedRows}.`, { format: "SAS7BDAT", code: "DELETED_ROW_COUNT_MISMATCH", section: "dataset-row-counts" });
    if (declaredLive >= 0 && decoded !== declaredLive)
        throw new BinaryFormatRangeError(`SAS7BDAT: decoded ${decoded} live rows; header declares ${declaredLive}.`, { format: "SAS7BDAT", code: "LIVE_ROW_COUNT_MISMATCH", section: "dataset-row-counts" });
    return { names, columns, nrow: decoded, ncol: names.length, metadata: {
            format: "SAS7BDAT", tableName: h.tableName, fileLabel: m.fileLabel, encoding: h.encoding, encodingDeclared: h.encodingDeclared, declaresUtf8: h.declaresUtf8,
            byteOrder: h.le ? "little" : "big", bitness: h.is64 ? 64 : 32, compression: m.compression,
            declaredRows: m.declaredRows, deletedRows: m.deletedRows, variables
        } };
}
