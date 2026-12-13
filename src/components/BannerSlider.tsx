import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Megaphone } from 'lucide-react';
import type { BannerRecord } from '../types';

interface BannerSliderProps {
  banners: BannerRecord[];
  maxSlots: number;
  onOpenPackageModal: () => void;
}

const THEME_BG: Record<string, string> = {
  teal: 'from-teal-900 via-teal-800 to-slate-900',
  emerald: 'from-emerald-900 via-teal-900 to-slate-950',
  amber: 'from-amber-900 via-stone-900 to-slate-950',
  slate: 'from-slate-800 via-slate-900 to-slate-950',
  rose: 'from-rose-900 via-slate-900 to-slate-950',
};

export const BannerSlider: React.FC<BannerSliderProps> = ({
  banners,
  maxSlots,
  onOpenPackageModal,
}) => {
  const activeSlides = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return banners
      .filter((b) => b.status === 'AKTIF' && (!b.tglSelesai || b.tglSelesai >= today))
      .sort((a, b) => a.urutan - b.urutan)
      .slice(0, Math.min(5, Math.max(3, maxSlots)));
  }, [banners, maxSlots]);

  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (index >= activeSlides.length) {
      setIndex(0);
    }
  }, [activeSlides.length, index]);

  useEffect(() => {
    if (activeSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % activeSlides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [activeSlides.length]);

  if (activeSlides.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Ruang Promosi & Kas Alumni</p>
          <h2 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
            Belum ada banner aktif saat ini
          </h2>
        </div>
        <button
          type="button"
          onClick={onOpenPackageModal}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <Megaphone className="w-4 h-4" />
          <span>Pasang Banner</span>
        </button>
      </div>
    );
  }

  const goPrev = () => setIndex((prev) => (prev - 1 + activeSlides.length) % activeSlides.length);
  const goNext = () => setIndex((prev) => (prev + 1) % activeSlides.length);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 shadow-sm">
      <div
        className="flex transition-transform duration-500 ease-out"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {activeSlides.map((slide, idx) => {
          const gradient = THEME_BG[slide.accentTheme || 'teal'] || THEME_BG.teal;
          return (
            <div
              key={slide.id}
              className={`relative w-full shrink-0 aspect-[2/1] min-h-[185px] sm:aspect-auto sm:h-[300px] lg:h-[340px] bg-gradient-to-br ${gradient} flex flex-col justify-between p-4 sm:p-7 text-white overflow-hidden`}
            >
              {slide.gambarUrl && (
                <>
                  <img
                    src={slide.gambarUrl}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="hidden sm:block pointer-events-none absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-45"
                  />
                  <img
                    src={slide.gambarUrl}
                    alt={slide.judul}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover sm:object-contain opacity-65 sm:opacity-80"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/55 to-slate-950/25" />
                </>
              )}

              <div className="relative z-10 flex items-center justify-between gap-3 text-xs text-slate-200/90">
                <div className="flex items-center gap-2 truncate">
                  <span className="font-semibold text-teal-200">{slide.paketDurasi}</span>
                  {slide.namaPemasang && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{slide.namaPemasang}</span>
                    </>
                  )}
                </div>
                <span className="font-mono tabular-nums text-[11px] text-slate-300 shrink-0">
                  {idx + 1} / {activeSlides.length}
                </span>
              </div>

              <div className="relative z-10 max-w-2xl my-auto py-3">
                <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-white leading-snug line-clamp-2">
                  {slide.judul}
                </h2>
                {slide.subtitle && (
                  <p className="text-xs sm:text-sm text-slate-200/90 mt-1.5 line-clamp-2 max-w-xl">
                    {slide.subtitle}
                  </p>
                )}
              </div>

              <div className="relative z-10 flex items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-1.5">
                  {activeSlides.map((dot, dotIdx) => (
                    <button
                      key={dot.id}
                      type="button"
                      onClick={() => setIndex(dotIdx)}
                      aria-label={`Lihat slide ${dotIdx + 1}`}
                      className={`h-1.5 rounded-full transition-all ${
                        dotIdx === index ? 'w-6 bg-white' : 'w-1.5 bg-white/40 hover:bg-white/70'
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  {slide.linkTujuan && (
                    <a
                      href={slide.linkTujuan}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold backdrop-blur-xs transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Buka Tautan</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={onOpenPackageModal}
                    className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                  >
                    <Megaphone className="w-3.5 h-3.5" />
                    <span>Pasang Banner</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {activeSlides.length > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Banner sebelumnya"
            className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-slate-950/45 hover:bg-slate-950/70 text-white items-center justify-center backdrop-blur-xs transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Banner berikutnya"
            className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-slate-950/45 hover:bg-slate-950/70 text-white items-center justify-center backdrop-blur-xs transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}
    </div>
  );
};
