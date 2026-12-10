import csv from '../data/timetable.csv?raw';
import content from '../data/content.json';
import { parseCsv, type Table } from './timetable';

export const SALAH = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'jumuah'] as const;
export type Salah = (typeof SALAH)[number];
export const NAMES: Record<Salah, string> = { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha', jumuah: "Jumu'ah" };
export type Dhikr = { id: string; title: string; arabic: string; meaning: string; count: string; source: string; after: string[] };
export type Card = { id: string; kind: string; text: string; arabic: string; source: string };
export type Settings = {
  pin: string;
  iqamah: Record<Salah, number>;
  prayer: Record<Salah, number>;
  jumuahTime: string;
  dhikrSeconds: number;
  cardSeconds: number;
  hijriAdjust: number;
};
export type Data = { settings: Settings; table: Table; adhkar: Dhikr[]; cards: Card[] };

export const defaults = (): Data => ({
  settings: {
    pin: '1234',
    iqamah: { fajr: 10, dhuhr: 10, asr: 10, maghrib: 10, isha: 10, jumuah: 0 },
    prayer: { fajr: 12, dhuhr: 10, asr: 10, maghrib: 10, isha: 12, jumuah: 40 },
    jumuahTime: '12:30',
    dhikrSeconds: 25,
    cardSeconds: 15,
    hijriAdjust: 0,
  },
  table: parseCsv(csv).table,
  adhkar: content.adhkar,
  cards: content.cards,
});

const KEY = 'sgm-display-v1';
export function load(): Data {
  const d = defaults();
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!s) return d;
    return {
      settings: { ...d.settings, ...s.settings },
      table: { ...d.table, ...s.table },
      adhkar: s.adhkar ?? d.adhkar,
      cards: s.cards ?? d.cards,
    };
  } catch { return d; }
}
export function save(data: Data): boolean {
  try {
    // Only keep timetable days that differ from the built-in ones, so app updates can correct them.
    const base = defaults().table;
    const table = Object.fromEntries(Object.entries(data.table).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(base[k])));
    localStorage.setItem(KEY, JSON.stringify({ ...data, table }));
    return true;
  } catch { return false; }
}
