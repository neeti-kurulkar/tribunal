/**
 * Reads a model's reply as one JSON object.
 *
 * Many models wrap JSON in a ```json fence even when told not to, so a reply
 * that is exactly one fenced block is accepted. Anything else around the JSON,
 * such as an introduction or a second block, is rejected.
 */
export function parseModelJson(output: unknown): { ok: true; value: Record<string, unknown> } | { ok: false; error: string } {
  let parsed: unknown = output;
  if (typeof output === 'string') {
    const trimmed = output.trim();
    if (trimmed === '') return { ok: false, error: 'output is empty' };
    const fenced = /^```(?:json)?\s*\n([\s\S]*?)\n?```$/i.exec(trimmed);
    try {
      parsed = JSON.parse(fenced ? fenced[1] : trimmed);
    } catch {
      return { ok: false, error: 'output is not valid JSON' };
    }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'output must be a JSON object' };
  }
  return { ok: true, value: parsed as Record<string, unknown> };
}

export function checkNonEmptyStrings(obj: Record<string, unknown>, fields: string[], errors: string[]): void {
  for (const field of fields) {
    const value = obj[field];
    if (typeof value !== 'string' || value.trim() === '') {
      errors.push(`${field} must be a non-empty string`);
    }
  }
}

/** Checks a list of { text, facts } items, where every fact id must be in the charge sheet. */
export function checkCitedList(
  items: unknown[],
  name: string,
  knownFacts: Set<string>,
  errors: string[]
): void {
  items.forEach((item, i) => {
    if (!item || typeof item !== 'object') {
      errors.push(`${name}[${i}] must be an object`);
      return;
    }
    const entry = item as Record<string, unknown>;
    if (typeof entry.text !== 'string' || entry.text.trim() === '') {
      errors.push(`${name}[${i}].text must be a non-empty string`);
    }
    const facts = entry.facts;
    if (!Array.isArray(facts) || facts.length === 0) {
      errors.push(`${name}[${i}].facts must be a non-empty array`);
      return;
    }
    for (const f of facts) {
      if (typeof f !== 'string' || !knownFacts.has(f)) {
        errors.push(`${name}[${i}].facts contains unknown fact id: ${String(f)}`);
      }
    }
  });
}
