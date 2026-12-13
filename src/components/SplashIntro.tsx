import React, { useEffect, useRef, useState } from 'react';
import { FastForward } from 'lucide-react';
import type { AppConfig } from '../types';

interface SplashIntroProps {
  visible: boolean;
  config: AppConfig;
  onFinish: () => void;
}

export const SplashIntro: React.FC<SplashIntroProps> = ({ visible, config, onFinish }) => {
  const [elapsedMs, setElapsedMs] = useState(0);
  const onFinishRef = useRef(onFinish);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    if (!visible) return;
    let elapsed = 0;
    setElapsedMs(0);
    const interval = window.setInterval(() => {
      elapsed += 100;
      if (elapsed >= 5000) {
        window.clearInterval(interval);
        setElapsedMs(5000);
        onFinishRef.current();
      } else {
        setElapsedMs(elapsed);
      }
    }, 100);

    return () => window.clearInterval(interval);
  }, [visible]);

  if (!visible) return null;

  const pct = Math.min(100, (elapsedMs / 5000) * 100);
  const remainingSec = Math.max(0, Math.ceil((5000 - elapsedMs) / 1000));
  const isCircle = config.intro_logo_shape !== 'square';

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-gradient-to-br from-teal-950 via-slate-950 to-slate-900 p-6 sm:p-10 text-white"
      role="dialog"
      aria-label="Layar pembuka aplikasi"
    >
      <div className="w-full max-w-md flex items-center justify-between text-xs text-teal-200/90">
        <span className="font-medium tracking-wide">Portal Resmi Ikatan Alumni</span>
        <button
          type="button"
          onClick={onFinish}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <span>Lewati</span>
          <FastForward className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex flex-col items-center text-center max-w-md my-auto px-2">
        <div
          className={`w-28 h-28 sm:w-32 sm:h-32 mb-6 bg-white p-2 shadow-2xl shadow-teal-950/60 flex items-center justify-center overflow-hidden border-2 border-teal-400/40 ${
            isCircle ? 'rounded-full' : 'rounded-3xl'
          }`}
        >
          {config.intro_logo ? (
            <img
              src={config.intro_logo}
              alt="Logo Ikatan Alumni"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
              <defs>
                <linearGradient id="alumniCrest" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#0f766e" />
                  <stop offset="100%" stopColor="#115e59" />
                </linearGradient>
              </defs>
              <rect width="120" height="120" rx={isCircle ? '60' : '24'} fill="url(#alumniCrest)" />
              <path d="M60 24 L94 41 L60 58 L26 41 Z" fill="#ffffff" />
              <path d="M38 48 L38 71 C38 82 60 92 60 92 C60 92 82 82 82 71 L82 48 L60 60 Z" fill="#ccfbf1" />
              <circle cx="94" cy="43" r="4" fill="#fbbf24" />
              <path d="M94 47 L94 67" stroke="#fbbf24" strokeWidth="3.5" strokeLinecap="round" />
            </svg>
          )}
        </div>

        <p className="text-xs font-medium text-teal-300 mb-2">Keluarga Besar Lintas Angkatan</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight text-white mb-3">
          {config.app_title}
        </h1>
        <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
          {config.app_tagline}
        </p>
      </div>

      <div className="w-full max-w-sm">
        <div className="flex items-center justify-between text-xs text-slate-300 mb-2">
          <span>Memuat direktori alumni</span>
          <span className="font-mono tabular-nums">{remainingSec}d</span>
        </div>
        <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden">
          <div
            className="h-full bg-teal-400 rounded-full transition-all duration-100"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </div>
  );
};
