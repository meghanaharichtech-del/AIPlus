// Some sources publish only a day. Those are stored at exactly 12:00 UTC so that no
// time is shown for them, because it would be invented.
const zone = { timeZone: 'Asia/Kolkata' } as const;
const day = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', ...zone });
const clock = new Intl.DateTimeFormat('en-IN', { timeStyle: 'short', ...zone });

export function toStamp(raw: string): string | null {
  const t = Date.parse(raw);
  if (Number.isNaN(t)) return null;
  const dayOnly = /^\d{4}-\d{2}-\d{2}$/.test(raw) || /(T| )00:00(:00)?(\.0+)?(?!\d|:)/.test(raw);
  // The written day is used, so a time zone cannot move it to the day before.
  const written = raw.match(/^\d{4}-\d{2}-\d{2}/)?.[0] ?? new Date(t).toISOString().slice(0, 10);
  return dayOnly ? `${written}T12:00:00.000Z` : new Date(t).toISOString();
}

export function showWhen(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  return iso.endsWith('T12:00:00.000Z') ? day.format(date) : `${day.format(date)}, ${clock.format(date)}`;
}
