import React, { useState } from 'react';
import { ArrowLeft, Calendar, ImagePlus, Loader2, MessageCircle, X } from 'lucide-react';
import type { AppConfig, BannerRequestPayload } from '../types';
import { compressImageToWebP } from '../utils/imageCompress';

interface BannerPackageModalProps {
  open: boolean;
  config: AppConfig;
  onClose: () => void;
  onSubmit: (payload: BannerRequestPayload) => Promise<void>;
}

function formatRupiah(num: number): string {
  return new Intl.NumberFormat('id-ID').format(num);
}

function parseRupiahDigits(val: string): number {
  const digits = val.replace(/[^0-9]/g, '');
  return digits ? Number(digits) : 0;
}

function toLocalIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDaysToIso(iso: string, days: number): string {
  if (!iso) return '';
  const [y, m, day] = iso.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1, day || 1);
  d.setDate(d.getDate() + days);
  return toLocalIsoDate(d);
}

function diffDaysIso(startIso: string, endIso: string): number {
  if (!startIso || !endIso) return 0;
  const [sy, sm, sd] = startIso.split('-').map(Number);
  const [ey, em, ed] = endIso.split('-').map(Number);
  const start = new Date(sy, (sm || 1) - 1, sd || 1).getTime();
  const end = new Date(ey, (em || 1) - 1, ed || 1).getTime();
  return Math.round((end - start) / (24 * 60 * 60 * 1000));
}

function formatDateId(iso: string): string {
  if (!iso) return '-';
  const [y, m, day] = iso.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1, day || 1);
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function getPlanDays(plan: '15 Hari' | '30 Hari' | '60 Hari' | 'Seikhlasnya'): number | null {
  if (plan === '15 Hari') return 15;
  if (plan === '30 Hari') return 30;
  if (plan === '60 Hari') return 60;
  return null;
}

