import React, { useMemo, useState } from 'react';
import {
  Check,
  ExternalLink,
  ImagePlus,
  Loader2,
  PencilLine,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { BannerAdminPayload, BannerRecord, BannerStatus } from '../types';
import { compressImageToWebP } from '../utils/imageCompress';

interface BannerAdminManagerProps {
  banners: BannerRecord[];
  onAddBanner: (payload: BannerAdminPayload) => Promise<void>;
  onEditBanner: (id: string, payload: BannerAdminPayload) => Promise<void>;
  onActivateBanner: (id: string, urutan: number) => Promise<void>;
  onDeleteBanner: (id: string) => Promise<void>;
}

function formatRupiah(n: number): string {
  return new Intl.NumberFormat('id-ID').format(Math.max(0, Math.round(n || 0)));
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

function getRemainingDays(tglSelesai?: string): number | null {
  if (!tglSelesai || !/^\d{4}-\d{2}-\d{2}$/.test(tglSelesai)) return null;
  const now = new Date();
  const todayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const [ey, em, ed] = tglSelesai.split('-').map(Number);
  const endMs = new Date(ey, (em || 1) - 1, ed || 1).getTime();
  return Math.round((endMs - todayMs) / (24 * 60 * 60 * 1000));
}

interface FormState {
  judul: string;
  subtitle: string;
  namaPemasang: string;
  linkTujuan: string;
  paketDurasi: string;
  nominalKasStr: string;
  urutan: number;
  tglMulai: string;
  tglSelesai: string;
  status: BannerStatus;
  existingGambarUrl: string;
  gambarBase64: string;
  removeGambar: boolean;
}

function makeEmptyForm(): FormState {
  const today = toLocalIsoDate(new Date());
  return {
    judul: '',
    subtitle: '',
    namaPemasang: '',
    linkTujuan: '',
    paketDurasi: '30 Hari',
    nominalKasStr: '0',
    urutan: 1,
    tglMulai: today,
    tglSelesai: addDaysToIso(today, 30),
    status: 'AKTIF',
    existingGambarUrl: '',
    gambarBase64: '',
    removeGambar: false,
  };
}

function makeFormFromBanner(b: BannerRecord): FormState {
  return {
    judul: b.judul || '',
    subtitle: b.subtitle || '',
    namaPemasang: b.namaPemasang || '',
    linkTujuan: b.linkTujuan || '',
    paketDurasi: b.paketDurasi || '30 Hari',
    nominalKasStr: b.nominalKas ? formatRupiah(b.nominalKas) : '0',
    urutan: b.urutan || 1,
    tglMulai: b.tglMulai || '',
    tglSelesai: b.tglSelesai || '',
    status: b.status || 'AKTIF',
    existingGambarUrl: b.gambarUrl || '',
    gambarBase64: '',
    removeGambar: false,
  };
}

export const BannerAdminManager: React.FC<BannerAdminManagerProps> = ({
  banners,
  onAddBanner,
  onEditBanner,
  onActivateBanner,
  onDeleteBanner,
}) => {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(() => makeEmptyForm());
  const [imgNote, setImgNote] = useState('');
  const [saving, setSaving] = useState(false);

  const pendingBanners = useMemo(
    () => banners.filter((b) => b.status === 'PENDING'),
    [banners]
  );
  const activeBanners = useMemo(
    () =>
      banners
        .filter((b) => b.status === 'AKTIF')
        .sort((a, b) => {
          const aDate = a.tglMulai || '9999-12-31';
          const bDate = b.tglMulai || '9999-12-31';
          if (aDate !== bDate) return aDate.localeCompare(bDate);
          if (a.urutan !== b.urutan) return a.urutan - b.urutan;
          return a.id.localeCompare(b.id);
        }),
    [banners]
  );
  const expiredBanners = useMemo(
    () => banners.filter((b) => b.status === 'EXPIRED'),
    [banners]
  );

  const openAddModal = () => {
    setEditingId(null);
    setForm(makeEmptyForm());
    setImgNote('');
    setModalOpen(true);
  };

  const openEditModal = (b: BannerRecord) => {
    setEditingId(b.id);
    setForm(makeFormFromBanner(b));
    setImgNote('');
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingId(null);
    setImgNote('');
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await compressImageToWebP(file, 1200, 0.82);
      setForm((prev) => ({
        ...prev,
        gambarBase64: res.dataUrl,
        removeGambar: false,
      }));
      setImgNote(`Gambar siap diunggah (${res.width} × ${res.height} px)`);
    } catch {
      setImgNote('Gagal membaca gambar dari perangkat.');
    }
  };

  const durationDays = diffDaysIso(form.tglMulai, form.tglSelesai);
  const invalidDates = Boolean(
    form.tglMulai && form.tglSelesai && durationDays < 1
  );

  const handleSubmitModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.judul.trim() || invalidDates) return;
    setSaving(true);
    try {
      const payload: BannerAdminPayload = {
        judul: form.judul.trim(),
        subtitle: form.subtitle.trim(),
        namaPemasang: form.namaPemasang.trim(),
        linkTujuan: form.linkTujuan.trim(),
        paketDurasi:
          form.paketDurasi.trim() ||
          (durationDays > 0 ? `${durationDays} Hari` : '30 Hari'),
        nominalKas: parseRupiahDigits(form.nominalKasStr),
        urutan: Math.max(1, Number(form.urutan || 1)),
        tglMulai: form.tglMulai,
        tglSelesai: form.tglSelesai,
        status: form.status,
        gambarUrl: form.existingGambarUrl || undefined,
        gambarBase64: form.gambarBase64 || undefined,
        removeGambar: form.removeGambar,
      };
      if (editingId) {
        await onEditBanner(editingId, payload);
      } else {
        await onAddBanner(payload);
      }
      setModalOpen(false);
      setEditingId(null);
      setImgNote('');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (b: BannerRecord, nextStatus: BannerStatus) => {
    setBusyId(b.id);
    try {
      await onEditBanner(b.id, {
        judul: b.judul,
        subtitle: b.subtitle,
        namaPemasang: b.namaPemasang || '',
        linkTujuan: b.linkTujuan || '',
        paketDurasi: b.paketDurasi || '30 Hari',
        nominalKas: Number(b.nominalKas || 0),
        urutan: b.urutan || 1,
        tglMulai: b.tglMulai || '',
        tglSelesai: b.tglSelesai || '',
        status: nextStatus,
        gambarUrl: b.gambarUrl,
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async (id: string) => {
    setBusyId(id);
    try {
      await onDeleteBanner(id);
      setConfirmDeleteId(null);
    } finally {
      setBusyId(null);
    }
  };

  const previewImg = form.removeGambar
    ? ''
    : form.gambarBase64 || form.existingGambarUrl;

  const renderBannerRow = (b: BannerRecord, variant: BannerStatus) => {
    const isBusy = busyId === b.id;
    const isConfirming = confirmDeleteId === b.id;
    return (
      <div
        key={b.id}
        className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-start gap-3 min-w-0">
          {b.gambarUrl ? (
            <img
              src={b.gambarUrl}
              alt={b.judul}
              referrerPolicy="no-referrer"
              className="w-20 h-11 rounded-lg object-cover border border-stone-200 dark:border-zinc-700 bg-stone-100 dark:bg-zinc-800 shrink-0"
            />
          ) : (
            <div className="w-20 h-11 rounded-lg border border-dashed border-stone-300 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-800/60 flex items-center justify-center text-[10px] text-stone-400 shrink-0">
              No img
            </div>
          )}

          <div className="min-w-0 space-y-0.5">
            <p className="text-sm font-bold text-stone-900 dark:text-white truncate">
              {variant === 'AKTIF' ? `#${b.urutan} · ` : ''}
              {b.judul}
            </p>
            <p className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums">
              {b.namaPemasang || 'Pemasang'} · {b.paketDurasi} · Kas Rp{' '}
              {formatRupiah(b.nominalKas)}
            </p>
            <p className="text-[11px] font-medium text-teal-700 dark:text-teal-400 tabular-nums flex flex-wrap items-center gap-x-1.5">
              <span>
                Jadwal: {b.tglMulai || '-'} s/d {b.tglSelesai || 'Tanpa batas'}
              </span>
              {variant === 'AKTIF' &&
                (() => {
                  const sisa = getRemainingDays(b.tglSelesai);
                  if (sisa === null) return null;
                  return (
                    <span className="font-semibold text-rose-600 dark:text-rose-400">
                      ·{' '}
                      {sisa < 0
                        ? 'Masa tayang berakhir'
                        : sisa === 0
                          ? 'Hari terakhir'
                          : `Sisa ${sisa} hari`}
                    </span>
                  );
                })()}
            </p>
            {b.linkTujuan && (
              <a
                href={b.linkTujuan}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] text-stone-500 dark:text-zinc-400 hover:text-teal-700 dark:hover:text-teal-400 max-w-full truncate"
              >
                <span className="truncate">{b.linkTujuan}</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {variant === 'PENDING' && (
            <button
              type="button"
              disabled={isBusy}
              onClick={async () => {
                setBusyId(b.id);
                try {
                  await onActivateBanner(b.id, b.urutan && b.urutan < 99 ? b.urutan : 1);
                } finally {
                  setBusyId(null);
                }
              }}
              className="cursor-pointer inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold disabled:opacity-60"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Aktifkan</span>
            </button>
          )}

          {variant === 'EXPIRED' && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleToggleStatus(b, 'AKTIF')}
              className="cursor-pointer inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold disabled:opacity-60"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Aktifkan Lagi</span>
            </button>
          )}

          <button
            type="button"
            disabled={isBusy}
            onClick={() => openEditModal(b)}
            className="cursor-pointer inline-flex items-center gap-1 min-h-[38px] px-3 rounded-xl border border-stone-200 dark:border-zinc-700 text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 text-xs font-semibold disabled:opacity-60"
          >
            <PencilLine className="w-3.5 h-3.5" />
            <span>Edit</span>
          </button>

          {variant === 'AKTIF' && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleToggleStatus(b, 'EXPIRED')}
              className="cursor-pointer inline-flex items-center gap-1 min-h-[38px] px-3 rounded-xl border border-amber-200 dark:border-amber-900/70 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 text-xs font-semibold disabled:opacity-60"
            >
              <span>Nonaktifkan</span>
            </button>
          )}

          {isConfirming ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleConfirmDelete(b.id)}
                className="cursor-pointer inline-flex items-center gap-1 min-h-[38px] px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold disabled:opacity-60"
              >
                {isBusy && <Loader2 className="w-3 h-3 animate-spin" />}
                <span>Ya, Hapus</span>
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setConfirmDeleteId(null)}
                className="cursor-pointer min-h-[38px] px-2.5 rounded-xl border border-stone-200 dark:border-zinc-700 text-stone-600 dark:text-zinc-300 text-xs font-semibold"
              >
                Batal
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setConfirmDeleteId(b.id)}
              className="cursor-pointer inline-flex items-center gap-1 min-h-[38px] px-3 rounded-xl border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold disabled:opacity-60"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header action to add banner directly */}
      <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-stone-900 dark:text-white">
            Kelola Banner Slider Langsung
          </h2>
          <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
            Tambah, ubah judul/link/jadwal/gambar, atur urutan, aktifkan, atau hapus banner tanpa membuka spreadsheet.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="cursor-pointer inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Banner Baru</span>
        </button>
      </div>

      {/* Pending list */}
      <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 space-y-2">
        <h3 className="text-sm font-bold text-stone-900 dark:text-white">
          Pengajuan Menunggu Aktivasi ({pendingBanners.length})
        </h3>
        {pendingBanners.length === 0 ? (
          <p className="text-xs text-stone-500 dark:text-zinc-400 py-2">
            Belum ada pengajuan banner baru.
          </p>
        ) : (
          <div className="divide-y divide-stone-100 dark:divide-zinc-800">
            {pendingBanners.map((b) => renderBannerRow(b, 'PENDING'))}
          </div>
        )}
      </div>

      {/* Active list */}
      <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 space-y-2">
        <h3 className="text-sm font-bold text-stone-900 dark:text-white">
          Banner Aktif ({activeBanners.length})
        </h3>
        {activeBanners.length === 0 ? (
          <p className="text-xs text-stone-500 dark:text-zinc-400 py-2">
            Belum ada banner yang aktif tayang.
          </p>
        ) : (
          <div className="divide-y divide-stone-100 dark:divide-zinc-800">
            {activeBanners.map((b) => renderBannerRow(b, 'AKTIF'))}
          </div>
        )}
      </div>

      {/* Expired / Inactive list */}
      {expiredBanners.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 space-y-2">
          <h3 className="text-sm font-bold text-stone-900 dark:text-white">
            Banner Nonaktif / Berakhir ({expiredBanners.length})
          </h3>
          <div className="divide-y divide-stone-100 dark:divide-zinc-800">
            {expiredBanners.map((b) => renderBannerRow(b, 'EXPIRED'))}
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-zinc-950/75 backdrop-blur-xs p-0 sm:p-4"
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? 'Edit Banner Slider' : 'Tambah Banner Slider'}
        >
          <form
            onSubmit={handleSubmitModal}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto no-scrollbar rounded-t-3xl sm:rounded-3xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                  Kelola Banner Slider
                </p>
                <h3 className="text-lg font-extrabold text-stone-900 dark:text-white mt-0.5">
                  {editingId ? 'Edit Data Banner' : 'Tambah Banner Baru'}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Tutup form banner"
                className="cursor-pointer min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-stone-500 hover:bg-stone-100 dark:hover:bg-zinc-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1">
                  Judul Banner *
                </label>
                <input
                  type="text"
                  required
                  value={form.judul}
                  onChange={(e) => setForm((p) => ({ ...p, judul: e.target.value }))}
                  placeholder="Contoh: Promo Usaha Warga"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1">
                  Nama Pemasang / Usaha
                </label>
                <input
                  type="text"
                  value={form.namaPemasang}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, namaPemasang: e.target.value }))
                  }
                  placeholder="Contoh: UMKM RT 02"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1">
                Keterangan Singkat
              </label>
              <input
                type="text"
                value={form.subtitle}
                onChange={(e) => setForm((p) => ({ ...p, subtitle: e.target.value }))}
                placeholder="Ringkasan promo atau info singkat"
                className="w-full min-h-[42px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1">
                Link Tujuan (Opsional)
              </label>
              <input
                type="url"
                value={form.linkTujuan}
                onChange={(e) =>
                  setForm((p) => ({ ...p, linkTujuan: e.target.value }))
                }
                placeholder="https://wa.me/628... atau https://alumni-n-komunitas-app.my.id"
                className="w-full min-h-[42px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1">
                  Status
                </label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      status: e.target.value as BannerStatus,
                    }))
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
                >
                  <option value="AKTIF">AKTIF</option>
                  <option value="PENDING">PENDING</option>
                  <option value="EXPIRED">NONAKTIF</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1">
                  Urutan Tampil
                </label>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={form.urutan}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      urutan: Math.max(1, Number(e.target.value || 1)),
                    }))
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm tabular-nums"
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1">
                  Nominal Kas (Rp)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={form.nominalKasStr}
                  onChange={(e) => {
                    const num = parseRupiahDigits(e.target.value);
                    setForm((p) => ({
                      ...p,
                      nominalKasStr: num > 0 ? formatRupiah(num) : '0',
                    }));
                  }}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1">
                  Mulai Tayang
                </label>
                <input
                  type="date"
                  value={form.tglMulai}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, tglMulai: e.target.value }))
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1">
                  Selesai Tayang
                </label>
                <input
                  type="date"
                  min={form.tglMulai || undefined}
                  value={form.tglSelesai}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, tglSelesai: e.target.value }))
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1">
                  Label Paket / Durasi
                </label>
                <input
                  type="text"
                  value={form.paketDurasi}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, paketDurasi: e.target.value }))
                  }
                  placeholder="Contoh: 30 Hari"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
                />
              </div>
            </div>
            {invalidDates && (
              <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                Tanggal selesai harus lebih besar dari tanggal mulai tayang.
              </p>
            )}

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300">
                Gambar Banner (Rekomendasi 1200 × 600 px)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <label className="cursor-pointer inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-xl border border-dashed border-stone-300 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-800/60 hover:bg-stone-100 dark:hover:bg-zinc-800 text-xs font-semibold text-stone-700 dark:text-zinc-200">
                  <ImagePlus className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                  <span>{previewImg ? 'Ganti Gambar Banner' : 'Upload Gambar Banner'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImagePick}
                    className="hidden"
                  />
                </label>
                {previewImg && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        gambarBase64: '',
                        removeGambar: true,
                      }))
                    }
                    className="cursor-pointer inline-flex items-center gap-1 min-h-[40px] px-3 rounded-xl border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs font-semibold"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Gambar</span>
                  </button>
                )}
              </div>
              {imgNote && (
                <p className="text-xs text-teal-700 dark:text-teal-400">{imgNote}</p>
              )}
              {previewImg && (
                <img
                  src={previewImg}
                  alt="Preview Banner"
                  referrerPolicy="no-referrer"
                  className="w-full aspect-[2/1] object-contain rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-100 dark:bg-zinc-800"
                />
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-stone-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="cursor-pointer min-h-[42px] px-4 rounded-xl border border-stone-200 dark:border-zinc-700 text-stone-700 dark:text-zinc-300 text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving || invalidDates}
                className="cursor-pointer inline-flex items-center gap-2 min-h-[42px] px-5 rounded-xl bg-teal-800 hover:bg-teal-900 disabled:opacity-60 text-white text-xs font-semibold"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{editingId ? 'Simpan Perubahan' : 'Simpan Banner'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
