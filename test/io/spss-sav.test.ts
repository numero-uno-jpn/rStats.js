import { describe, expect, it } from "vitest";

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes.slice().buffer as ArrayBuffer);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function loadFileBytes(bytes: Uint8Array, name: string): Promise<Uint8Array> {
  const file = new File([bytes.slice().buffer as ArrayBuffer], name);
  return new Uint8Array(await file.arrayBuffer());
}
import { readSpssSav } from "../../src/io/spss-sav.js";
import { BinaryFormatRangeError, BinaryFormatSyntaxError } from "../../src/io/errors.js";

/** The error that a call throws (fails the test when it returns) */
function thrown(fn: () => unknown): unknown {
  try {
    fn();
  } catch (error) {
    return error;
  }
  throw new Error("expected the call to throw");
}

const encoder = new TextEncoder();
const missingBits = 0xffefffffffffffffn;
const lowestBits = 0xffeffffffffffffen;
const highestBits = 0x7fefffffffffffffn;

function concat(...parts: Uint8Array[]): Uint8Array {
  const size = parts.reduce((sum, part) => sum + part.length, 0);
  const result = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) { result.set(part, offset); offset += part.length; }
  return result;
}

function i32(value: number, little: boolean): Uint8Array {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setInt32(0, value, little);
  return bytes;
}

function f64(value: number, little: boolean): Uint8Array {
  const bytes = new Uint8Array(8);
  new DataView(bytes.buffer).setFloat64(0, value, little);
  return bytes;
}

function encodeVaxD(value: number): Uint8Array {
  const bytes = new Uint8Array(8);
  if (value === 0) return bytes;
  const negative = value < 0;
  const absolute = Math.abs(value);
  const binaryExponent = Math.floor(Math.log2(absolute)) + 1;
  const biasedExponent = binaryExponent + 128;
  if (biasedExponent < 1 || biasedExponent > 255) throw new RangeError("VAX D test value is out of range.");
  const normalized = absolute / Math.pow(2, binaryExponent);
  const fraction = BigInt(Math.round((normalized - 0.5) * 2 ** 56));
  const words = [
    (negative ? 0x8000 : 0) | (biasedExponent << 7) | Number((fraction >> 48n) & 0x7fn),
    Number((fraction >> 32n) & 0xffffn),
    Number((fraction >> 16n) & 0xffffn),
    Number(fraction & 0xffffn)
  ];
  const view = new DataView(bytes.buffer);
  words.forEach((word, index) => view.setUint16(index * 2, word, true));
  return bytes;
}

function encodeIbmHfp(value: number, little: boolean): Uint8Array {
  if (value === 0) return new Uint8Array(8);
  const negative = value < 0;
  const absolute = Math.abs(value);
  let exponent = Math.floor(Math.log(absolute) / Math.log(16)) + 1;
  let fraction = BigInt(Math.round((absolute / Math.pow(16, exponent)) * 2 ** 56));
  if (fraction >= (1n << 56n)) {
    fraction >>= 4n;
    exponent++;
  }
  if (exponent + 64 < 0 || exponent + 64 > 127) throw new RangeError("IBM HFP test value is out of range.");
  const bits = (negative ? 1n << 63n : 0n)
    | (BigInt(exponent + 64) << 56n)
    | fraction;
  const bytes = new Uint8Array(8);
  new DataView(bytes.buffer).setBigUint64(0, bits, false);
  return little ? bytes.reverse() : bytes;
}

function numericBytes(value: number, little: boolean, floatingRep: number): Uint8Array {
  if (floatingRep === 3) return encodeVaxD(value);
  if (floatingRep === 2) return encodeIbmHfp(value, little);
  return f64(value, little);
}

function u64(value: bigint, little: boolean): Uint8Array {
  const bytes = new Uint8Array(8);
  new DataView(bytes.buffer).setBigUint64(0, value, little);
  return bytes;
}

function i64(value: bigint, little: boolean): Uint8Array {
  const bytes = new Uint8Array(8);
  new DataView(bytes.buffer).setBigInt64(0, value, little);
  return bytes;
}

function fixed(text: string, length: number): Uint8Array {
  const bytes = new Uint8Array(length).fill(0x20);
  bytes.set(encoder.encode(text).subarray(0, length));
  return bytes;
}

function variableRecord(
  type: number, name: string, label: string, missingCount: number,
  missingValues: Uint8Array[], little: boolean
): Uint8Array {
  const fixedRecord = new Uint8Array(28);
  const view = new DataView(fixedRecord.buffer);
  view.setInt32(0, type, little);
  view.setInt32(4, label ? 1 : 0, little);
  view.setInt32(8, missingCount, little);
  view.setUint32(12, 0, little);
  view.setUint32(16, 0, little);
  fixedRecord.set(fixed(name, 8), 20);
  const labelBytes = encoder.encode(label);
  const labelRecord = label ? concat(i32(labelBytes.length, little), (() => {
    const padded = new Uint8Array(Math.ceil(labelBytes.length / 4) * 4).fill(0);
    padded.set(labelBytes);
    return padded;
  })()) : new Uint8Array(0);
  return concat(i32(2, little), fixedRecord, labelRecord, ...missingValues);
}

function valueLabelRecord(little: boolean, floatingRep = 1, variableIndex = 1): Uint8Array {
  const entries = [
    { value: 1, label: "Low" },
    { value: 2, label: "High" }
  ].map(({ value, label }) => {
    const bytes = encoder.encode(label);
    const paddedLength = Math.ceil((bytes.length + 1) / 8) * 8 - 1;
    const padded = new Uint8Array(paddedLength).fill(0x20);
    padded.set(bytes);
    return concat(numericBytes(value, little, floatingRep), new Uint8Array([bytes.length]), padded);
  });
  return concat(i32(3, little), i32(entries.length, little), ...entries,
    i32(4, little), i32(1, little), i32(variableIndex, little));
}

function infoRecord(subtype: number, data: Uint8Array, elementSize: number, little: boolean): Uint8Array {
  return concat(i32(7, little), i32(subtype, little), i32(elementSize, little),
    i32(data.length / elementSize, little), data);
}

function extendedCaseRecord(caseCount: bigint, little = true, marker = 1n, elementSize = 8): Uint8Array {
  return infoRecord(16, concat(i64(marker, little), i64(caseCount, little)), elementSize, little);
}

function makePrefixWithExtendedCaseCount(headerCaseCount: number, extendedCaseCount: bigint): Uint8Array {
  return makePrefix(0, true, headerCaseCount, 1, true, 2, 4, 8, false, false, true,
    null, null, null, null, null, null, [], [extendedCaseRecord(extendedCaseCount)]);
}

function makePrefixWithDisplay(values: number[]): Uint8Array {
  return makePrefix(0, true, 2, 1, true, 2, 4, 8, false, false, true, values);
}

function makePrefixWithExtraProductInfo(value: string): Uint8Array {
  return makePrefix(0, true, 2, 1, true, 2, 4, 8, false, false, true, null, value);
}

