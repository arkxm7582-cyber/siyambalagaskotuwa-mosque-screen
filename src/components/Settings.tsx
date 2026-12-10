import { useState, type ReactNode } from 'react';
import { SALAH, NAMES, defaults, type Card, type Data, type Dhikr, type Salah } from '../lib/store';
import { eventsFor } from '../lib/schedule';
import { parseCsv } from '../lib/timetable';
import { addDays, dateKey, weekday } from '../lib/time';

type Props = { data: Data; update: (d: Data) => void; close: () => void; preview: (ms: number | null) => void; testing: boolean; now: number };

const Box = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mb-6 rounded-2xl bg-white p-5 shadow">
    <h2 className="mb-3 font-display text-2xl text-emerald-900">{title}</h2>
    {children}
  </section>
);
const input = 'w-full rounded-lg border border-slate-300 px-3 py-2';
const btn = 'mr-2 mb-2 rounded-lg bg-emerald-800 px-4 py-2 font-semibold text-white';

function Num({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <label className="text-sm">{label}
      <input type="number" className={input} min={min} max={max} value={value}
        onChange={(e) => onChange(Math.min(max, Math.max(min, Math.round(+e.target.value || 0))))} />
    </label>
  );
}

export default function Settings({ data, update, close, preview, testing, now }: Props) {
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState('');
  const [msg, setMsg] = useState('');
  const s = data.settings;
  const set = (patch: Partial<Data['settings']>) => update({ ...data, settings: { ...s, ...patch } });

  if (!open)
    return (
      <form className="mx-auto mt-24 max-w-xs rounded-2xl bg-white p-6 text-center shadow"
        onSubmit={(e) => { e.preventDefault(); pin === s.pin ? setOpen(true) : setMsg('Wrong PIN'); }}>
        <h1 className="mb-4 font-display text-2xl">Enter PIN</h1>
        <input autoFocus type="password" inputMode="numeric" className={input + ' mb-3 text-center text-2xl'} value={pin} onChange={(e) => setPin(e.target.value)} />
        <p className="mb-3 text-red-700">{msg}</p>
        <button className={btn}>Open</button>
        <button type="button" className={btn} onClick={close}>Back</button>
      </form>
    );

  const upload = async (file: File) => {
    const text = await new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsText(file); });
    const { table, errors, count } = parseCsv(text);
    if (errors.length) return setMsg(`Nothing was changed. ${errors.slice(0, 5).join(' | ')}`);
    update({ ...data, table: { ...data.table, ...table } });
    setMsg(`Added ${count} days.`);
  };

  const download = (name: string, text: string) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    a.download = name; a.click();
  };
  const csvOut = () => ['date,hijri,fajr,sunrise,dhuhr,asr,maghrib,isha',
    ...Object.keys(data.table).sort().map((k) => { const d = data.table[k]; return [k, d.hijri ?? '', d.fajr, d.sunrise, d.dhuhr, d.asr, d.maghrib, d.isha].join(','); })].join('\n');

  const restore = async (file: File) => {
    try {
      const j = JSON.parse(await file.text());
      if (!j.settings || !j.table || !Array.isArray(j.adhkar) || !Array.isArray(j.cards)) throw 0;
      update({ ...j, settings: { ...defaults().settings, ...j.settings } }); setMsg('Backup restored.');
    } catch { setMsg('That is not a backup file from this screen.'); }
  };

  // Jump the clock to just before a stage, using the next day that has this salah.
  const test = (salah: Salah, stage: 'countdown' | 'prayer' | 'adhkar') => {
    let key = dateKey(now);
    const keys = Object.keys(data.table).sort();
    if (!data.table[key]) key = keys[keys.length - 1];
    if (salah === 'jumuah' || (salah === 'dhuhr' && weekday(key) === 5)) {
      const found = keys.find((k) => k >= key && (weekday(k) === 5) === (salah === 'jumuah')) ?? keys.find((k) => (weekday(k) === 5) === (salah === 'jumuah'));
      if (found) key = found; else key = addDays(key, 1);
    }
    const e = eventsFor(data, key).find((x) => x.salah === salah);
    if (!e) return setMsg('No timetable for that day.');
    preview((stage === 'countdown' ? e.start : stage === 'prayer' ? e.iqamah : e.prayerEnd) - 5000);
    close();
  };

  const editCard = (id: string, p: Partial<Card>) => update({ ...data, cards: data.cards.map((c) => (c.id === id ? { ...c, ...p } : c)) });
  const editDhikr = (id: string, p: Partial<Dhikr>) => update({ ...data, adhkar: data.adhkar.map((c) => (c.id === id ? { ...c, ...p } : c)) });

  return (
    <div className="mx-auto max-w-4xl p-4">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="font-display text-3xl">Settings</h1>
        <button className={btn} onClick={close}>Back to screen</button>
      </div>
      <p className="mb-4 text-sm text-slate-600">Changes are saved at once, on this device only.</p>
      {msg && <p className="mb-4 rounded-lg bg-amber-100 p-3">{msg}</p>}

      <Box title="Test the stages">
        {testing && <button className={btn} onClick={() => { preview(null); close(); }}>Stop test, show real time</button>}
        {SALAH.map((p) => (
          <div key={p} className="flex flex-wrap items-center">
            <b className="w-24">{NAMES[p]}</b>
            <button className={btn} onClick={() => test(p, 'countdown')}>Countdown</button>
            <button className={btn} onClick={() => test(p, 'prayer')}>Salah</button>
            <button className={btn} onClick={() => test(p, 'adhkar')}>Duas</button>
          </div>
        ))}
      </Box>

      <Box title="Minutes for each salah">
        <div className="grid grid-cols-3 gap-3">
          {SALAH.map((p) => (
            <div key={p} className="rounded-lg border p-2">
              <b className="block">{NAMES[p]}</b>
              {p === 'jumuah'
                ? <label className="block text-sm">Khutbah time<input type="time" className={input} value={s.jumuahTime} onChange={(e) => e.target.value && set({ jumuahTime: e.target.value })} /></label>
                : <Num label="Iqamah after" value={s.iqamah[p]} min={1} max={60} onChange={(n) => set({ iqamah: { ...s.iqamah, [p]: n } })} />}
              <Num label="Salah lasts" value={s.prayer[p]} min={1} max={90} onChange={(n) => set({ prayer: { ...s.prayer, [p]: n } })} />
            </div>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-3">
          <Num label="Seconds per dua" value={s.dhikrSeconds} min={5} max={120} onChange={(n) => set({ dhikrSeconds: n })} />
          <Num label="Seconds per message" value={s.cardSeconds} min={5} max={120} onChange={(n) => set({ cardSeconds: n })} />
          <label className="text-sm">Hijri date adjust
            <select className={input} value={s.hijriAdjust} onChange={(e) => set({ hijriAdjust: +e.target.value })}>
              {[-2, -1, 0, 1, 2].map((n) => <option key={n} value={n}>{n > 0 ? `+${n}` : n} days</option>)}
            </select>
          </label>
        </div>
      </Box>

      <Box title="Timetable">
        <p className="mb-2 text-sm">{Object.keys(data.table).length} days loaded, up to {Object.keys(data.table).sort().pop()}. CSV columns: date, hijri (optional), fajr, sunrise, dhuhr, asr, maghrib, isha.</p>
        <input type="file" accept=".csv,text/csv" className="mb-3 block" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
        <button className={btn} onClick={() => download('timetable.csv', csvOut())}>Download current timetable</button>
      </Box>

      <Box title="Messages on the main screen">
        {data.cards.map((c) => (
          <div key={c.id} className="mb-3 rounded-lg border p-3">
            <input className={input + ' mb-2'} placeholder="Heading, for example Announcement" value={c.kind} onChange={(e) => editCard(c.id, { kind: e.target.value })} />
            <textarea className={input + ' mb-2'} placeholder="English text" maxLength={260} value={c.text} onChange={(e) => editCard(c.id, { text: e.target.value })} />
            <textarea dir="rtl" className={input + ' mb-2 font-arabic text-xl'} placeholder="Arabic (optional)" maxLength={260} value={c.arabic} onChange={(e) => editCard(c.id, { arabic: e.target.value })} />
            <input className={input + ' mb-2'} placeholder="Source (optional)" value={c.source} onChange={(e) => editCard(c.id, { source: e.target.value })} />
            <button className="text-red-700 underline" onClick={() => update({ ...data, cards: data.cards.filter((x) => x.id !== c.id) })}>Delete</button>
          </div>
        ))}
        <button className={btn} onClick={() => update({ ...data, cards: [...data.cards, { id: 'c' + Date.now(), kind: 'Announcement', text: '', arabic: '', source: '' }] })}>Add message</button>
      </Box>

      <Box title="Duas after salah">
        {data.adhkar.map((d) => (
          <details key={d.id} className="mb-2 rounded-lg border p-3">
            <summary>{d.title || 'New dua'}</summary>
            {(['title', 'arabic', 'meaning', 'count', 'source'] as const).map((f) => (
              <label key={f} className="mt-2 block text-sm capitalize">{f}
                <textarea dir={f === 'arabic' ? 'rtl' : 'ltr'} className={input + (f === 'arabic' ? ' font-arabic text-xl' : '')} rows={f === 'arabic' ? 3 : 1} value={d[f]} onChange={(e) => editDhikr(d.id, { [f]: e.target.value })} />
              </label>
            ))}
            <div className="my-2">{SALAH.map((p) => (
              <label key={p} className="mr-4"><input type="checkbox" checked={d.after.includes(p)} onChange={(e) => editDhikr(d.id, { after: e.target.checked ? [...d.after, p] : d.after.filter((x) => x !== p) })} /> {NAMES[p]}</label>
            ))}</div>
            <button className="text-red-700 underline" onClick={() => update({ ...data, adhkar: data.adhkar.filter((x) => x.id !== d.id) })}>Delete</button>
          </details>
        ))}
        <button className={btn} onClick={() => update({ ...data, adhkar: [...data.adhkar, { id: 'a' + Date.now(), title: '', arabic: '', meaning: '', count: 'Once', source: '', after: [...SALAH] }] })}>Add dua</button>
      </Box>

      <Box title="PIN and backup">
        <label className="mb-3 block text-sm">Change PIN<input className={input} value={s.pin} onChange={(e) => set({ pin: e.target.value })} /></label>
        <button className={btn} onClick={() => download('mosque-screen-backup.json', JSON.stringify(data))}>Download backup</button>
        <label className="mb-2 block text-sm">Restore backup<input type="file" accept=".json" className="block" onChange={(e) => { const f = e.target.files?.[0]; if (f) restore(f); e.target.value = ''; }} /></label>
        <button className="text-red-700 underline" onClick={() => { if (window.confirm('Remove all your changes?')) { update(defaults()); setMsg('Reset done.'); } }}>Reset everything</button>
      </Box>
    </div>
  );
}
