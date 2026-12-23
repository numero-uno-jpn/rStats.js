import type { DataValue, ImportMetadata, ImportResult } from "./types.js";
import type { BinaryBufferInput } from "./binary.js";
import { BinaryFormatRangeError, BinaryFormatSyntaxError } from "./errors.js";
import { inflateRaw } from "./inflate.js";

/** A cell as the sheet holds it, for the readxl layer (src/io/readxl.ts) */
export type XlsxRawCell =
  | { readonly kind: "number"; readonly value: number; readonly raw: string }
  | { readonly kind: "date"; readonly value: number; readonly raw: string }
  | { readonly kind: "text"; readonly value: string; readonly raw: string }
  | { readonly kind: "bool"; readonly value: boolean; readonly raw: string }
  | { readonly kind: "error"; readonly value: string; readonly raw: string };

/** The cells of one sheet (row number from 1 to the columns from 0 to their cells) and the workbook's sheets */
export interface XlsxCells {
  readonly sheetNames: readonly string[];
  readonly sheetName: string;
  readonly dateSystem: "1900" | "1904";
  readonly cells: ReadonlyMap<number, ReadonlyMap<number, XlsxRawCell>>;
}

export interface ReadXlsxOptions {
  /** Worksheet name or one-based worksheet index. Defaults to the first sheet. */
  sheet?: string | number;
  /** Use the first nonempty worksheet row as column names. Defaults to true. */
  header?: boolean;
  /** Convert cells with recognized date/time number formats to ISO-like strings. Defaults to "iso". */
  dates?: "iso" | "serial";
  /** Maximum worksheet rows accepted. Defaults to 1,048,576; Excel's hard limit is enforced. */
  maxRows?: number;
  /** Maximum parsed cells. Defaults to 10 million. */
  maxCells?: number;
  /** Maximum worksheet columns accepted. Defaults to 16,384; Excel's hard limit is enforced. */
  maxColumns?: number;
  /** Maximum ZIP entries. Defaults to 10,000. */
  maxZipEntries?: number;
  /** Maximum uncompressed size of one ZIP entry. Defaults to 128 MiB. */
  maxEntrySize?: number;
  /** Maximum total uncompressed ZIP size. Defaults to 512 MiB. */
  maxTotalUncompressedSize?: number;
}

export interface XlsxMetadata extends ImportMetadata {
  readonly format: "XLSX";
  readonly sheetName: string;
  readonly sheetPath: string;
  readonly dateSystem: "1900" | "1904";
  readonly sharedStringCount: number;
  readonly sheetCount: number;
  readonly mergedRanges: readonly string[];
}

export interface XlsxDataFrame extends ImportResult<XlsxMetadata> {
  readonly metadata: XlsxMetadata;
}

interface ZipEntry {
  readonly name: string;
  readonly method: number;
  readonly flags: number;
  readonly crc: number;
  readonly compressedSize: number;
  readonly uncompressedSize: number;
  readonly localOffset: number;
  readonly zip64Sizes: boolean;
}

interface DateFormat {
  readonly date: boolean;
  readonly time: boolean;
}

const ZIP_EOCD = 0x06054b50;
const ZIP64_EOCD = 0x06064b50;
const ZIP64_LOCATOR = 0x07064b50;
const ZIP_CENTRAL = 0x02014b50;
const ZIP_LOCAL = 0x04034b50;
const DEFAULT_MAX_ENTRY_SIZE = 128 * 1024 * 1024;
const DEFAULT_MAX_TOTAL_SIZE = 512 * 1024 * 1024;
const DEFAULT_MAX_ENTRIES = 10_000;

function bytesOf(input: BinaryBufferInput): Uint8Array {
  return input instanceof ArrayBuffer
    ? new Uint8Array(input)
    : new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
}

function u16le(bytes: Uint8Array, offset: number): number {
  return bytes[offset]! + bytes[offset + 1]! * 0x100;
}

function u32le(bytes: Uint8Array, offset: number): number {
  return bytes[offset]! + bytes[offset + 1]! * 0x100 +
    bytes[offset + 2]! * 0x10000 + bytes[offset + 3]! * 0x1000000;
}

function u64le(bytes: Uint8Array, offset: number): bigint {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getBigUint64(offset, true);
}

function zipSyntax(message: string, code: string, offset: number, section: string): BinaryFormatSyntaxError {
  return new BinaryFormatSyntaxError(message, { format: "XLSX", code, offset, section });
}

function safeZipNumber(value: bigint, label: string, offset?: number, section = "zip64"): number {
  if (value > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new BinaryFormatRangeError(`XLSX: ${label} exceeds the safe integer range.`, {
      format: "XLSX", code: "ZIP64_UNSAFE_INTEGER", offset, section
    });
  }
  return Number(value);
}

function parseZip64Extra(
  bytes: Uint8Array,
  offset: number,
  length: number,
  needs: { uncompressed: boolean; compressed: boolean; localOffset: boolean; diskStart: boolean },
  section = "central-directory-extra"
): { uncompressed?: bigint; compressed?: bigint; localOffset?: bigint; diskStart?: number } {
  let cursor = offset;
  const end = offset + length;
  let payload: { start: number; length: number } | null = null;
  while (cursor < end) {
    if (end - cursor < 4) throw zipSyntax("XLSX: truncated ZIP extra-field header.", "TRUNCATED_ZIP_EXTRA_HEADER", cursor, section);
    const id = u16le(bytes, cursor);
    const size = u16le(bytes, cursor + 2);
    cursor += 4;
    if (size > end - cursor) throw zipSyntax("XLSX: truncated ZIP extra-field payload.", "TRUNCATED_ZIP_EXTRA_PAYLOAD", cursor, section);
    if (id === 0x0001) {
      if (payload !== null) throw zipSyntax("XLSX: duplicate ZIP64 extended information extra field.", "DUPLICATE_ZIP64_EXTRA_FIELD", cursor - 4, section);
      payload = { start: cursor, length: size };
    }
    cursor += size;
  }
  const required = needs.uncompressed || needs.compressed || needs.localOffset || needs.diskStart;
  if (!payload) {
    if (required) throw zipSyntax("XLSX: ZIP64 entry is missing its extended information extra field.", "MISSING_ZIP64_EXTRA_FIELD", offset, section);
    return {};
  }
  let position = payload.start;
  const payloadEnd = payload.start + payload.length;
  const read64 = (label: string): bigint => {
    if (position + 8 > payloadEnd) throw zipSyntax(`XLSX: truncated ZIP64 ${label}.`, "TRUNCATED_ZIP64_EXTRA_VALUE", position, section);
    const value = u64le(bytes, position);
    position += 8;
    return value;
  };
  const result: { uncompressed?: bigint; compressed?: bigint; localOffset?: bigint; diskStart?: number } = {};
  if (needs.uncompressed) result.uncompressed = read64("uncompressed size");
  if (needs.compressed) result.compressed = read64("compressed size");
  if (needs.localOffset) result.localOffset = read64("local header offset");
  if (needs.diskStart) {
    if (position + 4 > payloadEnd) throw zipSyntax("XLSX: truncated ZIP64 disk-start number.", "TRUNCATED_ZIP64_DISK_START", position, section);
    result.diskStart = u32le(bytes, position);
    position += 4;
  }
  if (position !== payloadEnd) throw zipSyntax("XLSX: unexpected data in ZIP64 extended information extra field.", "UNEXPECTED_ZIP64_EXTRA_DATA", position, section);
  return result;
}

function requireRange(bytes: Uint8Array, offset: number, length: number, label: string): void {
  if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(length) ||
      offset < 0 || length < 0 || offset + length > bytes.length) {
    throw new BinaryFormatRangeError(`XLSX: truncated or invalid ${label} at byte offset ${offset}.`, { format: "XLSX", code: "INVALID_RANGE", offset: Number.isSafeInteger(offset) && offset >= 0 ? offset : undefined, section: label });
  }
}

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 0xff]!;
  return (crc ^ 0xffffffff) >>> 0;
}

