import { describe, expect, it } from "vitest";
import { readXlsx } from "../../src/io/xlsx.js";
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

interface ZipFile { name: string; data: Uint8Array; method?: 0 | 8; descriptor?: boolean; descriptorSignature?: boolean }

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc & 1) ? (0xedb88320 ^ (crc >>> 1)) : (crc >>> 1);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

async function deflateRaw(data: Uint8Array): Promise<Uint8Array> {
  const payload = data.slice().buffer as ArrayBuffer;
  const stream = new Blob([payload]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function buildZip(files: ZipFile[], zip64 = false): Promise<Uint8Array> {
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  for (const file of files) {
    const name = new TextEncoder().encode(file.name);
    const compressed = file.method === 8 ? await deflateRaw(file.data) : file.data;
    const crc = crc32(file.data);
    const flags = file.descriptor ? 0x0008 : 0;
    const descriptorLength = file.descriptor ? (zip64 ? 20 : 12) + (file.descriptorSignature === false ? 0 : 4) : 0;
    const localExtra = zip64 ? new Uint8Array(20) : new Uint8Array(0);
    if (zip64) {
      const lx = new DataView(localExtra.buffer);
      lx.setUint16(0, 0x0001, true);
      lx.setUint16(2, 16, true);
      lx.setBigUint64(4, BigInt(file.data.length), true);
      lx.setBigUint64(12, BigInt(compressed.length), true);
    }
    const local = new Uint8Array(30 + name.length + localExtra.length + compressed.length + descriptorLength);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, zip64 ? 45 : 20, true);
    lv.setUint16(6, flags, true);
    lv.setUint16(8, file.method ?? 0, true);
    lv.setUint32(14, file.descriptor ? 0 : crc, true);
    lv.setUint32(18, file.descriptor ? 0 : (zip64 ? 0xffffffff : compressed.length), true);
    lv.setUint32(22, file.descriptor ? 0 : (zip64 ? 0xffffffff : file.data.length), true);
    lv.setUint16(26, name.length, true);
    lv.setUint16(28, localExtra.length, true);
    local.set(name, 30);
    local.set(localExtra, 30 + name.length);
    local.set(compressed, 30 + name.length + localExtra.length);
    if (file.descriptor) {
      const descriptorOffset = 30 + name.length + localExtra.length + compressed.length;
      const dv = new DataView(local.buffer);
      let descriptorCursor = descriptorOffset;
      if (file.descriptorSignature !== false) {
        dv.setUint32(descriptorCursor, 0x08074b50, true);
        descriptorCursor += 4;
      }
      dv.setUint32(descriptorCursor, crc, true);
      descriptorCursor += 4;
      if (zip64) {
        dv.setBigUint64(descriptorCursor, BigInt(compressed.length), true);
        dv.setBigUint64(descriptorCursor + 8, BigInt(file.data.length), true);
      } else {
        dv.setUint32(descriptorCursor, compressed.length, true);
        dv.setUint32(descriptorCursor + 4, file.data.length, true);
      }
    }
    locals.push(local);

    const extra = zip64 ? new Uint8Array(28) : new Uint8Array(0);
    if (zip64) {
      const xv = new DataView(extra.buffer);
      xv.setUint16(0, 0x0001, true);
      xv.setUint16(2, 24, true);
      xv.setBigUint64(4, BigInt(file.data.length), true);
      xv.setBigUint64(12, BigInt(compressed.length), true);
      xv.setBigUint64(20, BigInt(offset), true);
    }
    const central = new Uint8Array(46 + name.length + extra.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, zip64 ? 45 : 20, true);
    cv.setUint16(6, zip64 ? 45 : 20, true);
    cv.setUint16(8, flags, true);
    cv.setUint16(10, file.method ?? 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, zip64 ? 0xffffffff : compressed.length, true);
    cv.setUint32(24, zip64 ? 0xffffffff : file.data.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint16(30, extra.length, true);
    cv.setUint32(42, zip64 ? 0xffffffff : offset, true);
    central.set(name, 46);
    central.set(extra, 46 + name.length);
    centrals.push(central);
    offset += local.length;
  }
  const centralSize = centrals.reduce((sum, item) => sum + item.length, 0);
  const zip64End = zip64 ? new Uint8Array(56) : new Uint8Array(0);
  const zip64Locator = zip64 ? new Uint8Array(20) : new Uint8Array(0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, zip64 ? 0xffff : files.length, true);
  ev.setUint16(10, zip64 ? 0xffff : files.length, true);
  ev.setUint32(12, zip64 ? 0xffffffff : centralSize, true);
  ev.setUint32(16, zip64 ? 0xffffffff : offset, true);
  const zip64Offset = offset + centralSize;
  if (zip64) {
    const zv = new DataView(zip64End.buffer);
    zv.setUint32(0, 0x06064b50, true);
    zv.setBigUint64(4, 44n, true);
    zv.setUint16(12, 45, true);
    zv.setUint16(14, 45, true);
    zv.setBigUint64(24, BigInt(files.length), true);
    zv.setBigUint64(32, BigInt(files.length), true);
    zv.setBigUint64(40, BigInt(centralSize), true);
    zv.setBigUint64(48, BigInt(offset), true);
    const lv = new DataView(zip64Locator.buffer);
    lv.setUint32(0, 0x07064b50, true);
    lv.setBigUint64(8, BigInt(zip64Offset), true);
    lv.setUint32(16, 1, true);
  }
  const total = new Uint8Array(offset + centralSize + zip64End.length + zip64Locator.length + end.length);
  let cursor = 0;
  for (const item of locals) { total.set(item, cursor); cursor += item.length; }
  for (const item of centrals) { total.set(item, cursor); cursor += item.length; }
  total.set(zip64End, cursor); cursor += zip64End.length;
  total.set(zip64Locator, cursor); cursor += zip64Locator.length;
  total.set(end, cursor);
  return total;
}

async function fixture(method: 0 | 8 = 0, date1904 = false, zip64 = false, descriptor = false, descriptorSignature = true): Promise<Uint8Array> {
  const xml = (text: string) => new TextEncoder().encode(text);
  const files: ZipFile[] = [
    { name: "[Content_Types].xml", method, data: xml('<Types><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>') },
    { name: "xl/workbook.xml", method, data: xml(`<workbook><workbookPr date1904="${date1904 ? 1 : 0}"/><sheets><sheet name="Data" sheetId="1" r:id="rId1"/><sheet name="Other" sheetId="2" r:id="rId2"/></sheets></workbook>`) },
    { name: "xl/_rels/workbook.xml.rels", method, data: xml('<Relationships><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/></Relationships>') },
    { name: "xl/sharedStrings.xml", method, data: xml('<sst><si><t>Name</t></si><si><r><t>alpha</t></r><r><t> beta</t></r></si><si><t>Date</t></si></sst>') },
    { name: "xl/styles.xml", method, data: xml('<styleSheet><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy-mm-dd"/></numFmts><cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="164"/></cellXfs></styleSheet>') },
    { name: "xl/worksheets/sheet1.xml", method, data: xml('<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="inlineStr"><is><t>Score</t></is></c><c r="C1" t="s"><v>2</v></c></row><row r="2"><c r="A2" t="s"><v>1</v></c><c r="B2"><v>1.25</v></c><c r="C2" s="1"><v>45292</v></c></row><row r="3"><c r="A3" t="b"><v>1</v></c><c r="B3"><v>2.5</v></c><c r="C3" s="1"><v>45293</v></c></row><row r="4"/></sheetData><mergeCells count="1"><mergeCell ref="D1:E1"/></mergeCells></worksheet>') },
    { name: "xl/worksheets/sheet2.xml", method, data: xml('<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>Only</t></is></c></row></sheetData></worksheet>') }
  ];
  if (descriptor) for (const file of files) { file.descriptor = true; file.descriptorSignature = descriptorSignature; }
  return await buildZip(files, zip64);
}

async function fixtureWithSheetXml(sheetXml: string, relationshipTarget = "worksheets/sheet1.xml"): Promise<Uint8Array> {
  const xml = (text: string) => new TextEncoder().encode(text);
  return buildZip([
    { name: "[Content_Types].xml", data: xml('<Types><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>') },
    { name: "xl/workbook.xml", data: xml('<workbook><sheets><sheet name="Data" sheetId="1" r:id="rId1"/></sheets></workbook>') },
    { name: "xl/_rels/workbook.xml.rels", data: xml(`<Relationships><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="${relationshipTarget}"/></Relationships>`) },
    { name: "xl/worksheets/sheet1.xml", data: xml(sheetXml) }
  ]);
}


async function fixtureWithPackageParts(
  workbookXml: string,
  relationshipsXml: string,
  contentTypesXml: string,
  sheetXml: string
): Promise<Uint8Array> {
  const xml = (text: string) => new TextEncoder().encode(text);
  return buildZip([
    { name: "[Content_Types].xml", data: xml(contentTypesXml) },
    { name: "xl/workbook.xml", data: xml(workbookXml) },
    { name: "xl/_rels/workbook.xml.rels", data: xml(relationshipsXml) },
    { name: "xl/worksheets/sheet1.xml", data: xml(sheetXml) }
  ]);
}

async function fixtureWithoutWorkbookPart(): Promise<Uint8Array> {
  return buildZip([{ name: "[Content_Types].xml", data: new TextEncoder().encode("<Types/>") }]);
}

describe("XLSX reader", () => {
  it("reads shared strings, inline strings, numbers, booleans, and date serials from stored ZIP entries", async () => {
    const data = await readXlsx(await fixture());
    expect(data.names).toEqual(["Name", "Score", "Date"]);
    expect(data.columns.Name).toEqual(["alpha beta", true, null]);
    expect(data.columns.Score).toEqual([1.25, 2.5, null]);
    expect(data.columns.Date).toEqual(["2024-01-01", "2024-01-02", null]);
    expect(data.metadata.dateSystem).toBe("1900");
    expect(data.metadata.sheetCount).toBe(2);
    expect(data.metadata.mergedRanges).toEqual(["D1:E1"]);
  });

  it("reads ZIP64 archives with 64-bit end records and central-directory entry sizes", async () => {
    const archive = await fixture(0, false, true);
    const data = await readXlsx(archive);
    expect(data.names).toEqual(["Name", "Score", "Date"]);
    expect(data.columns.Name).toEqual(["alpha beta", true, null]);
    expect(data.columns.Score).toEqual([1.25, 2.5, null]);
    expect(data.metadata.sheetCount).toBe(2);
  });

  it("rejects ZIP64 entries missing required extra data and enforces expanded-size limits", async () => {
    const missingExtra = await fixture(0, false, true);
    const eocd = missingExtra.length - 22;
    const zip64Offset = Number(new DataView(missingExtra.buffer).getBigUint64(eocd - 20 + 8, true));
    const centralOffset = Number(new DataView(missingExtra.buffer).getBigUint64(zip64Offset + 48, true));
    new DataView(missingExtra.buffer).setUint16(centralOffset + 30, 0, true);
    expect(() => readXlsx(missingExtra)).toThrow(/missing its extended information extra field/);

    const tooLarge = await fixture(0, false, true);
    const end = tooLarge.length - 22;
    const zip64EndOffset = Number(new DataView(tooLarge.buffer).getBigUint64(end - 20 + 8, true));
    const directoryOffset = Number(new DataView(tooLarge.buffer).getBigUint64(zip64EndOffset + 48, true));
    const nameLength = new DataView(tooLarge.buffer).getUint16(directoryOffset + 28, true);
    new DataView(tooLarge.buffer).setBigUint64(directoryOffset + 46 + nameLength + 4, 128n * 1024n * 1024n + 1n, true);
    expect(() => readXlsx(tooLarge)).toThrow(/entry exceeds the configured size limit/);
  });

  it("rejects ZIP64 end records with inconsistent sizes or missing locators", async () => {
    const badSize = await fixture(0, false, true);
    const end = badSize.length - 22;
    const zip64Offset = Number(new DataView(badSize.buffer).getBigUint64(end - 20 + 8, true));
    new DataView(badSize.buffer).setBigUint64(zip64Offset + 4, 43n, true);
    expect(() => readXlsx(badSize)).toThrow(/ZIP64 end record size/);

    const missingLocator = await fixture(0, false, true);
    missingLocator[end - 20] = 0;
    expect(() => readXlsx(missingLocator)).toThrow(/ZIP64 end records are missing/);
  });

  it("rejects ZIP64 local-header offsets that point into the central directory", async () => {
    const archive = await fixture(0, false, true);
    const eocd = archive.length - 22;
    const zip64Offset = Number(new DataView(archive.buffer).getBigUint64(eocd - 20 + 8, true));
    const centralOffset = Number(new DataView(archive.buffer).getBigUint64(zip64Offset + 48, true));
    const nameLength = new DataView(archive.buffer).getUint16(centralOffset + 28, true);
    new DataView(archive.buffer).setBigUint64(centralOffset + 46 + nameLength + 4 + 16, BigInt(centralOffset), true);
    expect(() => readXlsx(archive)).toThrow(/local header offset overlaps/);
  });

  it("reports structured ZIP64 end-record and extra-field diagnostics", async () => {
    const badSize = await fixture(0, false, true);
    const end = badSize.length - 22;
    const zip64Offset = Number(new DataView(badSize.buffer).getBigUint64(end - 20 + 8, true));
    new DataView(badSize.buffer).setBigUint64(zip64Offset + 4, 43n, true);
    let endError: unknown;
    try {
      await readXlsx(badSize);
    } catch (error) {
      endError = error;
    }
    expect(endError).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(endError).toBeInstanceOf(SyntaxError);
    expect(endError).toMatchObject({
      format: "XLSX",
      code: "ZIP64_EOCD_SIZE_MISMATCH",
      offset: zip64Offset + 4,
      section: "zip64-end-record"
    });

    const missingExtra = await fixture(0, false, true);
    const eocd = missingExtra.length - 22;
    const zip64EndOffset = Number(new DataView(missingExtra.buffer).getBigUint64(eocd - 20 + 8, true));
    const centralOffset = Number(new DataView(missingExtra.buffer).getBigUint64(zip64EndOffset + 48, true));
    const nameLength = new DataView(missingExtra.buffer).getUint16(centralOffset + 28, true);
    new DataView(missingExtra.buffer).setUint16(centralOffset + 30, 0, true);
    let extraError: unknown;
    try {
      await readXlsx(missingExtra);
    } catch (error) {
      extraError = error;
    }
    expect(extraError).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(extraError).toMatchObject({
      format: "XLSX",
      code: "MISSING_ZIP64_EXTRA_FIELD",
      offset: centralOffset + 46 + nameLength,
      section: "central-directory-extra"
    });

    const truncatedExtra = await fixture(0, false, true);
    const truncatedEnd = truncatedExtra.length - 22;
    const truncatedZip64Offset = Number(new DataView(truncatedExtra.buffer).getBigUint64(truncatedEnd - 20 + 8, true));
    const truncatedCentralOffset = Number(new DataView(truncatedExtra.buffer).getBigUint64(truncatedZip64Offset + 48, true));
    const truncatedNameLength = new DataView(truncatedExtra.buffer).getUint16(truncatedCentralOffset + 28, true);
    new DataView(truncatedExtra.buffer).setUint16(truncatedCentralOffset + 30, 2, true);
    let truncatedError: unknown;
    try {
      await readXlsx(truncatedExtra);
    } catch (error) {
      truncatedError = error;
    }
    expect(truncatedError).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(truncatedError).toMatchObject({
      format: "XLSX",
      code: "TRUNCATED_ZIP_EXTRA_HEADER",
      offset: truncatedCentralOffset + 46 + truncatedNameLength,
      section: "central-directory-extra"
    });
  });

  it("applies the configured entry-count limit to ZIP64 counts", async () => {
    const input1 = await fixture(0, false, true);
    expect(() => readXlsx(input1, { maxZipEntries: 5 }))
      .toThrow(/entry count exceeds the configured limit/);
  });

  it("rejects multi-disk ZIP64 locators", async () => {
    const archive = await fixture(0, false, true);
    const locatorOffset = archive.length - 22 - 20;
    new DataView(archive.buffer).setUint32(locatorOffset + 4, 1, true);
    expect(() => readXlsx(archive)).toThrow(/multi-disk ZIP64/);
  });

  it("reads deflated ZIP entries and the 1904 date system", async () => {
    const data = await readXlsx(await fixture(8, true));
    expect(data.columns.Date).toEqual(["2028-01-02", "2028-01-03", null]);
    expect(data.metadata.dateSystem).toBe("1904");
  });

  it("can return raw date serials and omit header processing", async () => {
    const data = await readXlsx(await fixture(), { dates: "serial", header: false });
    expect(data.names).toEqual(["V1", "V2", "V3"]);
    expect(data.columns.V3).toEqual(["Date", 45292, 45293, null]);
  });


  it("selects a non-first worksheet", async () => {
    const data = await readXlsx(await fixture(), { sheet: "Other" });
    expect(data.names).toEqual(["Only"]);
    expect(data.nrow).toBe(0);
    expect(data.metadata.sheetName).toBe("Other");
    expect(data.metadata.sheetCount).toBe(2);
  });

  it("reports structured ZIP end-record and entry-limit context", async () => {
    const archive = await fixture();
    const truncated = archive.subarray(0, archive.length - 22);
    let endRecordError: unknown;
    try {
      await readXlsx(truncated);
    } catch (error) {
      endRecordError = error;
    }
    expect(endRecordError).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(endRecordError).toBeInstanceOf(SyntaxError);
    expect(endRecordError).toMatchObject({
      format: "XLSX",
      code: "MISSING_END_RECORD",
      offset: truncated.length,
      section: "zip-end-record"
    });

    let limitError: unknown;
    try {
      await readXlsx(await fixture(), { maxZipEntries: 2 });
    } catch (error) {
      limitError = error;
    }
    expect(limitError).toBeInstanceOf(BinaryFormatRangeError);
    expect(limitError).toBeInstanceOf(RangeError);
    expect(limitError).toMatchObject({
      format: "XLSX",
      code: "ZIP_ENTRY_LIMIT",
      section: "central-directory"
    });
  });

  it("rejects invalid ZIP signatures and enforces entry limits", async () => {
    const invalid = await fixture();
    invalid[0] = 0;
    expect(() => readXlsx(invalid)).toThrow(/local header/);
    const input2 = await fixture();
    expect(() => readXlsx(input2, { maxZipEntries: 2 })).toThrow(/entry count/);
    const input3 = await fixture();
    expect(() => readXlsx(input3, { maxCells: 2 })).toThrow(/cell count/);
  });

  it("reports structured errors when deflate output exceeds its declared size", async () => {
    const archive = await fixture(8);
    const view = new DataView(archive.buffer, archive.byteOffset, archive.byteLength);
    const eocd = archive.length - 22;
    const centralOffset = view.getUint32(eocd + 16, true);
    const declaredSize = view.getUint32(centralOffset + 24, true);
    const localOffset = view.getUint32(centralOffset + 42, true);
    // Keep local and central metadata consistent so this reaches the inflater.
    view.setUint32(centralOffset + 24, declaredSize - 1, true);
    view.setUint32(localOffset + 22, declaredSize - 1, true);
    let error: unknown;
    try {
      await readXlsx(archive);
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(BinaryFormatRangeError);
    expect(error).toMatchObject({
      format: "XLSX",
      code: "DEFLATE_OUTPUT_OVERFLOW",
      offset: expect.any(Number),
      section: "compressed-entry-payload"
    });
  });

  it("reports structured XLSX local-header and CRC diagnostics", async () => {
    const badSignature = await fixture();
    new DataView(badSignature.buffer, badSignature.byteOffset, badSignature.byteLength).setUint32(0, 0, true);
    let signatureError: unknown;
    try {
      await readXlsx(badSignature);
    } catch (error) {
      signatureError = error;
    }
    expect(signatureError).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(signatureError).toMatchObject({
      format: "XLSX",
      code: "INVALID_LOCAL_HEADER_SIGNATURE",
      offset: 0,
      section: "local-file-header"
    });

    const badFlags = await fixture();
    new DataView(badFlags.buffer, badFlags.byteOffset, badFlags.byteLength).setUint16(6, 1, true);
    let flagsError: unknown;
    try {
      await readXlsx(badFlags);
    } catch (error) {
      flagsError = error;
    }
    expect(flagsError).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(flagsError).toMatchObject({
      format: "XLSX",
      code: "LOCAL_CENTRAL_HEADER_MISMATCH",
      offset: 6,
      section: "local-file-header"
    });

    const corrupted = await fixture();
    const view = new DataView(corrupted.buffer, corrupted.byteOffset, corrupted.byteLength);
    const target = new TextEncoder().encode("xl/workbook.xml");
    let payloadOffset = -1;
    for (let offset = 0; offset + 30 + target.length <= corrupted.length; offset++) {
      if (view.getUint32(offset, true) !== 0x04034b50) continue;
      const nameLength = view.getUint16(offset + 26, true);
      const extraLength = view.getUint16(offset + 28, true);
      if (nameLength !== target.length) continue;
      let matches = true;
      for (let i = 0; i < target.length; i++) {
        if (corrupted[offset + 30 + i] !== target[i]) { matches = false; break; }
      }
      if (matches) {
        payloadOffset = offset + 30 + nameLength + extraLength;
        break;
      }
    }
    expect(payloadOffset).toBeGreaterThanOrEqual(0);
    corrupted[payloadOffset] = corrupted[payloadOffset]! ^ 0xff;
    let crcError: unknown;
    try {
      await readXlsx(corrupted);
    } catch (error) {
      crcError = error;
    }
    expect(crcError).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(crcError).toMatchObject({
      format: "XLSX",
      code: "CRC32_MISMATCH",
      offset: payloadOffset,
      section: "local-file-payload"
    });
  });

  it("rejects a corrupted ZIP entry using CRC-32", async () => {
    const corrupted = await fixture();
    const view = new DataView(corrupted.buffer, corrupted.byteOffset, corrupted.byteLength);
    const target = new TextEncoder().encode("xl/workbook.xml");
    let payloadOffset = -1;
    for (let offset = 0; offset + 30 + target.length <= corrupted.length; offset++) {
      if (view.getUint32(offset, true) !== 0x04034b50) continue;
      const nameLength = view.getUint16(offset + 26, true);
      const extraLength = view.getUint16(offset + 28, true);
      if (nameLength !== target.length) continue;
      let matches = true;
      for (let i = 0; i < target.length; i++) {
        if (corrupted[offset + 30 + i] !== target[i]) { matches = false; break; }
      }
      if (matches) {
        payloadOffset = offset + 30 + nameLength + extraLength;
        break;
      }
    }
    expect(payloadOffset).toBeGreaterThanOrEqual(0);
    corrupted[payloadOffset] = corrupted[payloadOffset]! ^ 0xff;
    expect(() => readXlsx(corrupted)).toThrow(/CRC-32 mismatch/);
  });

  it("rejects malformed A1 cell references with structured diagnostics", async () => {
    const invalid = await fixtureWithSheetXml(
      '<worksheet><sheetData><row r="1"><c r="A0"><v>1</v></c></row></sheetData></worksheet>'
    );
    expect(thrown(() => readXlsx(invalid))).toMatchObject({
      name: "BinaryFormatSyntaxError",
      format: "XLSX",
      code: "INVALID_CELL_REFERENCE",
      section: "worksheet-cell"
    });

    const mismatched = await fixtureWithSheetXml(
      '<worksheet><sheetData><row r="1"><c r="A2"><v>1</v></c></row></sheetData></worksheet>'
    );
    expect(thrown(() => readXlsx(mismatched))).toMatchObject({
      name: "BinaryFormatSyntaxError",
      format: "XLSX",
      code: "CELL_REFERENCE_ROW_MISMATCH",
      section: "worksheet-cell"
    });
  });


  it("reports structured worksheet row, cell-limit, and merged-range errors", async () => {
    const invalidRow = await fixtureWithSheetXml(
      '<worksheet><sheetData><row r="0"><c r="A1"><v>1</v></c></row></sheetData></worksheet>'
    );
    expect(thrown(() => readXlsx(invalidRow))).toMatchObject({
      name: "BinaryFormatSyntaxError",
      format: "XLSX",
      code: "INVALID_WORKSHEET_ROW_NUMBER",
      section: "worksheet-row"
    });

    const rowLimit = await fixtureWithSheetXml(
      '<worksheet><sheetData><row r="2"><c r="A2"><v>1</v></c></row></sheetData></worksheet>'
    );
    expect(thrown(() => readXlsx(rowLimit, { maxRows: 1 }))).toMatchObject({
      name: "BinaryFormatRangeError",
      format: "XLSX",
      code: "WORKSHEET_ROW_LIMIT",
      section: "worksheet-row",
      record: 2
    });

    const invalidMerge = await fixtureWithSheetXml(
      '<worksheet><sheetData><row r="1"><c r="A1"><v>1</v></c></row></sheetData><mergeCells><mergeCell ref="A1:B0"/></mergeCells></worksheet>'
    );
    expect(thrown(() => readXlsx(invalidMerge))).toMatchObject({
      name: "BinaryFormatSyntaxError",
      format: "XLSX",
      code: "INVALID_MERGED_CELL_RANGE",
      section: "merged-cells"
    });

    const outOfBoundsMerge = await fixtureWithSheetXml(
      '<worksheet><sheetData><row r="1"><c r="A1"><v>1</v></c></row></sheetData><mergeCells><mergeCell ref="A1:XFE1"/></mergeCells></worksheet>'
    );
    expect(thrown(() => readXlsx(outOfBoundsMerge))).toMatchObject({
      name: "BinaryFormatRangeError",
      format: "XLSX",
      code: "MERGED_CELL_RANGE_OUT_OF_BOUNDS",
      section: "merged-cells"
    });
  });

  it("reports structured errors for invalid worksheet cell values and styles", async () => {
    const shared = await fixtureWithSheetXml(
      '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>4</v></c></row></sheetData></worksheet>'
    );
    expect(thrown(() => readXlsx(shared))).toMatchObject({
      name: "BinaryFormatSyntaxError", format: "XLSX",
      code: "INVALID_SHARED_STRING_INDEX", section: "worksheet-cell"
    });

    const boolean = await fixtureWithSheetXml(
      '<worksheet><sheetData><row r="1"><c r="A1" t="b"><v>2</v></c></row></sheetData></worksheet>'
    );
    expect(thrown(() => readXlsx(boolean))).toMatchObject({
      name: "BinaryFormatSyntaxError", format: "XLSX",
      code: "INVALID_BOOLEAN_CELL_VALUE", section: "worksheet-cell"
    });

    const style = await fixtureWithSheetXml(
      '<worksheet><sheetData><row r="1"><c r="A1" s="1"><v>2</v></c></row></sheetData></worksheet>'
    );
    expect(thrown(() => readXlsx(style))).toMatchObject({
      name: "BinaryFormatSyntaxError", format: "XLSX",
      code: "UNKNOWN_CELL_STYLE_INDEX", section: "worksheet-cell"
    });
  });

  it("reports structured errors for encrypted and unsupported ZIP entries", async () => {
    const encrypted = await fixture();
    const encryptedView = new DataView(encrypted.buffer, encrypted.byteOffset, encrypted.byteLength);
    let central = -1;
    for (let offset = 0; offset + 46 <= encrypted.length; offset++) {
      if (encryptedView.getUint32(offset, true) === 0x02014b50) { central = offset; break; }
    }
    expect(central).toBeGreaterThanOrEqual(0);
    encryptedView.setUint16(central + 8, 1, true);
    expect(thrown(() => readXlsx(encrypted))).toMatchObject({
      name: "BinaryFormatSyntaxError", format: "XLSX",
      code: "ENCRYPTED_ZIP_ENTRY", section: "central-directory-entry"
    });

    const unsupported = await fixture();
    const unsupportedView = new DataView(unsupported.buffer, unsupported.byteOffset, unsupported.byteLength);
    let unsupportedCentral = -1;
    for (let offset = 0; offset + 46 <= unsupported.length; offset++) {
      if (unsupportedView.getUint32(offset, true) === 0x02014b50) { unsupportedCentral = offset; break; }
    }
    expect(unsupportedCentral).toBeGreaterThanOrEqual(0);
    unsupportedView.setUint16(unsupportedCentral + 10, 99, true);
    expect(thrown(() => readXlsx(unsupported))).toMatchObject({
      name: "BinaryFormatSyntaxError", format: "XLSX",
      code: "UNSUPPORTED_COMPRESSION_METHOD", section: "central-directory-entry"
    });
  });


  it("rejects missing required parts, missing worksheet relationships, and package path traversal", async () => {
    const input4 = await fixtureWithoutWorkbookPart();
    expect(thrown(() => readXlsx(input4))).toMatchObject({
      name: "BinaryFormatSyntaxError", format: "XLSX",
      code: "MISSING_REQUIRED_PACKAGE_PART", section: "package-part"
    });

    const missingRelationship = await fixtureWithSheetXml(
      '<worksheet><sheetData><row r="1"><c r="A1"><v>1</v></c></row></sheetData></worksheet>',
      ""
    );
    expect(thrown(() => readXlsx(missingRelationship))).toMatchObject({
      name: "BinaryFormatSyntaxError", format: "XLSX",
      code: "INVALID_RELATIONSHIP_DECLARATION", section: "workbook-relationships"
    });

    const noRelationship = await fixtureWithSheetXml(
      '<worksheet><sheetData><row r="1"><c r="A1"><v>1</v></c></row></sheetData></worksheet>',
      "../../../outside.xml"
    );
    expect(thrown(() => readXlsx(noRelationship))).toMatchObject({
      name: "BinaryFormatSyntaxError", format: "XLSX",
      code: "PACKAGE_PATH_TRAVERSAL", section: "workbook-relationships"
    });
  });


  it("rejects duplicate or malformed workbook relationships", async () => {
    const workbook = '<workbook><sheets><sheet name="Data" sheetId="1" r:id="rId1"/></sheets></workbook>';
    const types = '<Types><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>';
    const sheet = '<worksheet><sheetData><row r="1"><c r="A1"><v>1</v></c></row></sheetData></worksheet>';
    const duplicate = await fixtureWithPackageParts(
      workbook,
      '<Relationships><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
      types,
      sheet
    );
    expect(thrown(() => readXlsx(duplicate))).toMatchObject({
      name: "BinaryFormatSyntaxError", format: "XLSX",
      code: "DUPLICATE_RELATIONSHIP_ID", section: "workbook-relationships"
    });
    const missingType = await fixtureWithPackageParts(
      workbook,
      '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>',
      types,
      sheet
    );
    expect(thrown(() => readXlsx(missingType))).toMatchObject({
      name: "BinaryFormatSyntaxError", format: "XLSX",
      code: "INVALID_RELATIONSHIP_DECLARATION", section: "workbook-relationships"
    });
  });

  it("rejects external and non-worksheet relationships for workbook sheets", async () => {
    const workbook = '<workbook><sheets><sheet name="Data" sheetId="1" r:id="rId1"/></sheets></workbook>';
    const types = '<Types><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>';
    const sheet = '<worksheet><sheetData/></worksheet>';
    const external = await fixtureWithPackageParts(
      workbook,
      '<Relationships><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="https://example.invalid/sheet.xml" TargetMode="External"/></Relationships>',
      types,
      sheet
    );
    expect(thrown(() => readXlsx(external))).toMatchObject({
      name: "BinaryFormatSyntaxError", format: "XLSX",
      code: "EXTERNAL_WORKSHEET_RELATIONSHIP", section: "workbook-relationships"
    });
    const wrongType = await fixtureWithPackageParts(
      workbook,
      '<Relationships><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="worksheets/sheet1.xml"/></Relationships>',
      types,
      sheet
    );
    expect(thrown(() => readXlsx(wrongType))).toMatchObject({
      name: "BinaryFormatSyntaxError", format: "XLSX",
      code: "INVALID_WORKSHEET_RELATIONSHIP_TYPE", section: "workbook-relationships"
    });
  });

  it("validates workbook sheet identities and package content-type declarations", async () => {
    const types = '<Types><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>';
    const rels = '<Relationships><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>';
    const sheet = '<worksheet><sheetData/></worksheet>';
    const duplicateNames = await fixtureWithPackageParts(
      '<workbook><sheets><sheet name="Data" sheetId="1" r:id="rId1"/><sheet name="Data" sheetId="2" r:id="rId1"/></sheets></workbook>',
      rels, types, sheet
    );
    expect(thrown(() => readXlsx(duplicateNames))).toMatchObject({
      name: "BinaryFormatSyntaxError", format: "XLSX",
      code: "DUPLICATE_WORKSHEET_NAME", section: "workbook-sheets"
    });
    const missingWorkbookType = await fixtureWithPackageParts(
      '<workbook><sheets><sheet name="Data" sheetId="1" r:id="rId1"/></sheets></workbook>',
      rels,
      '<Types><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
      sheet
    );
    expect(thrown(() => readXlsx(missingWorkbookType))).toMatchObject({
      name: "BinaryFormatSyntaxError", format: "XLSX",
      code: "MISSING_WORKBOOK_CONTENT_TYPE", section: "content-types"
    });
    const duplicateOverride = await fixtureWithPackageParts(
      '<workbook><sheets><sheet name="Data" sheetId="1" r:id="rId1"/></sheets></workbook>',
      rels,
      '<Types><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
      sheet
    );
    expect(thrown(() => readXlsx(duplicateOverride))).toMatchObject({
      name: "BinaryFormatSyntaxError", format: "XLSX",
      code: "DUPLICATE_CONTENT_TYPE_OVERRIDE", section: "content-types"
    });
  });


  it("rejects case-insensitive duplicate worksheet names and invalid sheet identities", async () => {
    const types = '<Types><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>';
    const rels = '<Relationships><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>';
    const sheet = '<worksheet><sheetData/></worksheet>';
    const duplicateName = await fixtureWithPackageParts(
      '<workbook><sheets><sheet name="Data" sheetId="1" r:id="rId1"/><sheet name="data" sheetId="2" r:id="rId1"/></sheets></workbook>',
      rels, types, sheet
    );
    expect(thrown(() => readXlsx(duplicateName))).toMatchObject({
      name: "BinaryFormatSyntaxError", format: "XLSX",
      code: "DUPLICATE_WORKSHEET_NAME", section: "workbook-sheets"
    });
    const invalidName = await fixtureWithPackageParts(
      '<workbook><sheets><sheet name="Bad/Name" sheetId="1" r:id="rId1"/></sheets></workbook>',
      rels, types, sheet
    );
    expect(thrown(() => readXlsx(invalidName))).toMatchObject({
      name: "BinaryFormatSyntaxError", format: "XLSX",
      code: "INVALID_WORKSHEET_NAME", section: "workbook-sheets"
    });
    const duplicateId = await fixtureWithPackageParts(
      '<workbook><sheets><sheet name="One" sheetId="01" r:id="rId1"/><sheet name="Two" sheetId="1" r:id="rId1"/></sheets></workbook>',
      rels, types, sheet
    );
    expect(thrown(() => readXlsx(duplicateId))).toMatchObject({
      name: "BinaryFormatSyntaxError", format: "XLSX",
      code: "DUPLICATE_WORKSHEET_SHEET_ID", section: "workbook-sheets"
    });
  });

  it("rejects missing worksheet package parts and URI-style internal targets", async () => {
    const workbook = '<workbook><sheets><sheet name="Data" sheetId="1" r:id="rId1"/></sheets></workbook>';
    const types = '<Types><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>';
    const missingPart = await fixtureWithPackageParts(
      workbook,
      '<Relationships><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/not-present.xml"/></Relationships>',
      types,
      '<worksheet><sheetData/></worksheet>'
    );
    expect(thrown(() => readXlsx(missingPart))).toMatchObject({
      name: "BinaryFormatSyntaxError", format: "XLSX",
      code: "MISSING_WORKSHEET_PART", section: "workbook-relationships"
    });
    const uriTarget = await fixtureWithPackageParts(
      workbook,
      '<Relationships><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="https://example.invalid/sheet.xml"/></Relationships>',
      types,
      '<worksheet><sheetData/></worksheet>'
    );
    expect(thrown(() => readXlsx(uriTarget))).toMatchObject({
      name: "BinaryFormatSyntaxError", format: "XLSX",
      code: "INVALID_WORKSHEET_RELATIONSHIP_TARGET", section: "workbook-relationships"
    });
  });


  it("enforces per-entry and aggregate uncompressed ZIP size limits for classic ZIP and ZIP64", async () => {
    const archives = [await fixture(), await fixture(0, false, true)];

    for (const archive of archives) {
      expect(thrown(() => readXlsx(archive, { maxEntrySize: 32 }))).toMatchObject({
        name: "BinaryFormatRangeError",
        format: "XLSX",
        code: "ZIP_ENTRY_SIZE_LIMIT",
        offset: expect.any(Number),
        section: "central-directory-entry"
      });

      expect(thrown(() => readXlsx(archive, { maxTotalUncompressedSize: 32 }))).toMatchObject({
        name: "BinaryFormatRangeError",
        format: "XLSX",
        code: "ZIP_TOTAL_SIZE_LIMIT",
        offset: expect.any(Number),
        section: "central-directory-entry"
      });
    }

    expect(() => readXlsx(archives[0]!, { maxEntrySize: -1 })).toThrow(TypeError);
    expect(() => readXlsx(archives[0]!, { maxTotalUncompressedSize: -1 })).toThrow(TypeError);
  });


  it("rejects local CRC and size fields that disagree with the central directory", async () => {
    const badCrc = await fixture();
    new DataView(badCrc.buffer, badCrc.byteOffset, badCrc.byteLength).setUint32(14, 0, true);
    expect(thrown(() => readXlsx(badCrc))).toMatchObject({
      name: "BinaryFormatSyntaxError",
      format: "XLSX",
      code: "LOCAL_CENTRAL_CRC_MISMATCH",
      offset: 14,
      section: "local-file-header"
    });

    const badClassicSize = await fixture();
    new DataView(badClassicSize.buffer, badClassicSize.byteOffset, badClassicSize.byteLength).setUint32(22, 1, true);
    expect(thrown(() => readXlsx(badClassicSize))).toMatchObject({
      name: "BinaryFormatSyntaxError",
      format: "XLSX",
      code: "LOCAL_CENTRAL_SIZE_MISMATCH",
      offset: 18,
      section: "local-file-header"
    });

    const badZip64Size = await fixture(0, false, true);
    const zip64View = new DataView(badZip64Size.buffer, badZip64Size.byteOffset, badZip64Size.byteLength);
    const localNameLength = zip64View.getUint16(26, true);
    const localExtraOffset = 30 + localNameLength;
    zip64View.setBigUint64(localExtraOffset + 4, 1n, true);
    expect(thrown(() => readXlsx(badZip64Size))).toMatchObject({
      name: "BinaryFormatSyntaxError",
      format: "XLSX",
      code: "LOCAL_CENTRAL_SIZE_MISMATCH",
      offset: 18,
      section: "local-file-header"
    });

    const badZip64CompressedSize = await fixture(0, false, true);
    const compressedView = new DataView(badZip64CompressedSize.buffer, badZip64CompressedSize.byteOffset, badZip64CompressedSize.byteLength);
    const compressedNameLength = compressedView.getUint16(26, true);
    compressedView.setBigUint64(30 + compressedNameLength + 12, 1n, true);
    expect(thrown(() => readXlsx(badZip64CompressedSize))).toMatchObject({
      name: "BinaryFormatSyntaxError",
      format: "XLSX",
      code: "LOCAL_CENTRAL_SIZE_MISMATCH",
      offset: 18,
      section: "local-file-header"
    });

    const truncatedLocalZip64 = await fixture(0, false, true);
    const truncatedView = new DataView(truncatedLocalZip64.buffer, truncatedLocalZip64.byteOffset, truncatedLocalZip64.byteLength);
    const truncatedNameLength = truncatedView.getUint16(26, true);
    truncatedView.setUint16(30 + truncatedNameLength + 2, 8, true);
    expect(thrown(() => readXlsx(truncatedLocalZip64))).toMatchObject({
      name: "BinaryFormatSyntaxError",
      format: "XLSX",
      code: "TRUNCATED_ZIP64_EXTRA_VALUE",
      section: "local-file-extra"
    });

    const missingLocalZip64 = await fixture(0, false, true);
    const missingView = new DataView(missingLocalZip64.buffer, missingLocalZip64.byteOffset, missingLocalZip64.byteLength);
    const missingNameLength = missingView.getUint16(26, true);
    missingView.setUint16(30 + missingNameLength, 0x0002, true);
    expect(thrown(() => readXlsx(missingLocalZip64))).toMatchObject({
      name: "BinaryFormatSyntaxError",
      format: "XLSX",
      code: "MISSING_ZIP64_EXTRA_FIELD",
      section: "local-file-extra"
    });
  });


  it("validates classic and ZIP64 data descriptors while accepting deferred local fields", async () => {
    const locateDescriptor = (archive: Uint8Array): number => {
      const view = new DataView(archive.buffer, archive.byteOffset, archive.byteLength);
      for (let offset = 0; offset <= archive.length - 4; offset++) {
        if (view.getUint32(offset, true) === 0x08074b50) return offset;
      }
      throw new Error("test fixture has no data descriptor");
    };

    for (const zip64 of [false, true]) {
      const archive = await fixture(0, false, zip64, true);
      const data = await readXlsx(archive);
      expect(data.names).toEqual(["Name", "Score", "Date"]);
      expect(data.columns.Score).toEqual([1.25, 2.5, null]);

      const badCrc = await fixture(0, false, zip64, true);
      const crcOffset = locateDescriptor(badCrc);
      new DataView(badCrc.buffer, badCrc.byteOffset, badCrc.byteLength).setUint32(crcOffset + 4, 0, true);
      expect(thrown(() => readXlsx(badCrc))).toMatchObject({
        name: "BinaryFormatSyntaxError",
        format: "XLSX",
        code: "DATA_DESCRIPTOR_CRC_MISMATCH",
        section: "data-descriptor"
      });

      const badSize = await fixture(0, false, zip64, true);
      const sizeOffset = locateDescriptor(badSize);
      const sizeView = new DataView(badSize.buffer, badSize.byteOffset, badSize.byteLength);
      if (zip64) sizeView.setBigUint64(sizeOffset + 8, 0n, true);
      else sizeView.setUint32(sizeOffset + 8, 0, true);
      expect(thrown(() => readXlsx(badSize))).toMatchObject({
        name: "BinaryFormatSyntaxError",
        format: "XLSX",
        code: "DATA_DESCRIPTOR_SIZE_MISMATCH",
        section: "data-descriptor"
      });
    }
  });


  it("accepts unsigned classic ZIP data descriptors", async () => {
    const archive = await fixture(0, false, false, true, false);
    const view = new DataView(archive.buffer, archive.byteOffset, archive.byteLength);
    const eocd = archive.length - 22;
    const centralOffset = view.getUint32(eocd + 16, true);
    const nameLength = view.getUint16(26, true);
    const extraLength = view.getUint16(28, true);
    const compressedSize = view.getUint32(centralOffset + 20, true);
    const descriptorOffset = 30 + nameLength + extraLength + compressedSize;
    expect(view.getUint32(descriptorOffset, true)).not.toBe(0x08074b50);
    const data = await readXlsx(archive);
    expect(data.columns.Score).toEqual([1.25, 2.5, null]);
  });

});
