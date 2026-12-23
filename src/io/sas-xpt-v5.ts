import type { ImportMetadata, ImportResult } from "./types.js";
import type { BinaryBufferInput } from "./binary.js";
import { decodeIbmHexFloat } from "./ibm-hex-float.js";
import { BinaryFormatRangeError, BinaryFormatSyntaxError } from "./errors.js";

export interface SasXptV5VariableMetadata {
  readonly name: string;
  readonly label: string;
  readonly type: "numeric" | "character";
  readonly length: number;
  readonly position: number;
  readonly format: string;
  readonly formatWidth: number;
  readonly formatDecimals: number;
}

export interface SasXptV5Metadata extends ImportMetadata {
  readonly format: "SAS XPORT V5";
  readonly memberName: string;
  readonly memberLabel: string;
  readonly memberType: string;
  readonly created: string;
  readonly modified: string;
  readonly variables: readonly SasXptV5VariableMetadata[];
  readonly missingValues: Readonly<Record<string, readonly { row: number; code: string }[]>>;
  /** True when the blanks at the end could also have been all-blank rows and were read as padding */
  readonly rowCountAmbiguous: boolean;
}

export interface SasXptV5DataFrame extends ImportResult<SasXptV5Metadata> {
  readonly metadata: SasXptV5Metadata;
}

export interface ReadXptV5Options {
  /**
   * When the blanks at the end could be padding or all-blank rows: "error" (the default) throws, "fewest" reads them
   * as padding (as haven does) and sets metadata.rowCountAmbiguous.
   */
  ambiguousRows?: "error" | "fewest";
  /** Required only when the padded final 80-byte record makes row count ambiguous. */
  rowCount?: number;
  /** Source character encoding. Defaults to UTF-8; SAS XPORT files may use a session-specific Windows encoding. */
  encoding?: string;
  /** Maximum rows accepted. Defaults to 10 million. */
  maxRows?: number;
  /** Maximum columns accepted. Defaults to 100,000. */
  maxColumns?: number;
  /** Maximum input file size in bytes. Defaults to 512 MiB. */
  maxDataBytes?: number;
  /** Maximum allocated cells. Defaults to 10 million. */
  maxCells?: number;
}

const RECORD_SIZE = 80;
const LIBRARY_HEADER = "HEADER RECORD*******LIBRARY HEADER RECORD!!!!!!!";
const MEMBER_HEADER = "HEADER RECORD*******MEMBER  HEADER RECORD!!!!!!!";
const DESCRIPTOR_HEADER = "HEADER RECORD*******DSCRPTR HEADER RECORD!!!!!!!";
const NAMESTR_HEADER = "HEADER RECORD*******NAMESTR HEADER RECORD!!!!!!!";
const OBSERVATION_HEADER = "HEADER RECORD*******OBS     HEADER RECORD!!!!!!!";

function bytesOf(input: BinaryBufferInput): Uint8Array {
  return input instanceof ArrayBuffer
    ? new Uint8Array(input)
    : new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
}

function ascii(bytes: Uint8Array): string {
  let result = "";
  for (let i = 0; i < bytes.length; i++) result += String.fromCharCode(bytes[i]!);
  return result;
}

function trimmedAscii(bytes: Uint8Array): string {
  return ascii(bytes).replace(/^ +| +$/g, "").replace(/\0+$/g, "");
}

function assertRecord(records: Uint8Array, index: number, prefix: string): Uint8Array {
  const start = index * RECORD_SIZE;
  if (start + RECORD_SIZE > records.length) {
    throw new BinaryFormatRangeError(`SAS XPORT V5: missing record ${index + 1}.`, { format: "SAS XPORT V5", code: "TRUNCATED_RECORD", offset: start, section: "record-header", record: index + 1 });
  }
  const record = records.subarray(start, start + RECORD_SIZE);
  if (!ascii(record).startsWith(prefix)) {
    throw new BinaryFormatSyntaxError(`SAS XPORT V5: unexpected record ${index + 1}; expected ${prefix}.`, { format: "SAS XPORT V5", code: "UNEXPECTED_RECORD", offset: start, section: "record-header", record: index + 1 });
  }
  return record;
}

