import React, { useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Check,
  Code2,
  Copy,
  Download,
  FileText,
  GraduationCap,
  Handshake,
  ImagePlus,
  Loader2,
  Lock,
  LogOut,
  Megaphone,
  MessageCircle,
  Play,
  RefreshCw,
  Save,
  Sliders,
  Users,
  Wifi,
} from 'lucide-react';
import gasCodeSource from '../../gas/Code.gs?raw';
import { ARCHITECTURE_FIX_LOG } from '../data/masterData';
import { getGasApiUrl, setGasApiUrl, testGasConnection } from '../services/gasClient';
import type {
  AppConfig,
  AppMode,
  BannerAdminPayload,
  BannerRecord,
  KerjasamaRecord,
  KerjasamaStatus,
} from '../types';
import { compressImageToWebP } from '../utils/imageCompress';
import { BannerAdminManager } from './BannerAdminManager';
import { ScrollableTabBar } from './ScrollableTabBar';

interface Admin2ViewProps {
  config: AppConfig;
  banners: BannerRecord[];
  kerjasama: KerjasamaRecord[];
  isLiveGas: boolean;
  adminPin: string | null;
  onLogin: (pin: string) => Promise<void>;
  onLogout: () => void;
  onBack: () => void;
  onSaveConfig: (cfg: Partial<AppConfig>, introLogoBase64?: string) => Promise<void>;
  onAddBanner: (payload: BannerAdminPayload) => Promise<void>;
  onEditBanner: (id: string, payload: BannerAdminPayload) => Promise<void>;
  onActivateBanner: (id: string, urutan: number) => Promise<void>;
  onDeleteBanner: (id: string) => Promise<void>;
  onUpdateKerjasamaStatus: (id: string, status: KerjasamaStatus) => Promise<void>;
  onDeleteKerjasama: (id: string) => Promise<void>;
  onReplaySplash: () => void;
  onRefreshFromBackend: () => Promise<void>;
  onResetDemoData: () => void;
}

type Admin2Tab = 'intro' | 'banner' | 'tentang' | 'kerjasama' | 'footer' | 'arsitektur';

function formatRupiah(n: number): string {
  return new Intl.NumberFormat('id-ID').format(Math.max(0, Math.round(n || 0)));
}

function parseRupiahDigits(val: string): number {
  const digits = val.replace(/[^0-9]/g, '');
  return digits ? Number(digits) : 0;
}

function formatRupiahInput(val: string): string {
  const num = parseRupiahDigits(val);
  return num > 0 ? formatRupiah(num) : '';
}

