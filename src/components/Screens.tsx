import type { ReactNode } from 'react';
import type { Data } from '../lib/store';
import { eventsFor, nextEvent, type Event } from '../lib/schedule';
import { hijriText } from '../lib/timetable';
import { addDays, at, clock12, dateKey, longDate, mmss, short12 } from '../lib/time';

export const MOSQUE = 'Siyambalagaskotuwa Grand Mosque';

const Divider = () => (
  <div className="flex items-center justify-center text-gold/70" aria-hidden>
    <span className="h-px w-40 bg-gradient-to-r from-transparent to-gold/60" />
    <span className="mx-4 text-2xl">۞</span>
    <span className="h-px w-40 bg-gradient-to-l from-transparent to-gold/60" />
  </div>
);

function Shell({ data, now, children }: { data: Data; now: number; children: ReactNode }) {
  const c = clock12(now);
  return (
    <div className="flex h-full flex-col px-16 py-10">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-[54px] leading-tight text-gold">{MOSQUE}</h1>
          <p className="text-3xl text-cream/70">Kurunegala, Sri Lanka</p>
        </div>
        <div className="text-right">
          <p className="text-4xl">{longDate(now)}</p>
          <p className="mt-1 text-4xl text-gold">{hijriText(data.table, dateKey(now), data.settings.hijriAdjust)}</p>
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      <span className="sr-only">{c.hm}</span>
    </div>
  );
}

export function Main({ data, now }: { data: Data; now: number }) {
  const key = dateKey(now), day = data.table[key];
  const next = nextEvent(data, now);
  const today = eventsFor(data, key);
  const c = clock12(now);
  const card = data.cards.length ? data.cards[Math.floor(now / (data.settings.cardSeconds * 1000)) % data.cards.length] : null;
  const lastDay = Object.keys(data.table).sort().pop() ?? '';
  const warning = !day
    ? 'No timetable for today. Please upload it in Settings.'
    : lastDay < addDays(key, 14) ? `Timetable ends on ${lastDay}. Please upload the next month.` : '';

  return (
    <Shell data={data} now={now}>
      <div className="flex min-h-0 flex-1 items-stretch py-6">
        <section className="flex w-[760px] shrink-0 flex-col items-center justify-center">
          <div className="nums flex items-baseline text-cream">
            <span className="text-[230px] font-semibold leading-none">{c.hm}</span>
            <span className="ml-4 flex w-24 flex-col text-5xl text-gold"><span>{c.s}</span><span>{c.ap}</span></span>
          </div>
          {next && (
            <div className="mt-6 rounded-full border border-gold/40 bg-black/25 px-12 py-4 text-4xl">
              <span className="text-gold">{next.name}</span> in <span className="nums font-semibold">{mmss(next.start - now)}</span>
            </div>
          )}
        </section>
        <section className="ml-10 flex min-w-0 flex-1 flex-col items-center justify-center rounded-[40px] border border-gold/25 bg-black/20 px-14 text-center">
          {card && (
            <div key={card.id} className="fade">
              <p className="mb-5 text-3xl uppercase tracking-[0.3em] text-gold">{card.kind}</p>
              {card.arabic && <p dir="rtl" lang="ar" className={`font-arabic leading-[1.9] ${card.arabic.length > 140 ? 'text-4xl' : 'text-6xl'}`}>{card.arabic}</p>}
              <p className={`mt-6 font-display leading-snug ${card.text.length > 160 ? 'text-3xl' : 'text-5xl'}`}>{card.text}</p>
              {card.source && <p className="mt-6 text-3xl text-cream/60">{card.source}</p>}
            </div>
          )}
        </section>
      </div>
      {warning && <p className="mb-3 rounded-xl bg-amber-300 py-2 text-center text-3xl font-semibold text-black">{warning}</p>}
      <section className="flex">
        {today.map((e, i) => (
          <div key={e.salah} className="contents">
            {i === 1 && day && <Tile name="Sunrise" time={short12(at(key, day.sunrise))} />}
            <Tile name={e.name} time={short12(e.start)} iqamah={short12(e.iqamah)} label={e.salah === 'jumuah' ? 'Khutbah' : 'Iqamah'} active={next?.start === e.start} />
          </div>
        ))}
      </section>
    </Shell>
  );
}

