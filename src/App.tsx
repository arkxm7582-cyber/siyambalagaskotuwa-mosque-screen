import { useEffect, useRef, useState } from 'react';
import { load, save, type Data } from './lib/store';
import { stateAt } from './lib/schedule';
import { Adhkar, Countdown, Main, Silent } from './components/Screens';
import Settings from './components/Settings';

// ?at=2026-12-11T12:02:50 starts the screen at a chosen Sri Lanka time, for testing.
const fromUrl = (() => {
  const v = new URLSearchParams(window.location.search).get('at');
  const t = v ? Date.parse(v + '+05:30') : NaN;
  return isNaN(t) ? 0 : t - Date.now();
})();

export default function App() {
  const [data, setData] = useState<Data>(load);
  const [offset, setOffset] = useState(fromUrl);
  const [tick, setTick] = useState(Date.now());
  const [settings, setSettings] = useState(window.location.hash === '#settings');
  const [scale, setScale] = useState(1);
  const [saveFailed, setSaveFailed] = useState(false);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => { const i = setInterval(() => setTick(Date.now()), 250); return () => clearInterval(i); }, []);

  // The screen is designed at 1920x1080 and scaled to fit whatever the TV box reports.
  useEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / 1920, window.innerHeight / 1080));
    fit(); window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit);
  }, []);

  // Keep the TV awake where the browser allows it.
  useEffect(() => {
    const lock = () => (navigator as any).wakeLock?.request('screen').catch(() => {});
    lock(); document.addEventListener('visibilitychange', lock);
    return () => document.removeEventListener('visibilitychange', lock);
  }, []);

  // S or the TV remote Menu key opens settings.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!settings && (e.key === 's' || e.key === 'S' || e.key === 'ContextMenu')) { e.preventDefault(); setSettings(true); }
    };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [settings]);

  const update = (d: Data) => { setData(d); setSaveFailed(!save(d)); };
  const now = tick + offset;
  const state = stateAt(data, now);
  const fullscreen = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.()?.catch(() => {}); };

  if (settings)
    return (
      <div className="h-full overflow-auto bg-slate-100 text-slate-900">
        {saveFailed && <p className="bg-red-700 p-2 text-center text-white">This browser could not save your changes.</p>}
        <Settings data={data} update={update} close={() => setSettings(false)} testing={offset !== 0} now={now}
          preview={(ms) => { setOffset(ms === null ? 0 : ms - Date.now()); setTick(Date.now()); }} />
      </div>
    );

  return (
    <div className="fixed inset-0 overflow-hidden bg-black" onDoubleClick={fullscreen}>
      <div ref={stage} className="pattern absolute left-1/2 top-1/2 h-[1080px] w-[1920px] text-cream" style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
        {state.phase === 'main' && <Main data={data} now={now} />}
        {state.phase === 'countdown' && <Countdown data={data} now={now} event={state.event} />}
        {state.phase === 'prayer' && <Silent now={now} event={state.event} />}
        {state.phase === 'adhkar' && <Adhkar data={data} now={now} event={state.event} />}
        {offset !== 0 && <p className="absolute left-1/2 top-0 -translate-x-1/2 rounded-b-xl bg-red-700 px-6 text-2xl">TEST TIME</p>}
        {state.phase !== 'prayer' && (
          <button aria-label="Settings" onClick={() => setSettings(true)} className="absolute bottom-1 right-2 text-3xl text-cream/30 focus:text-gold">⚙</button>
        )}
      </div>
    </div>
  );
}