export const BannerPackageModal: React.FC<BannerPackageModalProps> = ({
  open,
  config,
  onClose,
  onSubmit,
}) => {
  const initialStart = toLocalIsoDate(new Date());
  const [selectedPlan, setSelectedPlan] = useState<'15 Hari' | '30 Hari' | '60 Hari' | 'Seikhlasnya'>('30 Hari');
  const [tglMulai, setTglMulai] = useState<string>(initialStart);
  const [tglSelesai, setTglSelesai] = useState<string>(() => addDaysToIso(initialStart, 30));
  const [customNominal, setCustomNominal] = useState('50.000');
  const [namaPemasang, setNamaPemasang] = useState('');
  const [judul, setJudul] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [linkTujuan, setLinkTujuan] = useState('');
  const [bannerImg, setBannerImg] = useState<string>('');
  const [imgNote, setImgNote] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const customNumeric = parseRupiahDigits(customNominal);
  const durationDays = diffDaysIso(tglMulai, tglSelesai);
  const invalidDates = !tglMulai || !tglSelesai || durationDays < 1;

  const planOptions = [
    { key: '15 Hari' as const, title: '15 Hari', desc: 'Paket Hemat', nominal: config.tarif_15 },
    { key: '30 Hari' as const, title: '30 Hari', desc: 'Paket Populer', nominal: config.tarif_30 },
    { key: '60 Hari' as const, title: '60 Hari', desc: 'Paket Ekstra', nominal: config.tarif_60 },
    { key: 'Seikhlasnya' as const, title: 'Seikhlasnya', desc: 'Kas Sosial', nominal: customNumeric },
  ];

  const activeNominal =
    selectedPlan === '15 Hari'
      ? config.tarif_15
      : selectedPlan === '30 Hari'
        ? config.tarif_30
        : selectedPlan === '60 Hari'
          ? config.tarif_60
          : customNumeric;

  const effectivePaketLabel =
    selectedPlan === 'Seikhlasnya'
      ? invalidDates
        ? 'Seikhlasnya'
        : `${durationDays} Hari (Seikhlasnya)`
      : durationDays > 0 && durationDays !== getPlanDays(selectedPlan)
        ? `${durationDays} Hari`
        : selectedPlan;

  const handleSelectPlan = (plan: '15 Hari' | '30 Hari' | '60 Hari' | 'Seikhlasnya') => {
    setSelectedPlan(plan);
    const days = getPlanDays(plan);
    if (days && tglMulai) {
      setTglSelesai(addDaysToIso(tglMulai, days));
    }
  };

  const handleStartDateChange = (newStart: string) => {
    setTglMulai(newStart);
    if (!newStart) return;
    const days = getPlanDays(selectedPlan);
    if (days) {
      setTglSelesai(addDaysToIso(newStart, days));
    } else if (!tglSelesai || tglSelesai <= newStart) {
      setTglSelesai(addDaysToIso(newStart, 7));
    }
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await compressImageToWebP(file, 1200, 0.82);
      setBannerImg(res.dataUrl);
      setImgNote(`Gambar banner siap diunggah (${res.width} × ${res.height} px)`);
    } catch {
      setImgNote('Gagal memuat gambar dari galeri.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaPemasang.trim() || !judul.trim() || invalidDates) return;
    setSubmitting(true);
    try {
      await onSubmit({
        judul: judul.trim(),
        subtitle: subtitle.trim(),
        namaPemasang: namaPemasang.trim(),
        linkTujuan: linkTujuan.trim(),
        paketDurasi: effectivePaketLabel,
        nominalKas: activeNominal,
        tglMulai,
        tglSelesai,
        gambarBase64: bannerImg || undefined,
      });
      const freshStart = toLocalIsoDate(new Date());
      setTglMulai(freshStart);
      setTglSelesai(addDaysToIso(freshStart, getPlanDays(selectedPlan) || 30));
      setNamaPemasang('');
      setJudul('');
      setSubtitle('');
      setLinkTujuan('');
      setBannerImg('');
      setImgNote('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const waClean = config.wa_pengurus.replace(/[^0-9]/g, '');

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-zinc-950/75 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Pasang Banner Slider"
    >
      <div
        className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto no-scrollbar rounded-t-3xl sm:rounded-3xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
              Promosi Usaha &amp; Kas Alumni
            </p>
            <h3 className="text-lg font-extrabold text-stone-900 dark:text-white mt-0.5">
              Pasang Banner Slider Atas
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal banner"
            className="cursor-pointer min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-stone-500 hover:bg-stone-100 dark:hover:bg-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-stone-600 dark:text-zinc-300 leading-relaxed">
          Promosikan usaha produk/jasa alumni atau ucapan kegiatan di halaman utama. 100% kontribusi masuk ke Kas Alumni setelah diverifikasi Pengurus.
        </p>

        <div className="grid grid-cols-2 gap-2.5">
          {planOptions.map((opt) => {
            const selected = selectedPlan === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => handleSelectPlan(opt.key)}
                className={`cursor-pointer text-left p-3.5 rounded-2xl border transition-colors ${
                  selected
                    ? 'border-teal-700 bg-teal-50/70 dark:bg-teal-950/40 dark:border-teal-500'
                    : 'border-stone-200 dark:border-zinc-800 bg-stone-50/60 dark:bg-zinc-800/50 hover:border-stone-300 dark:hover:border-zinc-700'
                }`}
              >
                <p className="text-xs text-stone-500 dark:text-zinc-400">{opt.desc}</p>
                <p className="text-sm font-bold text-stone-900 dark:text-white mt-0.5">{opt.title}</p>
                <p className="text-xs font-bold text-teal-800 dark:text-teal-300 mt-1 tabular-nums">
                  {opt.key === 'Seikhlasnya' ? 'Donasi Kas' : `Rp. ${formatRupiah(opt.nominal)}`}
                </p>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 pt-2 border-t border-stone-100 dark:border-zinc-800">
          {selectedPlan === 'Seikhlasnya' && (
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
                Nominal Donasi Kas (Rp)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={customNominal}
                onChange={(e) => {
                  const num = parseRupiahDigits(e.target.value);
                  setCustomNominal(num > 0 ? formatRupiah(num) : '');
                }}
                placeholder="50.000"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
            </div>
          )}

          {/* Jadwal Tayang Banner — diinput langsung oleh pemasang */}
          <div className="rounded-2xl border border-stone-200/80 dark:border-zinc-800 bg-stone-50/60 dark:bg-zinc-800/40 p-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-700 dark:text-zinc-200">
              <Calendar className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              <span>Jadwal Tayang Banner *</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-stone-500 dark:text-zinc-400 mb-1">
                  Mulai Tayang
                </label>
                <input
                  type="date"
                  required
                  value={tglMulai}
                  onChange={(e) => handleStartDateChange(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-stone-500 dark:text-zinc-400 mb-1">
                  Selesai Tayang
                </label>
                <input
                  type="date"
                  required
                  min={tglMulai || undefined}
                  value={tglSelesai}
                  onChange={(e) => setTglSelesai(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>
            </div>
            {invalidDates ? (
              <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                Tanggal selesai harus lebih besar dari tanggal mulai tayang.
              </p>
            ) : (
              <p className="text-[11px] text-teal-800 dark:text-teal-300 font-medium tabular-nums">
                Durasi tayang: {durationDays} hari ({formatDateId(tglMulai)} – {formatDateId(tglSelesai)})
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
              Nama Pemasang / Usaha *
            </label>
            <input
              type="text"
              required
              value={namaPemasang}
              onChange={(e) => setNamaPemasang(e.target.value)}
              placeholder="Contoh: Kopi Nusantara — Budi (3-A2-2)"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
              Judul Banner *
            </label>
            <input
              type="text"
              required
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="Contoh: Diskon 20% Khusus Alumni!"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
              Keterangan Singkat
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Ringkasan promo atau info kontak singkat"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
              Link Tujuan (Opsional)
            </label>
            <input
              type="url"
              value={linkTujuan}
              onChange={(e) => setLinkTujuan(e.target.value)}
              placeholder="https://wa.me/628... atau https://websiteanda.com"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1">
              Gambar Banner Slider
            </label>
            <p className="text-[11px] text-stone-500 dark:text-zinc-400 mb-2">
              Rekomendasi ukuran: <strong className="text-stone-700 dark:text-zinc-200">Lebar 1200 × Tinggi 600 px</strong> (mendatar / lanskap 2:1) agar teks &amp; foto banner tampil utuh tanpa terpotong.
            </p>
            <label className="cursor-pointer flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl border border-dashed border-stone-300 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-800/60 hover:bg-stone-100 dark:hover:bg-zinc-800 text-xs font-semibold text-stone-700 dark:text-zinc-200 transition-colors">
              <ImagePlus className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              <span>{bannerImg ? 'Ganti Gambar dari Galeri' : 'Ambil Gambar Banner dari Galeri'}</span>
              <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
            </label>
            {imgNote && <p className="text-xs text-teal-700 dark:text-teal-400 mt-1.5">{imgNote}</p>}
            {bannerImg && (
              <img
                src={bannerImg}
                alt="Preview Banner"
                className="mt-2 w-full aspect-[2/1] object-contain bg-stone-100 dark:bg-zinc-800 rounded-xl border border-stone-200 dark:border-zinc-700"
              />
            )}
          </div>

          <div className="space-y-2.5 pt-2">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="submit"
                disabled={submitting || invalidDates}
                className="cursor-pointer flex-1 min-h-[46px] px-4 rounded-xl bg-teal-800 hover:bg-teal-900 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Ajukan Banner ({effectivePaketLabel})</span>
              </button>

              {waClean && (
                <a
                  href={`https://wa.me/${waClean}?text=${encodeURIComponent(
                    `Assalamualaikum Pengurus, saya ingin konfirmasi pemasangan banner "${judul || 'Usaha Alumni'}" jadwal ${formatDateId(tglMulai)} s/d ${formatDateId(tglSelesai)} (${effectivePaketLabel}).`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cursor-pointer min-h-[46px] px-4 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-800 hover:bg-stone-100 dark:hover:bg-zinc-700 text-stone-800 dark:text-zinc-100 text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <MessageCircle className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                  <span>Chat Bendahara</span>
                </a>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer w-full min-h-[44px] rounded-xl border border-stone-200 dark:border-zinc-700 text-stone-700 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
