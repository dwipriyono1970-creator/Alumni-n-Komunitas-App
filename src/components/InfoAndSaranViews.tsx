import React, { useState } from 'react';
import { ArrowLeft, Loader2, Megaphone, Send } from 'lucide-react';
import type { PengumumanRecord, SaranRecord } from '../types';

interface InfoViewProps {
  pengumuman: PengumumanRecord[];
}

export const InfoView: React.FC<InfoViewProps> = ({ pengumuman }) => {
  const active = pengumuman.filter((p) => p.status === 'AKTIF');

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-teal-800 dark:text-teal-400">
          Warta Pengurus · Transparansi Kas
        </p>
        <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 dark:text-white">
          Info &amp; Pengumuman
        </h1>
        <p className="text-sm text-stone-600 dark:text-zinc-300">
          Agenda reuni, kegiatan sosial, serta laporan berkala kas ikatan alumni.
        </p>
      </div>

      {active.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 text-center space-y-2">
          <Megaphone className="w-7 h-7 mx-auto text-stone-400" />
          <p className="text-sm font-semibold text-stone-800 dark:text-zinc-200">
            Belum ada pengumuman aktif
          </p>
          <p className="text-xs text-stone-500 dark:text-zinc-400">
            Pengurus dapat menerbitkan pengumuman baru melalui dashboard Pengurus.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-stone-200 dark:divide-zinc-800 rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
          {active.map((item) => (
            <article key={item.id} className="p-5 sm:p-6 space-y-2">
              <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-zinc-400">
                <span className="font-semibold text-teal-800 dark:text-teal-400">{item.kategori}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{item.tanggal}</span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-white leading-snug">
                {item.judul}
              </h2>
              <p className="text-sm text-stone-600 dark:text-zinc-300 leading-relaxed">
                {item.isi}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

interface SaranViewProps {
  saranList: SaranRecord[];
  onSubmit: (nama: string, kategori: string, isi: string) => Promise<void>;
  onBack?: () => void;
}

export const SaranView: React.FC<SaranViewProps> = ({ saranList, onSubmit, onBack }) => {
  const [nama, setNama] = useState('');
  const [kategori, setKategori] = useState('Kegiatan & Reuni');
  const [isi, setIsi] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isi.trim()) return;
    setSubmitting(true);
    try {
      await onSubmit(nama, kategori, isi);
      setNama('');
      setIsi('');
    } finally {
      setSubmitting(false);
    }
  };

  const publicSaran = saranList.filter((s) => s.statusTampil === 'TAMPIL');

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-teal-800 dark:text-teal-400">
          Aspirasi Lintas Angkatan
        </p>
        <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 dark:text-white">
          Kotak Saran Pengurus
        </h1>
        <p className="text-sm text-stone-600 dark:text-zinc-300">
          Sampaikan usulan kegiatan reuni, program sosial, maupun pengembangan fitur aplikasi.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 sm:p-6 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
              Nama Pengirim (Opsional / Anonim)
            </label>
            <input
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Kosongkan jika anonim"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
              Kategori Masukan
            </label>
            <select
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
            >
              <option value="Kegiatan & Reuni">Kegiatan &amp; Reuni</option>
              <option value="Sosial & Kas Alumni">Sosial &amp; Kas Alumni</option>
              <option value="Fitur Aplikasi">Pengembangan Fitur Aplikasi</option>
              <option value="Lainnya">Lainnya</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
            Isi Saran / Masukan *
          </label>
          <textarea
            rows={4}
            required
            value={isi}
            onChange={(e) => setIsi(e.target.value)}
            placeholder="Tuliskan gagasan atau masukan untuk pengurus ikatan alumni..."
            className="w-full p-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="submit"
            disabled={submitting}
            className="cursor-pointer w-full sm:w-auto min-h-[46px] px-6 rounded-xl bg-teal-800 hover:bg-teal-900 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>Kirim Saran</span>
          </button>

          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="cursor-pointer w-full sm:w-auto min-h-[46px] px-5 rounded-xl border border-stone-200 dark:border-zinc-700 text-stone-700 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali</span>
            </button>
          )}
        </div>
      </form>

      {publicSaran.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Aspirasi Terbaru ({publicSaran.length})
          </h2>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            {publicSaran.map((s) => (
              <div key={s.id} className="p-4 sm:p-5 space-y-1.5">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{s.nama}</span>
                  <span aria-hidden="true">·</span>
                  <span>{s.kategori}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{s.tanggal}</span>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{s.isi}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
