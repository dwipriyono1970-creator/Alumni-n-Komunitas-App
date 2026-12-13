import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Image as ImageIcon,
  KeyRound,
  MessageCircle,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { KELAS_1_LIST, KELAS_2_LIST, KELAS_3_LIST, PROFESI_CATEGORIES } from '../data/masterData';
import type { AlumniRecord, AppMode, EtalaseInputItem, UpdateOwnProfilePayload } from '../types';
import { compressImageToWebP } from '../utils/imageCompress';

interface EditProfileViewProps {
  appMode?: AppMode;
  maxEtalase: number;
  waPengurus: string;
  prefillWa?: string;
  onVerify: (noWa: string, pin: string) => Promise<AlumniRecord>;
  onSaveProfile: (payload: UpdateOwnProfilePayload) => Promise<string>;
  onBack: () => void;
}

export const EditProfileView: React.FC<EditProfileViewProps> = ({
  appMode = 'alumni',
  maxEtalase,
  waPengurus,
  prefillWa = '',
  onVerify,
  onSaveProfile,
  onBack,
}) => {
  const isKomunitas = appMode === 'komunitas';
  const [loginWa, setLoginWa] = useState(prefillWa);
  const [loginPin, setLoginPin] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [authError, setAuthError] = useState('');

  const [profile, setProfile] = useState<AlumniRecord | null>(null);

  // Editable fields
  const [nama, setNama] = useState('');
  const [kelas1, setKelas1] = useState(KELAS_1_LIST[0]);
  const [kelas2, setKelas2] = useState(KELAS_2_LIST[0]);
  const [kelas3, setKelas3] = useState(KELAS_3_LIST[0]);
  const [kategoriProfesi, setKategoriProfesi] = useState(PROFESI_CATEGORIES[0]);
  const [profesi, setProfesi] = useState('');
  const [kelurahan, setKelurahan] = useState('');
  const [kecamatan, setKecamatan] = useState('');
  const [kotaKab, setKotaKab] = useState('');
  const [alamatPrivat, setAlamatPrivat] = useState('');
  const [noWa, setNoWa] = useState('');
  const [izinWa, setIzinWa] = useState(true);
  const [linkSosmed, setLinkSosmed] = useState('');
  const [izinSosmed, setIzinSosmed] = useState(true);
  const [linkWeb, setLinkWeb] = useState('');
  const [izinWeb, setIzinWeb] = useState(false);
  const [newPin, setNewPin] = useState('');

  const [fotoPreview, setFotoPreview] = useState('');
  const [fotoBase64, setFotoBase64] = useState<string | undefined>(undefined);
  const [etalaseItems, setEtalaseItems] = useState<EtalaseInputItem[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (prefillWa && !profile) {
      setLoginWa(prefillWa);
    }
  }, [prefillWa, profile]);

  const populateForm = (rec: AlumniRecord) => {
    setProfile(rec);
    setNama(rec.nama);
    setKelas1(rec.kelas1 || KELAS_1_LIST[0]);
    setKelas2(rec.kelas2 || KELAS_2_LIST[0]);
    setKelas3(rec.kelas3 || KELAS_3_LIST[0]);
    setKategoriProfesi(rec.kategoriProfesi || PROFESI_CATEGORIES[0]);
    setProfesi(rec.profesi || '');
    setKelurahan(rec.kelurahan || '');
    setKecamatan(rec.kecamatan || '');
    setKotaKab(rec.kotaKab || '');
    setAlamatPrivat(rec.alamatPrivat || '');
    setNoWa(rec.noWa || '');
    setIzinWa(rec.izinWa);
    setLinkSosmed(rec.linkSosmed || '');
    setIzinSosmed(rec.izinSosmed);
    setLinkWeb(rec.linkWeb || '');
    setIzinWeb(rec.izinWeb);
    setFotoPreview(rec.fotoUrl || '');
    setFotoBase64(undefined);
    setNewPin('');

    if (rec.etalaseItems && rec.etalaseItems.length > 0) {
      setEtalaseItems(
        rec.etalaseItems.slice(0, maxEtalase).map((it) => ({
          judul: it.judul,
          deskripsi: it.deskripsi,
          gambarUrl: it.gambarUrl,
        }))
      );
    } else if (rec.namaUsaha || rec.deskripsiUsaha || rec.brosurUrl) {
      setEtalaseItems([
        {
          judul: rec.namaUsaha,
          deskripsi: rec.deskripsiUsaha,
          gambarUrl: rec.brosurUrl,
        },
      ]);
    } else {
      setEtalaseItems([]);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!loginWa.trim() || loginPin.trim().length < 4) {
      setAuthError('Masukkan Nomor WhatsApp terdaftar dan PIN Pribadi (4–6 angka).');
      return;
    }
    setVerifying(true);
    try {
      const rec = await onVerify(loginWa, loginPin);
      populateForm(rec);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Verifikasi gagal.');
    } finally {
      setVerifying(false);
    }
  };

  const handleFotoUpload = async (file: File | null) => {
    if (!file) return;
    try {
      const res = await compressImageToWebP(file, 720, 0.84);
      setFotoBase64(res.dataUrl);
      setFotoPreview(res.dataUrl);
    } catch {
      setSaveError('Gagal membaca berkas foto profil.');
    }
  };

  const handleEtalasePhotoUpload = async (index: number, file: File | null) => {
    if (!file) return;
    try {
      const res = await compressImageToWebP(file, 1080, 0.82);
      setEtalaseItems((prev) =>
        prev.map((item, idx) =>
          idx === index ? { ...item, gambarBase64: res.dataUrl, gambarUrl: res.dataUrl } : item
        )
      );
    } catch {
      setSaveError('Gagal memproses foto produk dari galeri.');
    }
  };

  const addEtalaseSlot = () => {
    if (etalaseItems.length >= maxEtalase) return;
    setEtalaseItems((prev) => [...prev, { judul: '', deskripsi: '', gambarUrl: '' }]);
  };

  const updateEtalaseField = (index: number, key: 'judul' | 'deskripsi', value: string) => {
    setEtalaseItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [key]: value } : item))
    );
  };

  const removeEtalaseSlot = (index: number) => {
    setEtalaseItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaveError('');
    if (!nama.trim() || !profesi.trim() || !kotaKab.trim()) {
      setSaveError('Mohon lengkapi Nama, Profesi, dan Kota/Kabupaten.');
      return;
    }
    if (newPin && newPin.replace(/[^0-9]/g, '').length < 4) {
      setSaveError('PIN Pribadi baru minimal 4 angka (kosongkan jika tidak ingin mengubah PIN).');
      return;
    }
    setSubmitting(true);
    try {
      const cleanedEtalase = etalaseItems.filter(
        (it) => it.judul.trim() || it.deskripsi.trim() || it.gambarBase64 || it.gambarUrl
      );
      const primary = cleanedEtalase[0];
      const msg = await onSaveProfile({
        id: profile.id,
        currentWa: loginWa,
        currentPin: loginPin,
        newPin: newPin.trim() || undefined,
        nama,
        kelas1,
        kelas2,
        kelas3,
        kategoriProfesi,
        profesi,
        kelurahan,
        kecamatan,
        kotaKab,
        alamatPrivat,
        namaUsaha: primary?.judul || '',
        deskripsiUsaha: primary?.deskripsi || '',
        etalaseItems: cleanedEtalase,
        noWa,
        izinWa,
        linkSosmed,
        izinSosmed,
        linkWeb,
        izinWeb,
        fotoBase64,
        keepExistingFotoUrl: profile.fotoUrl,
        keepExistingBrosurUrl: primary?.gambarUrl || '',
      });
      setSuccessMsg(msg);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Gagal menyimpan perubahan.');
    } finally {
      setSubmitting(false);
    }
  };

  if (successMsg) {
    return (
      <div className="max-w-lg mx-auto rounded-3xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-7 sm:p-9 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-extrabold text-stone-900 dark:text-white">
            Profil Berhasil Diperbarui
          </h2>
          <p className="text-sm text-stone-600 dark:text-zinc-300 leading-relaxed">{successMsg}</p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer min-h-[46px] px-6 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Direktori</span>
        </button>
      </div>
    );
  }

  // LANGKAH 1: VERIFIKASI WA + PIN PRIBADI
  if (!profile) {
    const cleanPengurusWa = waPengurus.replace(/[^0-9]/g, '');
    return (
      <div className="max-w-md mx-auto space-y-5">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-teal-800 dark:text-teal-400">
            Pembaruan Mandiri Anggota
          </p>
          <h2 className="text-2xl font-extrabold tracking-tight text-stone-900 dark:text-white">
            Ubah Foto &amp; Profil Saya
          </h2>
          <p className="text-sm text-stone-600 dark:text-zinc-300">
            Masukkan Nomor WhatsApp terdaftar beserta PIN Pribadi Anda. Perubahan yang disimpan langsung tayang otomatis di direktori.
          </p>
        </div>

        <form
          onSubmit={handleVerify}
          className="rounded-3xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 space-y-4"
        >
          <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 flex items-center justify-center">
            <KeyRound className="w-6 h-6" />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
              Nomor WhatsApp Terdaftar
            </label>
            <input
              type="tel"
              required
              value={loginWa}
              onChange={(e) => setLoginWa(e.target.value)}
              placeholder="Contoh: 6281234567801"
              className="w-full min-h-[46px] px-4 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
              PIN Pribadi (4–6 angka)
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              required
              value={loginPin}
              onChange={(e) => setLoginPin(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="••••••"
              className="w-full min-h-[46px] px-4 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-base tracking-[0.35em] font-bold text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
          </div>

          {authError && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{authError}</p>
          )}

          <button
            type="submit"
            disabled={verifying}
            className="cursor-pointer w-full min-h-[46px] rounded-xl bg-teal-800 hover:bg-teal-900 disabled:opacity-60 text-white text-sm font-bold transition-colors"
          >
            {verifying ? 'Memeriksa Data...' : 'Buka Profil Saya'}
          </button>

          {cleanPengurusWa && (
            <a
              href={`https://wa.me/${cleanPengurusWa}?text=${encodeURIComponent(
                `Assalamualaikum Pengurus, saya lupa PIN Pribadi profil alumni saya (No WA: ${loginWa || '-'}). Mohon bantuan reset PIN.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="cursor-pointer w-full min-h-[44px] rounded-xl border border-stone-200 dark:border-zinc-700 hover:bg-stone-50 dark:hover:bg-zinc-800 text-stone-700 dark:text-zinc-300 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              <span>Lupa PIN? Minta Reset ke Pengurus via WA</span>
            </a>
          )}

          <button
            type="button"
            onClick={onBack}
            className="cursor-pointer w-full min-h-[44px] rounded-xl border border-stone-200 dark:border-zinc-700 text-stone-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>
        </form>
      </div>
    );
  }

  // LANGKAH 2: FORM EDIT PROFIL LANGSUNG
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-semibold text-teal-800 dark:text-teal-400">
          Edit Profil Mandiri · Tayang Otomatis
        </p>
        <h2 className="text-2xl font-extrabold tracking-tight text-stone-900 dark:text-white">
          Perbarui Data {profile.nama}
        </h2>
        <p className="text-sm text-stone-600 dark:text-zinc-300">
          Ganti foto profil, profesi, domisili, atau tambah etalase usaha Anda langsung dari galeri ponsel.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-3xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 sm:p-7 space-y-6"
      >
        {/* Foto Profil 9:16 */}
        <div className="space-y-2.5">
          <label className="text-xs font-bold text-stone-800 dark:text-zinc-200">
            Foto Profil Anggota
          </label>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="w-24 aspect-[9/16] rounded-2xl overflow-hidden border-2 border-amber-400/70 bg-stone-100 dark:bg-zinc-800 shrink-0">
              {fotoPreview ? (
                <img
                  src={fotoPreview}
                  alt={nama}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-stone-400">
                  <Camera className="w-6 h-6" />
                </div>
              )}
            </div>
            <div className="space-y-2">
              <label className="cursor-pointer inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold transition-colors">
                <Camera className="w-4 h-4" />
                <span>Pilih Foto Baru dari Galeri</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFotoUpload(e.target.files?.[0] || null)}
                />
              </label>
              <p className="text-[11px] text-stone-500 dark:text-zinc-400 leading-relaxed">
                Ukuran ideal: <strong className="text-stone-700 dark:text-zinc-200">720 × 1280 px</strong> (potret rasio 9:16) agar wajah tampil utuh dan tajam.
              </p>
            </div>
          </div>
        </div>

        {/* Nama & Kelas */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-stone-100 dark:border-zinc-800">
          <div className="sm:col-span-2 space-y-1.5">
            <label className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
              Nama Lengkap (beserta gelar jika ada)
            </label>
            <input
              type="text"
              required
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm text-stone-900 dark:text-white"
            />
          </div>

          {!isKomunitas && (
            <div className="sm:col-span-2 grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-700 dark:text-zinc-300">Kelas 1</label>
                <select
                  value={kelas1}
                  onChange={(e) => setKelas1(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm text-stone-900 dark:text-white"
                >
                  {KELAS_1_LIST.map((k) => (
                    <option key={k} value={k}>{k}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-700 dark:text-zinc-300">Kelas 2</label>
                <select
                  value={kelas2}
                  onChange={(e) => setKelas2(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm text-stone-900 dark:text-white"
                >
                  {KELAS_2_LIST.map((k) => (
                    <option key={k} value={k}>{k}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-700 dark:text-zinc-300">Kelas 3</label>
                <select
                  value={kelas3}
                  onChange={(e) => setKelas3(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm text-stone-900 dark:text-white"
                >
                  {KELAS_3_LIST.map((k) => (
                    <option key={k} value={k}>{k}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
              Kategori Profesi
            </label>
            <select
              value={kategoriProfesi}
              onChange={(e) => setKategoriProfesi(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm text-stone-900 dark:text-white"
            >
              {PROFESI_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
              Profesi / Jabatan Saat Ini
            </label>
            <input
              type="text"
              required
              value={profesi}
              onChange={(e) => setProfesi(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm text-stone-900 dark:text-white"
            />
          </div>
        </div>

        {/* Domisili */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-stone-100 dark:border-zinc-800">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-stone-700 dark:text-zinc-300">Kelurahan</label>
            <input
              type="text"
              required
              value={kelurahan}
              onChange={(e) => setKelurahan(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm text-stone-900 dark:text-white"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-stone-700 dark:text-zinc-300">Kecamatan</label>
            <input
              type="text"
              required
              value={kecamatan}
              onChange={(e) => setKecamatan(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm text-stone-900 dark:text-white"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-stone-700 dark:text-zinc-300">Kota / Kabupaten</label>
            <input
              type="text"
              required
              value={kotaKab}
              onChange={(e) => setKotaKab(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm text-stone-900 dark:text-white"
            />
          </div>
          <div className="sm:col-span-3 space-y-1">
            <label className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
              Alamat Rumah Lengkap (Privat — tidak tampil di publik)
            </label>
            <input
              type="text"
              value={alamatPrivat}
              onChange={(e) => setAlamatPrivat(e.target.value)}
              placeholder="Opsional, khusus arsip pengurus"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm text-stone-900 dark:text-white"
            />
          </div>
        </div>

        {/* Multi-Etalase Usaha (dikontrol oleh Admin 2: 1..4) */}
        <div className="space-y-3 pt-4 border-t border-stone-100 dark:border-zinc-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-stone-900 dark:text-white">
                Etalase Usaha / Produk Anggota
              </h3>
              <p className="text-[11px] text-stone-500 dark:text-zinc-400">
                Maksimal {maxEtalase} etalase · Ukuran foto ideal: <strong>1080 × 1080 px</strong> (1:1) atau <strong>1080 × 1350 px</strong> (4:5).
              </p>
            </div>
            {etalaseItems.length < maxEtalase && (
              <button
                type="button"
                onClick={addEtalaseSlot}
                className="cursor-pointer min-h-[40px] px-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Etalase ({etalaseItems.length}/{maxEtalase})</span>
              </button>
            )}
          </div>

          {etalaseItems.length === 0 && (
            <p className="text-xs text-stone-500 dark:text-zinc-400 italic">
              Belum ada etalase usaha. Klik tombol di atas jika Anda ingin menampilkan produk atau jasa.
            </p>
          )}

          <div className="space-y-3">
            {etalaseItems.map((item, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-stone-50/70 dark:bg-zinc-950/60 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-700 dark:text-amber-400">
                    Etalase #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeEtalaseSlot(idx)}
                    className="cursor-pointer text-xs font-semibold text-rose-600 dark:text-rose-400 inline-flex items-center gap-1 hover:underline"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus</span>
                  </button>
                </div>

                <input
                  type="text"
                  value={item.judul}
                  onChange={(e) => updateEtalaseField(idx, 'judul', e.target.value)}
                  placeholder="Nama usaha / produk / jasa"
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm text-stone-900 dark:text-white"
                />

                <textarea
                  rows={2}
                  value={item.deskripsi}
                  onChange={(e) => updateEtalaseField(idx, 'deskripsi', e.target.value)}
                  placeholder="Deskripsi singkat keunggulan produk atau layanan"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm text-stone-900 dark:text-white"
                />

                <div className="flex flex-wrap items-center gap-3">
                  {(item.gambarBase64 || item.gambarUrl) && (
                    <img
                      src={item.gambarBase64 || item.gambarUrl}
                      alt={item.judul || `Etalase ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="max-h-28 w-auto max-w-[140px] rounded-lg object-contain border border-stone-200 dark:border-zinc-700 bg-stone-100 dark:bg-zinc-900"
                    />
                  )}
                  <label className="cursor-pointer inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-xl border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-stone-100 dark:hover:bg-zinc-800 text-xs font-semibold text-stone-700 dark:text-zinc-200">
                    <ImageIcon className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                    <span>{item.gambarUrl ? 'Ganti Foto dari Galeri' : 'Ambil Foto dari Galeri'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleEtalasePhotoUpload(idx, e.target.files?.[0] || null)}
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Kontak & Privasi + Ganti PIN */}
        <div className="space-y-3 pt-4 border-t border-stone-100 dark:border-zinc-800">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-stone-700 dark:text-zinc-300">Nomor WhatsApp</label>
              <input
                type="tel"
                required
                value={noWa}
                onChange={(e) => setNoWa(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm text-stone-900 dark:text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
                Ganti PIN Pribadi (Opsional)
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/[^0-9]/g, ''))}
                placeholder="Kosongkan jika tetap"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm text-stone-900 dark:text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-stone-700 dark:text-zinc-300">Link Media Sosial</label>
              <input
                type="url"
                value={linkSosmed}
                onChange={(e) => setLinkSosmed(e.target.value)}
                placeholder="https://instagram.com/..."
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm text-stone-900 dark:text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-stone-700 dark:text-zinc-300">Link Website</label>
              <input
                type="url"
                value={linkWeb}
                onChange={(e) => setLinkWeb(e.target.value)}
                placeholder="https://..."
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm text-stone-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-1 text-xs text-stone-700 dark:text-zinc-300">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={izinWa} onChange={(e) => setIzinWa(e.target.checked)} className="w-4 h-4 accent-teal-700" />
              <span>Tampilkan tombol WA</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={izinSosmed} onChange={(e) => setIzinSosmed(e.target.checked)} className="w-4 h-4 accent-teal-700" />
              <span>Tampilkan Media Sosial</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={izinWeb} onChange={(e) => setIzinWeb(e.target.checked)} className="w-4 h-4 accent-teal-700" />
              <span>Tampilkan Website</span>
            </label>
          </div>
        </div>

        {saveError && (
          <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{saveError}</p>
        )}

        <div className="space-y-2.5 pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="cursor-pointer w-full min-h-[48px] rounded-xl bg-teal-800 hover:bg-teal-900 disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>{submitting ? 'Menyimpan Perubahan...' : 'Simpan & Tayangkan Perubahan'}</span>
          </button>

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