export const Admin2View: React.FC<Admin2ViewProps> = ({
  config,
  banners,
  kerjasama,
  isLiveGas,
  adminPin,
  onLogin,
  onLogout,
  onBack,
  onSaveConfig,
  onAddBanner,
  onEditBanner,
  onActivateBanner,
  onDeleteBanner,
  onUpdateKerjasamaStatus,
  onDeleteKerjasama,
  onReplaySplash,
  onRefreshFromBackend,
  onResetDemoData,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState<Admin2Tab>('intro');

  // Intro, App Mode, Etalase Limit & Marquee state
  const [appMode, setAppMode] = useState<AppMode>(config.app_mode || 'alumni');
  const [savingMode, setSavingMode] = useState(false);
  const [logoShape, setLogoShape] = useState<'circle' | 'square'>(config.intro_logo_shape);
  const [appTitle, setAppTitle] = useState(config.app_title);
  const [appTagline, setAppTagline] = useState(config.app_tagline);
  const [maxEtalase, setMaxEtalase] = useState<number>(config.max_etalase_count || 3);
  const [marqueeText, setMarqueeText] = useState<string>(config.marquee_text || '');
  const [logoPreview, setLogoPreview] = useState(config.intro_logo);
  const [logoBase64, setLogoBase64] = useState<string>('');
  const [logoNote, setLogoNote] = useState('');
  const [savingIntro, setSavingIntro] = useState(false);
  const [pwaInstallEnabled, setPwaInstallEnabled] = useState<boolean>(
    config.pwa_install_enabled !== false
  );
  const [savingPwaToggle, setSavingPwaToggle] = useState(false);

  // Referral link generator state
  const [refCodeInput, setRefCodeInput] = useState('');
  const [copiedRefLink, setCopiedRefLink] = useState(false);

  // Tentang Komunitas Pengguna + Peluang Usaha Koordinator & Kontrak state
  const [aboutTitle, setAboutTitle] = useState(config.about_community_title || '');
  const [aboutRegion, setAboutRegion] = useState(config.about_community_region || '');
  const [aboutStory, setAboutStory] = useState(config.about_community_story || '');
  const [partnerEnabled, setPartnerEnabled] = useState<boolean>(
    config.partner_offer_enabled !== false
  );
  const [partnerTitle, setPartnerTitle] = useState(config.partner_offer_title || '');
  const [partnerFee, setPartnerFee] = useState(formatRupiah(config.partner_annual_fee || 1500000));
  const [partnerWa, setPartnerWa] = useState(config.partner_wa_tim_app || config.wa_pengurus || '');
  const [partnerSummary, setPartnerSummary] = useState(config.partner_offer_summary || '');
  const [partnerBenefits, setPartnerBenefits] = useState(config.partner_offer_benefits || '');
  const [partnerContract, setPartnerContract] = useState(config.partner_contract_text || '');
  const [savingTentang, setSavingTentang] = useState(false);

  // Footer state
  const [footerMain, setFooterMain] = useState(config.footer_copyright);
  const [footerSub, setFooterSub] = useState(config.footer_subtext);
  const [savingFooter, setSavingFooter] = useState(false);

  // GAS & Architecture state
  const [gasUrlInput, setGasUrlInput] = useState(getGasApiUrl());
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [testingGas, setTestingGas] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      await onLogin(pinInput);
      setPinInput('');
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'PIN Admin 2 tidak valid.');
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
              <Sliders className="w-5 h-5" />
            </div>
            <h1 className="text-lg font-extrabold text-stone-900 dark:text-white pt-1">
              Login Admin 2 — Tim App
            </h1>
            <p className="text-xs text-stone-500 dark:text-zinc-400 leading-relaxed">
              Pengaturan layar pembuka, jumlah etalase usaha anggota (1–4), teks berjalan marquee, usulan kerjasama komunitas, dan sinkronisasi data.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
              PIN Tim App (Admin 2)
            </label>
            <input
              type="password"
              inputMode="numeric"
              required
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Masukkan PIN Admin 2"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
            {!isLiveGas && (
              <p className="text-xs text-stone-500 dark:text-zinc-400 mt-1.5">
                Mode Demo Lokal: gunakan PIN <span className="font-mono font-bold text-stone-800 dark:text-zinc-200">222222</span>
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
              <span>Masuk Konfigurasi Sistem</span>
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

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await compressImageToWebP(file, 512, 0.85);
      setLogoBase64(res.dataUrl);
      setLogoPreview(res.dataUrl);
      setLogoNote(`Siap diunggah (${res.width} × ${res.height} px · ${res.originalKb} KB → ${res.compressedKb} KB)`);
    } catch {
      setLogoNote('Gagal memproses file logo.');
    }
  };

  const handleQuickSwitchMode = async (nextMode: AppMode) => {
    setAppMode(nextMode);
    setSavingMode(true);
    try {
      await onSaveConfig({ app_mode: nextMode });
    } finally {
      setSavingMode(false);
    }
  };

  const handleTogglePwaInstall = async () => {
    const next = !pwaInstallEnabled;
    setPwaInstallEnabled(next);
    setSavingPwaToggle(true);
    try {
      await onSaveConfig({ pwa_install_enabled: next });
    } finally {
      setSavingPwaToggle(false);
    }
  };

  const cleanRefInput = refCodeInput
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 32);

  const generatedRefLink = cleanRefInput
    ? `${window.location.origin}/?ref=${encodeURIComponent(cleanRefInput)}`
    : '';

  const handleCopyRefLink = async () => {
    if (!generatedRefLink) return;
    try {
      await navigator.clipboard.writeText(generatedRefLink);
      setCopiedRefLink(true);
      window.setTimeout(() => setCopiedRefLink(false), 2200);
    } catch {
      // ignore clipboard restriction
    }
  };

  const handleSaveIntro = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingIntro(true);
    try {
      await onSaveConfig(
        {
          app_mode: appMode,
          intro_logo_shape: logoShape,
          app_title: appTitle.trim(),
          app_tagline: appTagline.trim(),
          max_etalase_count: maxEtalase,
          marquee_text: marqueeText.trim(),
          pwa_install_enabled: pwaInstallEnabled,
        },
        logoBase64 || undefined
      );
      setLogoBase64('');
    } finally {
      setSavingIntro(false);
    }
  };

  const handleSaveTentang = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTentang(true);
    try {
      await onSaveConfig({
        about_community_title: aboutTitle.trim(),
        about_community_region: aboutRegion.trim(),
        about_community_story: aboutStory.trim(),
        partner_offer_enabled: partnerEnabled,
        partner_offer_title: partnerTitle.trim(),
        partner_annual_fee: parseRupiahDigits(partnerFee),
        partner_wa_tim_app: partnerWa.replace(/[^0-9]/g, ''),
        partner_offer_summary: partnerSummary.trim(),
        partner_offer_benefits: partnerBenefits.trim(),
        partner_contract_text: partnerContract.trim(),
      });
    } finally {
      setSavingTentang(false);
    }
  };

  const handleSaveFooter = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingFooter(true);
    try {
      await onSaveConfig({
        footer_copyright: footerMain.trim(),
        footer_subtext: footerSub.trim(),
      });
    } finally {
      setSavingFooter(false);
    }
  };

  const handleTestAndSaveGas = async () => {
    setTestingGas(true);
    setTestResult(null);
    try {
      const trimmed = gasUrlInput.trim();
      if (!trimmed) {
        setGasApiUrl('');
        setTestResult({ ok: true, message: 'URL GAS dikosongkan. Aplikasi beralih ke Mode Demo Lokal.' });
        await onRefreshFromBackend();
        return;
      }
      const res = await testGasConnection(trimmed);
      setTestResult(res);
      if (res.ok) {
        setGasApiUrl(trimmed);
        await onRefreshFromBackend();
      }
    } finally {
      setTestingGas(false);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(gasCodeSource);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      // ignore clipboard restriction
    }
  };

  const handleDownloadCode = () => {
    const blob = new Blob([gasCodeSource], { type: 'text/javascript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Code.gs';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-teal-800 dark:text-teal-400">
            Admin 2 · Tim App &amp; Infrastruktur
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 dark:text-white mt-0.5">
            Konfigurasi Sistem, Etalase &amp; Kerjasama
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

      {/* Slider Tab dengan Tombol Panah Kiri / Kanan */}
      <ScrollableTabBar<Admin2Tab>
        activeTab={tab}
        onSelect={setTab}
        ariaLabel="Menu Admin 2 Tim App"
        tabs={[
          {
            id: 'intro',
            label: 'Mode, Intro & Etalase',
            icon: <Play className="w-3.5 h-3.5" />,
          },
          {
            id: 'banner',
            label: `Kelola Banner (${banners.length})`,
            icon: <Megaphone className="w-3.5 h-3.5" />,
          },
          {
            id: 'tentang',
            label: 'Tentang & Peluang Usaha',
            icon: <Briefcase className="w-3.5 h-3.5" />,
          },
          {
            id: 'kerjasama',
            label: `Kerjasama (${kerjasama.length})`,
            icon: <Handshake className="w-3.5 h-3.5" />,
          },
          {
            id: 'footer',
            label: 'Footer Copyright',
            icon: <Sliders className="w-3.5 h-3.5" />,
          },
          {
            id: 'arsitektur',
            label: 'Koneksi GAS & Code.gs',
            icon: <Code2 className="w-3.5 h-3.5" />,
          },
        ]}
      />

      {tab === 'banner' && (
        <BannerAdminManager
          banners={banners}
          onAddBanner={onAddBanner}
          onEditBanner={onEditBanner}
          onActivateBanner={onActivateBanner}
          onDeleteBanner={onDeleteBanner}
        />
      )}

      {tab === 'intro' && (
        <form
          onSubmit={handleSaveIntro}
          className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 sm:p-6 space-y-5"
        >
          <h2 className="text-sm font-bold text-stone-900 dark:text-white">
            Tombol Fungsi Mode App, Intro, Batas Etalase &amp; Marquee
          </h2>

          {/* Tombol Fungsi: Mode Alumni (SD/SMP/SMA) vs Mode Komunitas (Tanpa Kelas) */}
          <div className="p-4 rounded-2xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800/70 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs font-bold text-teal-900 dark:text-teal-300">
                Fungsi Mode Aplikasi (1 Klik Langsung Berubah)
              </label>
              {savingMode && (
                <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-300 inline-flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>Menyimpan...</span>
                </span>
              )}
            </div>
            <p className="text-xs text-stone-600 dark:text-zinc-300 leading-relaxed">
              Pilih fungsi utama aplikasi ini. Pada <strong>Mode Komunitas</strong>, seluruh kolom &amp; filter Kelas 1–3 otomatis disembunyikan dari direktori, formulir daftar, dan profil anggota.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={savingMode}
                onClick={() => handleQuickSwitchMode('alumni')}
                className={`cursor-pointer p-3.5 rounded-xl border text-left transition-all flex items-start gap-3 ${
                  appMode === 'alumni'
                    ? 'border-teal-800 bg-teal-800 text-white shadow-xs'
                    : 'border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-stone-800 dark:text-zinc-100 hover:border-teal-500'
                }`}
              >
                <GraduationCap className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold">App Alumni (SD / SMP / SMA)</p>
                  <p
                    className={`text-[11px] mt-0.5 leading-snug ${
                      appMode === 'alumni' ? 'text-teal-100' : 'text-stone-500 dark:text-zinc-400'
                    }`}
                  >
                    Menampilkan pilihan &amp; filter Kelas 1, Kelas 2, Kelas 3.
                  </p>
                </div>
              </button>

              <button
                type="button"
                disabled={savingMode}
                onClick={() => handleQuickSwitchMode('komunitas')}
                className={`cursor-pointer p-3.5 rounded-xl border text-left transition-all flex items-start gap-3 ${
                  appMode === 'komunitas'
                    ? 'border-teal-800 bg-teal-800 text-white shadow-xs'
                    : 'border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-stone-800 dark:text-zinc-100 hover:border-teal-500'
                }`}
              >
                <Users className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold">App Komunitas / Wilayah</p>
                  <p
                    className={`text-[11px] mt-0.5 leading-snug ${
                      appMode === 'komunitas' ? 'text-teal-100' : 'text-stone-500 dark:text-zinc-400'
                    }`}
                  >
                    Tanpa kelas — cocok untuk UMKM, paguyuban, RT/RW &amp; hobi.
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Pengaturan Jumlah Maksimal Etalase Usaha Anggota (1, 2, 3, atau 4) */}
          <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/70 space-y-2.5">
            <label className="block text-xs font-bold text-amber-900 dark:text-amber-300">
              Jumlah Maksimal Etalase Usaha per Anggota (Kontrol Admin 2)
            </label>
            <p className="text-xs text-stone-600 dark:text-zinc-300">
              Tentukan berapa banyak produk atau usaha yang boleh ditambahkan anggota pada profil mereka.
            </p>
            <div className="grid grid-cols-4 gap-2 max-w-md pt-1">
              {[1, 2, 3, 4].map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setMaxEtalase(count)}
                  className={`cursor-pointer min-h-[44px] rounded-xl border text-xs font-bold transition-colors ${
                    maxEtalase === count
                      ? 'border-teal-700 bg-teal-800 text-white shadow-xs'
                      : 'border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-stone-700 dark:text-zinc-200 hover:border-amber-400'
                  }`}
                >
                  {count} Etalase
                </button>
              ))}
            </div>
          </div>

          {/* Saklar ON/OFF Tombol "Pasang App" (Berguna untuk mematikan install di web demo) */}
          <div className="p-4 rounded-2xl bg-stone-50 dark:bg-zinc-800/50 border border-stone-200 dark:border-zinc-700/80 flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="text-xs font-bold text-stone-900 dark:text-white">
                Tombol &ldquo;Pasang App&rdquo; (Install di HP / Laptop)
              </p>
              <p className="text-[11px] text-stone-500 dark:text-zinc-400 leading-relaxed">
                Matikan jika situs ini hanya sebagai versi demo/contoh agar pengunjung tidak bingung memasang versi demo.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={pwaInstallEnabled}
              disabled={savingPwaToggle}
              onClick={handleTogglePwaInstall}
              className={`cursor-pointer shrink-0 min-h-[36px] min-w-[76px] px-3 rounded-xl text-xs font-bold transition-colors border disabled:opacity-60 ${
                pwaInstallEnabled
                  ? 'bg-teal-800 border-teal-800 text-white'
                  : 'bg-stone-200 dark:bg-zinc-700 border-stone-300 dark:border-zinc-600 text-stone-700 dark:text-zinc-200'
              }`}
            >
              {savingPwaToggle ? '...' : pwaInstallEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Teks Marquee Berjalan di Atas */}
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
              Teks Berjalan (Marquee Atas Aplikasi)
            </label>
            <input
              type="text"
              value={marqueeText}
              onChange={(e) => setMarqueeText(e.target.value)}
              placeholder="Selamat datang di Aplikasi Alumni · Silaturahmi & Sinergi Usaha..."
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-2">
              Bentuk Bingkai Logo Intro
            </label>
            <div className="grid grid-cols-2 gap-3 max-w-sm">
              <button
                type="button"
                onClick={() => setLogoShape('circle')}
                className={`cursor-pointer min-h-[44px] rounded-xl border text-xs font-semibold transition-colors ${
                  logoShape === 'circle'
                    ? 'border-teal-700 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-300'
                    : 'border-stone-200 dark:border-zinc-700 text-stone-600 dark:text-zinc-300'
                }`}
              >
                Logo Bulat
              </button>
              <button
                type="button"
                onClick={() => setLogoShape('square')}
                className={`cursor-pointer min-h-[44px] rounded-xl border text-xs font-semibold transition-colors ${
                  logoShape === 'square'
                    ? 'border-teal-700 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-300'
                    : 'border-stone-200 dark:border-zinc-700 text-stone-600 dark:text-zinc-300'
                }`}
              >
                Logo Kotak
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1">
              Unggah Logo Sekolah / Komunitas
            </label>
            <p className="text-[11px] text-stone-500 dark:text-zinc-400 mb-2">
              Rekomendasi ukuran: <strong>512 × 512 px</strong> (persegi 1:1).
            </p>
            <div className="flex items-center gap-4">
              <label className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border border-dashed border-stone-300 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-800 hover:bg-stone-100 dark:hover:bg-zinc-700 cursor-pointer text-xs font-semibold text-stone-700 dark:text-zinc-200">
                <ImagePlus className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                <span>Pilih Logo dari Galeri</span>
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              </label>
              {logoPreview && (
                <img
                  src={logoPreview}
                  alt="Logo pratinjau"
                  referrerPolicy="no-referrer"
                  className={`w-14 h-14 object-cover border border-stone-200 dark:border-zinc-700 ${
                    logoShape === 'circle' ? 'rounded-full' : 'rounded-xl'
                  }`}
                />
              )}
            </div>
            {logoNote && <p className="text-xs font-mono text-teal-700 dark:text-teal-400 mt-1.5">{logoNote}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
                Judul Utama Intro &amp; Header
              </label>
              <input
                type="text"
                required
                value={appTitle}
                onChange={(e) => setAppTitle(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
                Tagline Intro
              </label>
              <input
                type="text"
                value={appTagline}
                onChange={(e) => setAppTagline(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="submit"
              disabled={savingIntro}
              className="cursor-pointer min-h-[44px] px-5 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold inline-flex items-center gap-2"
            >
              {savingIntro && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Simpan Pengaturan</span>
            </button>
            <button
              type="button"
              onClick={onReplaySplash}
              className="cursor-pointer min-h-[44px] px-4 rounded-xl border border-stone-200 dark:border-zinc-700 text-xs font-semibold text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 inline-flex items-center gap-2"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Tes Intro 5 Detik</span>
            </button>
            <button
              type="button"
              onClick={onBack}
              className="cursor-pointer min-h-[44px] px-4 rounded-xl border border-stone-200 dark:border-zinc-700 text-xs font-semibold text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 inline-flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali</span>
            </button>
          </div>
        </form>
      )}

      {tab === 'tentang' && (
        <form
          onSubmit={handleSaveTentang}
          className="space-y-5"
        >
          {/* Bagian 1: Tentang Komunitas Pengguna App Ini */}
          <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 sm:p-6 space-y-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-teal-800 dark:text-teal-400">
                Bagian 1 Halaman Tentang
              </p>
              <h2 className="text-sm font-bold text-stone-900 dark:text-white mt-0.5">
                Profil 1 Komunitas / Ikatan Pengguna App Ini
              </h2>
              <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
                Menjelaskan identitas komunitas atau ikatan alumni yang memasang dan bekerjasama dengan Tim App.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
                  Judul Profil Komunitas / Ikatan
                </label>
                <input
                  type="text"
                  value={aboutTitle}
                  onChange={(e) => setAboutTitle(e.target.value)}
                  placeholder="Contoh: Ikatan Alumni SMAN 70 Angkatan '89"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
                  Wilayah / Domisili Utama
                </label>
                <input
                  type="text"
                  value={aboutRegion}
                  onChange={(e) => setAboutRegion(e.target.value)}
                  placeholder="Contoh: Jakarta Selatan & Jabodetabek"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
                Cerita &amp; Visi Komunitas Pengguna
              </label>
              <textarea
                rows={4}
                value={aboutStory}
                onChange={(e) => setAboutStory(e.target.value)}
                placeholder="Ceritakan singkat sejarah, misi silaturahmi, dan kegiatan komunitas yang mengelola app ini..."
                className="w-full p-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm leading-relaxed"
              />
            </div>
          </div>

          {/* Bagian 2: Peluang Usaha Koordinator App + Perjanjian / Kontrak Kerjasama */}
          <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-amber-200 dark:border-amber-800/60 p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100 dark:border-zinc-800">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  Penawaran Kemitraan · Peluang Usaha
                </p>
                <h2 className="text-sm font-bold text-stone-900 dark:text-white mt-0.5">
                  Tawaran Koordinator / Pengelola App &amp; Kontrak Kerjasama
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setPartnerEnabled((v) => !v)}
                className={`cursor-pointer shrink-0 min-h-[40px] px-3.5 rounded-xl text-xs font-bold border transition-colors ${
                  partnerEnabled
                    ? 'bg-amber-500 border-amber-500 text-stone-950'
                    : 'bg-stone-100 dark:bg-zinc-800 border-stone-300 dark:border-zinc-700 text-stone-700 dark:text-zinc-300'
                }`}
              >
                {partnerEnabled ? 'Tampilkan di Publik: AKTIF' : 'Tampilkan di Publik: NONAKTIF'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
                  Judul Penawaran Peluang Usaha
                </label>
                <input
                  type="text"
                  value={partnerTitle}
                  onChange={(e) => setPartnerTitle(e.target.value)}
                  placeholder="Peluang Usaha: Jadi Koordinator / Pengelola App Alumni & Komunitas"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
                  Biaya per Tahun (Rp — sudah termasuk domain)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={partnerFee}
                  onChange={(e) => setPartnerFee(formatRupiahInput(e.target.value))}
                  placeholder="1.500.000"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm font-mono tabular-nums"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
                  Nomor WhatsApp Tim App (Konsultasi Koordinator)
                </label>
                <input
                  type="tel"
                  value={partnerWa}
                  onChange={(e) => setPartnerWa(e.target.value)}
                  placeholder="62878720182870"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
                Ringkasan Tawaran Peluang Usaha
              </label>
              <textarea
                rows={3}
                value={partnerSummary}
                onChange={(e) => setPartnerSummary(e.target.value)}
                placeholder="Terbuka bagi siapa pun yang ingin menjadi koordinator / pengelola aplikasi..."
                className="w-full p-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm leading-relaxed"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
                Daftar Fasilitas &amp; Keunggulan (1 baris = 1 poin centang)
              </label>
              <textarea
                rows={4}
                value={partnerBenefits}
                onChange={(e) => setPartnerBenefits(e.target.value)}
                placeholder="Sudah termasuk domain resmi (.com / .id) & langsung jalan..."
                className="w-full p-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-xs sm:text-sm leading-relaxed"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold text-stone-800 dark:text-zinc-200 mb-1.5">
                <FileText className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                <span>Isi Perjanjian / Kontrak Kerjasama (Komunitas, Wilayah &amp; Koordinator)</span>
              </label>
              <textarea
                rows={9}
                value={partnerContract}
                onChange={(e) => setPartnerContract(e.target.value)}
                placeholder="Tulis pasal-pasal perjanjian / kontrak kerjasama pengelolaan app..."
                className="w-full p-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-xs sm:text-sm leading-relaxed"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="submit"
                disabled={savingTentang}
                className="cursor-pointer min-h-[44px] px-5 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold inline-flex items-center justify-center gap-2"
              >
                {savingTentang ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>Simpan Tentang, Peluang Usaha &amp; Kontrak</span>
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
          </div>
        </form>
      )}

      {tab === 'kerjasama' && (
        <div className="space-y-5">
          {/* Pembuat Link Referral & Rekap Kode Referral */}
          <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-stone-900 dark:text-white">
                Link &amp; Rekap Kode Referral (Klien Kerjasama)
              </h2>
              <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                Buat link khusus untuk teman/anggota yang membantu membawa klien kerjasama. Saat link dibuka, kode otomatis terisi di form Kerjasama.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={refCodeInput}
                onChange={(e) =>
                  setRefCodeInput(
                    e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32)
                  )
                }
                placeholder="Ketik kode referral (mis. BUDI89)"
                className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
              <button
                type="button"
                disabled={!generatedRefLink}
                onClick={handleCopyRefLink}
                className="cursor-pointer inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-xl bg-teal-800 hover:bg-teal-900 disabled:opacity-50 text-white text-xs font-semibold shrink-0"
              >
                {copiedRefLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedRefLink ? 'Link Tersalin' : 'Salin Link Referral'}</span>
              </button>
            </div>
            {generatedRefLink && (
              <p className="text-[11px] font-mono text-teal-800 dark:text-teal-300 break-all bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200/70 dark:border-teal-900/60 rounded-xl px-3 py-2">
                {generatedRefLink}
              </p>
            )}

            {(() => {
              const tally = new Map<string, { total: number; selesai: number }>();
              kerjasama.forEach((item) => {
                const code = (item.kodeReferral || '').trim().toUpperCase();
                if (!code) return;
                const prev = tally.get(code) || { total: 0, selesai: 0 };
                tally.set(code, {
                  total: prev.total + 1,
                  selesai: prev.selesai + (item.status === 'SELESAI' ? 1 : 0),
                });
              });
              const entries = Array.from(tally.entries()).sort((a, b) => b[1].total - a[1].total);
              if (entries.length === 0) return null;
              return (
                <div className="pt-2 border-t border-stone-100 dark:border-zinc-800 space-y-2">
                  <p className="text-xs font-bold text-stone-700 dark:text-zinc-200">
                    Rekap Kode Masuk:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {entries.map(([code, stat]) => (
                      <div
                        key={code}
                        className="rounded-xl border border-amber-200/80 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/25 px-3 py-2 flex items-center justify-between gap-2"
                      >
                        <span className="text-xs font-mono font-bold text-amber-900 dark:text-amber-300 truncate">
                          {code}
                        </span>
                        <span className="text-[11px] font-semibold text-stone-600 dark:text-zinc-300 tabular-nums shrink-0">
                          {stat.total} masuk · {stat.selesai} selesai
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>

          <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-sm font-bold text-stone-900 dark:text-white">
              Usulan Kerjasama Komunitas Lain ({kerjasama.length})
            </h2>
            <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
              Peluang kolaborasi atau pengembangan aplikasi untuk komunitas lain milik anggota. Data tersinkron bersama Admin 1.
            </p>
          </div>

          {kerjasama.length === 0 ? (
            <p className="text-xs text-stone-500 dark:text-zinc-400 py-4">
              Belum ada usulan kerjasama komunitas yang masuk.
            </p>
          ) : (
            <div className="divide-y divide-stone-100 dark:divide-zinc-800">
              {kerjasama.map((k) => {
                const cleanWa = k.noWa.replace(/[^0-9]/g, '');
                return (
                  <div key={k.id} className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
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
                      {k.kodeReferral && (
                        <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                          Kode Referral: <span className="font-mono">{k.kodeReferral}</span>
                        </p>
                      )}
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
                        aria-label="Status kerjasama"
                        className="cursor-pointer min-h-[38px] px-2.5 rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-800 text-xs font-semibold"
                      >
                        <option value="BARU">Status: BARU</option>
                        <option value="DITINDAKLANJUTI">Status: DITINDAKLANJUTI</option>
                        <option value="SELESAI">Status: SELESAI</option>
                      </select>

                      {cleanWa && (
                        <a
                          href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
                            `Assalamualaikum ${k.namaPengusul}, kami dari Tim App ingin mendiskusikan usulan kerjasama untuk komunitas ${k.namaKomunitas}.`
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
                        onClick={() => onDeleteKerjasama(k.id)}
                        className="cursor-pointer min-h-[38px] px-2.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="pt-2 border-t border-stone-100 dark:border-zinc-800">
            <button
              type="button"
              onClick={onBack}
              className="cursor-pointer min-h-[42px] px-4 rounded-xl border border-stone-200 dark:border-zinc-700 text-xs font-semibold text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 inline-flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali</span>
            </button>
          </div>
          </div>
        </div>
      )}

      {tab === 'footer' && (
        <form
          onSubmit={handleSaveFooter}
          className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 sm:p-6 space-y-4"
        >
          <h2 className="text-sm font-bold text-stone-900 dark:text-white">
            Pengaturan Footer Copyright
          </h2>
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
              Teks Utama Copyright
            </label>
            <input
              type="text"
              required
              value={footerMain}
              onChange={(e) => setFooterMain(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-zinc-300 mb-1.5">
              Sub-teks Footer
            </label>
            <input
              type="text"
              value={footerSub}
              onChange={(e) => setFooterSub(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm"
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="submit"
              disabled={savingFooter}
              className="cursor-pointer min-h-[44px] px-5 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold inline-flex items-center justify-center gap-2"
            >
              {savingFooter && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Simpan Footer Copyright</span>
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

      {tab === 'arsitektur' && (
        <div className="space-y-5">
          <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-stone-900 dark:text-white">
                Endpoint Google Apps Script (Cloudflare Pages → GAS → Google Sheets)
              </h2>
              <p className="text-xs text-stone-500 dark:text-zinc-400 mt-1">
                Tempelkan URL Web App `/exec` dari Google Apps Script. Kosongkan untuk tetap memakai Mode Demo Lokal.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="url"
                value={gasUrlInput}
                onChange={(e) => setGasUrlInput(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-xs font-mono"
              />
              <button
                type="button"
                disabled={testingGas}
                onClick={handleTestAndSaveGas}
                className="cursor-pointer min-h-[44px] px-4 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                {testingGas ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wifi className="w-4 h-4" />}
                <span>Uji &amp; Simpan URL GAS</span>
              </button>
            </div>

            {testResult && (
              <p
                className={`text-xs font-medium ${
                  testResult.ok ? 'text-teal-700 dark:text-teal-400' : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {testResult.message}
              </p>
            )}

            <div className="pt-2 border-t border-stone-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={onBack}
                className="cursor-pointer min-h-[38px] px-3.5 rounded-xl border border-stone-200 dark:border-zinc-700 text-xs font-semibold text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali</span>
              </button>

              {!isLiveGas && (
                <button
                  type="button"
                  onClick={onResetDemoData}
                  className="cursor-pointer min-h-[38px] px-3.5 rounded-xl border border-stone-200 dark:border-zinc-700 text-xs font-semibold text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reset Demo Lokal</span>
                </button>
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 sm:p-6 space-y-3">
            <h2 className="text-sm font-bold text-stone-900 dark:text-white">
              Ringkasan Perbaikan Arsitektur (Cloudflare + GAS + Sheets + GitHub/jsDelivr)
            </h2>
            <ul className="divide-y divide-stone-100 dark:divide-zinc-800">
              {ARCHITECTURE_FIX_LOG.map((item, i) => (
                <li key={item.title} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-xs font-bold text-stone-900 dark:text-white">
                    {i + 1}. {item.title}
                  </p>
                  <p className="text-xs text-stone-600 dark:text-zinc-300 mt-0.5 leading-relaxed">
                    {item.detail}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 sm:p-6 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-stone-900 dark:text-white">
                  Kode Backend Siap Pakai (`gas/Code.gs`)
                </h2>
                <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
                  Tempelkan ke Apps Script, jalankan <code className="font-mono">initSheets()</code>, isi Script Properties GitHub, lalu Deploy Web App.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="cursor-pointer min-h-[40px] px-3.5 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCode ? 'Tersalin' : 'Salin Code.gs'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCode}
                  className="cursor-pointer min-h-[40px] px-3.5 rounded-xl border border-stone-200 dark:border-zinc-700 text-xs font-semibold text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh</span>
                </button>
              </div>
            </div>

            <pre className="p-4 rounded-xl bg-zinc-950 text-zinc-200 text-[11px] font-mono overflow-x-auto max-h-72 leading-relaxed">
              <code>{gasCodeSource}</code>
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