function readU16(bytes: Uint8Array, offset: number): number {
  return (bytes[offset]! << 8) | bytes[offset + 1]!;
}

function readU32(bytes: Uint8Array, offset: number): number {
  return (
    bytes[offset]! * 0x1000000 +
    bytes[offset + 1]! * 0x10000 +
    bytes[offset + 2]! * 0x100 +
    bytes[offset + 3]!
  );
}

function parseAsciiInteger(bytes: Uint8Array, start: number, length: number, field: string): number {
  const value = trimmedAscii(bytes.subarray(start, start + length));
  if (!/^\d+$/.test(value)) throw new BinaryFormatSyntaxError(`SAS XPORT V5: invalid ${field} field.`, { format: "SAS XPORT V5", code: "INVALID_INTEGER_FIELD", offset: start, section: field, record: Math.floor(start / RECORD_SIZE) + 1 });
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed)) throw new BinaryFormatRangeError(`SAS XPORT V5: ${field} is out of range.`, { format: "SAS XPORT V5", code: "INTEGER_FIELD_OUT_OF_RANGE", offset: start, section: field, record: Math.floor(start / RECORD_SIZE) + 1 });
  return parsed;
}

function inferRowCount(data: Uint8Array, rowLength: number, fewest: boolean): { rows: number; ambiguous: boolean } {
  const candidates: number[] = [];
  const max = Math.floor(data.length / rowLength);
  const min = Math.max(0, Math.ceil((data.length - (RECORD_SIZE - 1)) / rowLength));
  for (let rows = min; rows <= max; rows++) {
    const used = rows * rowLength;
    const padding = data.length - used;
    if (padding < 0 || padding >= RECORD_SIZE) continue;
    let allSpaces = true;
    for (let i = used; i < data.length; i++) {
      if (data[i] !== 0x20) { allSpaces = false; break; }
    }
    if (allSpaces) candidates.push(rows);
    if (candidates.length > 1) break;
  }
  if (candidates.length > 1 && fewest) return { rows: candidates[0]!, ambiguous: true };
  if (candidates.length !== 1) {
    throw new BinaryFormatRangeError(
      "SAS XPORT V5: observation count is ambiguous because the final 80-byte record may contain blank padding; pass options.rowCount.",
      { format: "SAS XPORT V5", code: "AMBIGUOUS_ROW_COUNT", section: "observation-data" }
    );
  }
  return { rows: candidates[0]!, ambiguous: false };
}

/** The offset of the next member's header record from `start` on (an 80-byte record boundary), else the file's end */
export function nextMember(input: Uint8Array, start: number): number {
  const header = /^HEADER RECORD\*{7}(MEMBER {2}|MEMBV8 {2})HEADER RECORD!{7}/;
  for (let at = start; at + RECORD_SIZE <= input.length; at += RECORD_SIZE) {
    // ("H" first: the pattern is tried on few records)
    if (input[at] === 0x48 && header.test(String.fromCharCode(...input.subarray(at, at + 48)))) return at;
  }
  return input.length;
}

/**
 * Read a single-member, uncompressed SAS XPORT V5 transport file.
 *
 * V5 stores data in 80-byte records and pads the final record with ASCII
 * blanks. Because the format does not encode a definitive observation count,
 * rowCount may be required when padding could also represent complete blank
 * observations. See specs/sas-xpt-v5.md.
 */
