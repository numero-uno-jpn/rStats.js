// OpenRouter calls for the translations of rStats.js/format's dictionaries. The key is read from the file named by
// OPENROUTER_KEY_FILE (or OPENROUTER_API_KEY) and never printed.
import { readFileSync } from "node:fs";

const MODEL = "anthropic/claude-haiku-5.5";

function key() {
  if (process.env.OPENROUTER_API_KEY) return process.env.OPENROUTER_API_KEY.trim();
  const file = process.env.OPENROUTER_KEY_FILE ?? `${process.env.HOME}/.config/openrouter/key`;
  // the first line that is not a comment; the template's placeholder is not a key
  const line = readFileSync(file, "utf8").split("\n").map((l) => l.trim()).find((l) => l && !l.startsWith("#"));
  if (!line || line.startsWith("PASTE_")) throw new Error(`no OpenRouter key in ${file} (replace the placeholder line)`);
  return line;
}

/** One chat call; returns the parsed JSON object of the reply (retries a few times on errors or bad JSON) */
export async function askJson(system, user, { tries = 4, model = MODEL } = {}) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${key()}`, "Content-Type": "application/json", "X-Title": "rStats.js format i18n" },
        body: JSON.stringify({ model, temperature: 0, max_tokens: 16000, messages: [{ role: "system", content: system }, { role: "user", content: user }] }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
      const data = await res.json();
      const text = data.choices?.[0]?.message?.content ?? "";
      const m = /\{[\s\S]*\}/.exec(text);
      if (!m) throw new Error(`no JSON in the reply: ${text.slice(0, 200)}`);
      return { json: JSON.parse(m[0]), usage: data.usage };
    } catch (e) {
      last = e;
      await new Promise((r) => setTimeout(r, 2000 * (i + 1)));
    }
  }
  throw last;
}
