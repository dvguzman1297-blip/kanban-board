// Human-readable dates for "YYYY-MM-DD" values. Parsed by hand so a date never shifts with the viewer's time zone.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const utc = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};

/** Whole days from `today` to `iso`; negative when it is in the past. */
export const daysUntil = (iso: string, today: string) => Math.round((utc(iso) - utc(today)) / 864e5);

/** "Today", "Tomorrow", "Yesterday", "Dec 25", or "Jan 3, 2027" outside the current year. */
export function formatDate(iso: string, today: string): string {
  const diff = daysUntil(iso, today);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  const [y, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}${y === Number(today.slice(0, 4)) ? "" : `, ${y}`}`;
}

/** Text colour for a due date. Finished work is never flagged. */
export function dueClass(iso: string, today: string, done = false): string {
  if (done) return "text-zinc-500";
  const diff = daysUntil(iso, today);
  return diff < 0 ? "text-rose-400" : diff <= 1 ? "text-amber-300" : "text-zinc-500";
}
