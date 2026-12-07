/** Public entry point for the active binary data readers. */

export { BinaryReader } from "./binary.js";
export type { BinaryBufferInput } from "./binary.js";
export type { DataFrame, DataValue, ImportDiagnostic, ImportMetadata, ImportResult, ImportVariableMetadata } from "./types.js";
export { BinaryFormatRangeError, BinaryFormatSyntaxError, isBinaryFormatError } from "./errors.js";
export type { BinaryFormatErrorContext, BinaryFormatErrorDetails } from "./errors.js";

export { decompressSasRdc, decompressSasRle } from "./sas-compression.js";
export type { SasDecompressionOptions } from "./sas-compression.js";
export { decodeIbmHexFloat } from "./ibm-hex-float.js";
export type { IbmHexFloatErrorContext, IbmHexFloatResult } from "./ibm-hex-float.js";

export { readSas7bdat } from "./sas7bdat.js";
export type { ReadSas7bdatOptions, Sas7bdatDataFrame, Sas7bdatMetadata, Sas7bdatVariableMetadata } from "./sas7bdat.js";

export { readXptV5 } from "./sas-xpt-v5.js";
export type { ReadXptV5Options, SasXptV5DataFrame, SasXptV5Metadata, SasXptV5VariableMetadata } from "./sas-xpt-v5.js";

export { readXptV8 } from "./sas-xpt-v8.js";
export type { ReadXptV8Options, SasXptV8DataFrame, SasXptV8Metadata, SasXptV8VariableMetadata } from "./sas-xpt-v8.js";

export { readSpssPor } from "./spss-por.js";
export type { ReadSpssPorOptions, SpssPorDataFrame, SpssPorMetadata, SpssPorVariableMetadata } from "./spss-por.js";

export { SpssSavCompressedStream, decompressSpssZsavBlock, decompressSpssZsavData } from "./spss-compression.js";
export type { SpssSavCompressedOptions, SpssZsavBlockOptions, SpssZsavDataOptions, SpssZsavDataResult } from "./spss-compression.js";

export { readSpssSav } from "./spss-sav.js";
export type { ReadSpssSavOptions, SpssSavDataFrame, SpssSavMetadata, SpssSavVariableMetadata, SpssSavVariableSetMetadata, SpssSavMultipleResponseSetMetadata, SpssSavVariableDisplayMetadata } from "./spss-sav.js";

export { readXlsx } from "./xlsx.js";
export type { ReadXlsxOptions, XlsxDataFrame, XlsxMetadata } from "./xlsx.js";
