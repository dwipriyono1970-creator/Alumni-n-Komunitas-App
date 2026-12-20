import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  Handshake,
  MessageCircle,
  Send,
} from 'lucide-react';
import type { AppConfig, KerjasamaPayload } from '../types';
import type { KerjasamaIntent } from './LandingAndAboutView';

interface KerjasamaViewProps {
  config: AppConfig;
  initialIntent?: KerjasamaIntent;
  onSubmit: (payload: KerjasamaPayload) => Promise<string>;
  onBack: () => void;
}

const BIDANG_KOMUNITAS = [
  'Ikatan Alumni SD / SMP / SMA / Kampus',
  'Komunitas Wilayah / RT-RW / Perumahan',
  'Kewirausahaan / UMKM & Pasar',
  'Sosial & Kemanusiaan',
  'Olahraga & Hobi',
  'Pendidikan & Profesi',
  'Keagamaan & Majelis',
  'Lainnya',
];

const formatRupiah = (amount: number): string =>
  new Intl.NumberFormat('id-ID').format(Math.max(0, Math.round(amount || 0)));

export const KerjasamaView: React.FC<KerjasamaViewProps> = ({
  config,
  initialIntent = 'komunitas',
  onSubmit,
  onBack,
}) => {
  const [intent, setIntent] = useState<KerjasamaIntent>(initialIntent);
  const [namaPengusul, setNamaPengusul] = useState('');
  const [namaKomunitas, setNamaKomunitas] = useState('');
  const [bidangKomunitas, setBidangKomunitas] = useState(BIDANG_KOMUNITAS[0]);
  const [bentukKerjasama, setBentukKerjasama] = useState(
    initialIntent === 'koordinator'
      ? `Peluang Usaha Koordinator / Pengelola App (Rp. ${formatRupiah(config.partner_annual_fee)}/tahun + Domain)`
      : ''
  );
  const [noWa, setNoWa] = useState('');
  const [catatan, setCatatan] = useState('');
  const [kodeReferral, setKodeReferral] = useState<string>(() => {
    try {
      return sessionStorage.getItem('alumni_connect_ref_code') || '';
    } catch {
      return '';
    }
  });
  const [setujuKontrak, setSetujuKontrak] = useState(false);
  const [showKontrak, setShowKontrak] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    setIntent(initialIntent);
    if (initialIntent === 'koordinator') {
      setBentukKerjasama(
        `Peluang Usaha Koordinator / Pengelola App (Rp. ${formatRupiah(config.partner_annual_fee)}/tahun + Domain)`
      );
    }
  }, [initialIntent, config.partner_annual_fee]);

  const switchIntent = (next: KerjasamaIntent) => {
    setIntent(next);
    setError('');
    if (next === 'koordinator') {
      setBentukKerjasama(
        `Peluang Usaha Koordinator / Pengelola App (Rp. ${formatRupiah(config.partner_annual_fee)}/tahun + Domain)`
      );
    } else if (bentukKerjasama.startsWith('Peluang Usaha Koordinator')) {
      setBentukKerjasama('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!namaPengusul.trim() || !namaKomunitas.trim() || !bentukKerjasama.trim() || !noWa.trim()) {
      setError('Mohon lengkapi nama pengusul, nama alumni/komunitas/wilayah, bentuk kerjasama, dan nomor WA.');
      return;
    }
    if (intent === 'koordinator' && config.partner_contract_text && !setujuKontrak) {
      setError('Mohon centang persetujuan ringkasan Perjanjian / Kontrak Kerjasama terlebih dahulu.');
      return;
    }
    setSubmitting(true);
    try {
      const prefixCatatan =
        intent === 'koordinator'
          ? `[Daftar Koordinator App · Paket Rp. ${formatRupiah(config.partner_annual_fee)}/tahun + Domain · Menyetujui Kontrak]\n`
          : '';
      const cleanRef = kodeReferral.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32);
      const msg = await onSubmit({
        namaPengusul,
        namaKomunitas,
        bidangKomunitas,
        bentukKerjasama,
        noWa,
        catatan: `${prefixCatatan}${catatan}`.trim(),
        kodeReferral: cleanRef || undefined,
      });
      setSuccessMsg(msg);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim formulir kerjasama.');
    } finally {
      setSubmitting(false);
    }
  };

  const cleanTimAppWa = (config.partner_wa_tim_app || config.wa_pengurus || '').replace(/[^\d]/g, '');

  if (successMsg) {
    return (
      <div className="max-w-lg mx-auto rounded-3xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-7 sm:p-9 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-extrabold text-stone-900 dark:text-white">
            {intent === 'koordinator' ? 'Pengajuan Koordinator Diterima' : 'Usulan Kerjasama Diterima'}
          </h2>
          <p className="text-sm text-stone-600 dark:text-zinc-300 leading-relaxed">{successMsg}</p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer min-h-[46px] px-6 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali</span>
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-teal-800 dark:text-teal-400">
          Kemitraan &amp; Peluang Usaha
        </p>
        <h2 className="text-2xl font-extrabold tracking-tight text-stone-900 dark:text-white">
          Formulir Kerjasama &amp; Koordinator App
        </h2>
        <p className="text-sm text-stone-600 dark:text-zinc-300 leading-relaxed">
          Pilih jalur pengajuan di bawah ini. Seluruh usulan langsung masuk ke Dashboard Pengurus dan Tim App untuk ditindaklanjuti.
        </p>
      </div>

      {/* Mode Selector Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => switchIntent('koordinator')}
          className={`cursor-pointer p-4 rounded-2xl border text-left transition-all ${
            intent === 'koordinator'
              ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/30 ring-1 ring-amber-400/50'
              : 'border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-stone-300 dark:hover:border-zinc-700'
          }`}
        >
          <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 text-xs font-bold">
            <Briefcase className="w-4 h-4" />
            <span>Peluang Usaha Koordinator</span>
          </div>
          <p className="text-xs text-stone-600 dark:text-zinc-300 mt-1 leading-relaxed">
            Kelola App Alumni / Komunitas · <strong className="tabular-nums">Rp. {formatRupiah(config.partner_annual_fee)}/thn</strong> (termasuk domain).
          </p>
        </button>

        <button
          type="button"
          onClick={() => switchIntent('komunitas')}
          className={`cursor-pointer p-4 rounded-2xl border text-left transition-all ${
            intent === 'komunitas'
              ? 'border-teal-700 dark:border-teal-500 bg-teal-50/60 dark:bg-teal-950/30 ring-1 ring-teal-600/40'
              : 'border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-stone-300 dark:hover:border-zinc-700'
          }`}
        >
          <div className="flex items-center gap-2 text-teal-800 dark:text-teal-400 text-xs font-bold">
            <Handshake className="w-4 h-4" />
            <span>Kerjasama Komunitas Lain</span>
          </div>
          <p className="text-xs text-stone-600 dark:text-zinc-300 mt-1 leading-relaxed">
            Sinergi bazar UMKM, sosial, kegiatan bersama, atau sambungan pasar lintas komunitas.
          </p>
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 sm:p-7 space-y-4"
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-stone-100 dark:border-zinc-800 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 flex items-center justify-center shrink-0">
              {intent === 'koordinator' ? <Briefcase className="w-5 h-5" /> : <Handshake className="w-5 h-5" />}
            </div>
            <div>
              <p className="text-sm font-bold text-stone-900 dark:text-white">
                {intent === 'koordinator'
                  ? 'Pendaftaran Koordinator / Pengelola App'
                  : 'Data Pengusul & Komunitas'}
              </p>
              <p className="text-xs text-stone-500 dark:text-zinc-400">
                Terhubung langsung ke Dashboard Pengurus &amp; Tim App
              </p>
            </div>
          </div>

          {intent === 'koordinator' && (
            <span className="text-xs font-extrabold tabular-nums text-amber-800 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-950/70 px-3 py-1.5 rounded-lg">
              Rp. {formatRupiah(config.partner_annual_fee)} / tahun
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
              {intent === 'koordinator' ? 'Nama Calon Koordinator / Pengelola *' : 'Nama Anggota / Pengusul *'}
            </label>
            <input
              type="text"
              required
              value={namaPengusul}
              onChange={(e) => setNamaPengusul(e.target.value)}
              placeholder="Nama lengkap Anda"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
              Nomor WhatsApp Aktif *
            </label>
            <input
              type="tel"
              required
              value={noWa}
              onChange={(e) => setNoWa(e.target.value)}
              placeholder="Contoh: 6281234567890"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
              {intent === 'koordinator'
                ? 'Nama Alumni / Komunitas / Wilayah Target *'
                : 'Nama Komunitas / Wilayah *'}
            </label>
            <input
              type="text"
              required
              value={namaKomunitas}
              onChange={(e) => setNamaKomunitas(e.target.value)}
              placeholder="Contoh: Alumni SMAN 12 / Paguyuban UMKM Tangerang"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
              Kategori / Bidang
            </label>
            <select
              value={bidangKomunitas}
              onChange={(e) => setBidangKomunitas(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-700"
            >
              {BIDANG_KOMUNITAS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
            Bentuk Kerjasama yang Diajukan *
          </label>
          <input
            type="text"
            required
            value={bentukKerjasama}
            onChange={(e) => setBentukKerjasama(e.target.value)}
            placeholder="Contoh: Aktivasi App Alumni + Domain, Bazar UMKM bersama, kolaborasi wilayah"
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-700"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
            Catatan / Rencana Domain &amp; Perkiraan Anggota (Opsional)
          </label>
          <textarea
            rows={3}
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            placeholder={
              intent === 'koordinator'
                ? 'Tulis rencana nama domain (mis. alumni90.com), wilayah, atau perkiraan jumlah anggota...'
                : 'Ceritakan perkiraan jumlah anggota komunitas atau rencana kolaborasi...'
            }
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-700"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
            Kode Referral / Pereferensi (Opsional)
          </label>
          <input
            type="text"
            value={kodeReferral}
            onChange={(e) =>
              setKodeReferral(
                e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32)
              )
            }
            placeholder="Contoh: BUDI89 — kosongkan jika tidak ada"
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm font-mono uppercase text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-700"
          />
          <p className="text-[11px] text-stone-500 dark:text-zinc-400">
            Isi kode/nama teman yang merekomendasikan aplikasi ini kepada Anda (jika ada).
          </p>
        </div>

        {/* Perjanjian / Kontrak Kerjasama Preview & Agreement when Koordinator */}
        {intent === 'koordinator' && config.partner_contract_text && (
          <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-stone-50 dark:bg-zinc-950 p-4 space-y-3">
            <button
              type="button"
              onClick={() => setShowKontrak((v) => !v)}
              className="cursor-pointer w-full flex items-center justify-between gap-2 text-left"
            >
              <span className="inline-flex items-center gap-2 text-xs font-bold text-stone-900 dark:text-white">
                <FileText className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                <span>Perjanjian / Kontrak Kerjasama (Sudah termasuk domain &amp; langsung jalan)</span>
              </span>
              {showKontrak ? (
                <ChevronUp className="w-4 h-4 text-stone-500 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-stone-500 shrink-0" />
              )}
            </button>

            {showKontrak && (
              <div className="max-h-56 overflow-y-auto rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-3.5 text-xs text-stone-700 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
                {config.partner_contract_text}
              </div>
            )}

            <label className="flex items-start gap-2.5 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={setujuKontrak}
                onChange={(e) => setSetujuKontrak(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-teal-700 shrink-0"
              />
              <span className="text-xs text-stone-700 dark:text-zinc-300 leading-relaxed">
                Saya telah membaca dan menyetujui ringkasan Perjanjian / Kontrak Kerjasama Pengelolaan App ini untuk dilanjutkan bersama Tim App.
              </span>
            </label>
          </div>
        )}

        {error && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}

        <div className="space-y-2.5 pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="cursor-pointer w-full min-h-[48px] rounded-xl bg-teal-800 hover:bg-teal-900 disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Send className="w-4 h-4" />
            <span>
              {submitting
                ? 'Mengirim Pengajuan...'
                : intent === 'koordinator'
                ? 'Kirim Pendaftaran Koordinator App'
                : 'Kirim Usulan Kerjasama'}
            </span>
          </button>

          {cleanTimAppWa && (
            <a
              href={`https://wa.me/${cleanTimAppWa}?text=${encodeURIComponent(
                `Halo Tim App, saya ${namaPengusul || '(calon mitra)'} ingin berdiskusi mengenai ${
                  intent === 'koordinator'
                    ? `Peluang Usaha Koordinator App (Rp. ${formatRupiah(config.partner_annual_fee)}/tahun + domain)`
                    : 'Kerjasama Komunitas'
                }${kodeReferral ? ` (Kode Referral: ${kodeReferral})` : ''}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="cursor-pointer w-full min-h-[44px] rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100/70 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Tanya Langsung Tim App via WhatsApp</span>
            </a>
          )}

          <button
            type="button"
            onClick={onBack}
            className="cursor-pointer w-full min-h-[44px] rounded-xl border border-stone-200 dark:border-zinc-700 text-stone-700 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>
        </div>
      </form>
    </div>
  );
};
