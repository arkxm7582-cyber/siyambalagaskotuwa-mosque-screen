// The screen always shows Sri Lanka time (UTC+5:30), even if the TV box time zone is set wrongly.
const OFFSET = 5.5 * 3600_000;
export const wall = (ms: number) => new Date(ms + OFFSET); // read with getUTC*
export const dateKey = (ms: number) => wall(ms).toISOString().slice(0, 10);
export const addDays = (key: string, n: number) => new Date(Date.parse(key + 'T00:00:00Z') + n * 86400_000).toISOString().slice(0, 10);
export const at = (key: string, hhmm: string) => Date.parse(`${key}T${hhmm}:00Z`) - OFFSET;
export const weekday = (key: string) => new Date(key + 'T00:00:00Z').getUTCDay();
const pad = (n: number) => String(n).padStart(2, '0');
export function clock12(ms: number) {
  const d = wall(ms), h = d.getUTCHours();
  return { hm: `${h % 12 || 12}:${pad(d.getUTCMinutes())}`, s: pad(d.getUTCSeconds()), ap: h < 12 ? 'AM' : 'PM' };
}
export const short12 = (ms: number) => { const c = clock12(ms); return `${c.hm} ${c.ap}`; };
export function mmss(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600);
  return h ? `${h}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}` : `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
}
export const longDate = (ms: number) => new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(wall(ms));
