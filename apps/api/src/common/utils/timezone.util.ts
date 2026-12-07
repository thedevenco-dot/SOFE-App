/**
 * Computes YYYY-MM-DD dateKey and 24h hour in the given IANA timezone,
 * defaulting to Asia/Kolkata and falling back safely to UTC on invalid timezones.
 */
export function getDateKeyInTimezone(tz?: string): { dateKey: string; hour: number } {
  try {
    const timeZone = tz || 'Asia/Kolkata';
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: 'numeric',
      hour12: false,
    });
    const parts = formatter.formatToParts(new Date());
    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;
    const hour = parseInt(parts.find((p) => p.type === 'hour')?.value || '12', 10);
    return { dateKey: `${year}-${month}-${day}`, hour };
  } catch {
    const now = new Date();
    const dateKey = now.toISOString().slice(0, 10);
    return { dateKey, hour: now.getUTCHours() };
  }
}
