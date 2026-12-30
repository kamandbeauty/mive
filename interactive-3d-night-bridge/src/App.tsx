import { useEffect, useRef, useState } from 'react';
import { createScene, type SceneAPI } from './three/scene';
import { Sun, Moon, Volume2, VolumeX, ZoomIn, ZoomOut } from 'lucide-react';

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<SceneAPI | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [showHint, setShowHint] = useState(true);
  const [day, setDay] = useState(false);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    if (!mountRef.current) return;
    let revealTimer: ReturnType<typeof setTimeout> | undefined;
    const api = createScene(mountRef.current, {
      onLightsChange: (on) => { if (on) setShowHint(false); },
      onFirstFrame: () => { revealTimer = setTimeout(() => setRevealed(true), 120); },
      onDayChange: (d) => setDay(d),
    });
    apiRef.current = api;
    const hintTimer = setTimeout(() => setShowHint(false), 11000);
    return () => {
      clearTimeout(hintTimer);
      clearTimeout(revealTimer);
      api.dispose();
      apiRef.current = null;
    };
  }, []);

  const pill = `flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-bold shadow-lg backdrop-blur-md transition-all duration-500 hover:scale-105 active:scale-95 ${
    day ? 'bg-white/70 text-slate-800 ring-1 ring-white/80' : 'bg-slate-900/50 text-sky-100 ring-1 ring-white/20'
  }`;

  return (
    <div className="fixed inset-0 h-full w-full overflow-hidden bg-[#040812] select-none" dir="rtl">
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />
      <div className={`pointer-events-none absolute inset-0 bg-[#040812] transition-opacity duration-[1800ms] ease-out ${revealed ? 'opacity-0' : 'opacity-100'}`} />

      <div className={`absolute right-4 top-4 z-10 flex items-center gap-2 sm:right-6 sm:top-6 ${revealed ? 'opacity-100' : 'opacity-0'}`} style={{ fontFamily: 'var(--font-fa), system-ui, sans-serif' }}>
        <button onClick={() => setMuted(apiRef.current?.toggleMute() ?? false)} aria-label={muted ? 'پخش صدای آب' : 'قطع صدای آب'} aria-pressed={!muted} className={pill}>
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
        <button onClick={() => apiRef.current?.toggleDay()} aria-label={day ? 'تغییر به شب' : 'تغییر به روز'} className={pill}>
          {day ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4 text-amber-300" />}
          {day ? 'حالت شب' : 'حالت روز'}
        </button>
      </div>

      <div
        className={`absolute bottom-4 right-4 z-10 flex flex-col items-center gap-2 sm:bottom-6 sm:right-6 ${revealed ? 'opacity-100' : 'opacity-0'}`}
        style={{ fontFamily: 'var(--font-fa), system-ui, sans-serif' }}
      >
        <button
          onClick={() => apiRef.current?.zoomIn()}
          aria-label="بزرگ‌نمایی"
          title="بزرگ‌نمایی"
          className={`${pill} !h-11 !w-11 !justify-center !p-0`}
        >
          <ZoomIn className="h-5 w-5" />
        </button>
        <button
          onClick={() => apiRef.current?.zoomOut()}
          aria-label="کوچک‌نمایی"
          title="کوچک‌نمایی"
          className={`${pill} !h-11 !w-11 !justify-center !p-0`}
        >
          <ZoomOut className="h-5 w-5" />
        </button>
      </div>

      <div className={`pointer-events-none absolute inset-x-0 bottom-8 flex justify-center px-16 transition-all duration-[2000ms] ${showHint && revealed ? 'opacity-100' : 'opacity-0'}`}>
        <p className={`font-fa text-center text-[14px] font-medium ${day ? 'text-slate-800/80' : 'text-sky-100/75'}`} style={{ textShadow: day ? '0 1px 10px rgba(255,255,255,0.7)' : '0 2px 18px rgba(0,0,0,0.95)' }}>
          کلیک روی پل برای روشن شدن چراغ‌ها · کشیدن برای چرخش · اسکرول یا دکمه‌ها برای زوم
        </p>
      </div>
    </div>
  );
}