function findEocd(bytes: Uint8Array): number {
  const lower = Math.max(0, bytes.length - 22 - 65_535);
  for (let offset = bytes.length - 22; offset >= lower; offset--) {
    if (u32le(bytes, offset) !== ZIP_EOCD) continue;
    const commentLength = u16le(bytes, offset + 20);
    if (offset + 22 + commentLength === bytes.length) return offset;
  }
  throw new BinaryFormatSyntaxError("XLSX: ZIP end-of-central-directory record was not found.", { format: "XLSX", code: "MISSING_END_RECORD", offset: bytes.length, section: "zip-end-record" });
}

function parseZipDirectory(bytes: Uint8Array, options: ReadXlsxOptions): Map<string, ZipEntry> {
  const eocd = findEocd(bytes);
  requireRange(bytes, eocd, 22, "ZIP end record");
  const diskNumber = u16le(bytes, eocd + 4);
  const centralDisk = u16le(bytes, eocd + 6);
  const entriesOnDisk32 = u16le(bytes, eocd + 8);
  const entryCount32 = u16le(bytes, eocd + 10);
  const centralSize32 = u32le(bytes, eocd + 12);
  const centralOffset32 = u32le(bytes, eocd + 16);
  const commentLength = u16le(bytes, eocd + 20);
  requireRange(bytes, eocd, 22 + commentLength, "ZIP comment");
  if (diskNumber !== 0 || centralDisk !== 0) {
    throw zipSyntax("XLSX: multi-disk ZIP archives are not supported.", "MULTI_DISK_ARCHIVE", eocd + 4, "zip-end-record");
  }

  const locatorOffset = eocd - 20;
  const hasZip64Locator = locatorOffset >= 0 && u32le(bytes, locatorOffset) === ZIP64_LOCATOR;
  const requiresZip64 = entriesOnDisk32 === 0xffff || entryCount32 === 0xffff ||
    centralSize32 === 0xffffffff || centralOffset32 === 0xffffffff;
  let entryCountBig: bigint;
  let centralSizeBig: bigint;
  let centralOffsetBig: bigint;
  let zip64Offset: number | null = null;

  if (hasZip64Locator) {
    requireRange(bytes, locatorOffset, 20, "ZIP64 end locator");
    const locatorView = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const zip64Disk = locatorView.getUint32(locatorOffset + 4, true);
    zip64Offset = safeZipNumber(u64le(bytes, locatorOffset + 8), "ZIP64 end record offset", locatorOffset + 8, "zip64-locator");
    const totalDisks = locatorView.getUint32(locatorOffset + 16, true);
    if (zip64Disk !== 0 || totalDisks !== 1) throw zipSyntax("XLSX: multi-disk ZIP64 archives are not supported.", "MULTI_DISK_ZIP64_ARCHIVE", locatorOffset + 4, "zip64-locator");
    requireRange(bytes, zip64Offset, 56, "ZIP64 end record");
    if (u32le(bytes, zip64Offset) !== ZIP64_EOCD) throw zipSyntax("XLSX: invalid ZIP64 end record signature.", "INVALID_ZIP64_EOCD_SIGNATURE", zip64Offset, "zip64-end-record");
    const recordSize = u64le(bytes, zip64Offset + 4);
    const availableRecordSize = BigInt(locatorOffset - zip64Offset - 12);
    if (availableRecordSize < 44n || recordSize !== availableRecordSize) {
      throw zipSyntax("XLSX: ZIP64 end record size does not match its locator.", "ZIP64_EOCD_SIZE_MISMATCH", zip64Offset + 4, "zip64-end-record");
    }
    const versionNeeded = u16le(bytes, zip64Offset + 14);
    if (versionNeeded > 45) throw zipSyntax("XLSX: unsupported ZIP64 end-record version.", "UNSUPPORTED_ZIP64_VERSION", zip64Offset + 14, "zip64-end-record");
    const zip64DiskNumber = u32le(bytes, zip64Offset + 16);
    const zip64CentralDisk = u32le(bytes, zip64Offset + 20);
    if (zip64DiskNumber !== 0 || zip64CentralDisk !== 0) {
      throw zipSyntax("XLSX: multi-disk ZIP64 archives are not supported.", "MULTI_DISK_ZIP64_ARCHIVE", zip64Offset + 16, "zip64-end-record");
    }
    const entriesOnDisk64 = u64le(bytes, zip64Offset + 24);
    entryCountBig = u64le(bytes, zip64Offset + 32);
    centralSizeBig = u64le(bytes, zip64Offset + 40);
    centralOffsetBig = u64le(bytes, zip64Offset + 48);
    if (entriesOnDisk64 !== entryCountBig) throw zipSyntax("XLSX: multi-disk ZIP64 entry counts are not supported.", "MULTI_DISK_ZIP64_COUNTS", zip64Offset + 24, "zip64-end-record");
    if (entriesOnDisk32 !== 0xffff && BigInt(entriesOnDisk32) !== entriesOnDisk64) {
      throw zipSyntax("XLSX: ZIP64 and classic entry counts disagree.", "ZIP64_ENTRY_COUNT_MISMATCH", zip64Offset + 24, "zip64-end-record");
    }
    if (entryCount32 !== 0xffff && BigInt(entryCount32) !== entryCountBig) {
      throw zipSyntax("XLSX: ZIP64 and classic entry counts disagree.", "ZIP64_ENTRY_COUNT_MISMATCH", zip64Offset + 32, "zip64-end-record");
    }
    if (centralSize32 !== 0xffffffff && BigInt(centralSize32) !== centralSizeBig) {
      throw zipSyntax("XLSX: ZIP64 and classic central-directory sizes disagree.", "ZIP64_CENTRAL_SIZE_MISMATCH", zip64Offset + 40, "zip64-end-record");
    }
    if (centralOffset32 !== 0xffffffff && BigInt(centralOffset32) !== centralOffsetBig) {
      throw zipSyntax("XLSX: ZIP64 and classic central-directory offsets disagree.", "ZIP64_CENTRAL_OFFSET_MISMATCH", zip64Offset + 48, "zip64-end-record");
    }
  } else {
    if (requiresZip64) throw zipSyntax("XLSX: ZIP64 end records are missing.", "MISSING_ZIP64_END_RECORDS", eocd, "zip-end-record");
    if (entriesOnDisk32 !== entryCount32) throw zipSyntax("XLSX: multi-disk ZIP archives are not supported.", "MULTI_DISK_ARCHIVE", eocd + 8, "zip-end-record");
    entryCountBig = BigInt(entryCount32);
    centralSizeBig = BigInt(centralSize32);
    centralOffsetBig = BigInt(centralOffset32);
  }

  const maxZipEntries = options.maxZipEntries ?? DEFAULT_MAX_ENTRIES;
  if (!Number.isSafeInteger(maxZipEntries) || maxZipEntries < 1) throw new TypeError("maxZipEntries must be a positive safe integer.");
  if (entryCountBig > BigInt(maxZipEntries)) {
    throw new BinaryFormatRangeError("XLSX: ZIP entry count exceeds the configured limit.", { format: "XLSX", code: "ZIP_ENTRY_LIMIT", section: "central-directory" });
  }
  const entryCount = safeZipNumber(entryCountBig, "ZIP entry count", zip64Offset === null ? eocd + 10 : zip64Offset + 32, zip64Offset === null ? "zip-end-record" : "zip64-end-record");
  const centralSize = safeZipNumber(centralSizeBig, "ZIP central-directory size", zip64Offset === null ? eocd + 12 : zip64Offset + 40, zip64Offset === null ? "zip-end-record" : "zip64-end-record");
  const centralOffset = safeZipNumber(centralOffsetBig, "ZIP central-directory offset", zip64Offset === null ? eocd + 16 : zip64Offset + 48, zip64Offset === null ? "zip-end-record" : "zip64-end-record");
  const centralEnd = centralOffset + centralSize;
  const metadataBoundary = zip64Offset ?? eocd;
  if (!Number.isSafeInteger(centralEnd) || centralEnd > metadataBoundary) {
    throw zipSyntax("XLSX: central directory overlaps ZIP end records.", "CENTRAL_DIRECTORY_OVERLAP", centralOffset, "central-directory");
  }
  requireRange(bytes, centralOffset, centralSize, "ZIP central directory");

  const entries = new Map<string, ZipEntry>();
  let offset = centralOffset;
  let totalSize = 0;
  const maxEntrySize = options.maxEntrySize ?? DEFAULT_MAX_ENTRY_SIZE;
  const maxTotalSize = options.maxTotalUncompressedSize ?? DEFAULT_MAX_TOTAL_SIZE;
  if (!Number.isSafeInteger(maxEntrySize) || maxEntrySize < 0) throw new TypeError("maxEntrySize must be a nonnegative safe integer.");
  if (!Number.isSafeInteger(maxTotalSize) || maxTotalSize < 0) throw new TypeError("maxTotalUncompressedSize must be a nonnegative safe integer.");

  for (let i = 0; i < entryCount; i++) {
    requireRange(bytes, offset, 46, "ZIP central directory entry");
    if (u32le(bytes, offset) !== ZIP_CENTRAL) throw new BinaryFormatSyntaxError("XLSX: invalid ZIP central directory signature.", { format: "XLSX", code: "INVALID_CENTRAL_DIRECTORY_SIGNATURE", offset, section: "central-directory" });
    const flags = u16le(bytes, offset + 8);
    const method = u16le(bytes, offset + 10);
    const crc = u32le(bytes, offset + 16);
    const compressedSize32 = u32le(bytes, offset + 20);
    const uncompressedSize32 = u32le(bytes, offset + 24);
    const nameLength = u16le(bytes, offset + 28);
    const extraLength = u16le(bytes, offset + 30);
    const fileCommentLength = u16le(bytes, offset + 32);
    const diskStart16 = u16le(bytes, offset + 34);
    const localOffset32 = u32le(bytes, offset + 42);
    const fullLength = 46 + nameLength + extraLength + fileCommentLength;
    requireRange(bytes, offset, fullLength, "ZIP central directory entry payload");
    if ((flags & 1) !== 0) throw zipSyntax("XLSX: encrypted ZIP entries are not supported.", "ENCRYPTED_ZIP_ENTRY", offset + 8, "central-directory-entry");
    if (method !== 0 && method !== 8) throw zipSyntax(`XLSX: unsupported ZIP compression method ${method}.`, "UNSUPPORTED_COMPRESSION_METHOD", offset + 10, "central-directory-entry");

    const zip64 = parseZip64Extra(bytes, offset + 46 + nameLength, extraLength, {
      uncompressed: uncompressedSize32 === 0xffffffff,
      compressed: compressedSize32 === 0xffffffff,
      localOffset: localOffset32 === 0xffffffff,
      diskStart: diskStart16 === 0xffff
    });
    const uncompressedBig = uncompressedSize32 === 0xffffffff ? zip64.uncompressed! : BigInt(uncompressedSize32);
    const compressedBig = compressedSize32 === 0xffffffff ? zip64.compressed! : BigInt(compressedSize32);
    const localOffsetBig = localOffset32 === 0xffffffff ? zip64.localOffset! : BigInt(localOffset32);
    const diskStart = diskStart16 === 0xffff ? zip64.diskStart! : diskStart16;
    if (diskStart !== 0) throw zipSyntax("XLSX: split ZIP entries are not supported.", "SPLIT_ZIP_ENTRY", offset + 34, "central-directory-entry");
    if (uncompressedBig > BigInt(maxEntrySize)) throw new BinaryFormatRangeError("XLSX: ZIP entry exceeds the configured size limit.", { format: "XLSX", code: "ZIP_ENTRY_SIZE_LIMIT", offset: offset + 24, section: "central-directory-entry" });
    const uncompressedSize = safeZipNumber(uncompressedBig, "ZIP entry uncompressed size", offset + 24, "central-directory-entry");
    const compressedSize = safeZipNumber(compressedBig, "ZIP entry compressed size", offset + 20, "central-directory-entry");
    const localOffset = safeZipNumber(localOffsetBig, "ZIP local header offset", offset + 42, "central-directory-entry");
    if (localOffset >= centralOffset) throw zipSyntax("XLSX: ZIP local header offset overlaps the central directory.", "LOCAL_HEADER_OFFSET_OVERLAP", offset + 42, "central-directory-entry");
    if (uncompressedSize > maxTotalSize - totalSize) {
      throw new BinaryFormatRangeError("XLSX: total uncompressed ZIP size exceeds the configured limit.", { format: "XLSX", code: "ZIP_TOTAL_SIZE_LIMIT", offset: offset + 24, section: "central-directory-entry" });
    }
    totalSize += uncompressedSize;

    const nameBytes = bytes.subarray(offset + 46, offset + 46 + nameLength);
    const name = new TextDecoder("utf-8").decode(nameBytes);
    if (entries.has(name)) throw zipSyntax(`XLSX: duplicate ZIP entry ${name}.`, "DUPLICATE_ZIP_ENTRY", offset + 46, "central-directory-entry");
    entries.set(name, { name, method, flags, crc, compressedSize, uncompressedSize, localOffset, zip64Sizes: compressedSize32 === 0xffffffff || uncompressedSize32 === 0xffffffff });
    offset += fullLength;
  }
  if (offset !== centralOffset + centralSize) throw zipSyntax("XLSX: central directory size does not match its entries.", "CENTRAL_DIRECTORY_SIZE_MISMATCH", offset, "central-directory");
  return entries;
}