function makePrefixWithInfoRecord(record: Uint8Array, includeDefaultEncoding = true): Uint8Array {
  return makePrefix(0, true, 2, 1, true, 2, 4, 8, false, false, true,
    null, null, null, null, null, null, [], [], true, "Score variable", "Group variable", "long_group", [record], includeDefaultEncoding);
}

function makePrefixWithVariableSets(value: string): Uint8Array {
  return makePrefix(0, true, 2, 1, true, 2, 4, 8, false, false, true, null, null, value);
}

function makePrefixWithMultipleResponseSets(legacy: string | null, counted: string | null): Uint8Array {
  return makePrefix(0, true, 2, 1, true, 2, 4, 8, false, false, true, null, null, null, legacy, counted);
}

function makePrefix(compression: number, little: boolean, caseCount = 2, floatingRep = 1, includeFloatingInfo = true, machineEndianness = little ? 2 : 1, machineInfoElementSize = 4, floatingInfoElementSize = 8, duplicateMachineInfo = false, duplicateFloatingInfo = false, includeMachineInfo = true, displayValues: number[] | null = null, extraProductInfo: string | null = null, variableSetText: string | null = null, legacyMultipleResponseText: string | null = null, countedMultipleResponseText: string | null = null, dataFileAttributes: string | null = null, variableAttributes: string[] = [], extendedCaseRecords: Uint8Array[] = [], includeLongNames = true, scoreLabel = "Score variable", groupLabel = "Group variable", longGroupName = "long_group", additionalInfoRecords: Uint8Array[] = [], includeCharacterEncoding = true): Uint8Array {
  const header = new Uint8Array(176).fill(0x20);
  header.set(encoder.encode("$FL2"), 0);
  header.set(fixed("SPSS Statistics Data File", 60), 4);
  const hv = new DataView(header.buffer);
  hv.setInt32(64, 2, little);
  hv.setInt32(68, 2, little);
  hv.setInt32(72, compression, little);
  hv.setInt32(76, 0, little);
  hv.setInt32(80, caseCount, little);
  if (floatingRep === 3) header.set(encodeVaxD(100), 84);
  else if (floatingRep === 2) header.set(encodeIbmHfp(100, little), 84);
  else hv.setFloat64(84, 100, little);
  header.set(fixed("05 DEC 26", 9), 92);
  header.set(fixed("12:00:00", 8), 101);
  header.set(fixed("oracle sav", 64), 109);

  const scoreMissing = numericBytes(90, little, floatingRep).length
    ? concat(numericBytes(90, little, floatingRep), numericBytes(100, little, floatingRep), numericBytes(99, little, floatingRep))
    : new Uint8Array(0);
  const groupMissing = fixed("NA", 8);
  const vars = concat(
    variableRecord(0, "score", scoreLabel, -3, [scoreMissing], little),
    variableRecord(5, "group", groupLabel, 1, [groupMissing], little)
  );
  const machine = new Uint8Array(32);
  const mv = new DataView(machine.buffer);
  mv.setInt32(16, floatingRep, little);
  mv.setInt32(20, compression, little);
  mv.setInt32(24, machineEndianness, little);
  mv.setInt32(28, 65001, little);
  const fp = floatingRep === 3
    ? concat(
      new Uint8Array([0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff]),
      new Uint8Array([0xff, 0x7f, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff]),
      new Uint8Array([0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xfe, 0xff])
    )
    : floatingRep === 2
      ? concat(u64(0xffffffffffffffffn, little), u64(0x7fffffffffffffffn, little), u64(0xfffffffffffffffen, little))
      : concat(u64(missingBits, little), u64(highestBits, little), u64(lowestBits, little));
  const longNames = encoder.encode("score=long_score\tgroup=" + longGroupName + "\0");
  const charset = encoder.encode("UTF-8");
  const machineRecord = infoRecord(3, machine, machineInfoElementSize, little);
  const floatingRecord = infoRecord(4, fp, floatingInfoElementSize, little);
  const displayRecord = displayValues
    ? infoRecord(11, concat(...displayValues.map((value) => i32(value, little))), 4, little)
    : new Uint8Array(0);
  const variableSetsRecord = variableSetText === null
    ? new Uint8Array(0)
    : infoRecord(5, encoder.encode(variableSetText), 1, little);
  const legacyMultipleResponseRecord = legacyMultipleResponseText === null
    ? new Uint8Array(0)
    : infoRecord(7, encoder.encode(legacyMultipleResponseText), 1, little);
  const countedMultipleResponseRecord = countedMultipleResponseText === null
    ? new Uint8Array(0)
    : infoRecord(19, encoder.encode(countedMultipleResponseText), 1, little);
  const productInfoRecord = extraProductInfo === null
    ? new Uint8Array(0)
    : infoRecord(10, encoder.encode(extraProductInfo), 1, little);
  const infos = concat(
    includeMachineInfo ? machineRecord : new Uint8Array(0),
    includeMachineInfo && duplicateMachineInfo ? machineRecord : new Uint8Array(0),
    includeFloatingInfo ? floatingRecord : new Uint8Array(0),
    includeFloatingInfo && duplicateFloatingInfo ? floatingRecord : new Uint8Array(0),
    variableSetsRecord,
    legacyMultipleResponseRecord,
    productInfoRecord,
    displayRecord,
    ...(includeLongNames ? [infoRecord(13, longNames, 1, little)] : []),
    ...extendedCaseRecords,
    ...additionalInfoRecords,
    ...(dataFileAttributes === null ? [] : [infoRecord(17, encoder.encode(dataFileAttributes), 1, little)]),
    ...variableAttributes.map((value) => infoRecord(18, encoder.encode(value), 1, little)),
    countedMultipleResponseRecord,
    ...(includeCharacterEncoding ? [infoRecord(20, charset, 1, little)] : [])
  );
  return concat(header, vars, valueLabelRecord(little, floatingRep), infos, i32(999, little), i32(0, little));
}

function rawRows(little: boolean, floatingRep = 1, scores: number[] = [1, 99]): Uint8Array {
  return concat(numericBytes(scores[0]!, little, floatingRep), fixed("A", 8),
    numericBytes(scores[1]!, little, floatingRep), fixed("NA", 8));
}

function compressedRows(): Uint8Array {
  return concat(new Uint8Array([101, 253, 199, 253, 0, 0, 0, 0]), fixed("A", 8), fixed("NA", 8));
}


