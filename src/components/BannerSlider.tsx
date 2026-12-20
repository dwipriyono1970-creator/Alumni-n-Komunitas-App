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

function getLocalTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

function getRemainingDays(tglSelesai?: string): number | null {
  if (!tglSelesai || !/^\d{4}-\d{2}-\d{2}$/.test(tglSelesai)) return null;
  const now = new Date();
  const todayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const [ey, em, ed] = tglSelesai.split('-').map(Number);
  const endMs = new Date(ey, (em || 1) - 1, ed || 1).getTime();
  return Math.round((endMs - todayMs) / (24 * 60 * 60 * 1000));
}

export const BannerSlider: React.FC<BannerSliderProps> = ({
  banners,
  maxSlots,
  onOpenPackageModal,
}) => {
  const activeSlides = useMemo(() => {
    const today = getLocalTodayIso();
    return banners
      .filter(
        (b) =>
          b.status === 'AKTIF' &&
          (!b.tglMulai || b.tglMulai <= today) &&
          (!b.tglSelesai || b.tglSelesai >= today)
      )
      .sort((a, b) => {
        const aDate = a.tglMulai || '9999-12-31';
        const bDate = b.tglMulai || '9999-12-31';
        if (aDate !== bDate) return aDate.localeCompare(bDate);
        if (a.urutan !== b.urutan) return a.urutan - b.urutan;
        return a.id.localeCompare(b.id);
      })
      .slice(0, Math.min(10, Math.max(1, maxSlots)));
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

  const currentSlide = activeSlides[index] || activeSlides[0];

  return (
    <div className="space-y-3">
      {/* Banner Image Frame — clean, original brightness, soft edge border */}
      <div className="relative rounded-2xl overflow-hidden border border-stone-200/90 dark:border-zinc-700/70 ring-1 ring-stone-900/5 dark:ring-white/10 bg-stone-100 dark:bg-zinc-900 shadow-sm">
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {activeSlides.map((slide) => {
            const gradient = THEME_BG[slide.accentTheme || 'teal'] || THEME_BG.teal;
            const mediaContent = slide.gambarUrl ? (
              <div className="relative w-full aspect-[16/9] sm:aspect-auto sm:h-[300px] lg:h-[340px] overflow-hidden bg-stone-100 dark:bg-zinc-900">
                {/* Soft ambient edge fill when image aspect differs from frame */}
                <img
                  src={slide.gambarUrl}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-35"
                />
                {/* Main banner image at 100% original brightness & color */}
                <img
                  src={slide.gambarUrl}
                  alt={slide.judul}
                  referrerPolicy="no-referrer"
                  className="relative z-10 w-full h-full object-contain"
                />
              </div>
            ) : (
              <div
                className={`relative w-full aspect-[16/9] sm:aspect-auto sm:h-[260px] lg:h-[300px] bg-gradient-to-br ${gradient} flex flex-col items-center justify-center text-center px-6 text-white`}
              >
                <p className="text-xs font-semibold tracking-wide text-teal-200 uppercase">
                  {slide.paketDurasi}
                </p>
                <h2 className="text-xl sm:text-3xl font-extrabold tracking-tight mt-2 max-w-2xl">
                  {slide.judul}
                </h2>
                {slide.subtitle && (
                  <p className="text-xs sm:text-sm text-white/85 mt-2 max-w-xl">{slide.subtitle}</p>
                )}
              </div>
            );

            return (
              <div key={slide.id} className="w-full shrink-0">
                {slide.linkTujuan ? (
                  <a
                    href={slide.linkTujuan}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Buka tautan banner: ${slide.judul}`}
                    className="block w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  >
                    {mediaContent}
                  </a>
                ) : (
                  mediaContent
                )}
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
              className="cursor-pointer hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/85 dark:bg-zinc-900/80 hover:bg-white dark:hover:bg-zinc-900 text-stone-800 dark:text-zinc-100 border border-stone-200/80 dark:border-zinc-700/80 shadow-sm items-center justify-center backdrop-blur-xs transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Banner berikutnya"
              className="cursor-pointer hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/85 dark:bg-zinc-900/80 hover:bg-white dark:hover:bg-zinc-900 text-stone-800 dark:text-zinc-100 border border-stone-200/80 dark:border-zinc-700/80 shadow-sm items-center justify-center backdrop-blur-xs transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Caption, meta & action bar BELOW the banner (above search box) */}
      <div className="rounded-2xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-xs">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-stone-500 dark:text-zinc-400">
            <span className="font-semibold text-teal-700 dark:text-teal-400 shrink-0">
              {currentSlide.paketDurasi}
            </span>
            {(() => {
              const sisa = getRemainingDays(currentSlide.tglSelesai);
              if (sisa === null || sisa < 0) return null;
              return (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums shrink-0">
                    {sisa === 0 ? 'Hari terakhir' : `Sisa ${sisa} hari`}
                  </span>
                </>
              );
            })()}
            {currentSlide.namaPemasang && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">{currentSlide.namaPemasang}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-[11px] shrink-0">
              {index + 1} / {activeSlides.length}
            </span>
          </div>

          <h2 className="text-sm sm:text-base font-bold tracking-tight text-stone-900 dark:text-zinc-100 leading-snug line-clamp-2">
            {currentSlide.judul}
          </h2>
          {currentSlide.subtitle && (
            <p className="text-xs sm:text-sm text-stone-600 dark:text-zinc-400 line-clamp-2">
              {currentSlide.subtitle}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 shrink-0">
          {activeSlides.length > 1 && (
            <div className="flex items-center gap-1.5 mr-1">
              {activeSlides.map((dot, dotIdx) => (
                <button
                  key={dot.id}
                  type="button"
                  onClick={() => setIndex(dotIdx)}
                  aria-label={`Lihat slide ${dotIdx + 1}`}
                  className={`cursor-pointer h-1.5 rounded-full transition-all ${
                    dotIdx === index
                      ? 'w-5 bg-teal-700 dark:bg-teal-400'
                      : 'w-1.5 bg-stone-300 dark:bg-zinc-600 hover:bg-stone-400 dark:hover:bg-zinc-500'
                  }`}
                />
              ))}
            </div>
          )}

          <div className="flex items-center gap-2">
            {currentSlide.linkTujuan && (
              <a
                href={currentSlide.linkTujuan}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-800 hover:bg-stone-100 dark:hover:bg-zinc-700 text-stone-800 dark:text-zinc-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <span>Buka Tautan</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={onOpenPackageModal}
              className="cursor-pointer inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <Megaphone className="w-3.5 h-3.5" />
              <span>Pasang Banner</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
