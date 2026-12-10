import { addDays, at, dateKey, weekday } from './time';
import { NAMES, type Data, type Dhikr, type Salah } from './store';

export type Event = { salah: Salah; name: string; start: number; iqamah: number; prayerEnd: number; end: number; slides: Dhikr[] };

export function eventsFor({ table, settings: s, adhkar }: Data, key: string): Event[] {
  const day = table[key];
  if (!day) return [];
  const friday = weekday(key) === 5;
  const list: Salah[] = ['fajr', friday ? 'jumuah' : 'dhuhr', 'asr', 'maghrib', 'isha'];
  return list.map((salah) => {
    const start = at(key, salah === 'jumuah' ? day.dhuhr : day[salah]);
    // Jumu'ah has a fixed khutbah time instead of a delay (never earlier than Dhuhr).
    const iqamah = salah === 'jumuah' ? Math.max(start, at(key, s.jumuahTime)) : start + s.iqamah[salah] * 60_000;
    const prayerEnd = iqamah + s.prayer[salah] * 60_000;
    const slides = adhkar.filter((a) => a.after.includes(salah));
    return { salah, name: NAMES[salah], start, iqamah, prayerEnd, end: prayerEnd + slides.length * s.dhikrSeconds * 1000, slides };
  });
}

export type State =
  | { phase: 'main' }
  | { phase: 'countdown' | 'prayer' | 'adhkar'; event: Event };

// The state depends only on the clock, so a power cut or reload resumes at the right place.
export function stateAt(data: Data, now: number): State {
  const today = dateKey(now);
  const events = [...eventsFor(data, addDays(today, -1)), ...eventsFor(data, today)];
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i];
    if (now < e.start || now >= e.end) continue;
    return { phase: now < e.iqamah ? 'countdown' : now < e.prayerEnd ? 'prayer' : 'adhkar', event: e };
  }
  return { phase: 'main' };
}

export function nextEvent(data: Data, now: number): Event | undefined {
  const today = dateKey(now);
  return [...eventsFor(data, today), ...eventsFor(data, addDays(today, 1))].find((e) => e.start > now);
}
