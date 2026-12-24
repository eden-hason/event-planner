/** A YYYY-MM-DD wedding date as the order message writes it, 16.09.2027 */
export function formatWeddingDate(date: string): string {
  return date.split('-').reverse().join('.');
}
