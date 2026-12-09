/**
 * "2 h ago": how long ago something happened, in the fewest characters that still say it (staff
 * tables put the absolute time in a tooltip). Null — never happened, or not recorded — is "—", never
 * a date: an absent sign-in must not read as one (staff-console: "shown as absent rather than as a
 * date").
 */
export function ago(iso: string | null | undefined, now: number = Date.now()): string {
  if (!iso) return '—';
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return '—';
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d < 45) return `${d} d ago`;
  const mo = Math.round(d / 30.44);
  if (mo < 12) return `${mo} mo ago`;
  return `${Math.round(d / 365.25)} y ago`;
}

/** The absolute time behind `ago`, for its tooltip; empty when there is none. */
export function exactTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const t = new Date(iso);
  return Number.isNaN(t.getTime()) ? '' : t.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

/** "2 Nov 2026": a calendar day, for creation and joining dates. */
export function day(iso: string | null | undefined): string {
  if (!iso) return '—';
  const t = new Date(iso);
  return Number.isNaN(t.getTime()) ? '—' : t.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}
