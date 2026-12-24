/**
 * Reads a wedding date as people type it - 16.09.2027, 16/9/27, 16092027 -
 * into YYYY-MM-DD, day first. Null when it is not a real calendar date.
 */
export function parseWeddingDate(text: string): string | null {
  const match =
    /^(\d{1,2})\s*[.,/\-\s]\s*(\d{1,2})\s*[.,/\-\s]\s*(\d{4}|\d{2})$/.exec(text.trim()) ??
    /^(\d{2})(\d{2})(\d{4}|\d{2})$/.exec(text.trim());
  if (!match) return null;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3].length === 2 ? `20${match[3]}` : match[3]);

  const date = new Date(Date.UTC(year, month - 1, day));
  // Date rolls 31.02 over to March, and reads years under 100 as 19xx.
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date.toISOString().slice(0, 10);
}

/** The date as the order message writes it, 16.09.2027 */
export function formatWeddingDate(text: string): string {
  const iso = parseWeddingDate(text);
  return iso ? iso.split('-').reverse().join('.') : text.trim();
}