function validateDataDescriptor(bytes: Uint8Array, offset: number, entry: ZipEntry, zip64Sizes: boolean): void {
  requireRange(bytes, offset, 4, `data descriptor for ${entry.name}`);
  let cursor = offset;
  if (u32le(bytes, cursor) === 0x08074b50) cursor += 4;
  const sizeWidth = zip64Sizes ? 8 : 4;
  requireRange(bytes, cursor, 4 + sizeWidth * 2, `data descriptor values for ${entry.name}`);
  const descriptorCrc = u32le(bytes, cursor);
  cursor += 4;
  const descriptorCompressed = zip64Sizes ? u64le(bytes, cursor) : BigInt(u32le(bytes, cursor));
  cursor += sizeWidth;
  const descriptorUncompressed = zip64Sizes ? u64le(bytes, cursor) : BigInt(u32le(bytes, cursor));
  if (descriptorCrc !== entry.crc) {
    throw zipSyntax(`XLSX: data descriptor CRC-32 disagrees with the central directory for ${entry.name}.`, "DATA_DESCRIPTOR_CRC_MISMATCH", cursor - 4 - sizeWidth * 2, "data-descriptor");
  }
  if (descriptorCompressed !== BigInt(entry.compressedSize) || descriptorUncompressed !== BigInt(entry.uncompressedSize)) {
    throw zipSyntax(`XLSX: data descriptor sizes disagree with the central directory for ${entry.name}.`, "DATA_DESCRIPTOR_SIZE_MISMATCH", cursor - sizeWidth * 2, "data-descriptor");
  }
}

