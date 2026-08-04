const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;

const relativeFormatter = new Intl.RelativeTimeFormat(undefined, {
  numeric: 'auto',
});

const absoluteFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const detailFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'full',
  timeStyle: 'long',
});

/** Full date and time for tooltips and accessibility. */
export function formatPublishedAtDetail(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return detailFormatter.format(date);
}

/** Relative time within 3 days; otherwise a readable absolute date/time. */
export function formatPublishedAt(iso: string, now = Date.now()): string {
  const date = new Date(iso);
  const diffMs = now - date.getTime();
  if (Number.isNaN(date.getTime())) return iso;
  if (diffMs >= 0 && diffMs <= THREE_DAYS_MS) {
    return formatRelativePast(diffMs);
  }
  return absoluteFormatter.format(date);
}

function formatRelativePast(diffMs: number): string {
  const seconds = Math.round(diffMs / 1000);
  if (seconds < 60) return relativeFormatter.format(-seconds, 'second');
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return relativeFormatter.format(-minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (hours < 24) return relativeFormatter.format(-hours, 'hour');
  const days = Math.round(hours / 24);
  return relativeFormatter.format(-days, 'day');
}
