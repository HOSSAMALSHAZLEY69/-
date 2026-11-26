/**
 * Extracts unique variable names inside curly braces, e.g. {الموضوع} or {subject}.
 * Ignores empty braces or multiline code blocks longer than 48 chars so code snippets
 * inside app prompts are not falsely treated as template variables.
 */
export function extractPromptVariables(text: string): string[] {
  if (!text) return [];
  const regex = /\{([^{}\n\r]{1,48})\}/g;
  const seen = new Set<string>();
  const ordered: string[] = [];
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    const rawName = match[1].trim();
    if (!rawName) continue;
    // Skip obvious JSON/CSS/JS syntax fragments
    if (/[:;()"']/.test(rawName)) continue;
    if (!seen.has(rawName)) {
      seen.add(rawName);
      ordered.push(rawName);
    }
  }
  return ordered;
}

export function applyPromptVariables(text: string, values: Record<string, string>): string {
  return text.replace(/\{([^{}\n\r]{1,48})\}/g, (full, inner: string) => {
    const key = inner.trim();
    if (key in values && values[key].trim().length > 0) {
      return values[key].trim();
    }
    return full;
  });
}

export function normalizePromptText(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLowerCase();
}
