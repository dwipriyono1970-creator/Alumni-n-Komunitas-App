import React, { useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  ExternalLink,
  Globe,
  Handshake,
  Heart,
  Loader2,
  Lock,
  LogOut,
  Megaphone,
  MessageCircle,
  MessageSquare,
  PencilLine,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  AlumniRecord,
  AppConfig,
  AppStateData,
  ExternalMarketLink,
  KerjasamaStatus,
  MengenangPayload,
  MengenangRecord,
} from '../types';
import { compressImageToWebP } from '../utils/imageCompress';
import { ScrollableTabBar } from './ScrollableTabBar';

interface Admin1ViewProps {
  data: AppStateData;
  isLiveGas: boolean;
  adminPin: string | null;
  onLogin: (pin: string) => Promise<void>;
  onLogout: () => void;
  onBack: () => void;
  onApproveAlumni: (id: string) => Promise<void>;
  onRejectAlumni: (id: string) => Promise<void>;
  onEditAlumni: (
    id: string,
    updates: {
      nama: string;
      profesi: string;
      kotaKab: string;
      noWa: string;
      pinProfil?: string;
      fotoBase64?: string;
    }
  ) => Promise<void>;
  onUpdateKerjasamaStatus: (id: string, status: KerjasamaStatus) => Promise<void>;
  onDeleteRow: (
    sheet:
      | 'Data_Alumni'
      | 'Banner_Slider'
      | 'Pengumuman'
      | 'Kotak_Saran'
      | 'Kerjasama_Komunitas'
      | 'Mengenang_Wafat',
    id: string
  ) => Promise<void>;
  onActivateBanner: (id: string, urutan: number) => Promise<void>;
  onAddPengumuman: (judul: string, kategori: string, isi: string) => Promise<void>;
  onAddMengenang: (payload: MengenangPayload) => Promise<void>;
  onEditMengenang: (id: string, payload: MengenangPayload) => Promise<void>;
  onSaveConfig: (cfg: Partial<AppConfig>) => Promise<void>;
}

type Admin1Tab = 'alumni' | 'banner' | 'konten' | 'mengenang' | 'pasar' | 'kerjasama';

function formatRupiah(n: number): string {
  return new Intl.NumberFormat('id-ID').format(n);
}

function parseRupiahDigits(val: string): number {
  const digits = val.replace(/[^0-9]/g, '');
  return digits ? Number(digits) : 0;
}

function formatRupiahInput(val: string): string {
  const num = parseRupiahDigits(val);
  return num > 0 ? formatRupiah(num) : '';
}