export function readXptV5(
  inputValue: BinaryBufferInput,
  options: ReadXptV5Options = {}
): SasXptV5DataFrame {
  const input = bytesOf(inputValue);
  const maxDataBytes = options.maxDataBytes ?? 512 * 1024 * 1024;
  const maxCells = options.maxCells ?? Number.MAX_SAFE_INTEGER;
  if (!Number.isSafeInteger(maxDataBytes) || maxDataBytes < 0) throw new TypeError("maxDataBytes must be a nonnegative safe integer.");
  if (!Number.isSafeInteger(maxCells) || maxCells < 0) throw new TypeError("maxCells must be a nonnegative safe integer.");
  if (input.length > maxDataBytes) throw new BinaryFormatRangeError("SAS XPORT V5: file exceeds configured byte limit.", { format: "SAS XPORT V5", code: "INPUT_BYTE_LIMIT", offset: 0, section: "input" });
  if (input.length === 0 || input.length % RECORD_SIZE !== 0) {
    throw new BinaryFormatRangeError("SAS XPORT V5: file length must be a nonzero multiple of 80 bytes.", { format: "SAS XPORT V5", code: "INVALID_FILE_LENGTH", offset: input.length, section: "file" });
  }

  const maxColumns = options.maxColumns ?? 100_000;
  const maxRows = options.maxRows ?? 10_000_000;
  if (!Number.isSafeInteger(maxColumns) || maxColumns < 1) throw new TypeError("maxColumns must be a positive safe integer.");
  if (!Number.isSafeInteger(maxRows) || maxRows < 0) throw new TypeError("maxRows must be a nonnegative safe integer.");

  let decoder: TextDecoder;
  try {
    decoder = new TextDecoder(options.encoding ?? "utf-8");
  } catch {
    throw new TypeError(`SAS XPORT V5: unsupported text encoding ${options.encoding}.`);
  }
  // the labels in the strings' encoding (a Japanese label is Shift_JIS bytes as the data are), trimmed of blanks
  const labelText = (b: Uint8Array): string => decoder.decode(b).replace(/^ +| +$/g, "").replace(/\0+$/g, "");

  assertRecord(input, 0, LIBRARY_HEADER);
  assertRecord(input, 3, MEMBER_HEADER);
  assertRecord(input, 4, DESCRIPTOR_HEADER);

  const memberHeader = input.subarray(3 * RECORD_SIZE, 4 * RECORD_SIZE);
  const descriptorSize = parseAsciiInteger(memberHeader, 74, 4, "NAMESTR size");
  if (descriptorSize !== 140 && descriptorSize !== 136) {
    throw new BinaryFormatSyntaxError(`SAS XPORT V5: unsupported NAMESTR size ${descriptorSize}.`, { format: "SAS XPORT V5", code: "UNSUPPORTED_NAMESTR_SIZE", offset: 314, section: "member-header", record: 4 });
  }

  const memberInfo = assertRecord(input, 5, "SAS ");
  const memberName = trimmedAscii(memberInfo.subarray(8, 16));
  const created = trimmedAscii(memberInfo.subarray(64, 80));
  const memberInfo2 = input.subarray(6 * RECORD_SIZE, 7 * RECORD_SIZE);
  const modified = trimmedAscii(memberInfo2.subarray(0, 16));
  const memberLabel = labelText(memberInfo2.subarray(32, 72));
  const memberType = trimmedAscii(memberInfo2.subarray(72, 80));

  const namestrHeader = assertRecord(input, 7, NAMESTR_HEADER);
  const columnCount = parseAsciiInteger(namestrHeader, 54, 4, "variable count");
  if (columnCount < 1) throw new BinaryFormatSyntaxError("SAS XPORT V5: dataset must contain at least one variable.", { format: "SAS XPORT V5", code: "EMPTY_DATASET", offset: 614, section: "namestr-header", record: 8 });
  if (columnCount > maxColumns) throw new BinaryFormatRangeError(`SAS XPORT V5: variable count exceeds limit ${maxColumns}.`, { format: "SAS XPORT V5", code: "COLUMN_LIMIT", offset: 614, section: "namestr-header", record: 8 });

  const descriptorBytesLength = columnCount * descriptorSize;
  const descriptorRecordBytes = Math.ceil(descriptorBytesLength / RECORD_SIZE) * RECORD_SIZE;
  const descriptorStart = 8 * RECORD_SIZE;
  const observationHeaderIndex = 8 + descriptorRecordBytes / RECORD_SIZE;
  const descriptorEnd = descriptorStart + descriptorRecordBytes;
  if (descriptorEnd + RECORD_SIZE > input.length) {
    throw new BinaryFormatRangeError("SAS XPORT V5: truncated NAMESTR descriptor section.", { format: "SAS XPORT V5", code: "TRUNCATED_NAMESTR", offset: input.length, section: "namestr-descriptors" });
  }
  const descriptorBytes = input.subarray(descriptorStart, descriptorStart + descriptorBytesLength);
  const variables: SasXptV5VariableMetadata[] = [];
  const names = new Set<string>();
  let rowLength = 0;

  for (let i = 0; i < columnCount; i++) {
    const start = i * descriptorSize;
    const descriptor = descriptorBytes.subarray(start, start + descriptorSize);
    const typeCode = readU16(descriptor, 0);
    const length = readU16(descriptor, 4);
    const name = trimmedAscii(descriptor.subarray(8, 16));
    const label = labelText(descriptor.subarray(16, 56));
    const format = trimmedAscii(descriptor.subarray(56, 64));
    const formatWidth = readU16(descriptor, 64);
    const formatDecimals = readU16(descriptor, 66);
    const position = readU32(descriptor, 84);

    if (typeCode !== 1 && typeCode !== 2) throw new BinaryFormatSyntaxError(`SAS XPORT V5: unsupported type code ${typeCode} for variable ${i + 1}.`, { format: "SAS XPORT V5", code: "UNSUPPORTED_VARIABLE_TYPE", offset: descriptorStart + start, section: "namestr-descriptor", record: Math.floor((descriptorStart + start) / RECORD_SIZE) + 1, variable: String(i + 1) });
    if (!name) throw new BinaryFormatSyntaxError(`SAS XPORT V5: variable ${i + 1} has an empty name.`, { format: "SAS XPORT V5", code: "EMPTY_VARIABLE_NAME", offset: descriptorStart + start + 8, section: "namestr-descriptor", record: Math.floor((descriptorStart + start) / RECORD_SIZE) + 1, variable: String(i + 1) });
    if (names.has(name)) throw new BinaryFormatSyntaxError(`SAS XPORT V5: duplicate variable name ${name}.`, { format: "SAS XPORT V5", code: "DUPLICATE_VARIABLE_NAME", offset: descriptorStart + start + 8, section: "namestr-descriptor", record: Math.floor((descriptorStart + start) / RECORD_SIZE) + 1, variable: name });
    if (length < 1) throw new BinaryFormatSyntaxError(`SAS XPORT V5: variable ${name} has invalid length.`, { format: "SAS XPORT V5", code: "INVALID_VARIABLE_LENGTH", offset: descriptorStart + start + 4, section: "namestr-descriptor", record: Math.floor((descriptorStart + start) / RECORD_SIZE) + 1, variable: name });
    if (typeCode === 1 && length > 8) throw new BinaryFormatSyntaxError(`SAS XPORT V5: numeric variable ${name} is longer than 8 bytes.`, { format: "SAS XPORT V5", code: "INVALID_NUMERIC_WIDTH", offset: descriptorStart + start + 4, section: "namestr-descriptor", record: Math.floor((descriptorStart + start) / RECORD_SIZE) + 1, variable: name });
    if (position + length > 0x7fffffff) throw new BinaryFormatRangeError(`SAS XPORT V5: variable ${name} has an invalid position.`, { format: "SAS XPORT V5", code: "INVALID_VARIABLE_POSITION", offset: descriptorStart + start + 84, section: "namestr-descriptor", record: Math.floor((descriptorStart + start) / RECORD_SIZE) + 1, variable: name });

    names.add(name);
    rowLength = Math.max(rowLength, position + length);
    variables.push({
      name,
      label,
      type: typeCode === 1 ? "numeric" : "character",
      length,
      position,
      format,
      formatWidth,
      formatDecimals
    });
  }

  if (rowLength === 0 && columnCount > 0) throw new BinaryFormatSyntaxError("SAS XPORT V5: row length is zero.", { format: "SAS XPORT V5", code: "ZERO_ROW_LENGTH", section: "observation-layout" });
  const sorted = [...variables].sort((a, b) => a.position - b.position);
  for (let i = 1; i < sorted.length; i++) {
    const previous = sorted[i - 1]!;
    const current = sorted[i]!;
    if (current.position < previous.position + previous.length) {
      throw new BinaryFormatSyntaxError(`SAS XPORT V5: variables ${previous.name} and ${current.name} overlap in the observation layout.`, { format: "SAS XPORT V5", code: "OVERLAPPING_VARIABLES", section: "observation-layout", variable: current.name });
    }
  }

  assertRecord(input, observationHeaderIndex, OBSERVATION_HEADER);
  const dataStart = (observationHeaderIndex + 1) * RECORD_SIZE;
  // the observations of this member end where the next member's header record starts, on a record boundary
  const data = input.subarray(dataStart, nextMember(input, dataStart));
  if (data.length % RECORD_SIZE !== 0) throw new BinaryFormatRangeError("SAS XPORT V5: data section is not record-aligned.", { format: "SAS XPORT V5", code: "UNALIGNED_OBSERVATION_DATA", offset: dataStart + data.length - (data.length % RECORD_SIZE), section: "observation-data" });

  const inferred = options.rowCount === undefined ? inferRowCount(data, rowLength, options.ambiguousRows === "fewest") : null;
  const rowCount = inferred ? inferred.rows : options.rowCount!;
  if (!Number.isSafeInteger(rowCount) || rowCount < 0) throw new TypeError("rowCount must be a nonnegative safe integer.");
  if (rowCount > maxRows) throw new BinaryFormatRangeError(`SAS XPORT V5: row count exceeds limit ${maxRows}.`, { format: "SAS XPORT V5", code: "ROW_LIMIT", section: "observation-data" });
  const cellCount = rowCount * columnCount;
  if (!Number.isSafeInteger(cellCount) || cellCount > maxCells) throw new BinaryFormatRangeError(`SAS XPORT V5: cell count exceeds limit ${maxCells}.`, { format: "SAS XPORT V5", code: "CELL_LIMIT", section: "observation-data" });
  const usedBytes = rowCount * rowLength;
  if (!Number.isSafeInteger(usedBytes) || usedBytes > data.length) throw new BinaryFormatRangeError("SAS XPORT V5: rowCount exceeds available data.", { format: "SAS XPORT V5", code: "TRUNCATED_OBSERVATION_DATA", offset: dataStart + data.length, section: "observation-data" });
  const padding = data.length - usedBytes;
  if (padding >= RECORD_SIZE) throw new BinaryFormatSyntaxError("SAS XPORT V5: rowCount leaves more than one padded record.", { format: "SAS XPORT V5", code: "EXCESS_OBSERVATION_PADDING", offset: dataStart + usedBytes, section: "observation-data" });
  for (let i = usedBytes; i < data.length; i++) {
    if (data[i] !== 0x20) throw new BinaryFormatSyntaxError(`SAS XPORT V5: nonblank byte after rowCount at data offset ${i}.`, { format: "SAS XPORT V5", code: "NONBLANK_PADDING", offset: dataStart + i, section: "observation-data" });
  }



  const columns: Record<string, (string | number | null)[]> = {};
  const missingValues: Record<string, { row: number; code: string }[]> = {};
  for (const variable of variables) {
    const values: (string | number | null)[] = new Array(rowCount);
    const missing: { row: number; code: string }[] = [];
    for (let row = 0; row < rowCount; row++) {
      const start = row * rowLength + variable.position;
      const field = data.subarray(start, start + variable.length);
      if (variable.type === "character") {
        values[row] = decoder.decode(field).replace(/ +$/g, "");
      } else {
        const decoded = decodeIbmHexFloat(field, {
          format: "SAS XPORT V5",
          offset: dataStart + start,
          section: "observation-data",
          record: Math.floor((dataStart + start) / RECORD_SIZE) + 1,
          variable: variable.name
        });
        values[row] = decoded.value;
        if (decoded.missingCode !== null) missing.push({ row, code: decoded.missingCode });
      }
    }
    columns[variable.name] = values;
    if (missing.length > 0) missingValues[variable.name] = missing;
  }

  return {
    names: variables.map((variable) => variable.name),
    columns,
    nrow: rowCount,
    ncol: variables.length,
    metadata: {
      format: "SAS XPORT V5",
      memberName,
      memberLabel,
      memberType,
      created,
      modified,
      variables,
      missingValues,
      rowCountAmbiguous: inferred?.ambiguous ?? false
    }
  };
}