function readZipEntry(bytes: Uint8Array, entry: ZipEntry): Uint8Array {
  const offset = entry.localOffset;
  requireRange(bytes, offset, 30, `local header for ${entry.name}`);
  if (u32le(bytes, offset) !== ZIP_LOCAL) throw zipSyntax(`XLSX: invalid local header for ${entry.name}.`, "INVALID_LOCAL_HEADER_SIGNATURE", offset, "local-file-header");
  const localFlags = u16le(bytes, offset + 6);
  const localMethod = u16le(bytes, offset + 8);
  const nameLength = u16le(bytes, offset + 26);
  const extraLength = u16le(bytes, offset + 28);
  if ((localFlags & 1) !== 0 || localMethod !== entry.method) {
    throw zipSyntax(`XLSX: local and central headers disagree for ${entry.name}.`, "LOCAL_CENTRAL_HEADER_MISMATCH", offset + 6, "local-file-header");
  }
  const dataOffset = offset + 30 + nameLength + extraLength;
  requireRange(bytes, offset + 30, nameLength + extraLength, `local header fields for ${entry.name}`);
  requireRange(bytes, dataOffset, entry.compressedSize, `compressed payload for ${entry.name}`);
  const localNameBytes = bytes.subarray(offset + 30, offset + 30 + nameLength);
  const localName = new TextDecoder((localFlags & 0x0800) !== 0 ? "utf-8" : "utf-8").decode(localNameBytes);
  if (localName !== entry.name || localFlags !== entry.flags) {
    throw zipSyntax(`XLSX: local and central entry names or flags disagree for ${entry.name}.`, "LOCAL_CENTRAL_NAME_OR_FLAGS_MISMATCH", offset + 30, "local-file-header");
  }

  // When bit 3 is clear, the local header carries authoritative CRC/size
  // copies that must agree with the central directory. With bit 3 set,
  // those values are deferred to a data descriptor and the central
  // directory remains the source of the sizes used for bounded reading.
  const localCompressed32 = u32le(bytes, offset + 18);
  const localUncompressed32 = u32le(bytes, offset + 22);
  if ((localFlags & 0x0008) === 0) {
    const localCrc = u32le(bytes, offset + 14);
    if (localCrc !== entry.crc) {
      throw zipSyntax(`XLSX: local and central CRC-32 values disagree for ${entry.name}.`, "LOCAL_CENTRAL_CRC_MISMATCH", offset + 14, "local-file-header");
    }
    const needsLocalZip64 = localUncompressed32 === 0xffffffff || localCompressed32 === 0xffffffff;
    const localZip64: { uncompressed?: bigint; compressed?: bigint } = needsLocalZip64
      ? parseZip64Extra(bytes, offset + 30 + nameLength, extraLength, {
          uncompressed: localUncompressed32 === 0xffffffff,
          compressed: localCompressed32 === 0xffffffff,
          localOffset: false,
          diskStart: false
        }, "local-file-extra")
      : {};
    const localCompressed = localCompressed32 === 0xffffffff ? localZip64.compressed! : BigInt(localCompressed32);
    const localUncompressed = localUncompressed32 === 0xffffffff ? localZip64.uncompressed! : BigInt(localUncompressed32);
    if (localCompressed !== BigInt(entry.compressedSize) || localUncompressed !== BigInt(entry.uncompressedSize)) {
      throw zipSyntax(`XLSX: local and central size values disagree for ${entry.name}.`, "LOCAL_CENTRAL_SIZE_MISMATCH", offset + 18, "local-file-header");
    }
  }
  const compressed = bytes.subarray(dataOffset, dataOffset + entry.compressedSize);
  if ((localFlags & 0x0008) !== 0) validateDataDescriptor(bytes, dataOffset + entry.compressedSize, entry, entry.zip64Sizes || localCompressed32 === 0xffffffff || localUncompressed32 === 0xffffffff);
  const output = entry.method === 0 ? compressed.slice() : inflateRaw(compressed, { expectedSize: entry.uncompressedSize, maxSize: entry.uncompressedSize }, { format: "XLSX", section: "compressed-entry-payload", offset: dataOffset });
  if (output.length !== entry.uncompressedSize) throw new BinaryFormatRangeError(`XLSX: uncompressed size mismatch for ${entry.name}.`, { format: "XLSX", code: "UNCOMPRESSED_SIZE_MISMATCH", offset: dataOffset, section: "local-file-payload" });
  if (crc32(output) !== entry.crc) throw zipSyntax(`XLSX: CRC-32 mismatch for ${entry.name}.`, "CRC32_MISMATCH", dataOffset, "local-file-payload");
  return output;
}

function decodeXml(text: string): string {
  return text.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (_match, entity: string) => {
    if (entity === "amp") return "&";
    if (entity === "lt") return "<";
    if (entity === "gt") return ">";
    if (entity === "quot") return '"';
    if (entity === "apos") return "'";
    const codePoint = entity.startsWith("#x")
      ? Number.parseInt(entity.slice(2), 16)
      : Number.parseInt(entity.slice(1), 10);
    try { return String.fromCodePoint(codePoint); } catch { return "\ufffd"; }
  });
}

function attributes(text: string): Record<string, string> {
  const result: Record<string, string> = {};
  const pattern = /([^\s=]+)\s*=\s*("([^"]*)"|'([^']*)')/g;
  for (const match of text.matchAll(pattern)) {
    const qualified = match[1]!;
    const local = qualified.slice(qualified.lastIndexOf(":") + 1);
    const value = decodeXml(match[3] ?? match[4] ?? "");
    result[local] = value;
    result[local.toLowerCase()] = value;
  }
  return result;
}

function tagContent(xml: string, tag: string): string | null {
  // An empty element <tag/> is the empty string, not the start of a tag (experiments/debug144-log.md I5).
  const pattern = new RegExp(`<(?:[\\w.-]+:)?${tag}\\b[^>]*?(?:\\/>|>([\\s\\S]*?)<\\/(?:[\\w.-]+:)?${tag}\\s*>)`);
  const match = pattern.exec(xml);
  return match ? match[1] ?? "" : null;
}

function malformedXml(tag: string, section: string): BinaryFormatSyntaxError {
  return new BinaryFormatSyntaxError(`XLSX: a <${tag}> element has no closing tag.`, { format: "XLSX", code: "MALFORMED_XML", section });
}

/**
 * The elements `tag` (not nested in one another) of `xml` in order, in one linear pass: their attributes and their
 * content (undefined for <tag/>). A missing closing tag is an error (experiments/debug144-log.md I6).
 */
function* elements(xml: string, tag: string, section: string): Generator<{ attrs: string; content: string | undefined }> {
  const open = new RegExp(`<(?:[\\w.-]+:)?${tag}\\b([^>]*?)(\\/?)>`, "g");
  const close = new RegExp(`<\\/(?:[\\w.-]+:)?${tag}\\s*>`, "g");
  const nested = new RegExp(`<(?:[\\w.-]+:)?${tag}\\b`);
  for (let match = open.exec(xml); match !== null; match = open.exec(xml)) {
    if (match[2] === "/") {
      yield { attrs: match[1]!, content: undefined };
      continue;
    }
    close.lastIndex = open.lastIndex;
    const end = close.exec(xml);
    if (end === null) throw malformedXml(tag, section);
    const content = xml.slice(open.lastIndex, end.index);
    if (nested.test(content)) throw malformedXml(tag, section);
    open.lastIndex = close.lastIndex;
    yield { attrs: match[1]!, content };
  }
}

/** A string's `_xHHHH_` escapes (ECMA-376 ST_Xstring: Excel writes a CR as `_x000D_`, "_x" itself as `_x005F_x`) */
function unescapeString(text: string): string {
  return text.replace(/_x([0-9A-Fa-f]{4})_/g, (_, code: string) => String.fromCharCode(parseInt(code, 16)));
}

function textRuns(xml: string, decoder: TextDecoder): string {
  // Only the <t> of the string and of its <r> runs: the phonetic runs <rPh> (and <phoneticPr/>) are left out
  // (experiments/debug144-log.md I4); <t/> is an empty run (I5).
  const parts: string[] = [];
  let runs = false;
  const open = /<(?:[\w.-]+:)?(t|rPh)\b[^>]*?(\/?)>/g;
  for (let match = open.exec(xml); match !== null; match = open.exec(xml)) {
    runs = true;
    if (match[2] === "/") continue;
    const close = new RegExp(`<\\/(?:[\\w.-]+:)?${match[1]}\\s*>`, "g");
    close.lastIndex = open.lastIndex;
    const end = close.exec(xml);
    if (end === null) throw malformedXml(match[1]!, "shared-strings");
    if (match[1] === "t") parts.push(unescapeString(decodeXml(xml.slice(open.lastIndex, end.index))));
    open.lastIndex = close.lastIndex;
  }
  if (runs) return parts.join("");
  return unescapeString(decodeXml(xml.replace(/<[^>]*>/g, "")));
}


