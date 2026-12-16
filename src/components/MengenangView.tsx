import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Heart,
  MapPin,
  Search,
  Share2,
  X,
} from 'lucide-react';
import type { AppConfig, MengenangRecord } from '../types';

interface MengenangViewProps {
  config: AppConfig;
  list: MengenangRecord[];
  onBack: () => void;
}

function getInitials(nama: string): string {
  const clean = nama
    .replace(/^(almh?\.?|almarhum(ah)?|h\.?|hj\.?|bpk\.?|ibu\.?)\s+/gi, '')
    .trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'M';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export const MengenangView: React.FC<MengenangViewProps> = ({
  config,
  list,
  onBack,
}) => {
  const [query, setQuery] = useState('');
  const [sharedId, setSharedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (item) =>
        item.nama.toLowerCase().includes(q) ||
        item.keterangan.toLowerCase().includes(q) ||
        item.tanggalWafat.toLowerCase().includes(q) ||
        item.tempatMakam.toLowerCase().includes(q) ||
        item.pesanDoa.toLowerCase().includes(q)
    );
  }, [list, query]);

  const handleShare = async (item: MengenangRecord) => {
    const shareText = [
      `Mengenang ${item.nama}`,
      item.keterangan ? `(${item.keterangan})` : '',
      item.tanggalWafat ? `Wafat: ${item.tanggalWafat}` : '',
      item.tempatMakam ? `Makam: ${item.tempatMakam}` : '',
      item.pesanDoa ? `\n"${item.pesanDoa}"` : '',
      `\nSemoga amal ibadah beliau diterima di sisi Tuhan Yang Maha Esa. — ${config.app_title}`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      if (navigator.share) {
        await navigator.share({
          title: `Mengenang ${item.nama}`,
          text: shareText,
        });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText);
      }
      setSharedId(item.id);
      window.setTimeout(() => setSharedId((prev) => (prev === item.id ? null : prev)), 2200);
    } catch {
      // user cancelled share
    }
  };

  if (!config.mengenang_enabled) {
    return (
      <div className="max-w-xl mx-auto py-12 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-stone-100 dark:bg-zinc-900 text-stone-500 mx-auto flex items-center justify-center">
          <Heart className="w-6 h-6" />
        </div>
        <h1 className="text-lg font-bold text-stone-900 dark:text-white">
          Halaman Mengenang Sedang Tidak Aktif
        </h1>
        <p className="text-sm text-stone-500 dark:text-zinc-400">
          Pengurus belum mengaktifkan daftar mengenang untuk komunitas ini.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali</span>
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top back link */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-stone-50 dark:hover:bg-zinc-800 text-xs font-semibold text-stone-700 dark:text-zinc-200 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali</span>
        </button>
        <span className="text-xs font-semibold text-stone-500 dark:text-zinc-400 tabular-nums">
          {list.length} tercatat dalam kenangan
        </span>
      </div>

      {/* Serene, dignified memorial header */}
      <section className="relative overflow-hidden rounded-3xl bg-stone-900 dark:bg-zinc-900 border border-stone-800 text-stone-100 p-6 sm:p-9 space-y-4">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500/40 via-amber-300 to-amber-500/40"
        />
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-semibold tracking-wider uppercase text-amber-300/90 inline-flex items-center gap-1.5">
            <Heart className="w-3.5 h-3.5" />
            <span>Inna Lillahi wa Inna Ilaihi Raji&apos;un</span>
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            {config.mengenang_title || 'Mengenang · In Memoriam'}
          </h1>
          <p className="text-sm text-stone-300 leading-relaxed">
            {config.mengenang_subtitle ||
              'Mendoakan dan mengenang kebaikan para sahabat, sesepuh, serta anggota keluarga besar yang telah mendahului kita.'}
          </p>
        </div>
        <p className="text-xs text-stone-400 pt-3 border-t border-stone-800">
          Semoga seluruh amal ibadah dan kebaikan beliau diterima di sisi Tuhan Yang Maha Esa, diampuni segala khilafnya, dan keluarga yang ditinggalkan diberikan ketabahan.
        </p>
      </section>

      {/* Search bar */}
      {list.length > 0 && (
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama, angkatan / RT-RW / majelis, tahun wafat, atau lokasi makam..."
            className="w-full min-h-[44px] pl-10 pr-10 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 text-sm focus:outline-none focus:ring-2 focus:ring-stone-600"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Hapus pencarian"
              className="cursor-pointer absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-stone-400 hover:text-stone-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Memorial List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 py-14 px-6 text-center space-y-2">
          <Heart className="w-7 h-7 mx-auto text-stone-400" />
          <h2 className="text-base font-bold text-stone-900 dark:text-white">
            {list.length === 0 ? 'Belum ada catatan mengenang' : 'Nama tidak ditemukan'}
          </h2>
          <p className="text-sm text-stone-500 dark:text-zinc-400 max-w-sm mx-auto">
            {list.length === 0
              ? 'Pengurus dapat menambahkan daftar anggota yang telah wafat melalui Panel Admin 1.'
              : 'Coba ubah kata kunci pencarian Anda.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 flex flex-col justify-between gap-4 shadow-xs"
            >
              <div className="space-y-3.5">
                <div className="flex items-start gap-3.5">
                  <div className="w-16 h-20 rounded-xl overflow-hidden bg-stone-200 dark:bg-zinc-800 border border-stone-300 dark:border-zinc-700 shrink-0 flex items-center justify-center">
                    {item.fotoUrl ? (
                      <img
                        src={item.fotoUrl}
                        alt={item.nama}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top grayscale-[35%]"
                      />
                    ) : (
                      <span className="text-base font-extrabold tracking-wide text-stone-600 dark:text-zinc-300">
                        {getInitials(item.nama)}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <h2 className="text-base font-extrabold text-stone-900 dark:text-white leading-snug">
                      {item.nama}
                    </h2>
                    {item.keterangan && (
                      <p className="text-xs font-medium text-teal-800 dark:text-teal-400">
                        {item.keterangan}
                      </p>
                    )}
                    <div className="space-y-1 pt-1 text-xs text-stone-500 dark:text-zinc-400">
                      {item.tanggalWafat && (
                        <p className="inline-flex items-center gap-1.5 mr-3">
                          <Calendar className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                          <span>Wafat: {item.tanggalWafat}</span>
                        </p>
                      )}
                      {item.tempatMakam && (
                        <p className="flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
                          <span>{item.tempatMakam}</span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {item.pesanDoa && (
                  <p className="text-sm text-stone-600 dark:text-zinc-300 leading-relaxed bg-stone-50 dark:bg-zinc-950/70 border-l-2 border-amber-400/80 pl-3.5 pr-3 py-2.5 rounded-r-xl">
                    &ldquo;{item.pesanDoa}&rdquo;
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-stone-100 dark:border-zinc-800 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-stone-400 dark:text-zinc-500">
                  Al-Fatihah &amp; Doa Terbaik
                </span>
                <button
                  type="button"
                  onClick={() => handleShare(item)}
                  className="cursor-pointer inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg text-xs font-semibold text-stone-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  {sharedId === item.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                      <span className="text-teal-700 dark:text-teal-400">Disalin</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Bagikan</span>
                    </>
                  )}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
