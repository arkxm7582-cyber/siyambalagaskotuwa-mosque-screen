import { addDays } from './time';

export type Day = { hijri?: string; fajr: string; sunrise: string; dhuhr: string; asr: string; maghrib: string; isha: string };
export type Table = Record<string, Day>;
const KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

function parseDate(s: string): string | null {
  let y: number, m: number, d: number;
  let r = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (r) [y, m, d] = [+r[1], +r[2], +r[3]];
  else if ((r = s.match(/^(\d{1,2})[\/ .-]([A-Za-z]{3,9}|\d{1,2})[\/ .-](\d{4})/)))
    [d, m, y] = [+r[1], isNaN(+r[2]) ? MONTHS.indexOf(r[2].slice(0, 3).toLowerCase()) + 1 : +r[2], +r[3]];
  else return null;
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : null;
}

// Accepts "16:30", "4:30 PM" or "4.30pm". Without AM/PM, the column decides (Asr 3:24 means afternoon).
function parseTime(s: string, key: (typeof KEYS)[number]): string | null {
  const r = s.trim().match(/^(\d{1,2})[:.](\d{2})\s*([ap])?\.?m?\.?$/i);
  if (!r) return null;
  let h = +r[1];
  const m = +r[2], ap = r[3]?.toLowerCase();
  if (h > 23 || m > 59 || (ap && (h < 1 || h > 12))) return null;
  if (ap) h = (h % 12) + (ap === 'p' ? 12 : 0);
  else if (['asr', 'maghrib', 'isha'].includes(key) && h < 12) h += 12;
  else if (key === 'dhuhr' && h < 6) h += 12;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function parseCsv(text: string): { table: Table; errors: string[]; count: number } {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim());
  const sep = lines[0]?.includes(';') ? ';' : ',';
  const head = (lines[0] ?? '').split(sep).map((h) => h.trim().toLowerCase());
  const table: Table = {}, errors: string[] = [];
  const missing = ['date', ...KEYS].filter((k) => !head.includes(k));
  if (missing.length) return { table, errors: [`The first line must name these columns: ${missing.join(', ')}`], count: 0 };
  lines.slice(1).forEach((line, i) => {
    const cells = line.split(sep).map((c) => c.trim().replace(/^"|"$/g, ''));
    const get = (k: string) => cells[head.indexOf(k)] ?? '';
    const date = parseDate(get('date'));
    const times = KEYS.map((k) => parseTime(get(k), k));
    if (!date) return errors.push(`Line ${i + 2}: cannot read the date "${get('date')}"`);
    if (times.some((t) => !t)) return errors.push(`Line ${i + 2}: one of the times is missing or wrong`);
    if (times.some((t, n) => n > 0 && t! <= times[n - 1]!)) return errors.push(`Line ${i + 2}: times are not in order`);
    const day = Object.fromEntries(KEYS.map((k, n) => [k, times[n]])) as unknown as Day;
    if (head.includes('hijri') && get('hijri')) day.hijri = get('hijri');
    table[date] = day;
  });
  return { table, errors, count: Object.keys(table).length };
}

export function hijriText(table: Table, key: string, adjust: number): string {
  const target = addDays(key, adjust);
  const fromTable = table[target]?.hijri;
  if (fromTable) return /\d{4}/.test(fromTable) ? `${fromTable} AH` : fromTable;
  // Outside the table: calculated date. Sri Lanka is usually a day behind Umm al-Qura, so step back one.
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' })
      .formatToParts(new Date(addDays(target, -1) + 'T12:00:00Z'));
    const n = (t: string) => parseInt(parts.find((p) => p.type === t)!.value, 10);
    const names = ['Muharram', 'Safar', "Rabi' al-Awwal", "Rabi' al-Thani", 'Jumada al-Ula', 'Jumada al-Thani', 'Rajab', "Sha'ban", 'Ramadan', 'Shawwal', "Dhu al-Qa'dah", 'Dhu al-Hijjah'];
    return n('year') < 1600 ? `${n('day')} ${names[n('month') - 1]} ${n('year')} AH` : '';
  } catch { return ''; }
}
