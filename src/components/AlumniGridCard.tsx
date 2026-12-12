import React, { useState } from 'react';
import { ChevronRight, MapPin, Pointer, Store } from 'lucide-react';
import type { AlumniRecord, AppMode, DirectoryLayout } from '../types';
import { getInitials } from './AlumniProfileModal';

interface AlumniGridCardProps {
  alumni: AlumniRecord;
  layout: DirectoryLayout;
  appMode?: AppMode;
  onSelect: (alumni: AlumniRecord) => void;
}

const AVATAR_SURFACES = [
  'from-teal-800 to-zinc-900',
  'from-stone-700 to-zinc-900',
  'from-emerald-900 to-teal-950',
  'from-slate-700 to-zinc-900',
  'from-cyan-900 to-zinc-950',
];

function surfaceForId(id: string): string {
  let sum = 0;
  for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i);
  return AVATAR_SURFACES[sum % AVATAR_SURFACES.length];
}

export const AlumniGridCard: React.FC<AlumniGridCardProps> = ({
  alumni,
  layout,
  appMode = 'alumni',
  onSelect,
}) => {
  const isKomunitas = appMode === 'komunitas';
  const [imgError, setImgError] = useState(false);
  const [tapped, setTapped] = useState(false);
  const showPhoto = Boolean(alumni.fotoUrl) && !imgError;

  const etalaseCount =
    alumni.etalaseItems && alumni.etalaseItems.length > 0
      ? alumni.etalaseItems.length
      : alumni.namaUsaha
        ? 1
        : 0;
  const primaryUsaha = alumni.namaUsaha || alumni.etalaseItems?.[0]?.judul || '';

  const handleTap = () => {
    setTapped(true);
    window.setTimeout(() => {
      setTapped(false);
      onSelect(alumni);
    }, 180);
  };

  if (layout === 'list') {
    return (
      <button
        type="button"
        onClick={handleTap}
        className={`group cursor-pointer w-full rounded-2xl bg-white dark:bg-zinc-900 border p-3 sm:p-4 flex items-center gap-3.5 sm:gap-4 text-left transition-all duration-200 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
          tapped
            ? 'border-amber-400 ring-2 ring-amber-400 shadow-[0_0_24px_rgba(245,158,11,0.32)]'
            : 'border-stone-200/90 dark:border-zinc-800 hover:border-amber-400 dark:hover:border-amber-400 hover:ring-2 hover:ring-amber-400/75 hover:shadow-[0_0_20px_rgba(245,158,11,0.22)]'
        }`}
      >
        <div
          className={`relative w-16 h-20 sm:w-20 sm:h-24 rounded-xl overflow-hidden bg-stone-200 dark:bg-zinc-800 shrink-0 border-2 transition-colors ${
            tapped
              ? 'border-amber-400'
              : 'border-transparent group-hover:border-amber-400'
          }`}
        >
          {showPhoto ? (
            <img
              src={alumni.fotoUrl}
              alt={alumni.nama}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div
              className={`w-full h-full bg-gradient-to-br ${surfaceForId(
                alumni.id
              )} flex items-center justify-center`}
            >
              <span className="text-lg font-extrabold tracking-tight text-white/90">
                {getInitials(alumni.nama)}
              </span>
            </div>
          )}

          {/* Tanda jari + sorot emas saat hover/klik */}
          <span
            aria-hidden="true"
            className={`absolute inset-0 bg-zinc-950/30 flex items-center justify-center transition-opacity duration-150 ${
              tapped ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            }`}
          >
            <span
              className={`w-8 h-8 rounded-full bg-amber-400 text-stone-950 flex items-center justify-center shadow-md transition-transform duration-150 ${
                tapped ? 'scale-110 ring-4 ring-amber-300/60' : 'scale-100'
              }`}
            >
              <Pointer className="w-4 h-4" />
            </span>
          </span>
        </div>

        <div className="flex-1 min-w-0 space-y-1">
          {isKomunitas ? (
            <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-zinc-400">
              <span className="font-semibold text-teal-800 dark:text-teal-400 truncate">
                {alumni.kategoriProfesi}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-zinc-400 tabular-nums">
              <span className="font-semibold text-teal-800 dark:text-teal-400">{alumni.kelas3}</span>
              <span aria-hidden="true">·</span>
              <span>{alumni.kelas1} / {alumni.kelas2}</span>
            </div>
          )}
          <h3 className="text-sm sm:text-base font-bold text-stone-900 dark:text-white truncate">
            {alumni.nama}
          </h3>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-zinc-300 truncate">
            {alumni.profesi}
          </p>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-stone-500 dark:text-zinc-400 pt-0.5">
            <span className="inline-flex items-center gap-1 truncate">
              <MapPin className="w-3 h-3 shrink-0" />
              <span>{alumni.kotaKab}</span>
            </span>
            {primaryUsaha && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400 truncate">
                  <Store className="w-3 h-3 shrink-0" />
                  <span>
                    {primaryUsaha}
                    {etalaseCount > 1 ? ` (+${etalaseCount - 1})` : ''}
                  </span>
                </span>
              </>
            )}
          </div>
        </div>

        <ChevronRight className="w-4 h-4 text-stone-400 group-hover:text-amber-500 group-hover:translate-x-0.5 transition-all shrink-0" />
      </button>
    );
  }

  const isGrid2 = layout === 'grid2';

  return (
    <button
      type="button"
      onClick={handleTap}
      className={`group cursor-pointer relative aspect-[9/16] w-full rounded-2xl overflow-hidden bg-stone-200 dark:bg-zinc-900 border-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 transition-all duration-200 active:scale-[0.98] ${
        tapped
          ? 'border-amber-400 ring-2 ring-amber-400 shadow-[0_0_28px_rgba(245,158,11,0.45)]'
          : 'border-stone-200/80 dark:border-zinc-800 hover:border-amber-400 dark:hover:border-amber-400 hover:ring-2 hover:ring-amber-400/80 hover:shadow-[0_0_24px_rgba(245,158,11,0.32)]'
      }`}
    >
      {showPhoto ? (
        <img
          src={alumni.fotoUrl}
          alt={alumni.nama}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
        />
      ) : (
        <div
          className={`w-full h-full bg-gradient-to-br ${surfaceForId(
            alumni.id
          )} flex flex-col items-center justify-center p-3`}
        >
          <span
            className={`${
              isGrid2 ? 'text-4xl' : 'text-2xl sm:text-3xl'
            } font-extrabold tracking-tight text-white/85`}
          >
            {getInitials(alumni.nama)}
          </span>
        </div>
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/90 via-zinc-950/20 to-transparent" />

      {/* Frame Emas Dalam + Indikator Tanda Jari saat Hover / Diklik */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 rounded-2xl border-2 border-amber-300/80 transition-opacity duration-200 ${
          tapped ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
        }`}
      />
      <span
        aria-hidden="true"
        className={`absolute inset-0 flex items-center justify-center transition-opacity duration-150 pointer-events-none ${
          tapped ? 'opacity-100 bg-zinc-950/25' : 'opacity-0 group-hover:opacity-100'
        }`}
      >
        <span
          className={`w-10 h-10 rounded-full bg-amber-400 text-stone-950 flex items-center justify-center shadow-lg transition-transform duration-150 ${
            tapped ? 'scale-115 ring-4 ring-amber-300/60' : 'scale-100'
          }`}
        >
          <Pointer className="w-5 h-5" />
        </span>
      </span>

      {etalaseCount > 0 && (
        <span
          title={`Etalase Usaha: ${primaryUsaha}`}
          className="absolute top-2.5 right-2.5 h-6 px-1.5 min-w-6 rounded-lg bg-amber-400 text-stone-950 flex items-center justify-center gap-0.5 text-[10px] font-bold shadow-xs"
        >
          <Store className="w-3.5 h-3.5" />
          {etalaseCount > 1 && <span className="tabular-nums">{etalaseCount}</span>}
        </span>
      )}

      <div className={`absolute bottom-0 left-0 right-0 text-white ${isGrid2 ? 'p-3.5' : 'p-2.5'}`}>
        <p className="text-[10px] font-medium text-amber-200/95 tabular-nums leading-none mb-1 line-clamp-1">
          {isKomunitas ? alumni.kotaKab || alumni.kategoriProfesi : alumni.kelas3}
          {!isKomunitas && isGrid2 && alumni.kotaKab ? ` · ${alumni.kotaKab}` : ''}
        </p>
        <p className={`${isGrid2 ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'} font-bold leading-tight line-clamp-1`}>
          {alumni.nama}
        </p>
        <p className={`${isGrid2 ? 'text-xs' : 'text-[10px] sm:text-xs'} text-zinc-200/85 line-clamp-1 mt-0.5`}>
          {alumni.profesi}
        </p>
      </div>
    </button>
  );
};