function makeLongStringFile(): Uint8Array {
  const little = true;
  const header = new Uint8Array(176).fill(0x20);
  header.set(encoder.encode("$FL2"), 0);
  header.set(fixed("SPSS long string fixture", 60), 4);
  const hv = new DataView(header.buffer);
  hv.setInt32(64, 2, little);
  hv.setInt32(68, 39, little);
  hv.setInt32(72, 0, little);
  hv.setInt32(76, 0, little);
  hv.setInt32(80, 2, little);
  hv.setFloat64(84, 100, little);
  header.set(fixed("05 DEC 26", 9), 92);
  header.set(fixed("12:00:00", 8), 101);
  header.set(fixed("long string", 64), 109);

  const machine = new Uint8Array(32);
  const mv = new DataView(machine.buffer);
  mv.setInt32(16, 1, little);
  mv.setInt32(20, 0, little);
  mv.setInt32(24, 2, little);
  mv.setInt32(28, 65001, little);
  const fp = concat(u64(missingBits, little), u64(highestBits, little), u64(lowestBits, little));

  const widthInfo = encoder.encode("vlong=300\0");
  const name = encoder.encode("vlong");
  const label = encoder.encode("Alpha");
  const labelValue = encoder.encode("abc");
  const longLabels = concat(
    i32(name.length, little), name, i32(0, little), i32(1, little),
    i32(labelValue.length, little), labelValue, i32(label.length, little), label
  );
  const missingValue = encoder.encode("xyz");
  const longMissing = concat(
    i32(name.length, little), name, new Uint8Array([1]),
    i32(missingValue.length, little), missingValue
  );

  // the layout of SPSS's and haven's files: a 300-byte string is two segment variables, 255 bytes wide (32 slots)
  // and 300 - 252 = 48 bytes wide (6 slots), each followed by its continuation records
  const continuations = (n: number) => Array.from({ length: n }, () => variableRecord(-1, "", "", 0, [], little));
  const prefix = concat(
    header,
    variableRecord(255, "vlong", "", 0, [], little),
    ...continuations(31),
    variableRecord(48, "vlong1", "", 0, [], little),
    ...continuations(5),
    variableRecord(0, "score", "", 0, [], little),
    valueLabelRecord(little, 1, 39),
    infoRecord(3, machine, 4, little),
    infoRecord(4, fp, 8, little),
    infoRecord(14, widthInfo, 1, little),
    infoRecord(21, longLabels, 1, little),
    infoRecord(22, longMissing, 1, little),
    i32(999, little), i32(0, little)
  );
  const row1 = new Uint8Array(312).fill(0x20);
  const row2 = new Uint8Array(312).fill(0x20);
  row1.set(encoder.encode("abc"), 0);
  row2.set(encoder.encode("xyz"), 0);
  row1.set(numericBytes(7, little, 1), 304);
  row2.set(numericBytes(8, little, 1), 304);
  return concat(prefix, row1, row2);
}

