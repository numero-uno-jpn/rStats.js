// The result of rCode, and what the functions of its table (glm.ts, ...) give and use.
//
// Written for rStats.js (no ported code).
/** The code of a call while it is written */
export class Draft {
    setup = [];
    packages = new Set();
    unsupported = [];
    notes = [];
    /** No code can be given, and why */
    refuse(code, message, more = {}) {
        this.unsupported.push({ code, ...more, message });
        return undefined;
    }
    note(code, message, more = {}) {
        this.notes.push({ code, ...more, message });
    }
}