function Tile({ name, time, iqamah, label, active }: { name: string; time: string; iqamah?: string; label?: string; active?: boolean }) {
  return (
    <div className={`mx-2 flex-1 rounded-3xl border py-5 text-center first:ml-0 ${active ? 'border-gold bg-gold text-ink' : 'border-gold/25 bg-black/25'}`}>
      <p className={`font-display text-4xl ${active ? '' : 'text-gold'}`}>{name}</p>
      <p className="nums mt-2 whitespace-nowrap text-[46px] font-semibold">{time}</p>
      <p className={`nums mt-1 text-[26px] ${active ? 'text-ink/80' : 'text-cream/70'}`}>{iqamah ? `${label} ${iqamah}` : 'No salah'}</p>
    </div>
  );
}

export function Countdown({ data, now, event }: { data: Data; now: number; event: Event }) {
  const left = event.iqamah - now;
  const done = Math.min(1, (now - event.start) / (event.iqamah - event.start));
  const friday = event.salah === 'jumuah';
  return (
    <Shell data={data} now={now}>
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <p className="font-display text-6xl text-gold">It is time for {event.name}</p>
        <p className="mt-6 text-4xl text-cream/70">{friday ? 'Khutbah begins in' : 'Iqamah in'}</p>
        <p className={`nums text-[330px] font-semibold leading-none ${left <= 30_000 ? 'pulse text-gold' : ''}`}>{mmss(left)}</p>
        <div className="mt-6 h-3 w-[1100px] overflow-hidden rounded-full bg-black/40">
          <div className="h-full bg-gold" style={{ width: `${done * 100}%` }} />
        </div>
        <p className="mt-10 text-4xl">{friday ? 'Please come forward and sit quietly' : 'Please make wudu and straighten the rows'}</p>
      </div>
    </Shell>
  );
}

export function Silent({ now, event }: { now: number; event: Event }) {
  const c = clock12(now);
  // Move the text a little every minute to protect the TV from burn-in.
  const shift = ((Math.floor(now / 60_000) % 5) - 2) * 18;
  return (
    <div className="flex h-full flex-col items-center justify-center bg-black text-center text-cream/55">
      <div style={{ transform: `translate(${shift}px, ${shift / 2}px)` }}>
        <p className="font-display text-7xl text-gold/70">{event.salah === 'jumuah' ? "Jumu'ah in progress" : `${event.name} salah in progress`}</p>
        <p className="mt-10 text-5xl">Please keep your phone silent</p>
        <p className="nums mt-16 text-6xl">{c.hm} {c.ap}</p>
      </div>
    </div>
  );
}

export function Adhkar({ data, now, event }: { data: Data; now: number; event: Event }) {
  const per = data.settings.dhikrSeconds * 1000;
  const i = Math.min(event.slides.length - 1, Math.floor((now - event.prayerEnd) / per));
  const d = event.slides[i];
  const n = d.arabic.length;
  const size = n > 330 ? 'text-[50px]' : n > 200 ? 'text-[62px]' : n > 100 ? 'text-[76px]' : 'text-[96px]';
  return (
    <div className="flex h-full flex-col items-center px-24 py-10 text-center">
      <p className="text-3xl uppercase tracking-[0.3em] text-gold">Remembrance after {event.name}</p>
      <div key={d.id} className="fade flex min-h-0 w-full flex-1 flex-col items-center justify-center">
        <h2 className="mb-4 font-display text-5xl text-gold">{d.title}</h2>
        <Divider />
        <p dir="rtl" lang="ar" className={`my-5 font-arabic leading-[1.85] ${size}`}>{d.arabic}</p>
        <p className="max-w-[1500px] font-display text-4xl leading-snug">{d.meaning}</p>
        <p className="mt-6 text-3xl text-cream/60"><span className="mr-6 rounded-full bg-gold px-6 py-1 font-semibold text-ink">{d.count}</span>{d.source}</p>
      </div>
      <div className="flex">
        {event.slides.map((s, k) => <span key={s.id} className={`mx-1.5 h-3 rounded-full ${k === i ? 'w-12 bg-gold' : 'w-3 bg-cream/25'}`} />)}
      </div>
    </div>
  );
}