interface PackageRelationship {
  readonly type: string;
  readonly target: string;
  readonly external: boolean;
}
interface PackageContentTypes {
  readonly defaults: Map<string, string>;
  readonly overrides: Map<string, string>;
}
function packageSyntax(message: string, code: string, section: string): BinaryFormatSyntaxError {
  return new BinaryFormatSyntaxError(message, { format: "XLSX", code, section });
}
function parsePackageRelationships(xml: string): Map<string, PackageRelationship> {
  if (!/<(?:[\w.-]+:)?Relationships\b/.test(xml)) {
    throw packageSyntax("XLSX: invalid workbook relationships document.", "INVALID_RELATIONSHIPS_DOCUMENT", "workbook-relationships");
  }
  const result = new Map<string, PackageRelationship>();
  const pattern = /<(?:[\w.-]+:)?Relationship\b([^>]*)\/?\s*>/g;
  for (const match of xml.matchAll(pattern)) {
    const attrs = attributes(match[1]!);
    if (!attrs.id || !attrs.type || !attrs.target) {
      throw packageSyntax("XLSX: relationship is missing Id, Type, or Target.", "INVALID_RELATIONSHIP_DECLARATION", "workbook-relationships");
    }
    if (result.has(attrs.id)) {
      throw packageSyntax("XLSX: duplicate relationship Id " + attrs.id + ".", "DUPLICATE_RELATIONSHIP_ID", "workbook-relationships");
    }
    const mode = attrs.targetmode ?? "Internal";
    if (mode !== "Internal" && mode !== "External") {
      throw packageSyntax("XLSX: invalid relationship TargetMode.", "INVALID_RELATIONSHIP_TARGET_MODE", "workbook-relationships");
    }
    result.set(attrs.id, { type: attrs.type, target: attrs.target, external: mode === "External" });
  }
  return result;
}
function parsePackageContentTypes(xml: string): PackageContentTypes {
  if (!/<(?:[\w.-]+:)?Types\b/.test(xml)) {
    throw packageSyntax("XLSX: invalid package content-types document.", "INVALID_CONTENT_TYPES_DOCUMENT", "content-types");
  }
  const defaults = new Map<string, string>();
  const overrides = new Map<string, string>();
  const defaultPattern = /<(?:[\w.-]+:)?Default\b([^>]*)\/?\s*>/g;
  for (const match of xml.matchAll(defaultPattern)) {
    const attrs = attributes(match[1]!);
    const extension = attrs.extension?.toLowerCase();
    if (!extension || !attrs.contenttype) {
      throw packageSyntax("XLSX: content-type Default requires Extension and ContentType.", "INVALID_CONTENT_TYPE_DEFAULT", "content-types");
    }
    if (defaults.has(extension)) {
      throw packageSyntax("XLSX: duplicate content-type Default for ." + extension + ".", "DUPLICATE_CONTENT_TYPE_DEFAULT", "content-types");
    }
    defaults.set(extension, attrs.contenttype);
  }
  const overridePattern = /<(?:[\w.-]+:)?Override\b([^>]*)\/?\s*>/g;
  for (const match of xml.matchAll(overridePattern)) {
    const attrs = attributes(match[1]!);
    if (!attrs.partname?.startsWith("/") || !attrs.contenttype) {
      throw packageSyntax("XLSX: content-type Override requires absolute PartName and ContentType.", "INVALID_CONTENT_TYPE_OVERRIDE", "content-types");
    }
    const part = normalizeZipPath(attrs.partname.slice(1));
    if (!part) throw packageSyntax("XLSX: empty content-type PartName.", "INVALID_CONTENT_TYPE_OVERRIDE", "content-types");
    if (overrides.has(part)) {
      throw packageSyntax("XLSX: duplicate content-type Override for " + part + ".", "DUPLICATE_CONTENT_TYPE_OVERRIDE", "content-types");
    }
    overrides.set(part, attrs.contenttype);
  }
  return { defaults, overrides };
}
function contentTypeForPart(part: string, types: PackageContentTypes): string | undefined {
  const override = types.overrides.get(part);
  if (override) return override;
  const dot = part.lastIndexOf(".");
  return dot < 0 ? undefined : types.defaults.get(part.slice(dot + 1).toLowerCase());
}

function normalizeZipPath(path: string): string {
  const parts: string[] = [];
  for (const part of path.replace(/\\/g, "/").split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") {
      if (parts.length === 0) throw new BinaryFormatSyntaxError("XLSX: package relationship path escapes the archive root.", { format: "XLSX", code: "PACKAGE_PATH_TRAVERSAL", section: "workbook-relationships" });
      parts.pop();
    }
    else parts.push(part);
  }
  return parts.join("/");
}

function resolveSheetTarget(target: string): string {
  if (target.startsWith("/")) return normalizeZipPath(target.slice(1));
  return normalizeZipPath(`xl/${target}`);
}

function columnIndex(reference: string): number {
  const match = /^([A-Z]+)/i.exec(reference);
  if (!match) throw new BinaryFormatSyntaxError(`XLSX: invalid cell reference ${reference}.`, { format: "XLSX", code: "INVALID_CELL_REFERENCE", section: "worksheet-cell" });
  let value = 0;
  for (const character of match[1]!.toUpperCase()) value = value * 26 + character.charCodeAt(0) - 64;
  return value - 1;
}

function parseCellReference(reference: string): { column: number; row: number } {
  const match = /^([A-Z]+)([1-9][0-9]*)$/i.exec(reference);
  if (!match) {
    throw new BinaryFormatSyntaxError(`XLSX: invalid cell reference ${reference}.`, {
      format: "XLSX", code: "INVALID_CELL_REFERENCE", section: "worksheet-cell"
    });
  }
  const row = Number(match[2]);
  if (!Number.isSafeInteger(row) || row < 1) {
    throw new BinaryFormatSyntaxError(`XLSX: invalid cell reference row in ${reference}.`, {
      format: "XLSX", code: "INVALID_CELL_REFERENCE", section: "worksheet-cell"
    });
  }
  return { column: columnIndex(match[1]!), row };
}

function parseSharedStrings(xml: string, decoder: TextDecoder): string[] {
  const values: string[] = [];
  for (const si of elements(xml, "si", "shared-strings")) values.push(textRuns(si.content ?? "", decoder)); // experiments/debug144-log.md I6
  return values;
}

function parseDateFormats(stylesXml: string): Map<number, DateFormat> {
  const custom = new Map<number, string>();
  const numFmts = tagContent(stylesXml, "numFmts") ?? "";
  const fmtPattern = /<(?:[\w.-]+:)?numFmt\b([^>]*)\/?\s*>/g;
  for (const match of numFmts.matchAll(fmtPattern)) {
    const attrs = attributes(match[1]!);
    const id = Number(attrs.numFmtId);
    if (Number.isInteger(id)) custom.set(id, attrs.formatCode ?? "");
  }

  const xfs = tagContent(stylesXml, "cellXfs") ?? "";
  const styles: DateFormat[] = [];
  const xfPattern = /<(?:[\w.-]+:)?xf\b([^>]*)\/?\s*>/g;
  for (const match of xfs.matchAll(xfPattern)) {
    const attrs = attributes(match[1]!);
    const id = Number(attrs.numFmtId ?? "0");
    styles.push(dateFormatFor(id, custom.get(id)));
  }
  return new Map(styles.map((value, index) => [index, value]));
}

