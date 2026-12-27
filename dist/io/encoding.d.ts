/**
 * The TextDecoder label of an encoding given by name: R's and iconv's names ("CP932", "SJIS", "EUC-JP", "latin1",
 * "UTF-8"), else the name itself if TextDecoder knows it. An unknown name is a RangeError.
 */
export declare function encodingLabel(name: string, fn: string): string;
/**
 * The bytes of a string read as windows-1252 (or byte by byte as Latin-1, as some header fields are); null when a
 * character is neither
 */
export declare function bytesOf(s: string): Uint8Array | null;
/** The encoding chosen for bytes that do not say theirs */
export interface EncodingChoice {
    /** TextDecoder's name of the encoding chosen */
    readonly encoding: "utf-8" | "shift_jis" | "euc-jp" | "windows-1252";
    /** The sequences that are not valid in it (read as U+FFFD); 0 for windows-1252, where every byte is a character */
    readonly invalid: number;
    /** Valid UTF-8 without Japanese that is also valid Shift_JIS of Japanese (short half-width katakana): it may be either */
    readonly ambiguous: boolean;
}
/**
 * The encoding of strings whose bytes are given, Japanese in mind. Valid UTF-8 (so also plain ASCII) is UTF-8; else
 * valid Shift_JIS or valid EUC-JP (the one with more kana and kanji when both are valid; Shift_JIS on a tie); else the
 * one of the three with the fewest invalid sequences, when they are few (at most a fifth of the characters beyond
 * ASCII): a file with a broken byte or two is still read in its encoding, the broken bytes as U+FFFD; else
 * windows-1252 (every byte is a character there: a Latin-1 file).
 */
export declare function chooseEncoding(bytes: readonly Uint8Array[]): EncodingChoice;
/**
 * Whether strings that a file calls ASCII of 7 or 8 bits (no code page) are surely not windows-1252, the reading of such
 * a file: valid UTF-8, or valid Shift_JIS or EUC-JP whose Japanese characters mostly stand in runs of two or more. Latin
 * text can be valid Shift_JIS too, but a letter with an accent (or a curly apostrophe) then makes one character with the
 * letter after it ("Müller", "it’s"), and the runs of French ("éléments") begin with bytes of E0 to FC, not with the
 * bytes 81 to 9F of kana and common kanji
 */
export declare function surelyNotLatin(bytes: readonly Uint8Array[]): boolean;
/** The sequences of the bytes that are not valid in the encoding (TextDecoder's name): each is read as U+FFFD */
export declare function invalidSequences(label: string, bytes: readonly Uint8Array[]): number;
/** The name of an encoding in a message ("UTF-8", "Shift_JIS", "EUC-JP", else TextDecoder's) */
export declare const encodingName: (label: string) => string;
