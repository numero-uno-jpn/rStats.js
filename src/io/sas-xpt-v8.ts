import { nextMember } from "./sas-xpt-v5.js";
import type { ImportMetadata, ImportResult } from "./types.js";
import type { BinaryBufferInput } from "./binary.js";
import { decodeIbmHexFloat } from "./ibm-hex-float.js";
import { BinaryFormatRangeError, BinaryFormatSyntaxError } from "./errors.js";

export interface SasXptV8VariableMetadata {
  readonly name: string;
  readonly label: string;
  readonly type: "numeric" | "character";
  readonly length: number;
  readonly position: number;
  readonly format: string;
  readonly informat: string;
  readonly formatWidth: number;
  readonly formatDecimals: number;
}

export interface SasXptV8Metadata extends ImportMetadata {
  readonly format: "SAS XPORT V8";
  readonly memberName: string;
  readonly memberLabel: string;
  readonly memberType: string;
  readonly created: string;
  readonly modified: string;
  readonly variables: readonly SasXptV8VariableMetadata[];
  readonly missingValues: Readonly<Record<string, readonly { row: number; code: string }[]>>;
  /** True when the blanks at the end could also have been all-blank rows and were read as padding */
  readonly rowCountAmbiguous: boolean;
}

export interface SasXptV8DataFrame extends ImportResult<SasXptV8Metadata> {
  readonly metadata: SasXptV8Metadata;
}

