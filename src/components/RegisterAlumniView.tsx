import React, { useState } from 'react';
import {
  ArrowLeft,
  Images,
  KeyRound,
  Loader2,
  Lock,
  Plus,
  Send,
  Store,
  Trash2,
} from 'lucide-react';
import {
  KELAS_1_LIST,
  KELAS_2_LIST,
  KELAS_3_LIST,
  PROFESI_CATEGORIES,
} from '../data/masterData';
import type { AppMode, EtalaseInputItem, RegisterAlumniPayload } from '../types';
import { compressImageToWebP } from '../utils/imageCompress';

interface RegisterAlumniViewProps {
  appMode?: AppMode;
  maxEtalase: number;
  onSubmit: (payload: RegisterAlumniPayload) => Promise<void>;
  onBack: () => void;
}

export const RegisterAlumniView: React.FC<RegisterAlumniViewProps> = ({
  appMode = 'alumni',
  maxEtalase,
  onSubmit,
  onBack,
}) => {
  const isKomunitas = appMode === 'komunitas';
  const [nama, setNama] = useState('');
  const [kelas1, setKelas1] = useState(KELAS_1_LIST[0]);
  const [kelas2, setKelas2] = useState(KELAS_2_LIST[0]);
  const [kelas3, setKelas3] = useState(KELAS_3_LIST[0]);
  const [kelurahan, setKelurahan] = useState('');
  const [kecamatan, setKecamatan] = useState('');
  const [kotaKab, setKotaKab] = useState('');
  const [alamatPrivat, setAlamatPrivat] = useState('');
  const [kategoriProfesi, setKategoriProfesi] = useState(PROFESI_CATEGORIES[0]);
  const [profesi, setProfesi] = useState('');

  const [hasUsaha, setHasUsaha] = useState(false);
  const [etalaseItems, setEtalaseItems] = useState<EtalaseInputItem[]>([
    { judul: '', deskripsi: '', gambarUrl: '' },
  ]);
  const [etalaseNotes, setEtalaseNotes] = useState<Record<number, string>>({});

  const [noWa, setNoWa] = useState('');
  const [izinWa, setIzinWa] = useState(true);
  const [linkSosmed, setLinkSosmed] = useState('');
  const [izinSosmed, setIzinSosmed] = useState(true);
  const [linkWeb, setLinkWeb] = useState('');
  const [izinWeb, setIzinWeb] = useState(false);
  const [pinProfil, setPinProfil] = useState('');
  const [pinError, setPinError] = useState('');

  const [fotoBase64, setFotoBase64] = useState('');
  const [fotoInfo, setFotoInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const safeMaxEtalase = Math.min(4, Math.max(1, maxEtalase || 3));

  const handlePickProfilePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await compressImageToWebP(file, 720, 0.84);
      setFotoBase64(res.dataUrl);
      setFotoInfo(`Foto profil siap diunggah (${res.width} × ${res.height} px)`);
    } catch {
      setFotoInfo('Format foto tidak didukung. Pilih foto lain dari galeri.');
    } finally {
      e.target.value = '';
    }
  };

  const handlePickEtalasePhoto = async (
    index: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await compressImageToWebP(file, 1080, 0.82);
      setEtalaseItems((prev) =>
        prev.map((item, idx) =>
          idx === index ? { ...item, gambarBase64: res.dataUrl, gambarUrl: res.dataUrl } : item
        )
      );
      setEtalaseNotes((prev) => ({
        ...prev,
        [index]: `Foto siap diunggah (${res.width} × ${res.height} px)`,
      }));
    } catch {
      setEtalaseNotes((prev) => ({
        ...prev,
        [index]: 'Format gambar tidak didukung. Pilih foto lain dari galeri.',
      }));
    } finally {
      e.target.value = '';
    }
  };

  const addEtalaseSlot = () => {
    if (etalaseItems.length >= safeMaxEtalase) return;
    setEtalaseItems((prev) => [...prev, { judul: '', deskripsi: '', gambarUrl: '' }]);
  };

  const removeEtalaseSlot = (index: number) => {
    setEtalaseItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const updateEtalaseField = (index: number, key: 'judul' | 'deskripsi', value: string) => {
    setEtalaseItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [key]: value } : item))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    const cleanPin = pinProfil.replace(/[^0-9]/g, '');
    if (cleanPin.length < 4) {
      setPinError('Buat PIN Pribadi minimal 4 angka (disarankan 6 angka) untuk mengubah profil nanti.');
      return;
    }

    const cleanedEtalase = hasUsaha
      ? etalaseItems
          .slice(0, safeMaxEtalase)
          .filter((it) => it.judul.trim() || it.deskripsi.trim() || it.gambarBase64)
      : [];
    const primaryUsaha = cleanedEtalase[0];

    setSubmitting(true);
    try {
      await onSubmit({
        nama,
        kelas1: isKomunitas ? '' : kelas1,
        kelas2: isKomunitas ? '' : kelas2,
        kelas3: isKomunitas ? '' : kelas3,
        kategoriProfesi,
        profesi,
        kelurahan,
        kecamatan,
        kotaKab,
        alamatPrivat,
        namaUsaha: primaryUsaha?.judul || '',
        deskripsiUsaha: primaryUsaha?.deskripsi || '',
        etalaseItems: cleanedEtalase,
        noWa,
        izinWa,
        linkSosmed,
        izinSosmed,
        linkWeb,
        izinWeb,
        pinProfil: cleanPin,
        fotoBase64: fotoBase64 || undefined,
        brosurBase64: primaryUsaha?.gambarBase64 || undefined,
      });

      setNama('');
      setKelurahan('');
      setKecamatan('');
      setKotaKab('');
      setAlamatPrivat('');
      setProfesi('');
      setHasUsaha(false);
      setEtalaseItems([{ judul: '', deskripsi: '', gambarUrl: '' }]);
      setEtalaseNotes({});
      setNoWa('');
      setLinkSosmed('');
      setLinkWeb('');
      setPinProfil('');
      setFotoBase64('');
      setFotoInfo('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-teal-800 dark:text-teal-400">
          Formulir Anggota Baru · Verifikasi Pengurus
        </p>
        <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 dark:text-white">
          {isKomunitas ? 'Pendaftaran Anggota Komunitas' : 'Pendaftaran Alumni Baru'}
        </h1>
        <p className="text-sm text-stone-600 dark:text-zinc-300 leading-relaxed max-w-2xl">
          Data yang Anda kirim akan ditinjau pengurus sebelum tampil di direktori utama. Foto profil maupun etalase usaha dapat langsung dipilih dari galeri ponsel.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 sm:p-7 space-y-6"
      >
        <div className="space-y-4">
          <h2 className="text-sm font-bold text-stone-900 dark:text-white">
            {isKomunitas ? 'Identitas & Bidang Kegiatan' : 'Identitas & Riwayat Kelas'}
          </h2>

          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
              Nama Lengkap &amp; Gelar *
            </label>
            <input
              type="text"
              required
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Dr. Ahmad Fauzi, M.Kom."
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
          </div>

          {!isKomunitas && (
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
                  Kelas 1 *
                </label>
                <select
                  value={kelas1}
                  onChange={(e) => setKelas1(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
                >
                  {KELAS_1_LIST.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
                  Kelas 2 *
                </label>
                <select
                  value={kelas2}
                  onChange={(e) => setKelas2(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
                >
                  {KELAS_2_LIST.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
                  Kelas 3 *
                </label>
                <select
                  value={kelas3}
                  onChange={(e) => setKelas3(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
                >
                  {KELAS_3_LIST.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
                Kategori Kegiatan *
              </label>
              <select
                value={kategoriProfesi}
                onChange={(e) => setKategoriProfesi(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
              >
                {PROFESI_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
                Profesi / Jabatan Saat Ini *
              </label>
              <input
                type="text"
                required
                value={profesi}
                onChange={(e) => setProfesi(e.target.value)}
                placeholder="Misal: Dokter Umum / Pemilik Usaha"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1">
              Foto Profil Anggota
            </label>
            <p className="text-[11px] text-stone-500 dark:text-zinc-400 mb-2">
              Rekomendasi ukuran: <strong className="text-stone-700 dark:text-zinc-200">720 × 1280 px</strong> (potret rasio 9:16) agar tampilan wajah penuh &amp; proporsional.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <label className="cursor-pointer inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border border-dashed border-stone-300 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-800 hover:bg-stone-100 dark:hover:bg-zinc-700 text-xs font-semibold text-stone-700 dark:text-zinc-200 transition-colors">
                <Images className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                <span>{fotoBase64 ? 'Ganti dari Galeri' : 'Ambil Foto dari Galeri'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePickProfilePhoto}
                  className="hidden"
                />
              </label>

              {fotoBase64 && (
                <div className="flex items-center gap-2.5">
                  <img
                    src={fotoBase64}
                    alt="Pratinjau foto profil"
                    className="w-12 aspect-[9/16] rounded-xl object-cover object-top border-2 border-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setFotoBase64('');
                      setFotoInfo('');
                    }}
                    className="cursor-pointer min-h-[38px] px-3 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus</span>
                  </button>
                </div>
              )}
            </div>
            {fotoInfo && <p className="text-xs text-teal-700 dark:text-teal-400 mt-1.5">{fotoInfo}</p>}
          </div>
        </div>

        <div className="pt-5 border-t border-stone-100 dark:border-zinc-800 space-y-3.5">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            <h2 className="text-sm font-bold text-stone-900 dark:text-white">
              Domisili &amp; Privasi Alamat
            </h2>
          </div>
          <p className="text-xs text-stone-500 dark:text-zinc-400">
            Anggota lain hanya melihat Kelurahan, Kecamatan, dan Kota/Kabupaten. Alamat lengkap dijaga kerahasiaannya dan hanya untuk catatan pengurus.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={kelurahan}
              onChange={(e) => setKelurahan(e.target.value)}
              placeholder="Kelurahan *"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
            <input
              type="text"
              required
              value={kecamatan}
              onChange={(e) => setKecamatan(e.target.value)}
              placeholder="Kecamatan *"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
            <input
              type="text"
              required
              value={kotaKab}
              onChange={(e) => setKotaKab(e.target.value)}
              placeholder="Kota / Kabupaten *"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
          </div>

          <input
            type="text"
            value={alamatPrivat}
            onChange={(e) => setAlamatPrivat(e.target.value)}
            placeholder="Alamat jalan / RT-RW (Privat, tidak ditampilkan ke publik)"
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
          />
        </div>

        {/* Multi-Etalase Usaha (1 sampai maxEtalase yang diatur Admin 2) */}
        <div className="pt-5 border-t border-stone-100 dark:border-zinc-800 space-y-3.5">
          <label className="flex items-center justify-between cursor-pointer min-h-[44px]">
            <span className="flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-white">
              <Store className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Tampilkan Etalase Usaha / Produk Anggota</span>
            </span>
            <input
              type="checkbox"
              checked={hasUsaha}
              onChange={(e) => setHasUsaha(e.target.checked)}
              className="w-5 h-5 rounded accent-teal-800 cursor-pointer"
            />
          </label>

          {hasUsaha && (
            <div className="space-y-4 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] text-stone-500 dark:text-zinc-400">
                  Bisa menampilkan hingga <strong className="text-stone-700 dark:text-zinc-200">{safeMaxEtalase} etalase</strong> · Rekomendasi foto produk: <strong className="text-stone-700 dark:text-zinc-200">1080 × 1080 px</strong> (1:1) atau <strong className="text-stone-700 dark:text-zinc-200">1080 × 1350 px</strong> (4:5).
                </p>
                {etalaseItems.length < safeMaxEtalase && (
                  <button
                    type="button"
                    onClick={addEtalaseSlot}
                    className="cursor-pointer min-h-[38px] px-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Etalase ({etalaseItems.length}/{safeMaxEtalase})</span>
                  </button>
                )}
              </div>

              {etalaseItems.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-stone-50/70 dark:bg-zinc-950/60 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-700 dark:text-amber-400">
                      Etalase Usaha #{idx + 1}
                    </span>
                    {etalaseItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeEtalaseSlot(idx)}
                        className="cursor-pointer text-xs font-semibold text-rose-600 dark:text-rose-400 inline-flex items-center gap-1 hover:underline"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    value={item.judul}
                    onChange={(e) => updateEtalaseField(idx, 'judul', e.target.value)}
                    placeholder="Nama Usaha / Produk / Jasa"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />

                  <textarea
                    rows={2}
                    value={item.deskripsi}
                    onChange={(e) => updateEtalaseField(idx, 'deskripsi', e.target.value)}
                    placeholder="Deskripsi singkat produk atau layanan yang Anda tawarkan..."
                    className="w-full p-3 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <label className="cursor-pointer inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl border border-dashed border-amber-400/70 dark:border-amber-700/70 bg-amber-50/60 dark:bg-amber-950/25 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-xs font-semibold text-stone-800 dark:text-zinc-100 transition-colors">
                        <Images className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        <span>{item.gambarBase64 ? 'Ganti Gambar dari Galeri' : 'Ambil Foto Produk dari Galeri'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handlePickEtalasePhoto(idx, e)}
                          className="hidden"
                        />
                      </label>
                      {item.gambarBase64 && (
                        <button
                          type="button"
                          onClick={() => {
                            setEtalaseItems((prev) =>
                              prev.map((it, i) =>
                                i === idx ? { ...it, gambarBase64: undefined, gambarUrl: '' } : it
                              )
                            );
                            setEtalaseNotes((prev) => ({ ...prev, [idx]: '' }));
                          }}
                          className="cursor-pointer min-h-[38px] px-3 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus Foto</span>
                        </button>
                      )}
                    </div>
                    {etalaseNotes[idx] && (
                      <p className="text-xs text-teal-700 dark:text-teal-400">{etalaseNotes[idx]}</p>
                    )}
                    {item.gambarBase64 && (
                      <img
                        src={item.gambarBase64}
                        alt={`Pratinjau etalase ${idx + 1}`}
                        className="w-full max-h-44 object-cover rounded-xl border border-stone-200 dark:border-zinc-700"
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Kontak & PIN Pribadi */}
        <div className="pt-5 border-t border-stone-100 dark:border-zinc-800 space-y-4">
          <h2 className="text-sm font-bold text-stone-900 dark:text-white">
            Kontak, Kendali Privasi &amp; PIN Edit Mandiri
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
                  Nomor WhatsApp *
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-teal-800 dark:text-teal-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={izinWa}
                    onChange={(e) => setIzinWa(e.target.checked)}
                    className="w-4 h-4 accent-teal-800"
                  />
                  <span>Tampilkan tombol WA</span>
                </label>
              </div>
              <input
                type="tel"
                required
                value={noWa}
                onChange={(e) => setNoWa(e.target.value)}
                placeholder="6281234567890"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-stone-700 dark:text-zinc-300">
                <KeyRound className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>Buat PIN Pribadi (4–6 angka) *</span>
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                required
                value={pinProfil}
                onChange={(e) => setPinProfil(e.target.value.replace(/[^0-9]/g, ''))}
                placeholder="Contoh: 123456"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm font-mono tracking-[0.25em] focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
              <p className="text-[11px] text-stone-500 dark:text-zinc-400">
                Simpan PIN ini untuk mengganti foto &amp; data profil Anda sendiri kapan saja.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
                  Link Media Sosial
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-600 dark:text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={izinSosmed}
                    onChange={(e) => setIzinSosmed(e.target.checked)}
                    className="w-4 h-4 accent-teal-800"
                  />
                  <span>Tampilkan</span>
                </label>
              </div>
              <input
                type="url"
                value={linkSosmed}
                onChange={(e) => setLinkSosmed(e.target.value)}
                placeholder="https://instagram.com/username"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
                  Link Website / Katalog
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-600 dark:text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={izinWeb}
                    onChange={(e) => setIzinWeb(e.target.checked)}
                    className="w-4 h-4 accent-teal-800"
                  />
                  <span>Tampilkan</span>
                </label>
              </div>
              <input
                type="url"
                value={linkWeb}
                onChange={(e) => setLinkWeb(e.target.value)}
                placeholder="https://websiteusaha.com"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
            </div>
          </div>
        </div>

        {pinError && (
          <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{pinError}</p>
        )}

        <div className="space-y-2.5">
          <button
            type="submit"
            disabled={submitting}
            className="cursor-pointer w-full min-h-[48px] rounded-xl bg-teal-800 hover:bg-teal-900 disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>Kirim Pendaftaran ke Pengurus</span>
          </button>

          <button
            type="button"
            onClick={onBack}
            className="cursor-pointer w-full min-h-[44px] rounded-xl border border-stone-200 dark:border-zinc-700 text-stone-700 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>
        </div>
      </form>
    </div>
  );
};