function dateFormatFor(id: number, definedCode: string | undefined): DateFormat {
  if (id >= 14 && id <= 17) return { date: true, time: false };
  if (id >= 18 && id <= 21) return { date: false, time: true };
  if (id === 22) return { date: true, time: true };
  if (id >= 45 && id <= 47) return { date: false, time: true };
  // The East Asian built-in date formats 27-36 and 50-58, unless a <numFmt> defines the id (experiments/debug144-log.md
  // I10): 32 and 33 are times of day in every East Asian locale; 34, 35, 52, 53, 55 and 56 are dates in Japanese but
  // times in Chinese (read as a date-time, which keeps both); the others are dates.
  if (definedCode === undefined && ((id >= 27 && id <= 36) || (id >= 50 && id <= 58))) {
    if (id === 32 || id === 33) return { date: false, time: true };
    if ([34, 35, 52, 53, 55, 56].includes(id)) return { date: true, time: true };
    return { date: true, time: false };
  }
  const code = definedCode ?? "";
  // without its literal texts ("...", \x), its brackets, and the characters after "_" (a blank as wide as the character)
  // and "*" (the character that fills the cell): ECMA-376, 18.8.31
  const cleaned = code.toLowerCase().replace(/"[^"]*"|\\.|\[[^\]]*\]|[_*]./gsu, "");
  const hasHourOrSecond = /h|s/.test(cleaned) || /\[h\]/.test(code.toLowerCase());
  const hasMonth = /m/.test(cleaned);
  const date = /y|d/.test(cleaned) || (hasMonth && !hasHourOrSecond);
  const time = hasHourOrSecond || (hasMonth && !date);
  return { date, time };
}