export interface ReadXptV8Options {
  /**
   * When the blanks at the end could be padding or all-blank rows: "error" (the default) throws, "fewest" reads them
   * as padding (as haven does) and sets metadata.rowCountAmbiguous.
   */
  ambiguousRows?: "error" | "fewest";
  /** Required only when padded 80-byte records make row count ambiguous. */
  rowCount?: number;
  /** Source character encoding. Defaults to UTF-8. */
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
const LIBRARY_HEADER = "HEADER RECORD*******LIBV8   HEADER RECORD!!!!!!!";
const MEMBER_HEADER = "HEADER RECORD*******MEMBV8  HEADER RECORD!!!!!!!";
const DESCRIPTOR_HEADER = "HEADER RECORD*******DSCPTV8 HEADER RECORD!!!!!!!";
const NAMESTR_HEADER = "HEADER RECORD*******NAMSTV8 HEADER RECORD!!!!!!!";
const OBSERVATION_HEADER = "HEADER RECORD*******OBSV8   HEADER RECORD!!!!!!!";
const LABEL_V8_HEADER = "HEADER RECORD*******LABELV8 HEADER RECORD!!!!!!!";
const LABEL_V9_HEADER = "HEADER RECORD*******LABELV9 HEADER RECORD!!!!!!!";

function bytesOf(input: BinaryBufferInput): Uint8Array {
  return input instanceof ArrayBuffer
    ? new Uint8Array(input)
    : new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
}

function ascii(bytes: Uint8Array): string {
  let value = "";
  for (let i = 0; i < bytes.length; i++) value += String.fromCharCode(bytes[i]!);
  return value;
}

function fieldText(bytes: Uint8Array, decoder: TextDecoder): string {
  return decoder.decode(bytes).replace(/^ +| +$/g, "").replace(/\0+$/g, "");
}

function assertRecord(input: Uint8Array, index: number, prefix: string): Uint8Array {
  const start = index * RECORD_SIZE;
  if (start + RECORD_SIZE > input.length) throw new BinaryFormatRangeError(`SAS XPORT V8: missing record ${index + 1}.`, { format: "SAS XPORT V8", code: "TRUNCATED_RECORD", offset: start, section: "record-header", record: index + 1 });
  const record = input.subarray(start, start + RECORD_SIZE);
  if (!ascii(record).startsWith(prefix)) throw new BinaryFormatSyntaxError(`SAS XPORT V8: unexpected record ${index + 1}; expected ${prefix}.`, { format: "SAS XPORT V8", code: "UNEXPECTED_RECORD", offset: start, section: "record-header", record: index + 1 });
  return record;
}

function readU16(bytes: Uint8Array, offset: number): number {
  return bytes[offset]! * 256 + bytes[offset + 1]!;
}

function readU32(bytes: Uint8Array, offset: number): number {
  return bytes[offset]! * 0x1000000 + bytes[offset + 1]! * 0x10000 +
    bytes[offset + 2]! * 0x100 + bytes[offset + 3]!;
}

function parseAsciiInteger(bytes: Uint8Array, start: number, length: number, name: string): number {
  const text = ascii(bytes.subarray(start, start + length)).trim();
  if (!/^\d+$/.test(text)) throw new BinaryFormatSyntaxError(`SAS XPORT V8: invalid ${name} field.`, { format: "SAS XPORT V8", code: "INVALID_INTEGER_FIELD", offset: start, section: name, record: Math.floor(start / RECORD_SIZE) + 1 });
  const value = Number(text);
  if (!Number.isSafeInteger(value)) throw new BinaryFormatRangeError(`SAS XPORT V8: ${name} is out of range.`, { format: "SAS XPORT V8", code: "INTEGER_FIELD_OUT_OF_RANGE", offset: start, section: name, record: Math.floor(start / RECORD_SIZE) + 1 });
  return value;
}

/** Whether `rows` rows of `rowLength` bytes fill `data` up to less than one record of blank padding. */
function fitsRows(data: Uint8Array, rowLength: number, rows: number): boolean {
  const used = rows * rowLength;
  const padding = data.length - used;
  if (padding < 0 || padding >= RECORD_SIZE) return false;
  for (let i = used; i < data.length; i++) if (data[i] !== 0x20) return false;
  return true;
}

function inferRowCount(data: Uint8Array, rowLength: number, fewest: boolean, declared: number | undefined): { rows: number; ambiguous: boolean } {
  // The count declared in the OBSV8 header: fewer complete rows is a cut file; it also settles an ambiguous end that
  // would be an error ("fewest" keeps haven's reading, D1374) (experiments/debug144-log.md I2).
  if (declared !== undefined) {
    if (declared * rowLength > data.length) {
      throw new BinaryFormatRangeError(`SAS XPORT V8: the header declares ${declared} observations but the data holds fewer.`, { format: "SAS XPORT V8", code: "TRUNCATED_OBSERVATION_DATA", section: "observation-data" });
    }
    if (!fewest && fitsRows(data, rowLength, declared)) return { rows: declared, ambiguous: false };
  }
  const candidates: number[] = [];
  const max = Math.floor(data.length / rowLength);
  const min = Math.max(0, Math.ceil((data.length - (RECORD_SIZE - 1)) / rowLength));
  for (let rows = min; rows <= max; rows++) {
    const used = rows * rowLength;
    const padding = data.length - used;
    if (padding < 0 || padding >= RECORD_SIZE) continue;
    let spaces = true;
    for (let i = used; i < data.length; i++) {
      if (data[i] !== 0x20) { spaces = false; break; }
    }
    if (spaces) candidates.push(rows);
    if (candidates.length > 1) break;
  }
  if (candidates.length > 1 && fewest) return { rows: candidates[0]!, ambiguous: true };
  if (candidates.length !== 1) {
    throw new BinaryFormatRangeError("SAS XPORT V8: observation count is ambiguous; pass options.rowCount.", { format: "SAS XPORT V8", code: "AMBIGUOUS_ROW_COUNT", section: "observation-data" });
  }
  return { rows: candidates[0]!, ambiguous: false };
}

/**
 * Read a single-member SAS XPORT V8 transport file, including long names,
 * labels, and format/informat descriptions. See specs/sas-xpt-v8.md.
 */
export function readXptV8(
  inputValue: BinaryBufferInput,
  options: ReadXptV8Options = {}
): SasXptV8DataFrame {
  const input = bytesOf(inputValue);
  const maxDataBytes = options.maxDataBytes ?? 512 * 1024 * 1024;
  const maxCells = options.maxCells ?? Number.MAX_SAFE_INTEGER;
  if (!Number.isSafeInteger(maxDataBytes) || maxDataBytes < 0) throw new TypeError("maxDataBytes must be a nonnegative safe integer.");
  if (!Number.isSafeInteger(maxCells) || maxCells < 0) throw new TypeError("maxCells must be a nonnegative safe integer.");
  if (input.length > maxDataBytes) throw new BinaryFormatRangeError("SAS XPORT V8: file exceeds configured byte limit.", { format: "SAS XPORT V8", code: "INPUT_BYTE_LIMIT", offset: 0, section: "input" });
  if (input.length === 0 || input.length % RECORD_SIZE !== 0) {
    throw new BinaryFormatRangeError("SAS XPORT V8: file length must be a nonzero multiple of 80 bytes.", { format: "SAS XPORT V8", code: "INVALID_FILE_LENGTH", offset: input.length, section: "file" });
  }

  const maxColumns = options.maxColumns ?? 100_000;
  const maxRows = options.maxRows ?? 10_000_000;
  if (!Number.isSafeInteger(maxColumns) || maxColumns < 1) throw new TypeError("maxColumns must be a positive safe integer.");
  if (!Number.isSafeInteger(maxRows) || maxRows < 0) throw new TypeError("maxRows must be a nonnegative safe integer.");

  let decoder: TextDecoder;
  try {
    decoder = new TextDecoder(options.encoding ?? "utf-8");
  } catch {
    throw new TypeError(`SAS XPORT V8: unsupported text encoding ${options.encoding}.`);
  }

  assertRecord(input, 0, LIBRARY_HEADER);
  assertRecord(input, 3, MEMBER_HEADER);
  assertRecord(input, 4, DESCRIPTOR_HEADER);
  const memberHeader = input.subarray(3 * RECORD_SIZE, 4 * RECORD_SIZE);
  const descriptorSize = parseAsciiInteger(memberHeader, 74, 4, "NAMESTR size");
  if (descriptorSize !== 140) throw new BinaryFormatSyntaxError(`SAS XPORT V8: NAMESTR size must be 140, got ${descriptorSize}.`, { format: "SAS XPORT V8", code: "INVALID_NAMESTR_SIZE", offset: 314, section: "member-header", record: 4 });

  const memberInfo = assertRecord(input, 5, "SAS ");
  const memberName = fieldText(memberInfo.subarray(8, 40), decoder);
  const created = ascii(memberInfo.subarray(64, 80)).trim();
  const memberInfo2 = input.subarray(6 * RECORD_SIZE, 7 * RECORD_SIZE);
  const modified = ascii(memberInfo2.subarray(0, 16)).trim();
  const memberLabel = fieldText(memberInfo2.subarray(32, 72), decoder);
  const memberType = fieldText(memberInfo2.subarray(72, 80), decoder);

  const namestrHeader = assertRecord(input, 7, NAMESTR_HEADER);
  const columnCount = parseAsciiInteger(namestrHeader, 52, 6, "variable count");
  if (columnCount < 1) throw new BinaryFormatSyntaxError("SAS XPORT V8: dataset must contain at least one variable.", { format: "SAS XPORT V8", code: "EMPTY_DATASET", offset: 612, section: "namestr-header", record: 8 });
  if (columnCount > maxColumns) throw new BinaryFormatRangeError(`SAS XPORT V8: variable count exceeds limit ${maxColumns}.`, { format: "SAS XPORT V8", code: "COLUMN_LIMIT", offset: 612, section: "namestr-header", record: 8 });

  const descriptorLength = columnCount * 140;
  const descriptorPaddedLength = Math.ceil(descriptorLength / RECORD_SIZE) * RECORD_SIZE;
  const descriptorStart = 8 * RECORD_SIZE;
  const descriptorEnd = descriptorStart + descriptorPaddedLength;
  if (descriptorEnd + RECORD_SIZE > input.length) throw new BinaryFormatRangeError("SAS XPORT V8: truncated NAMESTR section.", { format: "SAS XPORT V8", code: "TRUNCATED_NAMESTR", offset: input.length, section: "namestr-descriptors" });
  const descriptorBytes = input.subarray(descriptorStart, descriptorStart + descriptorLength);

  const variables: {
    name: string; label: string; type: "numeric" | "character"; length: number; position: number;
    format: string; informat: string; formatWidth: number; formatDecimals: number; labelLength: number;
  }[] = [];
  const names = new Set<string>();
  let rowLength = 0;

  for (let i = 0; i < columnCount; i++) {
    const start = i * 140;
    const descriptor = descriptorBytes.subarray(start, start + 140);
    const typeCode = readU16(descriptor, 0);
    const length = readU16(descriptor, 4);
    const shortName = fieldText(descriptor.subarray(8, 16), decoder);
    const longName = fieldText(descriptor.subarray(88, 120), decoder);
    const name = longName || shortName;
    const shortLabel = fieldText(descriptor.subarray(16, 56), decoder);
    const labelLength = readU16(descriptor, 120);
    const format = fieldText(descriptor.subarray(56, 64), decoder);
    const formatWidth = readU16(descriptor, 64);
    const formatDecimals = readU16(descriptor, 66);
    const informat = fieldText(descriptor.subarray(72, 80), decoder);
    const position = readU32(descriptor, 84);

    if (typeCode !== 1 && typeCode !== 2) throw new BinaryFormatSyntaxError(`SAS XPORT V8: unsupported type code ${typeCode} for variable ${i + 1}.`, { format: "SAS XPORT V8", code: "UNSUPPORTED_VARIABLE_TYPE", offset: descriptorStart + start, section: "namestr-descriptor", record: Math.floor((descriptorStart + start) / RECORD_SIZE) + 1, variable: String(i + 1) });
    if (!name) throw new BinaryFormatSyntaxError(`SAS XPORT V8: variable ${i + 1} has an empty name.`, { format: "SAS XPORT V8", code: "EMPTY_VARIABLE_NAME", offset: descriptorStart + start + 8, section: "namestr-descriptor", record: Math.floor((descriptorStart + start) / RECORD_SIZE) + 1, variable: String(i + 1) });
    if (names.has(name)) throw new BinaryFormatSyntaxError(`SAS XPORT V8: duplicate variable name ${name}.`, { format: "SAS XPORT V8", code: "DUPLICATE_VARIABLE_NAME", offset: descriptorStart + start + 8, section: "namestr-descriptor", record: Math.floor((descriptorStart + start) / RECORD_SIZE) + 1, variable: name });
    if (length < 1 || (typeCode === 1 && length > 8) || (typeCode === 2 && length > 32767)) throw new BinaryFormatSyntaxError(`SAS XPORT V8: invalid length for variable ${name}.`, { format: "SAS XPORT V8", code: "INVALID_VARIABLE_LENGTH", offset: descriptorStart + start + 4, section: "namestr-descriptor", record: Math.floor((descriptorStart + start) / RECORD_SIZE) + 1, variable: name });
    if (labelLength > 256) throw new BinaryFormatRangeError(`SAS XPORT V8: label for ${name} exceeds 256 bytes.`, { format: "SAS XPORT V8", code: "LABEL_LENGTH_LIMIT", offset: descriptorStart + start + 120, section: "namestr-descriptor", record: Math.floor((descriptorStart + start) / RECORD_SIZE) + 1, variable: name });
    if (position + length > 0x7fffffff) throw new BinaryFormatRangeError(`SAS XPORT V8: invalid position for variable ${name}.`, { format: "SAS XPORT V8", code: "INVALID_VARIABLE_POSITION", offset: descriptorStart + start + 84, section: "namestr-descriptor", record: Math.floor((descriptorStart + start) / RECORD_SIZE) + 1, variable: name });

    names.add(name);
    rowLength = Math.max(rowLength, position + length);
    variables.push({
      name, label: shortLabel, type: typeCode === 1 ? "numeric" : "character", length, position,
      format, informat, formatWidth, formatDecimals, labelLength
    });
  }

  let nextRecord = 8 + descriptorPaddedLength / RECORD_SIZE;
  const nextText = nextRecord * RECORD_SIZE < input.length
    ? ascii(input.subarray(nextRecord * RECORD_SIZE, nextRecord * RECORD_SIZE + RECORD_SIZE))
    : "";
  if (nextText.startsWith(LABEL_V8_HEADER) || nextText.startsWith(LABEL_V9_HEADER)) {
    const isV9 = nextText.startsWith(LABEL_V9_HEADER);
    const labelHeader = input.subarray(nextRecord * RECORD_SIZE, (nextRecord + 1) * RECORD_SIZE);
    const labelCount = parseAsciiInteger(labelHeader, 48, 5, "long-label descriptor count");
    let offset = 0;
    const labelDataStart = (nextRecord + 1) * RECORD_SIZE;
    const labelData = input.subarray(labelDataStart);
    for (let i = 0; i < labelCount; i++) {
      const headerLength = isV9 ? 5 : 6;
      if (offset + headerLength > labelData.length) throw new BinaryFormatRangeError("SAS XPORT V8: truncated long-label descriptor.", { format: "SAS XPORT V8", code: "TRUNCATED_LONG_LABEL_HEADER", offset: labelDataStart + offset, section: "long-label-data", record: nextRecord + 2 + Math.floor(offset / RECORD_SIZE) });
      let variableIndex: number;
      let nameLength: number;
      let labelLength: number;
      let formatLength = 0;
      let informatLength = 0;
      if (isV9) {
        variableIndex = labelData[offset++]!;
        nameLength = labelData[offset++]!;
        labelLength = labelData[offset++]!;
        formatLength = labelData[offset++]!;
        informatLength = labelData[offset++]!;
      } else {
        variableIndex = readU16(labelData, offset); offset += 2;
        nameLength = readU16(labelData, offset); offset += 2;
        labelLength = readU16(labelData, offset); offset += 2;
      }
      const totalTextLength = nameLength + labelLength + formatLength + informatLength;
      if (offset + totalTextLength > labelData.length) throw new BinaryFormatRangeError("SAS XPORT V8: long-label descriptor exceeds file bounds.", { format: "SAS XPORT V8", code: "TRUNCATED_LONG_LABEL_TEXT", offset: labelDataStart + offset, section: "long-label-data", record: nextRecord + 2 + Math.floor(offset / RECORD_SIZE) });
      if (variableIndex < 1 || variableIndex > variables.length) throw new BinaryFormatSyntaxError("SAS XPORT V8: long-label descriptor has invalid variable index.", { format: "SAS XPORT V8", code: "INVALID_LONG_LABEL_VARIABLE_INDEX", offset: labelDataStart + offset - headerLength, section: "long-label-data", record: nextRecord + 2 + Math.floor((offset - headerLength) / RECORD_SIZE) });
      const variable = variables[variableIndex - 1]!;
      const name = fieldText(labelData.subarray(offset, offset + nameLength), decoder); offset += nameLength;
      const label = fieldText(labelData.subarray(offset, offset + labelLength), decoder); offset += labelLength;
      const format = fieldText(labelData.subarray(offset, offset + formatLength), decoder); offset += formatLength;
      const informat = fieldText(labelData.subarray(offset, offset + informatLength), decoder); offset += informatLength;
      if (name && name !== variable.name) throw new BinaryFormatSyntaxError("SAS XPORT V8: long-label variable name disagrees with NAMESTR.", { format: "SAS XPORT V8", code: "LONG_LABEL_NAME_MISMATCH", offset: labelDataStart + offset - nameLength, section: "long-label-data", variable: variable.name });
      if (label) variable.label = label;
      if (format) variable.format = format;
      if (informat) variable.informat = informat;
    }
    const paddedLabelLength = Math.ceil(offset / RECORD_SIZE) * RECORD_SIZE;
    for (let i = offset; i < paddedLabelLength; i++) {
      if (labelData[i] !== 0x20) throw new BinaryFormatSyntaxError("SAS XPORT V8: nonblank byte in long-label padding.", { format: "SAS XPORT V8", code: "NONBLANK_LONG_LABEL_PADDING", offset: labelDataStart + i, section: "long-label-padding" });
    }
    nextRecord = (labelDataStart + paddedLabelLength) / RECORD_SIZE;
  } else {
    if (variables.some((variable) => variable.labelLength > 40)) {
      throw new BinaryFormatSyntaxError("SAS XPORT V8: NAMESTR declares a long label but no LABELV8/LABELV9 section follows.", { format: "SAS XPORT V8", code: "MISSING_LONG_LABEL_SECTION", offset: nextRecord * RECORD_SIZE, section: "record-header" });
    }
  }

  const observationHeader = assertRecord(input, nextRecord, OBSERVATION_HEADER);
  // Bytes 48-62 of the OBSV8 header hold the observation count; blank or non-numeric means none (experiments/debug144-log.md I2).
  const declaredText = ascii(observationHeader.subarray(48, 63)).trim();
  const declaredRows = /^\d+$/.test(declaredText) && Number.isSafeInteger(Number(declaredText)) ? Number(declaredText) : undefined;
  const dataStart = (nextRecord + 1) * RECORD_SIZE;
  // the observations of this member end where the next member's header record starts, on a record boundary
  const data = input.subarray(dataStart, nextMember(input, dataStart));
  if (data.length % RECORD_SIZE !== 0) throw new BinaryFormatRangeError("SAS XPORT V8: data section is not record-aligned.", { format: "SAS XPORT V8", code: "UNALIGNED_OBSERVATION_DATA", offset: dataStart + data.length - (data.length % RECORD_SIZE), section: "observation-data" });

  const inferred = options.rowCount === undefined ? inferRowCount(data, rowLength, options.ambiguousRows === "fewest", declaredRows) : null;
  const rowCount = inferred ? inferred.rows : options.rowCount!;
  if (!Number.isSafeInteger(rowCount) || rowCount < 0) throw new TypeError("rowCount must be a nonnegative safe integer.");
  if (rowCount > maxRows) throw new BinaryFormatRangeError(`SAS XPORT V8: row count exceeds limit ${maxRows}.`, { format: "SAS XPORT V8", code: "ROW_LIMIT", section: "observation-data" });
  const cellCount = rowCount * columnCount;
  if (!Number.isSafeInteger(cellCount) || cellCount > maxCells) throw new BinaryFormatRangeError(`SAS XPORT V8: cell count exceeds limit ${maxCells}.`, { format: "SAS XPORT V8", code: "CELL_LIMIT", section: "observation-data" });
  const usedBytes = rowCount * rowLength;
  if (!Number.isSafeInteger(usedBytes) || usedBytes > data.length) throw new BinaryFormatRangeError("SAS XPORT V8: rowCount exceeds available data.", { format: "SAS XPORT V8", code: "TRUNCATED_OBSERVATION_DATA", offset: dataStart + data.length, section: "observation-data" });
  const padding = data.length - usedBytes;
  if (padding >= RECORD_SIZE) throw new BinaryFormatSyntaxError("SAS XPORT V8: rowCount leaves more than one padded record.", { format: "SAS XPORT V8", code: "EXCESS_OBSERVATION_PADDING", offset: dataStart + usedBytes, section: "observation-data" });
  for (let i = usedBytes; i < data.length; i++) {
    if (data[i] !== 0x20) throw new BinaryFormatSyntaxError(`SAS XPORT V8: nonblank byte after rowCount at data offset ${i}.`, { format: "SAS XPORT V8", code: "NONBLANK_PADDING", offset: dataStart + i, section: "observation-data" });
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
          format: "SAS XPORT V8",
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

  const publicVariables: SasXptV8VariableMetadata[] = variables.map((variable) => ({
    name: variable.name, label: variable.label, type: variable.type, length: variable.length,
    position: variable.position, format: variable.format, informat: variable.informat,
    formatWidth: variable.formatWidth, formatDecimals: variable.formatDecimals
  }));

  return {
    names: variables.map((variable) => variable.name),
    columns,
    nrow: rowCount,
    ncol: variables.length,
    metadata: {
      format: "SAS XPORT V8", memberName, memberLabel, memberType, created, modified,
      variables: publicVariables, missingValues, rowCountAmbiguous: inferred?.ambiguous ?? false
    }
  };
}