async function zlib(input: Uint8Array): Promise<Uint8Array> {
  const payload = input.slice().buffer as ArrayBuffer;
  const stream = new Blob([payload]).stream().pipeThrough(new CompressionStream("deflate"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function appendZsav(prefix: Uint8Array, raw: Uint8Array, little: boolean): Promise<Uint8Array> {
  const compressed = await zlib(raw);
  const dataStart = prefix.length;
  const trailerOffset = dataStart + 24 + compressed.length;
  const trailerLength = 48;
  const suffix = new Uint8Array(24 + compressed.length + trailerLength);
  const header = new DataView(suffix.buffer);
  header.setBigUint64(0, BigInt(dataStart), little);
  header.setBigUint64(8, BigInt(trailerOffset), little);
  header.setBigUint64(16, BigInt(trailerLength), little);
  suffix.set(compressed, 24);
  const trailer = new DataView(suffix.buffer, 24 + compressed.length, trailerLength);
  trailer.setBigInt64(0, 0n, little);
  trailer.setBigInt64(8, 0n, little);
  trailer.setInt32(16, 65_536, little);
  trailer.setInt32(20, 1, little);
  trailer.setBigUint64(24, BigInt(dataStart), little);
  trailer.setBigUint64(32, BigInt(dataStart + 24), little);
  trailer.setInt32(40, raw.length, little);
  trailer.setInt32(44, compressed.length, little);
  return concat(prefix, suffix);
}

function findBytes(haystack: Uint8Array, needle: Uint8Array): number {
  for (let offset = 0; offset <= haystack.length - needle.length; offset++) {
    if (needle.every((byte, index) => haystack[offset + index] === byte)) return offset;
  }
  return -1;
}

describe("SPSS SAV / ZSAV reader", () => {
  it("reconstructs and loads the VAX D manual-equivalent file through the File API", async () => {
    const scores = [1, 1.5, -1.5, 2 ** -128, 2 ** 126, 99];
    const groups = ["A", "B", "C", "D", "E", "NA"];
    const rows = concat(...scores.map((score, index) =>
      concat(numericBytes(score, true, 3), fixed(groups[index]!, 8))));
    const fixture = concat(makePrefix(0, true, 6, 3, true, 2, 4, 8, false, false, true, null, null, null, null, null, null, [], [], true, "Long score", "Group name", "group_name"), rows);
    expect(fixture).toHaveLength(619);
    expect(await sha256Hex(fixture))
      .toBe("133f15745ff441edde6ba20215cbbf4993982612ffbc7c94d8aa5b7f056ba369");
    const loaded = await loadFileBytes(fixture, "synthetic-vax-d.sav");
    const data = await readSpssSav(loaded);
    expect(data.metadata.floatingPointRepresentation).toBe("VAX D");
    expect(data.columns.long_score).toEqual([1, 1.5, -1.5, 2 ** -128, 2 ** 126, null]);
    expect(data.columns.group_name).toEqual(["A", "B", "C", "D", "E", null]);
  });

  it("preserves the original case of long variable names", async () => {
    const prefix = makePrefix(0, true);
    const original = encoder.encode("score=long_score");
    const replacement = encoder.encode("score=Long_Score");
    let offset = -1;
    for (let i = 0; i <= prefix.length - original.length; i++) {
      if (original.every((byte, j) => prefix[i + j] === byte)) { offset = i; break; }
    }
    expect(offset).toBeGreaterThanOrEqual(0);
    prefix.set(replacement, offset);
    const data = await readSpssSav(concat(prefix, rawRows(true, 1, [1, 88])));
    expect(data.names[0]).toBe("Long_Score");
  });

  it("preserves the original case of short variable names", async () => {
    const prefix = makePrefix(0, true, 2, 1, true, 2, 4, 8, false, false, true,
      null, null, null, null, null, null, [], [], false);
    prefix.set(fixed("Age", 8), 200);
    const data = await readSpssSav(concat(prefix, rawRows(true, 1, [1, 88])));
    expect(data.names).toEqual(["Age", "group"]);
    expect(data.columns.Age).toEqual([1, 88]);
  });


  it("uses the extended 64-bit case count when the 32-bit header count is unknown", async () => {
    const prefix = makePrefixWithExtendedCaseCount(-1, 3n);
    const rows = concat(
      numericBytes(1, true, 1), fixed("A", 8),
      numericBytes(2, true, 1), fixed("B", 8),
      numericBytes(3, true, 1), fixed("C", 8)
    );
    const data = await readSpssSav(concat(prefix, rows));
    expect(data.nrow).toBe(3);
    expect(data.columns.long_score).toEqual([1, 2, 3]);
    expect(data.columns.long_group).toEqual(["A", "B", "C"]);
  });

  it("reads the extended case count in big-endian files", async () => {
    const prefix = makePrefix(
      0, false, 2, 1, true, 1, 4, 8, false, false, true,
      null, null, null, null, null, null, [], [extendedCaseRecord(2n, false)]
    );
    const data = await readSpssSav(concat(prefix, rawRows(false)));
    expect(data.nrow).toBe(2);
    expect(data.columns.long_score).toEqual([1, null]);
  });

  it("accepts an unknown extended count and falls back to the 32-bit header count", async () => {
    const prefix = makePrefixWithExtendedCaseCount(2, -1n);
    const data = await readSpssSav(concat(prefix, rawRows(true)));
    expect(data.nrow).toBe(2);
  });

  it("rejects conflicting and over-limit extended case counts before reading rows", async () => {
    expect(() => readSpssSav(concat(makePrefixWithExtendedCaseCount(2, 3n), rawRows(true))))
      .toThrow(/header case count disagrees/);
    expect(() => readSpssSav(concat(makePrefixWithExtendedCaseCount(-1, 2_147_483_648n), rawRows(true)), { maxRows: 100 }))
      .toThrow(/case count exceeds limit 100/);
  });

  it("rejects malformed, duplicate, and invalid-marker extended case-count records", async () => {
    const malformed = makePrefix(0, true, 2, 1, true, 2, 4, 8, false, false, true,
      null, null, null, null, null, null, [], [extendedCaseRecord(2n, true, 1n, 4)]);
    expect(() => readSpssSav(concat(malformed, rawRows(true))))
      .toThrow(/malformed extended number of cases/);
    const duplicate = makePrefix(0, true, 2, 1, true, 2, 4, 8, false, false, true,
      null, null, null, null, null, null, [], [extendedCaseRecord(2n), extendedCaseRecord(2n)]);
    expect(() => readSpssSav(concat(duplicate, rawRows(true))))
      .toThrow(/duplicate extended number of cases/);
    const badMarker = makePrefix(0, true, 2, 1, true, 2, 4, 8, false, false, true,
      null, null, null, null, null, null, [], [extendedCaseRecord(2n, true, 0n)]);
    expect(() => readSpssSav(concat(badMarker, rawRows(true))))
      .toThrow(/invalid extended number of cases marker/);
    const invalidNegative = makePrefix(0, true, 2, 1, true, 2, 4, 8, false, false, true,
      null, null, null, null, null, null, [], [extendedCaseRecord(-2n)]);
    expect(() => readSpssSav(concat(invalidNegative, rawRows(true))))
      .toThrow(/invalid negative extended number of cases/);
  });

  it("preserves data-file and repeated variable attribute records as decoded text", async () => {
    const dataFileText = "study('pilot'\n'phase 2'\n)";
    const variableText = [
      "long_score:fred('23'\n'34'\n)bert('123'\n)",
      "long_group:$@Role('1'\n)"
    ];
    const prefix = makePrefix(
      0, true, 2, 1, true, 2, 4, 8, false, false, true,
      null, null, null, null, null, dataFileText, variableText
    );
    const data = await readSpssSav(concat(prefix, rawRows(true)));
    expect(data.metadata.dataFileAttributes).toBe(dataFileText);
    expect(data.metadata.variableAttributes).toEqual(variableText);
  });

  it("rejects duplicate, malformed, and empty character-encoding extension records", async () => {
    const duplicate = makePrefixWithInfoRecord(infoRecord(20, encoder.encode("UTF-8"), 1, true));
    expect(thrown(() => readSpssSav(concat(duplicate, rawRows(true))))).toMatchObject({
      format: "SPSS SAV", code: "DUPLICATE_CHARACTER_ENCODING", section: "info-record:20"
    });

    const wrongElementSize = makePrefixWithInfoRecord(infoRecord(20, encoder.encode("UTF-8 "), 2, true));
    expect(thrown(() => readSpssSav(concat(wrongElementSize, rawRows(true))))).toMatchObject({
      format: "SPSS SAV", code: "INVALID_CHARACTER_ENCODING_LAYOUT", section: "info-record:20"
    });

    const emptyPayload = makePrefixWithInfoRecord(infoRecord(20, new Uint8Array(0), 1, true));
    expect(thrown(() => readSpssSav(concat(emptyPayload, rawRows(true))))).toMatchObject({
      format: "SPSS SAV", code: "INVALID_CHARACTER_ENCODING_LAYOUT", section: "info-record:20"
    });

    const emptyName = makePrefixWithInfoRecord(infoRecord(20, encoder.encode(" "), 1, true));
    expect(thrown(() => readSpssSav(concat(emptyName, rawRows(true))))).toMatchObject({
      format: "SPSS SAV", code: "INVALID_CHARACTER_ENCODING_NAME", section: "info-record:20"
    });

    const longUnknownName = "x".repeat(64);
    const longNamePrefix = makePrefixWithInfoRecord(infoRecord(20, encoder.encode(longUnknownName), 1, true), false);
    expect(thrown(() => readSpssSav(concat(longNamePrefix, rawRows(true))))).toBeInstanceOf(TypeError);
  });

  it("reads uncompressed numeric/string variables, labels, long names, and user-missing values", async () => {
    const file = concat(makePrefix(0, true), rawRows(true));
    const data = await readSpssSav(file);
    expect(data.names).toEqual(["long_score", "long_group"]);
    expect(data.columns.long_score).toEqual([1, null]);
    expect(data.columns.long_group).toEqual(["A", null]);
    expect(data.metadata.fileLabel).toBe("oracle sav");
    expect(data.metadata.compression).toBe("none");
    expect(data.metadata.variables[0]?.label).toBe("Score variable");
    expect(data.metadata.variables[0]?.userMissing).toEqual({ kind: "range", values: [90, 100, 99] });
    expect(data.metadata.variables[0]?.valueLabels).toEqual({ "1": "Low", "2": "High" });
    expect(data.metadata.encoding).toBe("UTF-8");
  });

  it("detects IBM and VAX floating formats from the conventional header bias when subtype 3 is absent", async () => {
    const ibmPrefix = makePrefix(0, true, 2, 2, true, 2, 4, 8, false, false, false);
    const ibm = await readSpssSav(concat(ibmPrefix, rawRows(true, 2, [1.5, 2])));
    expect(ibm.columns.long_score).toEqual([1.5, 2]);
    expect(ibm.metadata.floatingPointRepresentation).toBe("IBM");

    const vaxPrefix = makePrefix(0, true, 2, 3, true, 2, 4, 8, false, false, false);
    const vax = await readSpssSav(concat(vaxPrefix, rawRows(true, 3, [1.5, 2])));
    expect(vax.columns.long_score).toEqual([1.5, 2]);
    expect(vax.metadata.floatingPointRepresentation).toBe("VAX D");
  });

  it("preserves IEEE and IBM HFP interpretation while reading the header bias", async () => {
    const ieee = await readSpssSav(concat(makePrefix(0, true), rawRows(true)));
    expect(ieee.columns.long_score).toEqual([1, null]);
    expect(ieee.metadata.floatingPointRepresentation).toBe("IEEE");

    const ibm = await readSpssSav(concat(makePrefix(0, true, 2, 2), rawRows(true, 2, [1.5, 99])));
    expect(ibm.columns.long_score).toEqual([1.5, null]);
    expect(ibm.metadata.floatingPointRepresentation).toBe("IBM");

    const compressed = await readSpssSav(concat(makePrefix(1, true, 2, 2), compressedRows()));
    expect(compressed.columns.long_score).toEqual([1, null]);
  });

  it("decodes VAX D-floating values, signs, zero, and the exponent boundary", async () => {
    const prefix = makePrefix(0, true, 2, 3);
    const ordinary = await readSpssSav(concat(prefix, rawRows(true, 3, [-1.5, 0])));
    expect(ordinary.columns.long_score).toEqual([-1.5, 0]);
    expect(ordinary.metadata.floatingPointRepresentation).toBe("VAX D");
    const dirtyZero = new Uint8Array([1, 0, 0, 0, 0, 0, 0, 0]);
    const zeroes = await readSpssSav(concat(prefix, dirtyZero, fixed("A", 8), encodeVaxD(0), fixed("B", 8)));
    expect(zeroes.columns.long_score).toEqual([0, 0]);

    const boundary = await readSpssSav(concat(prefix, rawRows(true, 3, [2 ** -128, 2 ** 126])));
    const boundaryLongScore = boundary.columns.long_score;
    if (!boundaryLongScore) {
      throw new Error("VAX D boundary fixture did not produce the long_score column");
    }
    expect(boundaryLongScore[0]).toBe(2 ** -128);
    expect(boundaryLongScore[1]).toBe(2 ** 126);
  });

  it("decodes canonical VAX D word patterns independently of the fixture encoder", async () => {
    // Canonical word sequences derived from the documented sign/exponent/fraction
    // layout: 1.0, -1.0, 1.5, and 0.5. Each 16-bit word is little-endian.
    const one = new Uint8Array([0x80, 0x40, 0, 0, 0, 0, 0, 0]);
    const minusOne = new Uint8Array([0x80, 0xc0, 0, 0, 0, 0, 0, 0]);
    const oneAndHalf = new Uint8Array([0xc0, 0x40, 0, 0, 0, 0, 0, 0]);
    const half = new Uint8Array([0x00, 0x40, 0, 0, 0, 0, 0, 0]);
    const prefix = makePrefix(0, true, 4, 3);
    const data = await readSpssSav(concat(
      prefix,
      one, fixed("A", 8),
      minusOne, fixed("B", 8),
      oneAndHalf, fixed("C", 8),
      half, fixed("D", 8)
    ));
    expect(data.columns.long_score).toEqual([1, -1, 1.5, 0.5]);
    expect(data.columns.long_group).toEqual(["A", "B", "C", "D"]);
  });

  it("rounds VAX D significands once to binary64 using ties-to-even", async () => {
    const prefix = makePrefix(0, true, 5, 3);
    // With exponent 129, each VAX D ulp at 1 is 2^-55. Binary64
    // spacing at 1 is 2^-52, so 4, 12, 20, and 28 low-fraction
    // units are exact halfway cases. The retained binary64 significand
    // alternates even/odd, exercising both directions of ties-to-even.
    const values = [
      new Uint8Array([0x80, 0x40, 0, 0, 0, 0, 4, 0]),
      new Uint8Array([0x80, 0x40, 0, 0, 0, 0, 12, 0]),
      new Uint8Array([0x80, 0x40, 0, 0, 0, 0, 20, 0]),
      new Uint8Array([0x80, 0x40, 0, 0, 0, 0, 28, 0]),
      new Uint8Array([0x80, 0xc0, 0, 0, 0, 0, 12, 0])
    ];
    const data = await readSpssSav(concat(prefix, ...values.flatMap((value, index) => [
      value, fixed(String(index + 1), 8)
    ])));
    expect(data.columns.long_score).toEqual([
      1,
      1 + 2 ** -51,
      1 + 2 ** -51,
      1 + 2 ** -50,
      -(1 + 2 ** -51)
    ]);
  });

  it("interprets the SAV header bias as VAX D-floating", async () => {
    const prefix = makePrefix(0, true, 2, 3);
    const invalidBias = prefix.slice();
    // VAX D reserved operand: sign=1 and exponent=0. It is not an IEEE NaN here.
    invalidBias.set(new Uint8Array([0, 0x80, 0, 0, 0, 0, 0, 0]), 84);
    expect(() => readSpssSav(concat(invalidBias, rawRows(true, 3, [1, 2]))))
      .toThrow(/VAX D-floating reserved operand/);
  });

  it("matches VAX machine missing and range sentinels before conversion", async () => {
    const prefix = makePrefix(0, true, 2, 3);
    const sysmis = new Uint8Array([0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff]);
    const highest = new Uint8Array([0xff, 0x7f, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff]);
    const lowest = new Uint8Array([0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xfe, 0xff]);
    const upper = await readSpssSav(concat(prefix, sysmis, fixed("A", 8), highest, fixed("B", 8)));
    expect(upper.columns.long_score).toEqual([null, Number.POSITIVE_INFINITY]);
    const lower = await readSpssSav(concat(prefix, lowest, fixed("A", 8), encodeVaxD(1), fixed("B", 8)));
    expect(lower.columns.long_score).toEqual([Number.NEGATIVE_INFINITY, 1]);
  });

  it("uses VAX D sentinel defaults when the floating-point info record is absent", async () => {
    const prefix = makePrefix(0, true, 2, 3, false);
    const sysmis = new Uint8Array([0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff]);
    const highest = new Uint8Array([0xff, 0x7f, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff]);
    const lowest = new Uint8Array([0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xfe, 0xff]);
    const data = await readSpssSav(concat(prefix, sysmis, fixed("A", 8), highest, fixed("B", 8)));
    expect(data.columns.long_score).toEqual([null, Number.POSITIVE_INFINITY]);
    const lower = await readSpssSav(concat(prefix, lowest, fixed("A", 8), encodeVaxD(1), fixed("B", 8)));
    expect(lower.columns.long_score).toEqual([Number.NEGATIVE_INFINITY, 1]);
  });

  it("interprets a shared SYSMIS/LOWEST pattern as LOWEST only in a missing-range endpoint", async () => {
    const prefix = makePrefix(0, true, 2, 3);
    const sysmis = new Uint8Array([0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff]);
    const oldLowest = new Uint8Array([0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xfe, 0xff]);
    const oldRangeMinimum = encodeVaxD(90);
    const replaceOnce = (needle: Uint8Array, replacement: Uint8Array) => {
      let found = -1;
      for (let i = 0; i <= prefix.length - needle.length; i++) {
        if (needle.every((byte, j) => prefix[i + j] === byte)) { found = i; break; }
      }
      expect(found).toBeGreaterThanOrEqual(0);
      prefix.set(replacement, found);
    };
    // Model the documented SPSS 21+ convention: LOWEST and SYSMIS coincide.
    replaceOnce(oldLowest, sysmis);
    replaceOnce(oldRangeMinimum, sysmis);

    const data = await readSpssSav(concat(prefix, sysmis, fixed("A", 8), encodeVaxD(101), fixed("B", 8)));
    expect(data.metadata.variables[0]?.userMissing).toEqual({
      kind: "range",
      values: [Number.NEGATIVE_INFINITY, 100, 99]
    });
    // The same raw pattern in case data remains system-missing, not LOWEST.
    expect(data.columns.long_score).toEqual([null, 101]);
  });

  it("matches IBM HFP subtype-4 special values before numeric conversion", async () => {
    const prefix = makePrefix(0, true, 2, 2);
    const sysmis = u64(0xffffffffffffffffn, true);
    const highest = u64(0x7fffffffffffffffn, true);
    const lowest = u64(0xfffffffffffffffen, true);
    const upper = await readSpssSav(concat(prefix, sysmis, fixed("A", 8), highest, fixed("B", 8)));
    expect(upper.columns.long_score).toEqual([null, Number.POSITIVE_INFINITY]);
    const lower = await readSpssSav(concat(prefix, lowest, fixed("A", 8), numericBytes(1, true, 2), fixed("B", 8)));
    expect(lower.columns.long_score).toEqual([Number.NEGATIVE_INFINITY, 1]);
  });

  it("uses IBM HFP sentinel defaults when the floating-point info record is absent", async () => {
    const prefix = makePrefix(0, true, 2, 2, false);
    const sysmis = u64(0xffffffffffffffffn, true);
    const highest = u64(0x7fffffffffffffffn, true);
    const lowest = u64(0xfffffffffffffffen, true);
    const data = await readSpssSav(concat(prefix, sysmis, fixed("A", 8), highest, fixed("B", 8)));
    expect(data.columns.long_score).toEqual([null, Number.POSITIVE_INFINITY]);
    const lower = await readSpssSav(concat(prefix, lowest, fixed("A", 8), numericBytes(1, true, 2), fixed("B", 8)));
    expect(lower.columns.long_score).toEqual([Number.NEGATIVE_INFINITY, 1]);
  });

  it("rejects VAX D reserved operands and unsupported byte/compression layouts", async () => {
    const prefix = makePrefix(0, true, 2, 3);
    const reserved = new Uint8Array([0, 0x80, 0, 0, 0, 0, 0, 0]);
    const malformed = concat(prefix, reserved, fixed("A", 8), encodeVaxD(1), fixed("B", 8));
    expect(() => readSpssSav(malformed)).toThrow(/reserved operand/);
    expect(() => readSpssSav(concat(makePrefix(1, true, 2, 3), compressedRows()))).toThrow(/only for uncompressed/);
    expect(() => readSpssSav(concat(makePrefix(0, false, 2, 3), rawRows(false, 3)))).toThrow(/little-endian word layout/);
    expect(() => readSpssSav(concat(makePrefix(0, true, 2, 3, true, 0), rawRows(true, 3)))).toThrow(/little-endian word layout/);
  });

  it("uses the documented IEEE fallback for nonstandard bias without subtype 3", async () => {
    const prefix = makePrefix(0, true, 2, 1, true, 2, 4, 8, false, false, false);
    prefix.set(f64(50, true), 84);
    const data = await readSpssSav(concat(prefix, rawRows(true, 1, [1, 2])));
    expect(data.columns.long_score).toEqual([1, 2]);
    expect(data.metadata.floatingPointRepresentation).toBe("IEEE");
  });

  it("rejects malformed and duplicate machine information extension records", async () => {
    expect(() => readSpssSav(concat(makePrefix(0, true, 2, 3, true, 2, 8), rawRows(true, 3))))
      .toThrow(/malformed machine integer info record/);
    expect(() => readSpssSav(concat(makePrefix(0, true, 2, 3, true, 2, 4, 4), rawRows(true, 3))))
      .toThrow(/malformed machine floating-point info record/);
    expect(() => readSpssSav(concat(makePrefix(0, true, 2, 3, true, 2, 4, 8, true), rawRows(true, 3))))
      .toThrow(/duplicate machine integer info record/);
    expect(() => readSpssSav(concat(makePrefix(0, true, 2, 3, true, 2, 4, 8, false, true), rawRows(true, 3))))
      .toThrow(/duplicate machine floating-point info record/);
  });

  it("reads standard byte-compressed SAV rows with a control group spanning rows", async () => {
    const file = concat(makePrefix(1, true), compressedRows());
    const data = await readSpssSav(file);
    expect(data.columns.long_score).toEqual([1, null]);
    expect(data.columns.long_group).toEqual(["A", null]);
    expect(data.metadata.compression).toBe("rows");
  });

  it("reads ZSAV block-compressed data and supports big-endian uncompressed SAV", async () => {
    const prefix = makePrefix(2, true);
    const zsav = await appendZsav(prefix, compressedRows(), true);
    const zdata = await readSpssSav(zsav);
    expect(zdata.columns.long_score).toEqual([1, null]);
    expect(zdata.metadata.compression).toBe("zsav");

    const big = concat(makePrefix(0, false), rawRows(false));
    const bdata = await readSpssSav(big);
    expect(bdata.columns.long_score).toEqual([1, null]);
    expect(bdata.columns.long_group).toEqual(["A", null]);
    expect(bdata.metadata.byteOrder).toBe("big");
  });


  it("parses variable sets, including empty sets and CRLF line endings", async () => {
    const text = "$Demographics= age sex\r\n$Empty= \n$Outcomes= score\n";
    const data = await readSpssSav(concat(makePrefixWithVariableSets(text), rawRows(true)));
    expect(data.metadata.variableSets).toEqual([
      { name: "$Demographics", variables: ["age", "sex"] },
      { name: "$Empty", variables: [] },
      { name: "$Outcomes", variables: ["score"] }
    ]);
  });


  it("parses subtype 7 and 19 multiple-response sets with byte-counted values and labels", async () => {
    const legacy = "$a=C 10 my mcgroup a b c\n$b=D2 55 0  g e f d\n$c=D3 Yes 10 mdgroup #2 h i j\n";
    const counted = "$d=E 1 2 34 13 third mdgroup k l m\n$e=E 11 6 choice 0  n o p\n";
    const data = await readSpssSav(concat(makePrefixWithMultipleResponseSets(legacy, counted), rawRows(true)));
    expect(data.metadata.multipleResponseSets).toEqual([
      { name: "$a", kind: "multiple-category", categoryLabels: null, labelSource: null, countedValue: null, label: "my mcgroup", variables: ["a", "b", "c"] },
      { name: "$b", kind: "multiple-dichotomy", categoryLabels: "variable-labels", labelSource: null, countedValue: "55", label: null, variables: ["g", "e", "f", "d"] },
      { name: "$c", kind: "multiple-dichotomy", categoryLabels: "variable-labels", labelSource: null, countedValue: "Yes", label: "mdgroup #2", variables: ["h", "i", "j"] },
      { name: "$d", kind: "multiple-dichotomy", categoryLabels: "counted-values", labelSource: "value-label", countedValue: "34", label: "third mdgroup", variables: ["k", "l", "m"] },
      { name: "$e", kind: "multiple-dichotomy", categoryLabels: "counted-values", labelSource: "variable-label", countedValue: "choice", label: null, variables: ["n", "o", "p"] }
    ]);
  });

  it("rejects malformed multiple-response counted fields and unsupported subtype variants", async () => {
    const truncated = makePrefixWithMultipleResponseSets("$bad=D3 ab\n", null);
    expect(() => readSpssSav(concat(truncated, rawRows(true)))).toThrow(/truncated multiple-response set counted value/);
    const wrongSubtype = makePrefixWithMultipleResponseSets(null, "$bad=C 0  a b\n");
    expect(() => readSpssSav(concat(wrongSubtype, rawRows(true)))).toThrow(/unsupported multiple-response set type/);
  });

  it("preserves the optional extra product/source information record", async () => {
    const sourceInfo = "Generated by ExampleTool\r\nSource: synthetic fixture";
    const data = await readSpssSav(concat(makePrefixWithExtraProductInfo(sourceInfo), rawRows(true)));
    expect(data.metadata.extraProductInfo).toBe(sourceInfo);
  });

  it("reads variable display measurement, width, and alignment metadata", async () => {
    const prefix = makePrefixWithDisplay([3, 10, 1, 1, 8, 0]);
    const data = await readSpssSav(concat(prefix, rawRows(true)));
    expect(data.metadata.variables[0]?.display).toEqual({
      measure: "scale", width: 10, alignment: "right"
    });
    expect(data.metadata.variables[1]?.display).toEqual({
      measure: "nominal", width: 8, alignment: "left"
    });
  });

  it("reads variable display parameters without optional display widths", async () => {
    const prefix = makePrefixWithDisplay([2, 2, 0, 1]);
    const data = await readSpssSav(concat(prefix, rawRows(true)));
    expect(data.metadata.variables[0]?.display).toEqual({
      measure: "ordinal", width: null, alignment: "center"
    });
    expect(data.metadata.variables[1]?.display).toEqual({
      measure: "unknown", width: null, alignment: "right"
    });
  });

  it("rejects malformed variable display parameter records", async () => {
    const prefix = makePrefixWithDisplay([3, 10, 1]);
    expect(() => readSpssSav(concat(prefix, rawRows(true))))
      .toThrow(/malformed variable display parameter record/);
  });

  it("reads very-long string widths, value labels, and missing values from extension records", async () => {
    const data = await readSpssSav(makeLongStringFile());
    expect(data.names).toEqual(["vlong", "score"]);
    expect(data.nrow).toBe(2);
    expect(data.columns.vlong).toEqual(["abc", null]);
    expect(data.columns.score).toEqual([7, 8]);
    expect(data.metadata.variables[1]?.valueLabels).toEqual({ "1": "Low", "2": "High" });
    expect(data.metadata.variables[0]?.width).toBe(300);
    expect(data.metadata.variables[0]?.segments).toBe(38);
    expect(data.metadata.variables[0]?.valueLabels).toEqual({ abc: "Alpha" });
    expect(data.metadata.variables[0]?.userMissing).toEqual({ kind: "discrete", values: ["xyz"] });
  });

  it("reports structured extension-record diagnostics with file offsets and dictionary record numbers", async () => {
    let displayError: unknown;
    try {
      await readSpssSav(concat(makePrefixWithDisplay([99, 1, 0, 1]), rawRows(true)));
    } catch (error) {
      displayError = error;
    }
    expect(displayError).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(displayError).toMatchObject({
      format: "SPSS SAV",
      code: "INVALID_DISPLAY_MEASURE",
      offset: expect.any(Number),
      section: "info-record:11",
      record: expect.any(Number)
    });

    const malformedWidth = infoRecord(14, encoder.encode("score=00"), 2, true);
    let widthError: unknown;
    try {
      await readSpssSav(concat(makePrefixWithInfoRecord(malformedWidth), rawRows(true)));
    } catch (error) {
      widthError = error;
    }
    expect(widthError).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(widthError).toBeInstanceOf(SyntaxError);
    expect(widthError).toMatchObject({
      format: "SPSS SAV",
      code: "INVALID_VLS_WIDTH_ELEMENT_SIZE",
      offset: expect.any(Number),
      section: "info-record:14",
      record: expect.any(Number)
    });

    const malformedLongLabel = infoRecord(21, concat(i32(4, true), encoder.encode("score"), i32(0, true)), 1, true);
    let labelError: unknown;
    try {
      await readSpssSav(concat(makePrefixWithInfoRecord(malformedLongLabel), rawRows(true)));
    } catch (error) {
      labelError = error;
    }
    expect(labelError).toBeInstanceOf(BinaryFormatRangeError);
    expect(labelError).toBeInstanceOf(RangeError);
    expect(labelError).toMatchObject({
      format: "SPSS SAV",
      code: "TRUNCATED_LONG_STRING_LABEL_HEADER",
      offset: expect.any(Number),
      section: "info-record:21",
      record: expect.any(Number)
    });
  });

  it("reports structured SAV variable-set and multiple-response record errors", async () => {
    let variableSetError: unknown;
    try {
      await readSpssSav(concat(makePrefixWithVariableSets("not-a-valid-line"), rawRows(true)));
    } catch (error) {
      variableSetError = error;
    }
    expect(variableSetError).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(variableSetError).toMatchObject({
      format: "SPSS SAV",
      code: "MALFORMED_VARIABLE_SET_LINE",
      offset: expect.any(Number),
      section: "info-record:5",
      record: expect.any(Number)
    });

    let multipleResponseError: unknown;
    try {
      const malformed = makePrefixWithMultipleResponseSets("$bad=D3 ab\n", null);
      await readSpssSav(concat(malformed, rawRows(true)));
    } catch (error) {
      multipleResponseError = error;
    }
    expect(multipleResponseError).toBeInstanceOf(BinaryFormatRangeError);
    expect(multipleResponseError).toMatchObject({
      format: "SPSS SAV",
      code: "TRUNCATED_MULTIPLE_RESPONSE_VALUE",
      offset: expect.any(Number),
      section: "info-record:7",
      record: expect.any(Number)
    });
  });

  it("reports structured variable-name diagnostics with dictionary context", async () => {
    const emptyName = makePrefix(0, true);
    emptyName.fill(0x20, 200, 208);
    let emptyError: unknown;
    try {
      await readSpssSav(concat(emptyName, rawRows(true)));
    } catch (error) {
      emptyError = error;
    }
    expect(emptyError).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(emptyError).toMatchObject({
      format: "SPSS SAV",
      code: "EMPTY_VARIABLE_NAME",
      offset: 200,
      section: "variable-record",
      record: 1
    });

    const duplicateName = makePrefix(0, true, 2, 1, true, 2, 4, 8, false, false, true, null, null, null, null, null, null, [], [], true, "Score variable", "Group variable", "long_score");
    let duplicateError: unknown;
    try {
      await readSpssSav(concat(duplicateName, rawRows(true)));
    } catch (error) {
      duplicateError = error;
    }
    expect(duplicateError).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(duplicateError).toMatchObject({
      format: "SPSS SAV",
      code: "DUPLICATE_VARIABLE_NAME",
      offset: expect.any(Number),
      section: "variable-record",
      record: 2
    });
  });

  it("reports structured SPSS SAV header and case-data layout errors", async () => {
    const badLayout = concat(makePrefix(0, true), rawRows(true));
    new DataView(badLayout.buffer, badLayout.byteOffset, badLayout.byteLength).setInt32(64, 99, true);
    let layoutError: unknown;
    try {
      await readSpssSav(badLayout);
    } catch (error) {
      layoutError = error;
    }
    expect(layoutError).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(layoutError).toMatchObject({
      format: "SPSS SAV",
      code: "UNSUPPORTED_LAYOUT_CODE",
      offset: 64,
      section: "file-header"
    });

    const unaligned = concat(makePrefix(0, true, -1), rawRows(true), new Uint8Array([0x7f]));
    let alignmentError: unknown;
    try {
      await readSpssSav(unaligned);
    } catch (error) {
      alignmentError = error;
    }
    expect(alignmentError).toBeInstanceOf(BinaryFormatRangeError);
    expect(alignmentError).toMatchObject({
      format: "SPSS SAV",
      code: "UNALIGNED_CASE_DATA",
      offset: expect.any(Number),
      section: "case-data"
    });
  });

  it("reports structured signature and cell-limit context", async () => {
    const invalid = concat(makePrefix(0, true), rawRows(true));
    invalid[0] = 0;
    let signatureError: unknown;
    try {
      await readSpssSav(invalid);
    } catch (error) {
      signatureError = error;
    }
    expect(signatureError).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(signatureError).toBeInstanceOf(SyntaxError);
    expect(signatureError).toMatchObject({
      format: "SPSS SAV",
      code: "INVALID_SIGNATURE",
      offset: 0,
      section: "file-header"
    });

    let limitError: unknown;
    try {
      await readSpssSav(concat(makePrefix(0, true), rawRows(true)), { maxCells: 1 });
    } catch (error) {
      limitError = error;
    }
    expect(limitError).toBeInstanceOf(BinaryFormatRangeError);
    expect(limitError).toBeInstanceOf(RangeError);
    expect(limitError).toMatchObject({
      format: "SPSS SAV",
      code: "CELL_LIMIT",
      section: "case-data"
    });
  });

  it("rejects invalid signatures, unsupported compression, and resource-limit violations", async () => {
    const invalid = concat(makePrefix(0, true), rawRows(true));
    invalid[0] = 0;
    expect(() => readSpssSav(invalid)).toThrow(/signature/);
    const unsupported = concat(makePrefix(3, true), rawRows(true));
    expect(() => readSpssSav(unsupported)).toThrow(/compression code/);
    const valid = concat(makePrefix(0, true), rawRows(true));
    expect(() => readSpssSav(valid, { maxCells: 1 })).toThrow(/cell count/);
  });

  it("reports structured context for a reserved VAX D numeric value", async () => {
    const prefix = makePrefix(0, true, 2, 3);
    const input = concat(prefix, rawRows(true, 3));
    new DataView(input.buffer, input.byteOffset, input.byteLength).setUint16(prefix.length, 0x8000, true);
    expect(thrown(() => readSpssSav(input))).toMatchObject({
      name: "BinaryFormatSyntaxError",
      format: "SPSS SAV",
      code: "VAX_D_RESERVED_OPERAND",
      offset: prefix.length,
      section: "case-data",
      record: 1,
      variable: "long_score"
    });
  });


  it("reports source offsets and dictionary context for reserved VAX D missing-value operands", async () => {
    const prefix = makePrefix(0, true, 2, 3);
    const offset = findBytes(prefix, numericBytes(90, true, 3));
    expect(offset).toBeGreaterThanOrEqual(0);
    prefix.set(new Uint8Array([0, 0x80, 0, 0, 0, 0, 0, 0]), offset);
    expect(thrown(() => readSpssSav(concat(prefix, rawRows(true, 3))))).toMatchObject({
      name: "BinaryFormatSyntaxError",
      format: "SPSS SAV",
      code: "VAX_D_RESERVED_OPERAND",
      offset,
      section: "variable-missing-values",
      record: 1,
      variable: "long_score"
    });
  });

  it("reports source offsets and record context for reserved VAX D value-label operands", async () => {
    const prefix = makePrefix(0, true, 2, 3);
    const offset = findBytes(prefix, numericBytes(1, true, 3));
    expect(offset).toBeGreaterThanOrEqual(0);
    prefix.set(new Uint8Array([0, 0x80, 0, 0, 0, 0, 0, 0]), offset);
    expect(thrown(() => readSpssSav(concat(prefix, rawRows(true, 3))))).toMatchObject({
      name: "BinaryFormatSyntaxError",
      format: "SPSS SAV",
      code: "VAX_D_RESERVED_OPERAND",
      offset,
      section: "value-label-record",
      record: 3
    });
  });

  it("reports the exact file-header offset for a reserved VAX D bias operand", async () => {
    const prefix = makePrefix(0, true, 2, 3);
    prefix.set(new Uint8Array([0, 0x80, 0, 0, 0, 0, 0, 0]), 84);
    expect(thrown(() => readSpssSav(concat(prefix, rawRows(true, 3))))).toMatchObject({
      name: "BinaryFormatSyntaxError",
      format: "SPSS SAV",
      code: "VAX_D_RESERVED_OPERAND",
      offset: 84,
      section: "file-header"
    });
  });


  it("reports exact source offsets for empty and duplicate SAV variable names", async () => {
    const emptyName = makePrefix(0, true, 2, 1);
    const firstNameOffset = findBytes(emptyName, fixed("score", 8));
    expect(firstNameOffset).toBeGreaterThanOrEqual(0);
    emptyName.fill(0x20, firstNameOffset, firstNameOffset + 8);
    expect(thrown(() => readSpssSav(concat(emptyName, rawRows(true))))).toMatchObject({
      name: "BinaryFormatSyntaxError",
      format: "SPSS SAV",
      code: "EMPTY_VARIABLE_NAME",
      offset: firstNameOffset,
      section: "variable-record",
      record: 1
    });

    const duplicateName = makePrefix(0, true, 2, 1);
    const secondNameOffset = findBytes(duplicateName, fixed("group", 8));
    expect(secondNameOffset).toBeGreaterThanOrEqual(0);
    duplicateName.set(fixed("score", 8), secondNameOffset);
    expect(thrown(() => readSpssSav(concat(duplicateName, rawRows(true))))).toMatchObject({
      name: "BinaryFormatSyntaxError",
      format: "SPSS SAV",
      code: "DUPLICATE_VARIABLE_NAME",
      offset: secondNameOffset,
      section: "variable-record",
      record: 2
    });
  });

});