function excelDate(serial: number, dateSystem: "1900" | "1904", format: DateFormat): string {
  const day = Math.floor(serial);
  const fraction = serial - day;
  const milliseconds = Math.round(fraction * 86_400_000);
  if (!format.date) {
    const total = ((milliseconds % 86_400_000) + 86_400_000) % 86_400_000;
    const hours = Math.floor(total / 3_600_000);
    const minutes = Math.floor((total % 3_600_000) / 60_000);
    const seconds = Math.floor((total % 60_000) / 1000);
    const millis = total % 1000;
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}${millis ? `.${String(millis).padStart(3, "0")}` : ""}`;
  }

  if (dateSystem === "1900" && day === 60) {
    const time = format.time ? excelDate(fraction, "1904", { date: false, time: true }) : "";
    return time ? `1900-02-29T${time}Z` : "1900-02-29";
  }
  const base = dateSystem === "1904" ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 31);
  const adjustedDay = dateSystem === "1900" && day > 60 ? day - 1 : day;
  const timestamp = base + adjustedDay * 86_400_000 + (format.time ? milliseconds : 0);
  const date = new Date(timestamp);
  if (!Number.isFinite(date.getTime())) throw new BinaryFormatRangeError("XLSX: date serial is outside the supported JavaScript Date range.", { format: "XLSX", code: "DATE_SERIAL_OUT_OF_RANGE", section: "worksheet-cell" });
  const iso = date.toISOString();
  return format.time ? iso.replace(".000Z", "Z") : iso.slice(0, 10);
}

function decodeCell(
  type: string,
  style: number,
  inner: string,
  sharedStrings: string[],
  styles: Map<number, DateFormat>,
  dateSystem: "1900" | "1904",
  dates: "iso" | "serial",
  decoder: TextDecoder
): DataValue {
  if (type === "inlineStr") {
    const inline = tagContent(inner, "is");
    return inline === null ? "" : textRuns(inline, decoder);
  }
  const valueText = tagContent(inner, "v");
  if (valueText === null) return null;
  const value = decodeXml(valueText);
  if (value.length === 0) return null;
  if (type === "s") {
    const index = Number(value);
    if (!Number.isInteger(index) || index < 0 || index >= sharedStrings.length) {
      throw new BinaryFormatSyntaxError("XLSX: shared-string index is outside the shared-string table.", { format: "XLSX", code: "INVALID_SHARED_STRING_INDEX", section: "worksheet-cell" });
    }
    return sharedStrings[index]!;
  }
  if (type === "b") {
    if (value !== "0" && value !== "1") throw new BinaryFormatSyntaxError("XLSX: boolean cell must contain 0 or 1.", { format: "XLSX", code: "INVALID_BOOLEAN_CELL_VALUE", section: "worksheet-cell" });
    return value === "1";
  }
  if (type === "e") return value;
  if (type === "str" || type === "d") return value;
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return value;
  if (dates === "iso") {
    const format = styles.get(style);
    if (format && (format.date || format.time)) return excelDate(numeric, dateSystem, format);
  }
  return numeric;
}

/** A cell as its type and number format make it (null: no value) */
function decodeRawCell(type: string, style: number, inner: string, sharedStrings: string[],
  styles: Map<number, DateFormat>, decoder: TextDecoder): XlsxRawCell | null {
  if (type === "inlineStr") {
    const inline = tagContent(inner, "is");
    const text = inline === null ? "" : textRuns(inline, decoder);
    return { kind: "text", value: text, raw: text };
  }
  const valueText = tagContent(inner, "v");
  if (valueText === null) return null;
  const value = decodeXml(valueText);
  // (an empty <v/> is no value, as in decodeCell and as 1.44.0 read it: in a shared-string cell Number("") would be 0,
  // the first string; review of 1.44.1, D1)
  if (value.length === 0) return null;
  if (type === "s") {
    const index = Number(value);
    if (!Number.isInteger(index) || index < 0 || index >= sharedStrings.length) {
      throw new BinaryFormatSyntaxError("XLSX: shared-string index is outside the shared-string table.", { format: "XLSX", code: "INVALID_SHARED_STRING_INDEX", section: "worksheet-cell" });
    }
    return { kind: "text", value: sharedStrings[index]!, raw: sharedStrings[index]! };
  }
  if (type === "b") {
    if (value !== "0" && value !== "1") throw new BinaryFormatSyntaxError("XLSX: boolean cell must contain 0 or 1.", { format: "XLSX", code: "INVALID_BOOLEAN_CELL_VALUE", section: "worksheet-cell" });
    return { kind: "bool", value: value === "1", raw: value };
  }
  if (type === "e") return { kind: "error", value, raw: value };
  if (type === "str") return { kind: "text", value: unescapeString(value), raw: unescapeString(value) };
  if (type === "d") return { kind: "text", value, raw: value };
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return { kind: "text", value, raw: value };
  const format = styles.get(style);
  return { kind: format && (format.date || format.time) ? "date" : "number", value: numeric, raw: value };
}

/**
 * The cells of one sheet of a workbook, typed (the readxl layer's input), or with `sheet: null` only the sheets'
 * names. The limits of {@link ReadXlsxOptions} apply.
 */
export function readXlsxCells(inputValue: BinaryBufferInput, options: Omit<ReadXlsxOptions, "sheet"> & { sheet?: string | number | null } = {}): XlsxCells {
  return (readXlsx as unknown as (i: BinaryBufferInput, o: object) => XlsxCells)(inputValue, { ...options, rawCells: true });
}

function uniqueNames(raw: string[]): string[] {
  const used = new Set<string>();
  return raw.map((name, index) => {
    const base = name.trim() || `V${index + 1}`;
    let candidate = base;
    let suffix = 1;
    while (used.has(candidate)) candidate = `${base}.${suffix++}`;
    used.add(candidate);
    return candidate;
  });
}

/**
 * Read a single worksheet from an unencrypted XLSX workbook.
 *
 * ZIP methods 0 (stored) and 8 (deflate) are supported. Deflate uses the
 * the synchronous inflate of src/io/inflate.ts; no ZIP or XML runtime dependency
 * is required.
 */
export function readXlsx(
  inputValue: BinaryBufferInput,
  options: ReadXlsxOptions = {}
): XlsxDataFrame {
  const input = bytesOf(inputValue);
  const entries = parseZipDirectory(input, options);
  const decoder = new TextDecoder("utf-8");
  const readText = (name: string, required = false): string => {
    const entry = entries.get(name);
    if (!entry) {
      if (required) throw new BinaryFormatSyntaxError(`XLSX: required package part ${name} is missing.`, { format: "XLSX", code: "MISSING_REQUIRED_PACKAGE_PART", section: "package-part" });
      return "";
    }
    return decoder.decode(readZipEntry(input, entry));
  };


  const contentTypesXml = readText("[Content_Types].xml", true);
  const contentTypes = parsePackageContentTypes(contentTypesXml);
  const workbookXml = readText("xl/workbook.xml", true);
  const workbookContentType = contentTypeForPart("xl/workbook.xml", contentTypes);
  if (!workbookContentType) throw packageSyntax("XLSX: workbook part has no declared content type.", "MISSING_WORKBOOK_CONTENT_TYPE", "content-types");
  if (!/\.spreadsheetml\.sheet\.main\+xml$/i.test(workbookContentType) &&
      !/\.spreadsheetml\.sheet\.macroEnabled\.main\+xml$/i.test(workbookContentType)) {
    throw packageSyntax("XLSX: unsupported workbook content type.", "INVALID_WORKBOOK_CONTENT_TYPE", "content-types");
  }
  const relsXml = readText("xl/_rels/workbook.xml.rels", true);
  const date1904Match = /<(?:[\w.-]+:)?workbookPr\b([^>]*)\/?\s*>/.exec(workbookXml);
  const date1904 = date1904Match ? attributes(date1904Match[1]!).date1904 : undefined;
  const dateSystem: "1900" | "1904" = date1904 === "1" || date1904 === "true" ? "1904" : "1900";

  const relationships = parsePackageRelationships(relsXml);
  // (path null: a chart sheet or a sheet of another kind without cells, as those of the old macro sheets)
  const sheets: { name: string; path: string | null }[] = [];
  const sheetNames = new Set<string>();
  const sheetIds = new Set<string>();
  const sheetsXml = tagContent(workbookXml, "sheets") ?? "";
  const sheetPattern = /<(?:[\w.-]+:)?sheet\b([^>]*)\/?\s*>/g;
  for (const match of sheetsXml.matchAll(sheetPattern)) {
    const attrs = attributes(match[1]!);
    const sheetName = attrs.name;
    const sheetIdText = attrs.sheetid;
    const relationshipId = attrs.id;
    if (!sheetName || !sheetIdText || !relationshipId) {
      throw packageSyntax("XLSX: workbook sheet declaration is missing name, sheetId, or relationship Id.", "INVALID_WORKBOOK_SHEET_DECLARATION", "workbook-sheets");
    }
    const sheetNameKey = sheetName.toLowerCase();
    const invalidSheetCharacter = ["[", "]", ":", "*", "?", "/", String.fromCharCode(92)]
      .some((character) => sheetName.includes(character));
    const hasControlCharacter = Array.from(sheetName).some((character) => character.charCodeAt(0) < 32);
    if (!sheetName.trim() || sheetName.length > 31 || invalidSheetCharacter ||
        sheetName.startsWith("'") || sheetName.endsWith("'") || hasControlCharacter) {
      throw packageSyntax("XLSX: invalid worksheet name.", "INVALID_WORKSHEET_NAME", "workbook-sheets");
    }
    const sheetId = Number(sheetIdText);
    if (!Number.isSafeInteger(sheetId) || sheetId < 1 || sheetId > 0xffffffff) {
      throw packageSyntax("XLSX: workbook sheetId must be a positive unsigned 32-bit integer.", "INVALID_WORKBOOK_SHEET_ID", "workbook-sheets");
    }
    if (sheetNames.has(sheetNameKey)) throw packageSyntax("XLSX: duplicate worksheet name " + sheetName + ".", "DUPLICATE_WORKSHEET_NAME", "workbook-sheets");
    if (sheetIds.has(String(sheetId))) throw packageSyntax("XLSX: duplicate workbook sheetId " + sheetIdText + ".", "DUPLICATE_WORKSHEET_SHEET_ID", "workbook-sheets");
    sheetNames.add(sheetNameKey);
    sheetIds.add(String(sheetId));
    const relationship = relationships.get(relationshipId);
    if (!relationship) {
      throw packageSyntax("XLSX: worksheet " + attrs.name + " has no relationship with Id " + attrs.id + ".", "MISSING_WORKSHEET_RELATIONSHIP", "workbook-relationships");
    }
    if (relationship.external) {
      throw packageSyntax("XLSX: worksheet " + attrs.name + " cannot use an external relationship.", "EXTERNAL_WORKSHEET_RELATIONSHIP", "workbook-relationships");
    }
    if (/\/(?:chartsheet|dialogsheet|xlMacrosheet|xlIntlMacrosheet)$/i.test(relationship.type)) {
      sheets.push({ name: sheetName, path: null });
      continue;
    }
    if (!/\/worksheet$/i.test(relationship.type)) {
      throw packageSyntax("XLSX: relationship for worksheet " + attrs.name + " is not a worksheet relationship.", "INVALID_WORKSHEET_RELATIONSHIP_TYPE", "workbook-relationships");
    }
    if (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(relationship.target) ||
        relationship.target.includes("?") || relationship.target.includes("#")) {
      throw packageSyntax("XLSX: invalid URI form for an internal worksheet relationship target.", "INVALID_WORKSHEET_RELATIONSHIP_TARGET", "workbook-relationships");
    }
    const path = resolveSheetTarget(relationship.target);
    if (!entries.has(path)) {
      throw packageSyntax("XLSX: worksheet relationship points to a missing package part " + path + ".", "MISSING_WORKSHEET_PART", "workbook-relationships");
    }
    if (contentTypeForPart(path, contentTypes) !== "application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml") {
      throw packageSyntax("XLSX: worksheet part " + path + " has a missing or invalid content type.", "INVALID_WORKSHEET_CONTENT_TYPE", "content-types");
    }
    sheets.push({ name: sheetName, path });
  }
  if (sheets.length === 0) throw packageSyntax("XLSX: workbook contains no readable worksheets.", "NO_READABLE_WORKSHEETS", "workbook-sheets");
  const raw = (options as { rawCells?: boolean }).rawCells === true;
  if (raw && (options as { sheet?: unknown }).sheet === null) {
    return { sheetNames: sheets.map((s) => s.name), sheetName: "", dateSystem, cells: new Map() } as unknown as XlsxDataFrame;
  }


  const selected = options.sheet ?? 1;
  const sheet = typeof selected === "number"
    ? (Number.isInteger(selected) && selected >= 1 ? sheets[selected - 1] : undefined)
    : sheets.find((item) => item.name === selected);
  if (!sheet) throw new RangeError(`XLSX: worksheet ${String(selected)} was not found.`);
  if (sheet.path === null) throw new RangeError(`XLSX: sheet ${JSON.stringify(sheet.name)} is a chart sheet or another sheet without cells; the worksheets are ${sheets.filter((s) => s.path !== null).map((s) => JSON.stringify(s.name)).join(", ") || "none"}.`);

  const sheetXml = readText(sheet.path, true);
  const sharedXml = readText("xl/sharedStrings.xml");
  const stylesXml = readText("xl/styles.xml");
  const sharedStrings = sharedXml ? parseSharedStrings(sharedXml, decoder) : [];
  const styles = stylesXml ? parseDateFormats(stylesXml) : new Map<number, DateFormat>();

  const requestedMaxRows = options.maxRows ?? 1_048_576;
  const requestedMaxColumns = options.maxColumns ?? 16_384;
  const maxCells = options.maxCells ?? 10_000_000;
  if (!Number.isSafeInteger(requestedMaxRows) || requestedMaxRows < 1) throw new TypeError("maxRows must be a positive safe integer.");
  if (!Number.isSafeInteger(requestedMaxColumns) || requestedMaxColumns < 1) throw new TypeError("maxColumns must be a positive safe integer.");
  if (!Number.isSafeInteger(maxCells) || maxCells < 0) throw new TypeError("maxCells must be a nonnegative safe integer.");
  const rowMap = new Map<number, Map<number, DataValue>>();
  const rawMap = new Map<number, Map<number, XlsxRawCell>>();
  let parsedCellCount = 0;
  let maxColumn = -1;
  let maxRow = -1;
  let firstRow = Number.POSITIVE_INFINITY;
  // (the r attribute is optional: a row without it follows the row before)
  let previousRow = 0;
  const maxRows = Math.min(requestedMaxRows, 1_048_576);
  const maxColumns = Math.min(requestedMaxColumns, 16_384);
  // rows and cells in one linear pass; a missing closing tag is an error (experiments/debug144-log.md I6)
  for (const rowElement of elements(sheetXml, "row", "worksheet-row")) {
    const rowAttrs = attributes(rowElement.attrs);
    const rowNumber = rowAttrs.r ? Number(rowAttrs.r) : previousRow + 1;
    if (!Number.isSafeInteger(rowNumber) || rowNumber < 1) throw new BinaryFormatSyntaxError("XLSX: invalid worksheet row number.", { format: "XLSX", code: "INVALID_WORKSHEET_ROW_NUMBER", section: "worksheet-row" });
    if (rowNumber > maxRows) throw new BinaryFormatRangeError(`XLSX: worksheet row exceeds limit ${maxRows}.`, { format: "XLSX", code: "WORKSHEET_ROW_LIMIT", section: "worksheet-row", record: rowNumber });
    previousRow = rowNumber;
    maxRow = Math.max(maxRow, rowNumber);
    firstRow = Math.min(firstRow, rowNumber);
    let cells = rowMap.get(rowNumber);
    if (!cells) { cells = new Map(); rowMap.set(rowNumber, cells); }
    let nextColumn = 0;
    for (const cellElement of elements(rowElement.content ?? "", "c", "worksheet-cell")) {
      const cellAttrs = attributes(cellElement.attrs);
      const reference = cellAttrs.r;
      const parsedReference = reference ? parseCellReference(reference) : undefined;
      if (parsedReference && parsedReference.row !== rowNumber) {
        throw new BinaryFormatSyntaxError("XLSX: cell reference row does not match its containing row.", {
          format: "XLSX", code: "CELL_REFERENCE_ROW_MISMATCH", section: "worksheet-cell"
        });
      }
      const index = parsedReference?.column ?? nextColumn;
      if (index < 0 || index >= maxColumns) throw new BinaryFormatRangeError(`XLSX: column index exceeds limit ${maxColumns}.`, { format: "XLSX", code: "WORKSHEET_COLUMN_LIMIT", section: "worksheet-cell", record: rowNumber });
      nextColumn = index + 1;
      maxColumn = Math.max(maxColumn, index);
      const inner = cellElement.content ?? "";
      const type = cellAttrs.t ?? "n";
      const style = Number(cellAttrs.s ?? "0");
      if (!Number.isSafeInteger(style) || style < 0) throw new BinaryFormatSyntaxError("XLSX: invalid cell style index.", { format: "XLSX", code: "INVALID_CELL_STYLE_INDEX", section: "worksheet-cell" });
      if (style > 0 && !styles.has(style)) throw new BinaryFormatSyntaxError("XLSX: cell style index is outside cellXfs.", { format: "XLSX", code: "UNKNOWN_CELL_STYLE_INDEX", section: "worksheet-cell" });
      parsedCellCount++;
      if (parsedCellCount > maxCells) throw new BinaryFormatRangeError(`XLSX: parsed cell count exceeds limit ${maxCells}.`, { format: "XLSX", code: "PARSED_CELL_LIMIT", section: "worksheet-cell", record: rowNumber });
      if (raw) {
        const cell = decodeRawCell(type, style, inner, sharedStrings, styles, decoder);
        if (cell) {
          let rowCells = rawMap.get(rowNumber);
          if (!rowCells) { rowCells = new Map(); rawMap.set(rowNumber, rowCells); }
          rowCells.set(index, cell);
        }
      } else {
        cells.set(index, decodeCell(type, style, inner, sharedStrings, styles, dateSystem, options.dates ?? "iso", decoder));
      }
    }
  }
  if (raw) {
    return { sheetNames: sheets.map((s) => s.name), sheetName: sheet.name, dateSystem, cells: rawMap } as unknown as XlsxDataFrame;
  }

  const mergedRanges: string[] = [];
  const mergeContent = tagContent(sheetXml, "mergeCells") ?? "";
  const mergePattern = /<(?:[\w.-]+:)?mergeCell\b([^>]*)\/?\s*>/g;
  for (const match of mergeContent.matchAll(mergePattern)) {
    const reference = attributes(match[1]!).ref;
    const range = reference ? /^([A-Z]+)([1-9][0-9]*):([A-Z]+)([1-9][0-9]*)$/i.exec(reference) : null;
    if (!range) throw new BinaryFormatSyntaxError("XLSX: invalid merged-cell range.", { format: "XLSX", code: "INVALID_MERGED_CELL_RANGE", section: "merged-cells" });
    const startColumn = columnIndex(range[1]!);
    const endColumn = columnIndex(range[3]!);
    const startRow = Number(range[2]);
    const endRow = Number(range[4]);
    if (endColumn < startColumn || endRow < startRow || endColumn >= maxColumns || endRow > maxRows) {
      throw new BinaryFormatRangeError("XLSX: merged-cell range exceeds worksheet limits or is reversed.", { format: "XLSX", code: "MERGED_CELL_RANGE_OUT_OF_BOUNDS", section: "merged-cells" });
    }
    mergedRanges.push(reference!);
  }

  if (maxRow < 0 || maxColumn < 0) {
    return {
      names: [], columns: {}, nrow: 0, ncol: 0,
      metadata: { format: "XLSX", sheetName: sheet.name, sheetPath: sheet.path, dateSystem, sharedStringCount: sharedStrings.length, sheetCount: sheets.length, mergedRanges }
    };
  }

  const headerRow = options.header !== false;
  const columnCount = maxColumn + 1;
  if (columnCount > maxColumns) throw new BinaryFormatRangeError(`XLSX: column count exceeds limit ${maxColumns}.`, { format: "XLSX", code: "WORKSHEET_COLUMN_COUNT_LIMIT", section: "worksheet-dimensions" });
  const rowValues = (rowNumber: number): DataValue[] => {
    const cells = rowMap.get(rowNumber);
    return Array.from({ length: columnCount }, (_, index) => cells?.get(index) ?? null);
  };
  const rawNames = headerRow
    ? rowValues(firstRow).map((value) => value === null ? "" : String(value))
    : Array.from({ length: columnCount }, (_, index) => `V${index + 1}`);
  const names = uniqueNames(rawNames);
  const columns: Record<string, DataValue[]> = Object.fromEntries(names.map((name) => [name, []]));
  const firstDataRow = headerRow ? firstRow + 1 : firstRow;
  const rowCount = Math.max(0, maxRow - firstDataRow + 1);
  if (rowCount > maxRows) throw new BinaryFormatRangeError(`XLSX: data row count exceeds limit ${maxRows}.`, { format: "XLSX", code: "WORKSHEET_DATA_ROW_LIMIT", section: "worksheet-dimensions" });
  if (rowCount * columnCount > maxCells) throw new BinaryFormatRangeError(`XLSX: worksheet cell count exceeds limit ${maxCells}.`, { format: "XLSX", code: "WORKSHEET_CELL_COUNT_LIMIT", section: "worksheet-dimensions" });
  for (let row = firstDataRow; row <= maxRow; row++) {
    const values = rowValues(row);
    for (let column = 0; column < columnCount; column++) columns[names[column]!]!.push(values[column] ?? null);
  }

  return {
    names, columns, nrow: rowCount, ncol: columnCount,
    metadata: {
      format: "XLSX",
      sheetName: sheet.name,
      sheetPath: sheet.path,
      dateSystem,
      sharedStringCount: sharedStrings.length,
      sheetCount: sheets.length,
      mergedRanges
    }
  };
}