export const Admin1View: React.FC<Admin1ViewProps> = ({
  data,
  isLiveGas,
  adminPin,
  onLogin,
  onLogout,
  onBack,
  onApproveAlumni,
  onRejectAlumni,
  onEditAlumni,
  onUpdateKerjasamaStatus,
  onDeleteRow,
  onActivateBanner,
  onAddPengumuman,
  onAddMengenang,
  onEditMengenang,
  onSaveConfig,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState<Admin1Tab>('alumni');
  const [busyId, setBusyId] = useState<string | null>(null);

  // Edit Alumni & Reset PIN modal state
  const [editingAlumni, setEditingAlumni] = useState<AlumniRecord | null>(null);
  const [editNama, setEditNama] = useState('');
  const [editProfesi, setEditProfesi] = useState('');
  const [editKota, setEditKota] = useState('');
  const [editWa, setEditWa] = useState('');
  const [editNewPin, setEditNewPin] = useState('');
  const [editFotoPreview, setEditFotoPreview] = useState('');
  const [editFotoBase64, setEditFotoBase64] = useState<string | undefined>(undefined);
  const [savingEdit, setSavingEdit] = useState(false);

  // Banner & tariff form (formatted with thousand dots: 50.000, 90.000, 150.000)
  const [slotCount, setSlotCount] = useState(String(data.config.banner_slot_count));
  const [tarif15, setTarif15] = useState(formatRupiah(data.config.tarif_15));
  const [tarif30, setTarif30] = useState(formatRupiah(data.config.tarif_30));
  const [tarif60, setTarif60] = useState(formatRupiah(data.config.tarif_60));
  const [waPengurus, setWaPengurus] = useState(data.config.wa_pengurus);
  const [savingCfg, setSavingCfg] = useState(false);

  // Pengumuman form
  const [infoTitle, setInfoTitle] = useState('');
  const [infoCat, setInfoCat] = useState('Info Pengurus');
  const [infoBody, setInfoBody] = useState('');
  const [addingInfo, setAddingInfo] = useState(false);

  // Sambungan Opsional ke Komunitas / Pasar Lebih Luas (dikontrol Pengurus)
  const [marketEnabled, setMarketEnabled] = useState<boolean>(
    Boolean(data.config.market_connect_enabled)
  );
  const [marketTitle, setMarketTitle] = useState<string>(
    data.config.market_connect_title || 'Jaringan Komunitas & Pasar Lebih Luas'
  );
  const [marketLinks, setMarketLinks] = useState<ExternalMarketLink[]>(
    Array.isArray(data.config.market_connect_links) ? data.config.market_connect_links : []
  );
  const [newLinkNama, setNewLinkNama] = useState('');
  const [newLinkKategori, setNewLinkKategori] = useState('Pasar UMKM');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [newLinkDesk, setNewLinkDesk] = useState('');
  const [savingMarket, setSavingMarket] = useState(false);

  // Mengenang / Anggota Wafat (ON/OFF + CRUD Admin 1)
  const [mengenangTitle, setMengenangTitle] = useState(
    data.config.mengenang_title || 'Mengenang · In Memoriam'
  );
  const [mengenangSubtitle, setMengenangSubtitle] = useState(
    data.config.mengenang_subtitle ||
      'Mendoakan dan mengenang kebaikan para sahabat, sesepuh, serta anggota keluarga besar yang telah mendahului kita.'
  );
  const [togglingMengenang, setTogglingMengenang] = useState(false);
  const [savingMengenangCfg, setSavingMengenangCfg] = useState(false);

  // Form tambah data Mengenang
  const [newMngNama, setNewMngNama] = useState('');
  const [newMngKet, setNewMngKet] = useState('');
  const [newMngTgl, setNewMngTgl] = useState('');
  const [newMngMakam, setNewMngMakam] = useState('');
  const [newMngDoa, setNewMngDoa] = useState('');
  const [newMngFotoPreview, setNewMngFotoPreview] = useState('');
  const [newMngFotoBase64, setNewMngFotoBase64] = useState<string | undefined>(undefined);
  const [addingMng, setAddingMng] = useState(false);

  // Modal edit data Mengenang + konfirmasi hapus 2 langkah
  const [editingMng, setEditingMng] = useState<MengenangRecord | null>(null);
  const [editMngNama, setEditMngNama] = useState('');
  const [editMngKet, setEditMngKet] = useState('');
  const [editMngTgl, setEditMngTgl] = useState('');
  const [editMngMakam, setEditMngMakam] = useState('');
  const [editMngDoa, setEditMngDoa] = useState('');
  const [editMngFotoPreview, setEditMngFotoPreview] = useState('');
  const [editMngFotoBase64, setEditMngFotoBase64] = useState<string | undefined>(undefined);
  const [editMngRemoveFoto, setEditMngRemoveFoto] = useState(false);
  const [savingEditMng, setSavingEditMng] = useState(false);
  const [confirmDeleteMngId, setConfirmDeleteMngId] = useState<string | null>(null);

  const isKomunitas = data.config.app_mode === 'komunitas';
  const memberLabel = isKomunitas ? 'Anggota' : 'Alumni';

  const openEditModal = (a: AlumniRecord) => {
    setEditingAlumni(a);
    setEditNama(a.nama);
    setEditProfesi(a.profesi);
    setEditKota(a.kotaKab);
    setEditWa(a.noWa);
    setEditNewPin('');
    setEditFotoPreview(a.fotoUrl || '');
    setEditFotoBase64(undefined);
  };

  const handleEditFotoChange = async (file: File | null) => {
    if (!file) return;
    try {
      const res = await compressImageToWebP(file, 720, 0.84);
      setEditFotoPreview(res.dataUrl);
      setEditFotoBase64(res.dataUrl);
    } catch {
      // ignore invalid file
    }
  };

  const handleSaveEditAlumni = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAlumni) return;
    setSavingEdit(true);
    try {
      await onEditAlumni(editingAlumni.id, {
        nama: editNama,
        profesi: editProfesi,
        kotaKab: editKota,
        noWa: editWa,
        pinProfil: editNewPin.trim() || undefined,
        fotoBase64: editFotoBase64,
      });
      setEditingAlumni(null);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      await onLogin(pinInput);
      setPinInput('');
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'PIN Admin 1 tidak valid.');
    } finally {
      setLoggingIn(false);
    }
  };

  if (!adminPin) {
    return (
      <div className="max-w-md mx-auto py-8">
        <form
          onSubmit={handleLoginSubmit}
          className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 space-y-5 shadow-sm"
        >
          <div className="space-y-1.5">
            <div className="w-11 h-11 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h1 className="text-lg font-extrabold text-stone-900 dark:text-white pt-1">
              Login Admin 1 — Pengurus
            </h1>
            <p className="text-xs text-stone-500 dark:text-zinc-400 leading-relaxed">
              Akses moderasi pendaftar alumni, bantuan edit &amp; reset PIN anggota, aktivasi banner &amp; kas, pengumuman, serta kerjasama komunitas.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
              PIN Pengurus (Admin 1)
            </label>
            <input
              type="password"
              inputMode="numeric"
              required
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Masukkan PIN Admin 1"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
            {!isLiveGas && (
              <p className="text-xs text-stone-500 dark:text-zinc-400 mt-1.5">
                Mode Demo Lokal: gunakan PIN <span className="font-mono font-bold text-stone-800 dark:text-zinc-200">111111</span>
              </p>
            )}
          </div>

          {loginError && (
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{loginError}</p>
          )}

          <div className="space-y-2.5">
            <button
              type="submit"
              disabled={loggingIn}
              className="cursor-pointer w-full min-h-[46px] rounded-xl bg-teal-800 hover:bg-teal-900 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              {loggingIn ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
              <span>Masuk Dashboard Pengurus</span>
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
  }

  const pendingAlumni = data.alumni.filter((a) => a.status === 'PENDING');
  const approvedAlumni = data.alumni.filter((a) => a.status === 'APPROVED');
  const pendingBanners = data.banners.filter((b) => b.status === 'PENDING');
  const activeBanners = data.banners.filter((b) => b.status === 'AKTIF');
  const totalKasBanner = activeBanners.reduce((acc, b) => acc + Number(b.nominalKas || 0), 0);
  const newKerjasamaCount = data.kerjasama.filter((k) => k.status === 'BARU').length;

  const handleSaveBannerSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCfg(true);
    try {
      await onSaveConfig({
        banner_slot_count: Number(slotCount),
        tarif_15: parseRupiahDigits(tarif15),
        tarif_30: parseRupiahDigits(tarif30),
        tarif_60: parseRupiahDigits(tarif60),
        wa_pengurus: waPengurus.replace(/[^0-9]/g, ''),
      });
    } finally {
      setSavingCfg(false);
    }
  };

  const handlePublishInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!infoTitle.trim() || !infoBody.trim()) return;
    setAddingInfo(true);
    try {
      await onAddPengumuman(infoTitle, infoCat, infoBody);
      setInfoTitle('');
      setInfoBody('');
    } finally {
      setAddingInfo(false);
    }
  };

  const handleAddMarketLink = () => {
    if (!newLinkNama.trim() || !newLinkUrl.trim()) return;
    const cleanedUrl = /^https?:\/\//i.test(newLinkUrl.trim())
      ? newLinkUrl.trim()
      : `https://${newLinkUrl.trim()}`;
    const nextItem: ExternalMarketLink = {
      id: `MKT-${Date.now()}`,
      nama: newLinkNama.trim(),
      kategori: newLinkKategori.trim() || 'Komunitas / Pasar',
      url: cleanedUrl,
      deskripsi: newLinkDesk.trim(),
    };
    setMarketLinks((prev) => [...prev, nextItem]);
    setNewLinkNama('');
    setNewLinkUrl('');
    setNewLinkDesk('');
  };

  const handleRemoveMarketLink = (id: string) => {
    setMarketLinks((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSaveMarketSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingMarket(true);
    try {
      await onSaveConfig({
        market_connect_enabled: marketEnabled,
        market_connect_title: marketTitle.trim() || 'Jaringan Komunitas & Pasar Lebih Luas',
        market_connect_links: marketLinks,
      });
    } finally {
      setSavingMarket(false);
    }
  };

  const handleToggleMengenang = async () => {
    setTogglingMengenang(true);
    try {
      await onSaveConfig({
        mengenang_enabled: !data.config.mengenang_enabled,
      });
    } finally {
      setTogglingMengenang(false);
    }
  };

  const handleSaveMengenangHeader = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingMengenangCfg(true);
    try {
      await onSaveConfig({
        mengenang_title: mengenangTitle.trim() || 'Mengenang · In Memoriam',
        mengenang_subtitle: mengenangSubtitle.trim(),
      });
    } finally {
      setSavingMengenangCfg(false);
    }
  };

  const handleNewMngFotoChange = async (file: File | null) => {
    if (!file) return;
    try {
      const res = await compressImageToWebP(file, 600, 0.84);
      setNewMngFotoPreview(res.dataUrl);
      setNewMngFotoBase64(res.dataUrl);
    } catch {
      // ignore invalid image
    }
  };

  const handleAddMengenangSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMngNama.trim()) return;
    setAddingMng(true);
    try {
      await onAddMengenang({
        nama: newMngNama,
        keterangan: newMngKet,
        tanggalWafat: newMngTgl,
        tempatMakam: newMngMakam,
        pesanDoa: newMngDoa,
        fotoBase64: newMngFotoBase64,
      });
      setNewMngNama('');
      setNewMngKet('');
      setNewMngTgl('');
      setNewMngMakam('');
      setNewMngDoa('');
      setNewMngFotoPreview('');
      setNewMngFotoBase64(undefined);
    } finally {
      setAddingMng(false);
    }
  };

  const openEditMengenangModal = (item: MengenangRecord) => {
    setEditingMng(item);
    setEditMngNama(item.nama);
    setEditMngKet(item.keterangan);
    setEditMngTgl(item.tanggalWafat);
    setEditMngMakam(item.tempatMakam);
    setEditMngDoa(item.pesanDoa);
    setEditMngFotoPreview(item.fotoUrl || '');
    setEditMngFotoBase64(undefined);
    setEditMngRemoveFoto(false);
  };

  const handleEditMngFotoChange = async (file: File | null) => {
    if (!file) return;
    try {
      const res = await compressImageToWebP(file, 600, 0.84);
      setEditMngFotoPreview(res.dataUrl);
      setEditMngFotoBase64(res.dataUrl);
      setEditMngRemoveFoto(false);
    } catch {
      // ignore invalid image
    }
  };

  const handleSaveEditMengenang = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMng || !editMngNama.trim()) return;
    setSavingEditMng(true);
    try {
      await onEditMengenang(editingMng.id, {
        nama: editMngNama,
        keterangan: editMngKet,
        tanggalWafat: editMngTgl,
        tempatMakam: editMngMakam,
        pesanDoa: editMngDoa,
        fotoBase64: editMngFotoBase64,
        removeFoto: editMngRemoveFoto,
      });
      setEditingMng(null);
    } finally {
      setSavingEditMng(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-teal-800 dark:text-teal-400">
            Admin 1 · Pengurus Alumni
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 dark:text-white mt-0.5">
            Moderasi &amp; Manajemen Konten
          </h1>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={onBack}
            className="cursor-pointer inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl border border-stone-200 dark:border-zinc-700 text-xs font-semibold text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="cursor-pointer inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl border border-stone-200 dark:border-zinc-700 text-xs font-semibold text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-4">
          <p className="text-xs text-stone-500 dark:text-zinc-400">{memberLabel} Aktif</p>
          <p className="text-2xl font-extrabold tabular-nums text-stone-900 dark:text-white mt-1">
            {approvedAlumni.length}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-4">
          <p className="text-xs text-stone-500 dark:text-zinc-400">Menunggu Moderasi</p>
          <p className="text-2xl font-extrabold tabular-nums text-amber-600 dark:text-amber-400 mt-1">
            {pendingAlumni.length}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-4">
          <p className="text-xs text-stone-500 dark:text-zinc-400">Kerjasama Baru</p>
          <p className="text-2xl font-extrabold tabular-nums text-teal-800 dark:text-teal-400 mt-1">
            {newKerjasamaCount}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-4">
          <p className="text-xs text-stone-500 dark:text-zinc-400">Kas Banner Aktif</p>
          <p className="text-lg font-extrabold tabular-nums text-stone-900 dark:text-white mt-1.5">
            Rp {formatRupiah(totalKasBanner)}
          </p>
        </div>
      </div>

      {/* Slider Tab dengan Tombol Panah Kiri / Kanan agar nyaman di HP */}
      <ScrollableTabBar<Admin1Tab>
        activeTab={tab}
        onSelect={setTab}
        ariaLabel="Menu Admin 1 Pengurus"
        tabs={[
          {
            id: 'alumni',
            label: `${memberLabel} (${pendingAlumni.length})`,
            icon: <Users className="w-3.5 h-3.5" />,
          },
          {
            id: 'banner',
            label: `Banner & Kas (${pendingBanners.length})`,
            icon: <Megaphone className="w-3.5 h-3.5" />,
          },
          {
            id: 'konten',
            label: 'Pengumuman & Saran',
            icon: <MessageSquare className="w-3.5 h-3.5" />,
          },
          {
            id: 'mengenang',
            label: `Mengenang (${data.mengenang.length})`,
            icon: <Heart className="w-3.5 h-3.5" />,
          },
          {
            id: 'pasar',
            label: `Pasar & Jaringan (${marketLinks.length})`,
            icon: <Globe className="w-3.5 h-3.5" />,
          },
          {
            id: 'kerjasama',
            label: `Kerjasama (${data.kerjasama.length})`,
            icon: <Handshake className="w-3.5 h-3.5" />,
          },
        ]}
      />

      {tab === 'alumni' && (
        <div className="space-y-5">
          <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 space-y-3">
            <h2 className="text-sm font-bold text-stone-900 dark:text-white">
              Antrean Moderasi Pendaftar Baru ({pendingAlumni.length})
            </h2>

            {pendingAlumni.length === 0 ? (
              <p className="text-xs text-stone-500 dark:text-zinc-400 py-3">
                Tidak ada pendaftaran alumni yang menunggu persetujuan.
              </p>
            ) : (
              <div className="divide-y divide-stone-100 dark:divide-zinc-800">
                {pendingAlumni.map((a) => (
                  <div key={a.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <p className="text-sm font-bold text-stone-900 dark:text-white">{a.nama}</p>
                      <p className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums">
                        {isKomunitas
                          ? `${a.kategoriProfesi} · ${a.profesi} · ${a.kotaKab}`
                          : `${a.kelas1} · ${a.kelas2} · ${a.kelas3} · ${a.profesi} · ${a.kotaKab}`}
                      </p>
                      {a.alamatPrivat && (
                        <p className="text-xs text-stone-500 dark:text-zinc-400">
                          Alamat Privat (hanya pengurus): {a.alamatPrivat}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === a.id}
                        onClick={async () => {
                          setBusyId(a.id);
                          try {
                            await onApproveAlumni(a.id);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="cursor-pointer inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Setujui</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === a.id}
                        onClick={async () => {
                          setBusyId(a.id);
                          try {
                            await onRejectAlumni(a.id);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="cursor-pointer inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Tolak</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 space-y-3">
            <div>
              <h2 className="text-sm font-bold text-stone-900 dark:text-white">
                Direktori Alumni Aktif ({approvedAlumni.length})
              </h2>
              <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
                Pengurus dapat membantu mengubah foto/data atau mereset PIN Pribadi anggota yang lupa PIN.
              </p>
            </div>
            <div className="divide-y divide-stone-100 dark:divide-zinc-800 max-h-[420px] overflow-y-auto">
              {approvedAlumni.map((a) => (
                <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-stone-900 dark:text-white truncate">
                      {a.nama}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-zinc-400 truncate">
                      {isKomunitas
                        ? `${a.kategoriProfesi} · ${a.profesi} · ${a.kotaKab}`
                        : `${a.kelas3} · ${a.profesi} · ${a.kotaKab}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(a)}
                      className="cursor-pointer inline-flex items-center gap-1 min-h-[38px] px-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/70 text-xs font-semibold"
                    >
                      <PencilLine className="w-3.5 h-3.5" />
                      <span>Edit / PIN</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === a.id}
                      onClick={async () => {
                        setBusyId(a.id);
                        try {
                          await onDeleteRow('Data_Alumni', a.id);
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="cursor-pointer inline-flex items-center gap-1 min-h-[38px] px-3 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'banner' && (
        <div className="space-y-5">
          <form
            onSubmit={handleSaveBannerSettings}
            className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 space-y-4"
          >
            <div>
              <h2 className="text-sm font-bold text-stone-900 dark:text-white">
                Pengaturan Slot Slider &amp; Tarif Paket Kas Alumni
              </h2>
              <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
                Rekomendasi gambar banner slider: <strong>Lebar 1200 × Tinggi 600 px</strong> (mendatar / lanskap 2:1).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-600 dark:text-zinc-400 mb-1">
                  Jumlah Slide Aktif
                </label>
                <select
                  value={slotCount}
                  onChange={(e) => setSlotCount(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm font-semibold"
                >
                  <option value="3">3 Slide</option>
                  <option value="4">4 Slide</option>
                  <option value="5">5 Slide</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 dark:text-zinc-400 mb-1">
                  Tarif 15 Hari (Rp)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={tarif15}
                  onChange={(e) => setTarif15(formatRupiahInput(e.target.value))}
                  placeholder="50.000"
                  className="w-full min-h-[44px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 dark:text-zinc-400 mb-1">
                  Tarif 30 Hari (Rp)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={tarif30}
                  onChange={(e) => setTarif30(formatRupiahInput(e.target.value))}
                  placeholder="90.000"
                  className="w-full min-h-[44px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 dark:text-zinc-400 mb-1">
                  Tarif 60 Hari (Rp)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={tarif60}
                  onChange={(e) => setTarif60(formatRupiahInput(e.target.value))}
                  placeholder="150.000"
                  className="w-full min-h-[44px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 dark:text-zinc-400 mb-1">
                  WA Bendahara
                </label>
                <input
                  type="tel"
                  value={waPengurus}
                  onChange={(e) => setWaPengurus(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm font-mono"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="submit"
                disabled={savingCfg}
                className="cursor-pointer min-h-[44px] px-5 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                {savingCfg && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Simpan Pengaturan Slider &amp; Tarif</span>
              </button>

              <button
                type="button"
                onClick={onBack}
                className="cursor-pointer min-h-[44px] px-5 rounded-xl border border-stone-200 dark:border-zinc-700 text-stone-700 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali</span>
              </button>
            </div>
          </form>

          <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 space-y-3">
            <h2 className="text-sm font-bold text-stone-900 dark:text-white">
              Pengajuan Banner Menunggu Aktivasi ({pendingBanners.length})
            </h2>
            {pendingBanners.length === 0 ? (
              <p className="text-xs text-stone-500 dark:text-zinc-400 py-2">
                Belum ada pengajuan banner baru.
              </p>
            ) : (
              <div className="divide-y divide-stone-100 dark:divide-zinc-800">
                {pendingBanners.map((b) => (
                  <div key={b.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-stone-900 dark:text-white">{b.judul}</p>
                      <p className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums">
                        {b.namaPemasang || 'Alumni'} · Paket {b.paketDurasi} · Kas Rp {formatRupiah(b.nominalKas)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={async () => {
                          setBusyId(b.id);
                          try {
                            await onActivateBanner(b.id, 1);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="cursor-pointer inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Aktifkan Tayang</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={async () => {
                          setBusyId(b.id);
                          try {
                            await onDeleteRow('Banner_Slider', b.id);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="cursor-pointer inline-flex items-center gap-1 min-h-[40px] px-3 rounded-xl border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs font-semibold"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 space-y-3">
            <h2 className="text-sm font-bold text-stone-900 dark:text-white">
              Banner Aktif ({activeBanners.length})
            </h2>
            <div className="divide-y divide-stone-100 dark:divide-zinc-800">
              {activeBanners.map((b) => (
                <div key={b.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-stone-900 dark:text-white truncate">
                      #{b.urutan} · {b.judul}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums">
                      {b.paketDurasi} · Berakhir {b.tglSelesai || 'Tanpa batas'} · Kas Rp {formatRupiah(b.nominalKas)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteRow('Banner_Slider', b.id)}
                    className="cursor-pointer inline-flex items-center gap-1 min-h-[38px] px-3 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'konten' && (
        <div className="space-y-5">
          <form
            onSubmit={handlePublishInfo}
            className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 space-y-3.5"
          >
            <h2 className="text-sm font-bold text-stone-900 dark:text-white">
              Terbitkan Pengumuman Baru
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={infoTitle}
                onChange={(e) => setInfoTitle(e.target.value)}
                placeholder="Judul pengumuman *"
                className="sm:col-span-2 min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
              />
              <select
                value={infoCat}
                onChange={(e) => setInfoCat(e.target.value)}
                className="min-h-[44px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
              >
                <option value="Info Pengurus">Info Pengurus</option>
                <option value="Reuni & Silaturahmi">Reuni &amp; Silaturahmi</option>
                <option value="Laporan Kas Alumni">Laporan Kas Alumni</option>
                <option value="Bakti Sosial">Bakti Sosial</option>
              </select>
            </div>
            <textarea
              rows={3}
              required
              value={infoBody}
              onChange={(e) => setInfoBody(e.target.value)}
              placeholder="Isi pengumuman..."
              className="w-full p-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
            />
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="submit"
                disabled={addingInfo}
                className="cursor-pointer min-h-[44px] px-5 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold inline-flex items-center justify-center gap-2"
              >
                {addingInfo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                <span>Publikasikan Pengumuman</span>
              </button>
              <button
                type="button"
                onClick={onBack}
                className="cursor-pointer min-h-[44px] px-5 rounded-xl border border-stone-200 dark:border-zinc-700 text-stone-700 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800 text-xs font-semibold inline-flex items-center justify-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali</span>
              </button>
            </div>
          </form>

          <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 space-y-3">
            <h2 className="text-sm font-bold text-stone-900 dark:text-white">
              Saran Masuk ({data.saran.length})
            </h2>
            {data.saran.length === 0 ? (
              <p className="text-xs text-stone-500 dark:text-zinc-400">Belum ada saran masuk.</p>
            ) : (
              <div className="divide-y divide-stone-100 dark:divide-zinc-800">
                {data.saran.map((s) => (
                  <div key={s.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-xs text-stone-500 dark:text-zinc-400">
                        <strong className="text-stone-800 dark:text-zinc-200">{s.nama}</strong> · {s.kategori} · {s.tanggal}
                      </p>
                      <p className="text-sm text-stone-700 dark:text-zinc-300">{s.isi}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteRow('Kotak_Saran', s.id)}
                      className="cursor-pointer min-h-[38px] px-2.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold shrink-0"
                    >
                      Hapus
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'mengenang' && (
        <div className="space-y-5">
          {/* KARTU 1: SAKLAR ON/OFF & JUDUL HALAMAN MENGENANG */}
          <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-100 dark:border-zinc-800">
              <div className="space-y-1">
                <h2 className="text-sm font-bold text-stone-900 dark:text-white flex items-center gap-2">
                  <Heart className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>Fitur Daftar Mengenang (Anggota / Warga Wafat)</span>
                </h2>
                <p className="text-xs text-stone-500 dark:text-zinc-400 leading-relaxed">
                  Aktifkan (ON) agar menu &amp; halaman Mengenang tampil di aplikasi untuk mendoakan anggota alumni, warga, atau jamaah yang telah wafat. Matikan (OFF) jika komunitas belum memerlukannya.
                </p>
              </div>

              <button
                type="button"
                disabled={togglingMengenang}
                onClick={handleToggleMengenang}
                className={`cursor-pointer shrink-0 min-h-[44px] px-4 rounded-xl text-xs font-bold border inline-flex items-center justify-center gap-2 transition-colors ${
                  data.config.mengenang_enabled
                    ? 'bg-teal-800 border-teal-800 text-white hover:bg-teal-900'
                    : 'bg-stone-100 dark:bg-zinc-800 border-stone-300 dark:border-zinc-700 text-stone-700 dark:text-zinc-300 hover:bg-stone-200 dark:hover:bg-zinc-700'
                }`}
              >
                {togglingMengenang && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {data.config.mengenang_enabled
                    ? 'Status: ON (Tampil di App)'
                    : 'Status: OFF (Disembunyikan)'}
                </span>
              </button>
            </div>

            <form onSubmit={handleSaveMengenangHeader} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-600 dark:text-zinc-400 mb-1">
                    Judul Halaman Mengenang
                  </label>
                  <input
                    type="text"
                    value={mengenangTitle}
                    onChange={(e) => setMengenangTitle(e.target.value)}
                    placeholder="Mengenang · In Memoriam"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600 dark:text-zinc-400 mb-1">
                    Kalimat Pengantar / Doa Pembuka
                  </label>
                  <input
                    type="text"
                    value={mengenangSubtitle}
                    onChange={(e) => setMengenangSubtitle(e.target.value)}
                    placeholder="Mendoakan dan mengenang kebaikan para sahabat..."
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={savingMengenangCfg}
                className="cursor-pointer min-h-[40px] px-4 rounded-xl bg-stone-900 dark:bg-zinc-700 hover:bg-stone-800 text-white text-xs font-semibold inline-flex items-center gap-2"
              >
                {savingMengenangCfg ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>Simpan Judul &amp; Pengantar</span>
              </button>
            </form>
          </div>

          {/* KARTU 2: FORM TAMBAH DATA ANGGOTA WAFAT (CREATE) */}
          <form
            onSubmit={handleAddMengenangSubmit}
            className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 space-y-4"
          >
            <div>
              <h2 className="text-sm font-bold text-stone-900 dark:text-white">
                Tambah Data Mengenang Baru
              </h2>
              <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
                Hanya pengurus (Admin 1) yang dapat menginput, mengubah, dan menghapus daftar mengenang.
              </p>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="w-14 h-16 rounded-xl overflow-hidden bg-stone-100 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 shrink-0 flex items-center justify-center">
                {newMngFotoPreview ? (
                  <img
                    src={newMngFotoPreview}
                    alt="Preview"
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <Heart className="w-5 h-5 text-stone-400" />
                )}
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold">
                    <Camera className="w-3.5 h-3.5" />
                    <span>Pilih Foto (Opsional)</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleNewMngFotoChange(e.target.files?.[0] || null)}
                    />
                  </label>
                  {newMngFotoPreview && (
                    <button
                      type="button"
                      onClick={() => {
                        setNewMngFotoPreview('');
                        setNewMngFotoBase64(undefined);
                      }}
                      className="cursor-pointer min-h-[38px] px-3 rounded-xl border border-stone-200 dark:border-zinc-700 text-xs font-semibold text-stone-600 dark:text-zinc-300"
                    >
                      Hapus Foto
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-stone-500 dark:text-zinc-400">
                  Foto opsional — otomatis dikompres agar ringan dimuat.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-600 dark:text-zinc-400 mb-1">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  required
                  value={newMngNama}
                  onChange={(e) => setNewMngNama(e.target.value)}
                  placeholder="Contoh: Alm. H. Ahmad Fauzi"
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 dark:text-zinc-400 mb-1">
                  Angkatan / Kelas / RT-RW / Majelis
                </label>
                <input
                  type="text"
                  value={newMngKet}
                  onChange={(e) => setNewMngKet(e.target.value)}
                  placeholder="Contoh: Kelas 3-A1-2 / Warga RT 04 RW 02"
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 dark:text-zinc-400 mb-1">
                  Tanggal / Tahun Wafat
                </label>
                <input
                  type="text"
                  value={newMngTgl}
                  onChange={(e) => setNewMngTgl(e.target.value)}
                  placeholder="Contoh: 14 Maret 2025"
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 dark:text-zinc-400 mb-1">
                  Lokasi Pemakaman (Opsional)
                </label>
                <input
                  type="text"
                  value={newMngMakam}
                  onChange={(e) => setNewMngMakam(e.target.value)}
                  placeholder="Contoh: TPU Tanah Kusir, Jakarta Selatan"
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 dark:text-zinc-400 mb-1">
                Kenangan Singkat / Doa (Opsional)
              </label>
              <textarea
                rows={3}
                value={newMngDoa}
                onChange={(e) => setNewMngDoa(e.target.value)}
                placeholder="Tulis kenangan baik atau doa untuk almarhum/almarhumah..."
                className="w-full p-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="submit"
                disabled={addingMng || !newMngNama.trim()}
                className="cursor-pointer min-h-[44px] px-5 rounded-xl bg-teal-800 hover:bg-teal-900 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-2"
              >
                {addingMng ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                <span>Simpan ke Daftar Mengenang</span>
              </button>
              <button
                type="button"
                onClick={onBack}
                className="cursor-pointer min-h-[44px] px-5 rounded-xl border border-stone-200 dark:border-zinc-700 text-stone-700 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800 text-xs font-semibold inline-flex items-center justify-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali</span>
              </button>
            </div>
          </form>

          {/* KARTU 3: DAFTAR DATA MENGENANG (READ + EDIT + DELETE) */}
          <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 space-y-3">
            <h2 className="text-sm font-bold text-stone-900 dark:text-white">
              Daftar Anggota / Warga yang Dikenang ({data.mengenang.length})
            </h2>
            {data.mengenang.length === 0 ? (
              <p className="text-xs text-stone-500 dark:text-zinc-400 py-3">
                Belum ada data mengenang. Tambahkan melalui formulir di atas.
              </p>
            ) : (
              <div className="divide-y divide-stone-100 dark:divide-zinc-800">
                {data.mengenang.map((item) => (
                  <div
                    key={item.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-11 h-12 rounded-lg overflow-hidden bg-stone-100 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 shrink-0 flex items-center justify-center">
                        {item.fotoUrl ? (
                          <img
                            src={item.fotoUrl}
                            alt={item.nama}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-top"
                          />
                        ) : (
                          <Heart className="w-4 h-4 text-stone-400" />
                        )}
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm font-bold text-stone-900 dark:text-white truncate">
                          {item.nama}
                        </p>
                        <p className="text-xs text-stone-500 dark:text-zinc-400">
                          {[item.keterangan, item.tanggalWafat ? `Wafat: ${item.tanggalWafat}` : '']
                            .filter(Boolean)
                            .join(' · ') || 'Data mengenang'}
                        </p>
                        {item.tempatMakam && (
                          <p className="text-xs text-stone-500 dark:text-zinc-400">
                            Makam: {item.tempatMakam}
                          </p>
                        )}
                        {item.pesanDoa && (
                          <p className="text-xs text-stone-600 dark:text-zinc-300 line-clamp-2 pt-0.5">
                            &ldquo;{item.pesanDoa}&rdquo;
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 self-start sm:self-center">
                      <button
                        type="button"
                        onClick={() => openEditMengenangModal(item)}
                        className="cursor-pointer inline-flex items-center gap-1 min-h-[38px] px-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/70 text-xs font-semibold"
                      >
                        <PencilLine className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>

                      {confirmDeleteMngId === item.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={async () => {
                              setBusyId(item.id);
                              try {
                                await onDeleteRow('Mengenang_Wafat', item.id);
                                setConfirmDeleteMngId(null);
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="cursor-pointer min-h-[38px] px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                          >
                            {busyId === item.id ? '...' : 'Yakin Hapus'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteMngId(null)}
                            className="cursor-pointer min-h-[38px] px-2.5 rounded-lg border border-stone-200 dark:border-zinc-700 text-xs font-semibold text-stone-600 dark:text-zinc-300"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteMngId(item.id)}
                          className="cursor-pointer inline-flex items-center gap-1 min-h-[38px] px-3 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'pasar' && (
        <form
          onSubmit={handleSaveMarketSettings}
          className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-100 dark:border-zinc-800">
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-stone-900 dark:text-white">
                Sambungan Opsional ke Komunitas &amp; Pasar Lebih Luas
              </h2>
              <p className="text-xs text-stone-500 dark:text-zinc-400 leading-relaxed">
                Bersifat opsional tergantung kebijakan pengurus. Jika diaktifkan, tautan komunitas atau pasar lain di bawah ini akan tampil sebagai tombol jaringan di Direktori &amp; halaman Tentang.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setMarketEnabled((v) => !v)}
              className={`cursor-pointer shrink-0 min-h-[42px] px-4 rounded-xl text-xs font-bold border transition-colors ${
                marketEnabled
                  ? 'bg-teal-800 border-teal-800 text-white'
                  : 'bg-stone-100 dark:bg-zinc-800 border-stone-300 dark:border-zinc-700 text-stone-700 dark:text-zinc-300'
              }`}
            >
              {marketEnabled ? 'Status: AKTIF (Terhubung)' : 'Status: NONAKTIF (Internal Saja)'}
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300">
              Judul Bagian Jaringan di Aplikasi
            </label>
            <input
              type="text"
              value={marketTitle}
              onChange={(e) => setMarketTitle(e.target.value)}
              placeholder="Jaringan Komunitas & Pasar Lebih Luas"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
            />
          </div>

          {/* Daftar Tautan Terdaftar */}
          <div className="space-y-2.5">
            <p className="text-xs font-bold text-stone-800 dark:text-zinc-200">
              Daftar Link Komunitas / Pasar Terhubung ({marketLinks.length})
            </p>
            {marketLinks.length === 0 ? (
              <p className="text-xs text-stone-500 dark:text-zinc-400 py-2">
                Belum ada tautan komunitas atau pasar tambahan.
              </p>
            ) : (
              <div className="divide-y divide-stone-100 dark:divide-zinc-800 rounded-xl border border-stone-200 dark:border-zinc-800 overflow-hidden">
                {marketLinks.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 bg-stone-50/70 dark:bg-zinc-950/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-stone-900 dark:text-white">
                          {item.nama}
                        </span>
                        <span className="text-[11px] font-semibold text-teal-800 dark:text-teal-400">
                          · {item.kategori}
                        </span>
                      </div>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-stone-500 dark:text-zinc-400 hover:text-teal-700 inline-flex items-center gap-1 break-all"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span>{item.url}</span>
                      </a>
                      {item.deskripsi && (
                        <p className="text-xs text-stone-600 dark:text-zinc-300">{item.deskripsi}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveMarketLink(item.id)}
                      className="cursor-pointer self-start sm:self-center min-h-[36px] px-3 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold inline-flex items-center gap-1 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Form Tambah Link Baru */}
          <div className="rounded-2xl border border-dashed border-stone-300 dark:border-zinc-700 bg-stone-50/70 dark:bg-zinc-950/50 p-4 space-y-3">
            <p className="text-xs font-bold text-stone-800 dark:text-zinc-200">
              Tambah Tautan Komunitas / Pasar Baru
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={newLinkNama}
                onChange={(e) => setNewLinkNama(e.target.value)}
                placeholder="Nama Komunitas / Pasar (mis. Pasar UMKM Tangerang)"
                className="min-h-[42px] px-3.5 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 text-sm"
              />
              <input
                type="text"
                value={newLinkKategori}
                onChange={(e) => setNewLinkKategori(e.target.value)}
                placeholder="Kategori / Wilayah (mis. Pasar UMKM / Alumni Wilayah)"
                className="min-h-[42px] px-3.5 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 text-sm"
              />
              <input
                type="url"
                value={newLinkUrl}
                onChange={(e) => setNewLinkUrl(e.target.value)}
                placeholder="Link Tujuan (https://...)"
                className="sm:col-span-2 min-h-[42px] px-3.5 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 text-sm"
              />
              <input
                type="text"
                value={newLinkDesk}
                onChange={(e) => setNewLinkDesk(e.target.value)}
                placeholder="Keterangan singkat (opsional)"
                className="sm:col-span-2 min-h-[42px] px-3.5 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 text-sm"
              />
            </div>
            <button
              type="button"
              onClick={handleAddMarketLink}
              disabled={!newLinkNama.trim() || !newLinkUrl.trim()}
              className="cursor-pointer min-h-[40px] px-4 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-stone-950 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambahkan ke Daftar</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="submit"
              disabled={savingMarket}
              className="cursor-pointer min-h-[44px] px-5 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold inline-flex items-center justify-center gap-2"
            >
              {savingMarket ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Simpan Pengaturan Jaringan &amp; Pasar</span>
            </button>
            <button
              type="button"
              onClick={onBack}
              className="cursor-pointer min-h-[44px] px-5 rounded-xl border border-stone-200 dark:border-zinc-700 text-stone-700 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800 text-xs font-semibold inline-flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali</span>
            </button>
          </div>
        </form>
      )}

      {tab === 'kerjasama' && (
        <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 space-y-4">
          <div>
            <h2 className="text-sm font-bold text-stone-900 dark:text-white">
              Usulan Kerjasama Komunitas Lain ({data.kerjasama.length})
            </h2>
            <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
              Daftar komunitas lain yang diajukan anggota. Tampil juga di Dashboard Admin 2 (Tim App).
            </p>
          </div>

          {data.kerjasama.length === 0 ? (
            <p className="text-xs text-stone-500 dark:text-zinc-400 py-4">
              Belum ada usulan kerjasama komunitas yang masuk.
            </p>
          ) : (
            <div className="divide-y divide-stone-100 dark:divide-zinc-800">
              {data.kerjasama.map((k) => {
                const cleanWa = k.noWa.replace(/[^0-9]/g, '');
                return (
                  <div key={k.id} className="py-4 space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-stone-900 dark:text-white">
                            {k.namaKomunitas}
                          </h3>
                          <span className="text-[11px] font-semibold text-teal-800 dark:text-teal-400">
                            · {k.bidangKomunitas}
                          </span>
                        </div>
                        <p className="text-xs text-stone-500 dark:text-zinc-400">
                          Pengusul: <strong className="text-stone-800 dark:text-zinc-200">{k.namaPengusul}</strong> · {k.tanggal}
                        </p>
                        <p className="text-sm text-stone-700 dark:text-zinc-200 font-medium pt-1">
                          Usulan: {k.bentukKerjasama}
                        </p>
                        {k.catatan && (
                          <p className="text-xs text-stone-500 dark:text-zinc-400 leading-relaxed">
                            Catatan: {k.catatan}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <select
                          value={k.status}
                          onChange={(e) =>
                            onUpdateKerjasamaStatus(k.id, e.target.value as KerjasamaStatus)
                          }
                          aria-label="Ubah status kerjasama"
                          className="cursor-pointer min-h-[38px] px-2.5 rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-800 text-xs font-semibold"
                        >
                          <option value="BARU">Status: BARU</option>
                          <option value="DITINDAKLANJUTI">Status: DITINDAKLANJUTI</option>
                          <option value="SELESAI">Status: SELESAI</option>
                        </select>

                        {cleanWa && (
                          <a
                            href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
                              `Assalamualaikum ${k.namaPengusul}, kami Pengurus menindaklanjuti usulan kerjasama komunitas ${k.namaKomunitas}.`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="cursor-pointer inline-flex items-center gap-1 min-h-[38px] px-3 rounded-lg bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WA</span>
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() => onDeleteRow('Kerjasama_Komunitas', k.id)}
                          className="cursor-pointer min-h-[38px] px-2.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Modal Edit Alumni & Reset PIN oleh Admin 1 */}
      {editingAlumni && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setEditingAlumni(null)}
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveEditAlumni}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-stone-900 dark:text-white">
                Edit Data &amp; Reset PIN Anggota
              </h3>
              <button
                type="button"
                onClick={() => setEditingAlumni(null)}
                className="cursor-pointer min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-stone-500 hover:bg-stone-100 dark:hover:bg-zinc-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="w-16 aspect-[9/16] rounded-xl overflow-hidden bg-stone-200 dark:bg-zinc-800 border border-amber-400/70 shrink-0">
                {editFotoPreview ? (
                  <img
                    src={editFotoPreview}
                    alt={editNama}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                ) : null}
              </div>
              <div className="space-y-1.5">
                <label className="cursor-pointer inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold">
                  <Camera className="w-3.5 h-3.5" />
                  <span>Ganti Foto dari Galeri</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleEditFotoChange(e.target.files?.[0] || null)}
                  />
                </label>
                <p className="text-[11px] text-stone-500 dark:text-zinc-400">
                  Ideal: 720 × 1280 px (rasio 9:16)
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-600 dark:text-zinc-400 mb-1">Nama</label>
                <input
                  type="text"
                  required
                  value={editNama}
                  onChange={(e) => setEditNama(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 dark:text-zinc-400 mb-1">Profesi</label>
                <input
                  type="text"
                  required
                  value={editProfesi}
                  onChange={(e) => setEditProfesi(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-600 dark:text-zinc-400 mb-1">Kota/Kab</label>
                  <input
                    type="text"
                    required
                    value={editKota}
                    onChange={(e) => setEditKota(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600 dark:text-zinc-400 mb-1">No WA</label>
                  <input
                    type="tel"
                    required
                    value={editWa}
                    onChange={(e) => setEditWa(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-amber-700 dark:text-amber-400 mb-1">
                  Reset PIN Pribadi Anggota (Opsional, 4–6 angka)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={editNewPin}
                  onChange={(e) => setEditNewPin(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="Kosongkan jika PIN tidak diubah"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-amber-300 dark:border-amber-700 text-sm font-mono tracking-widest"
                />
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="submit"
                disabled={savingEdit}
                className="cursor-pointer w-full min-h-[44px] rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-bold inline-flex items-center justify-center gap-2"
              >
                {savingEdit ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>Simpan Perubahan Anggota</span>
              </button>
              <button
                type="button"
                onClick={() => setEditingAlumni(null)}
                className="cursor-pointer w-full min-h-[42px] rounded-xl border border-stone-200 dark:border-zinc-700 text-stone-700 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800 text-xs font-semibold inline-flex items-center justify-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Edit Data Mengenang oleh Admin 1 */}
      {editingMng && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setEditingMng(null)}
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveEditMengenang}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-stone-900 dark:text-white">
                Edit Data Mengenang
              </h3>
              <button
                type="button"
                onClick={() => setEditingMng(null)}
                className="cursor-pointer min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-stone-500 hover:bg-stone-100 dark:hover:bg-zinc-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="w-14 h-16 rounded-xl overflow-hidden bg-stone-100 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 shrink-0 flex items-center justify-center">
                {editMngFotoPreview && !editMngRemoveFoto ? (
                  <img
                    src={editMngFotoPreview}
                    alt={editMngNama}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <Heart className="w-5 h-5 text-stone-400" />
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="cursor-pointer inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold">
                  <Camera className="w-3.5 h-3.5" />
                  <span>Ganti Foto</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleEditMngFotoChange(e.target.files?.[0] || null)}
                  />
                </label>
                {editMngFotoPreview && !editMngRemoveFoto && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditMngRemoveFoto(true);
                      setEditMngFotoBase64(undefined);
                    }}
                    className="cursor-pointer min-h-[38px] px-3 rounded-xl border border-stone-200 dark:border-zinc-700 text-xs font-semibold text-stone-600 dark:text-zinc-300"
                  >
                    Hapus Foto
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-600 dark:text-zinc-400 mb-1">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  required
                  value={editMngNama}
                  onChange={(e) => setEditMngNama(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 dark:text-zinc-400 mb-1">
                  Angkatan / Kelas / RT-RW / Majelis
                </label>
                <input
                  type="text"
                  value={editMngKet}
                  onChange={(e) => setEditMngKet(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-600 dark:text-zinc-400 mb-1">
                    Tanggal / Tahun Wafat
                  </label>
                  <input
                    type="text"
                    value={editMngTgl}
                    onChange={(e) => setEditMngTgl(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600 dark:text-zinc-400 mb-1">
                    Lokasi Pemakaman
                  </label>
                  <input
                    type="text"
                    value={editMngMakam}
                    onChange={(e) => setEditMngMakam(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 dark:text-zinc-400 mb-1">
                  Kenangan Singkat / Doa
                </label>
                <textarea
                  rows={3}
                  value={editMngDoa}
                  onChange={(e) => setEditMngDoa(e.target.value)}
                  className="w-full p-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
                />
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="submit"
                disabled={savingEditMng}
                className="cursor-pointer w-full min-h-[44px] rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-bold inline-flex items-center justify-center gap-2"
              >
                {savingEditMng ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>Simpan Perubahan</span>
              </button>
              <button
                type="button"
                onClick={() => setEditingMng(null)}
                className="cursor-pointer w-full min-h-[42px] rounded-xl border border-stone-200 dark:border-zinc-700 text-stone-700 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800 text-xs font-semibold inline-flex items-center justify-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
