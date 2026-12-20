import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Globe,
  Grid2x2,
  Grid3x3,
  Handshake,
  Heart,
  Home,
  Info,
  List,
  Megaphone,
  Menu,
  MessageSquare,
  Moon,
  PencilLine,
  RotateCcw,
  Search,
  ShieldCheck,
  Sliders,
  Store,
  Sun,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Admin1View } from './components/Admin1View';
import { Admin2View } from './components/Admin2View';
import { AlumniGridCard } from './components/AlumniGridCard';
import { AlumniProfileModal } from './components/AlumniProfileModal';
import { BannerPackageModal } from './components/BannerPackageModal';
import { BannerSlider } from './components/BannerSlider';
import { EditProfileView } from './components/EditProfileView';
import { InfoView, SaranView } from './components/InfoAndSaranViews';
import { KerjasamaView } from './components/KerjasamaView';
import { LandingAndAboutView, type KerjasamaIntent } from './components/LandingAndAboutView';
import { MengenangView } from './components/MengenangView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { PribadiHubView } from './components/PribadiHubView';
import { RegisterAlumniView } from './components/RegisterAlumniView';
import { SplashIntro } from './components/SplashIntro';
import {
  KELAS_1_LIST,
  KELAS_2_LIST,
  KELAS_3_LIST,
} from './data/masterData';
import { captureIncomingReferralFromUrl } from './utils/referral';
import {
  adminActivateBannerApi,
  adminAddBannerApi,
  adminAddMengenangApi,
  adminAddPengumumanApi,
  adminDeleteRowApi,
  adminEditAlumniApi,
  adminEditBannerApi,
  adminEditMengenangApi,
  adminSaveConfigApi,
  adminUpdateAlumniStatusApi,
  adminUpdateKerjasamaStatusApi,
  fetchAllData,
  getGasApiUrl,
  getInitialAppState,
  resetLocalDemoState,
  submitAlumniRegistrationApi,
  submitBannerRequestApi,
  submitKerjasamaApi,
  submitSaranApi,
  updateOwnProfileApi,
  verifyAndFetchAdminDashboard,
  verifyMemberProfileApi,
} from './services/gasClient';
import type {
  AlumniRecord,
  AppConfig,
  AppStateData,
  AppView,
  BannerAdminPayload,
  BannerRequestPayload,
  DirectoryLayout,
  KerjasamaPayload,
  KerjasamaStatus,
  MengenangPayload,
  RegisterAlumniPayload,
  UpdateOwnProfilePayload,
} from './types';

function getInitialSharedMemberId(): string {
  try {
    return new URLSearchParams(window.location.search).get('anggota')?.trim() || '';
  } catch {
    return '';
  }
}

function clearSharedQueryParam(): void {
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has('anggota')) {
      url.searchParams.delete('anggota');
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    }
  } catch {
    // ignore
  }
}

function captureReferralQueryParam(): void {
  captureIncomingReferralFromUrl();
}

const VALID_APP_VIEWS: readonly AppView[] = [
  'landing',
  'home',
  'register',
  'editProfile',
  'info',
  'mengenang',
  'saran',
  'kerjasama',
  'pribadi',
  'admin1',
  'admin2',
];

function isValidAppView(value: unknown): value is AppView {
  return typeof value === 'string' && VALID_APP_VIEWS.includes(value as AppView);
}

export default function App() {
  const [data, setData] = useState<AppStateData>(() => getInitialAppState());
  const [backendMode, setBackendMode] = useState<'gas' | 'local'>(() =>
    getGasApiUrl() ? 'gas' : 'local'
  );
  const [liveLoadError, setLiveLoadError] = useState(false);
  const [initialDataLoaded, setInitialDataLoaded] = useState(false);
  const [pendingSharedId, setPendingSharedId] = useState<string>(() => getInitialSharedMemberId());
  const [openedFromShare, setOpenedFromShare] = useState(false);
  const [activeView, setActiveView] = useState<AppView>('home');
  const [previousView, setPreviousView] = useState<AppView>('home');
  const [tentangOpen, setTentangOpen] = useState(false);
  const historyDepthRef = useRef(0);
  const [directoryLayout, setDirectoryLayout] = useState<DirectoryLayout>('grid3');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [splashVisible, setSplashVisible] = useState<boolean>(() => !getInitialSharedMemberId());
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('alumni_theme') === 'dark';
    } catch {
      return false;
    }
  });

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterK1, setFilterK1] = useState('');
  const [filterK2, setFilterK2] = useState('');
  const [filterK3, setFilterK3] = useState('');
  const [onlyUmkm, setOnlyUmkm] = useState(false);

  // Modals & notifications
  const [selectedAlumni, setSelectedAlumni] = useState<AlumniRecord | null>(null);
  const [editPrefillWa, setEditPrefillWa] = useState<string>('');
  const [kerjasamaIntent, setKerjasamaIntent] = useState<KerjasamaIntent>('komunitas');
  const [bannerModalOpen, setBannerModalOpen] = useState(false);
  const [toast, setToast] = useState<{ title: string; message: string } | null>(null);

  // Admin PIN sessions
  const [admin1Pin, setAdmin1Pin] = useState<string | null>(null);
  const [admin2Pin, setAdmin2Pin] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('alumni_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  const loadData = useCallback(async () => {
    const hasGas = Boolean(getGasApiUrl());
    try {
      const res = await fetchAllData();
      setData(res.data);
      setBackendMode(res.mode);
      setLiveLoadError(false);
    } catch {
      if (hasGas) {
        setBackendMode('gas');
        setLiveLoadError(true);
      } else {
        setBackendMode('local');
      }
    } finally {
      setInitialDataLoaded(true);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Sinkronisasi judul tab browser otomatis mengikuti app_title dari Sheet (dan profil yang sedang dibuka)
  useEffect(() => {
    const baseTitle = data.config.app_title?.trim() || 'ALUMNI n KOMUNITAS App';
    if (selectedAlumni) {
      const usaha = selectedAlumni.etalaseItems?.[0]?.judul || selectedAlumni.namaUsaha;
      document.title = usaha
        ? `${usaha} — ${selectedAlumni.nama} · ${baseTitle}`
        : `${selectedAlumni.nama} · ${baseTitle}`;
    } else {
      document.title = baseTitle;
    }
  }, [data.config.app_title, selectedAlumni]);

  // Buka otomatis profil/etalase anggota jika dibuka melalui link Share (?anggota=ID)
  useEffect(() => {
    if (!pendingSharedId || !initialDataLoaded) return;
    const found = data.alumni.find(
      (a) => a.status === 'APPROVED' && a.id === pendingSharedId
    );
    if (found) {
      setSelectedAlumni(found);
      setOpenedFromShare(true);
    }
    setPendingSharedId('');
  }, [pendingSharedId, initialDataLoaded, data.alumni]);

  useEffect(() => {
    if (!getGasApiUrl() && backendMode !== 'gas') return;
    const id = window.setInterval(() => {
      loadData();
    }, 90000);
    return () => window.clearInterval(id);
  }, [backendMode, loadData]);

  const approvedAlumni = useMemo(
    () => data.alumni.filter((a) => a.status === 'APPROVED'),
    [data.alumni]
  );

  const isKomunitas = data.config.app_mode === 'komunitas';
  const memberLabel = isKomunitas ? 'Anggota' : 'Alumni';
  const groupLabel = isKomunitas ? 'Komunitas' : 'Alumni';

  const filteredAlumni = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return approvedAlumni.filter((a) => {
      const etalaseTitles = (a.etalaseItems || []).map((e) => e.judul).join(' ').toLowerCase();
      const matchQuery =
        !q ||
        a.nama.toLowerCase().includes(q) ||
        a.profesi.toLowerCase().includes(q) ||
        a.kategoriProfesi.toLowerCase().includes(q) ||
        a.namaUsaha.toLowerCase().includes(q) ||
        etalaseTitles.includes(q) ||
        a.kotaKab.toLowerCase().includes(q) ||
        a.kecamatan.toLowerCase().includes(q);
      const matchK1 = isKomunitas || !filterK1 || a.kelas1 === filterK1;
      const matchK2 = isKomunitas || !filterK2 || a.kelas2 === filterK2;
      const matchK3 = isKomunitas || !filterK3 || a.kelas3 === filterK3;
      const hasUsaha = Boolean(a.namaUsaha) || Boolean(a.etalaseItems && a.etalaseItems.length > 0);
      const matchUmkm = !onlyUmkm || hasUsaha;
      return matchQuery && matchK1 && matchK2 && matchK3 && matchUmkm;
    });
  }, [approvedAlumni, isKomunitas, searchQuery, filterK1, filterK2, filterK3, onlyUmkm]);

  const hasActiveFilter = Boolean(
    searchQuery || (!isKomunitas && (filterK1 || filterK2 || filterK3)) || onlyUmkm
  );

  const resetFilters = () => {
    setSearchQuery('');
    setFilterK1('');
    setFilterK2('');
    setFilterK3('');
    setOnlyUmkm(false);
  };

  useEffect(() => {
    if (!tentangOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTentangOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [tentangOpen]);

  useEffect(() => {
    captureReferralQueryParam();
    try {
      window.history.replaceState(
        { ...(window.history.state || {}), appView: 'home' },
        '',
        window.location.href
      );
    } catch {
      // ignore
    }

    const onPopState = (event: PopStateEvent) => {
      if (historyDepthRef.current > 0) {
        historyDepthRef.current -= 1;
      }
      setDrawerOpen(false);
      setBannerModalOpen(false);
      setTentangOpen(false);
      setSelectedAlumni(null);
      setOpenedFromShare(false);

      const nextView = event.state?.appView;
      if (isValidAppView(nextView) && nextView !== 'landing') {
        setActiveView(nextView);
      } else {
        setActiveView('home');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (view: AppView) => {
    setDrawerOpen(false);
    if (view === 'landing') {
      setTentangOpen(true);
      return;
    }
    setTentangOpen(false);
    if (view !== activeView) {
      if (
        activeView === 'home' ||
        activeView === 'info' ||
        activeView === 'mengenang' ||
        activeView === 'pribadi'
      ) {
        setPreviousView(activeView);
      }
      try {
        window.history.pushState({ appView: view }, '', window.location.href);
        historyDepthRef.current += 1;
      } catch {
        // ignore
      }
      setActiveView(view);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openKerjasama = (intent: KerjasamaIntent) => {
    setKerjasamaIntent(intent);
    setTentangOpen(false);
    navigate('kerjasama');
  };

  const goBack = () => {
    if (tentangOpen) {
      setTentangOpen(false);
      return;
    }
    if (historyDepthRef.current > 0) {
      window.history.back();
      return;
    }
    const target: AppView =
      previousView && previousView !== activeView && previousView !== 'landing'
        ? previousView
        : 'home';
    try {
      window.history.replaceState({ appView: target }, '', window.location.href);
    } catch {
      // ignore
    }
    setActiveView(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const notify = (title: string, message: string) => {
    setToast({ title, message });
  };

  // Public mutations
  const handleRegisterAlumni = async (payload: RegisterAlumniPayload) => {
    try {
      const { nextState, message } = await submitAlumniRegistrationApi(payload, data);
      setData(nextState);
      notify('Pendaftaran Terkirim', message);
      navigate('home');
    } catch (err) {
      notify('Gagal Mengirim', err instanceof Error ? err.message : 'Terjadi kesalahan jaringan.');
    }
  };

  const handleVerifyOwnProfile = async (noWa: string, pin: string) => {
    return verifyMemberProfileApi(noWa, pin, data);
  };

  const handleSaveOwnProfile = async (payload: UpdateOwnProfilePayload) => {
    const { nextState, message } = await updateOwnProfileApi(payload, data);
    setData(nextState);
    return message;
  };

  const handleSubmitSaran = async (nama: string, kategori: string, isi: string) => {
    try {
      const { nextState, message } = await submitSaranApi(nama, kategori, isi, data);
      setData(nextState);
      notify('Saran Terkirim', message);
    } catch (err) {
      notify('Gagal Mengirim Saran', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    }
  };

  const handleSubmitKerjasama = async (payload: KerjasamaPayload) => {
    const { nextState, message } = await submitKerjasamaApi(payload, data);
    setData(nextState);
    return message;
  };

  const handleSubmitBannerRequest = async (payload: BannerRequestPayload) => {
    try {
      const { nextState, message } = await submitBannerRequestApi(payload, data);
      setData(nextState);
      notify('Pengajuan Banner Diterima', message);
    } catch (err) {
      notify('Gagal Mengajukan Banner', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    }
  };

  // Admin 1 handlers
  const handleAdmin1Login = async (pin: string) => {
    const dash = await verifyAndFetchAdminDashboard('Admin_1', pin, data);
    setData((prev) => ({
      ...prev,
      alumni: dash.alumni,
      banners: dash.banners,
      pengumuman: dash.pengumuman,
      saran: dash.saran,
      kerjasama: dash.kerjasama,
      mengenang: dash.mengenang,
      config: dash.config,
      pendingCount: dash.alumni.filter((a) => a.status === 'PENDING').length,
    }));
    setAdmin1Pin(pin);
  };

  const handleApproveAlumni = async (id: string) => {
    if (!admin1Pin) return;
    const next = await adminUpdateAlumniStatusApi(admin1Pin, id, 'APPROVED', data);
    setData(next);
    notify('Alumni Disetujui', 'Profil alumni kini aktif dan tampil di direktori utama.');
  };

  const handleRejectAlumni = async (id: string) => {
    if (!admin1Pin) return;
    const next = await adminDeleteRowApi('Admin_1', admin1Pin, 'Data_Alumni', id, data);
    setData(next);
    notify('Pendaftaran Ditolak', 'Data pendaftar telah dihapus dari antrean verifikasi.');
  };

  const handleAdmin1EditAlumni = async (
    id: string,
    updates: {
      nama: string;
      profesi: string;
      kotaKab: string;
      noWa: string;
      pinProfil?: string;
      fotoBase64?: string;
    }
  ) => {
    if (!admin1Pin) return;
    const next = await adminEditAlumniApi(admin1Pin, id, updates, data);
    setData(next);
    notify('Data Anggota Diperbarui', 'Perubahan profil dan/atau PIN Pribadi anggota berhasil disimpan.');
  };

  const handleAdmin1UpdateKerjasama = async (id: string, status: KerjasamaStatus) => {
    if (!admin1Pin) return;
    const next = await adminUpdateKerjasamaStatusApi('Admin_1', admin1Pin, id, status, data);
    setData(next);
    notify('Status Kerjasama Diperbarui', `Status usulan kerjasama kini menjadi ${status}.`);
  };

  const handleDeleteRow = async (
    sheet:
      | 'Data_Alumni'
      | 'Banner_Slider'
      | 'Pengumuman'
      | 'Kotak_Saran'
      | 'Kerjasama_Komunitas'
      | 'Mengenang_Wafat',
    id: string
  ) => {
    if (!admin1Pin) return;
    const next = await adminDeleteRowApi('Admin_1', admin1Pin, sheet, id, data);
    setData(next);
    notify('Data Dihapus', 'Baris data berhasil dihapus.');
  };

  const handleActivateBanner = async (id: string, urutan: number) => {
    if (!admin1Pin) return;
    const next = await adminActivateBannerApi('Admin_1', admin1Pin, id, urutan, data);
    setData(next);
    notify('Banner Diaktifkan', 'Banner kini tayang sesuai jadwal yang ditentukan.');
  };

  const handleAdmin1AddBanner = async (payload: BannerAdminPayload) => {
    if (!admin1Pin) return;
    const next = await adminAddBannerApi('Admin_1', admin1Pin, payload, data);
    setData(next);
    notify('Banner Ditambahkan', 'Banner baru berhasil disimpan.');
  };

  const handleAdmin1EditBanner = async (id: string, payload: BannerAdminPayload) => {
    if (!admin1Pin) return;
    const next = await adminEditBannerApi('Admin_1', admin1Pin, id, payload, data);
    setData(next);
    notify('Banner Diperbarui', 'Perubahan detail banner berhasil disimpan.');
  };

  const handleAddPengumuman = async (judul: string, kategori: string, isi: string) => {
    if (!admin1Pin) return;
    const next = await adminAddPengumumanApi(admin1Pin, judul, kategori, isi, data);
    setData(next);
    notify('Pengumuman Diterbitkan', 'Informasi baru sudah tampil di halaman Pengumuman.');
  };

  const handleAddMengenang = async (payload: MengenangPayload) => {
    if (!admin1Pin) return;
    const next = await adminAddMengenangApi(admin1Pin, payload, data);
    setData(next);
    notify('Data Mengenang Ditambahkan', 'Catatan mengenang telah tersimpan dan tampil saat fitur aktif.');
  };

  const handleEditMengenang = async (id: string, payload: MengenangPayload) => {
    if (!admin1Pin) return;
    const next = await adminEditMengenangApi(admin1Pin, id, payload, data);
    setData(next);
    notify('Data Mengenang Diperbarui', 'Perubahan catatan mengenang berhasil disimpan.');
  };

  const handleAdmin1SaveConfig = async (cfg: Partial<AppConfig>) => {
    if (!admin1Pin) return;
    const next = await adminSaveConfigApi('Admin_1', admin1Pin, cfg, data);
    setData(next);
    if (cfg.mengenang_enabled !== undefined) {
      notify(
        cfg.mengenang_enabled ? 'Fitur Mengenang Diaktifkan' : 'Fitur Mengenang Dinonaktifkan',
        cfg.mengenang_enabled
          ? 'Menu dan halaman Mengenang kini tampil untuk seluruh anggota.'
          : 'Menu dan halaman Mengenang disembunyikan dari tampilan publik.'
      );
      return;
    }
    notify('Pengaturan Disimpan', 'Pengaturan pengurus berhasil diperbarui.');
  };

  // Admin 2 handlers
  const handleAdmin2Login = async (pin: string) => {
    const dash = await verifyAndFetchAdminDashboard('Admin_2', pin, data);
    setData((prev) => ({
      ...prev,
      config: dash.config,
      banners: dash.banners,
      kerjasama: dash.kerjasama,
    }));
    setAdmin2Pin(pin);
  };

  const handleAdmin2SaveConfig = async (cfg: Partial<AppConfig>, introLogoBase64?: string) => {
    if (!admin2Pin) return;
    const next = await adminSaveConfigApi('Admin_2', admin2Pin, cfg, data, introLogoBase64);
    setData(next);
    notify(
      'Pengaturan Disimpan',
      cfg.app_mode
        ? `Mode aplikasi aktif: ${cfg.app_mode === 'komunitas' ? 'App Komunitas (Tanpa Kelas)' : 'App Alumni Sekolah (Kelas 1–3)'}.`
        : 'Perubahan konfigurasi sistem, tentang, peluang usaha, atau footer telah diterapkan.'
    );
  };

  const handleAdmin2AddBanner = async (payload: BannerAdminPayload) => {
    if (!admin2Pin) return;
    const next = await adminAddBannerApi('Admin_2', admin2Pin, payload, data);
    setData(next);
    notify('Banner Ditambahkan', 'Banner baru berhasil disimpan oleh Tim App.');
  };

  const handleAdmin2EditBanner = async (id: string, payload: BannerAdminPayload) => {
    if (!admin2Pin) return;
    const next = await adminEditBannerApi('Admin_2', admin2Pin, id, payload, data);
    setData(next);
    notify('Banner Diperbarui', 'Perubahan detail banner berhasil disimpan.');
  };

  const handleAdmin2ActivateBanner = async (id: string, urutan: number) => {
    if (!admin2Pin) return;
    const next = await adminActivateBannerApi('Admin_2', admin2Pin, id, urutan, data);
    setData(next);
    notify('Banner Diaktifkan', 'Banner kini tayang sesuai jadwal yang ditentukan.');
  };

  const handleAdmin2DeleteBanner = async (id: string) => {
    if (!admin2Pin) return;
    const next = await adminDeleteRowApi('Admin_2', admin2Pin, 'Banner_Slider', id, data);
    setData(next);
    notify('Banner Dihapus', 'Banner berhasil dihapus.');
  };

  const handleAdmin2UpdateKerjasama = async (id: string, status: KerjasamaStatus) => {
    if (!admin2Pin) return;
    const next = await adminUpdateKerjasamaStatusApi('Admin_2', admin2Pin, id, status, data);
    setData(next);
    notify('Status Kerjasama Diperbarui', `Status usulan kerjasama kini menjadi ${status}.`);
  };

  const handleAdmin2DeleteKerjasama = async (id: string) => {
    if (!admin2Pin) return;
    const next = await adminDeleteRowApi('Admin_2', admin2Pin, 'Kerjasama_Komunitas', id, data);
    setData(next);
    notify('Data Dihapus', 'Usulan kerjasama berhasil dihapus.');
  };

  const handleResetDemo = () => {
    const fresh = resetLocalDemoState();
    setData(fresh);
    notify('Data Direset', 'Data contoh lokal dikembalikan ke kondisi awal.');
  };

  const shortBrand = data.config.app_title.length > 26
    ? 'ALUMNI NUSANTARA'
    : data.config.app_title;

  const gridContainerClass =
    directoryLayout === 'list'
      ? 'grid grid-cols-1 md:grid-cols-2 gap-3'
      : directoryLayout === 'grid2'
        ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4'
        : 'grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-4';

  const marqueeText =
    data.config.marquee_text?.trim() ||
    `${data.config.app_title} · Silaturahmi Lintas Kelas, Sinergi Usaha Anggota & Ruang Ibadah Harian`;

  const showMarquee = activeView !== 'admin1' && activeView !== 'admin2';

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100 flex flex-col">
      <SplashIntro
        visible={splashVisible}
        config={data.config}
        onFinish={() => setSplashVisible(false)}
      />

      {/* TOP NAVIGATION BAR */}
      <header className="sticky top-0 z-30 h-14 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-md border-b border-stone-200/90 dark:border-zinc-800/90">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Brand + Drawer Trigger */}
          <div className="flex items-center gap-2.5 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka menu navigasi"
              className="cursor-pointer min-h-[44px] min-w-[44px] -ml-2 rounded-xl flex items-center justify-center text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-900 transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => navigate('home')}
              className="cursor-pointer text-sm sm:text-base font-extrabold tracking-tight text-stone-900 dark:text-white whitespace-nowrap shrink-0 truncate max-w-[200px] sm:max-w-none"
            >
              {shortBrand}
            </button>
          </div>

          {/* Zone 2: Clean single-line desktop navigation */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-stone-600 dark:text-zinc-300">
            {(
              [
                { id: 'landing', label: 'Tentang' },
                { id: 'home', label: 'Direktori' },
                { id: 'register', label: 'Daftar' },
                { id: 'editProfile', label: 'Edit Profil' },
                { id: 'pribadi', label: 'Pribadi Hub' },
                { id: 'info', label: 'Pengumuman' },
                ...(data.config.mengenang_enabled
                  ? [{ id: 'mengenang' as const, label: 'Mengenang' }]
                  : []),
              ] as Array<{ id: AppView; label: string }>
            ).map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => {
                  if (link.id === 'editProfile') setEditPrefillWa('');
                  navigate(link.id);
                }}
                className={`cursor-pointer py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  (link.id === 'landing' ? tentangOpen : !tentangOpen && activeView === link.id)
                    ? 'border-teal-800 dark:border-teal-400 text-teal-900 dark:text-teal-300 font-semibold'
                    : 'border-transparent hover:text-stone-900 dark:hover:text-white'
                }`}
              >
                {link.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single primary CTA on desktop, theme toggle on mobile */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setBannerModalOpen(true)}
              className="cursor-pointer hidden lg:inline-flex items-center gap-2 min-h-[40px] px-4 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Megaphone className="w-3.5 h-3.5" />
              <span>Pasang Banner</span>
            </button>
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Ubah mode terang atau gelap"
              className="cursor-pointer lg:hidden min-h-[44px] min-w-[44px] -mr-2 rounded-xl flex items-center justify-center text-stone-700 dark:text-amber-300 hover:bg-stone-100 dark:hover:bg-zinc-900 transition-colors"
            >
              {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* TOP MARQUEE RUNNING TEXT BAR */}
      {showMarquee && (
        <div
          aria-label="Informasi berjalan"
          className="bg-teal-950 text-amber-100 border-b border-teal-900/80 overflow-hidden select-none"
        >
          <div className="animate-alumni-marquee py-1.5 text-xs font-medium tracking-wide">
            <span className="px-8 whitespace-nowrap">{marqueeText}</span>
            <span className="text-amber-400/80" aria-hidden="true">✦</span>
            <span className="px-8 whitespace-nowrap">{marqueeText}</span>
            <span className="text-amber-400/80" aria-hidden="true">✦</span>
          </div>
        </div>
      )}

      {/* NAVIGATION DRAWER */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            className="w-80 max-w-[85vw] h-full bg-white dark:bg-zinc-900 border-r border-stone-200 dark:border-zinc-800 shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-stone-200 dark:border-zinc-800 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold tracking-tight text-stone-900 dark:text-white">
                  Menu App {groupLabel}
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Tutup menu"
                  className="cursor-pointer min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-stone-500 hover:bg-stone-100 dark:hover:bg-zinc-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <p className="text-xs text-stone-500 dark:text-zinc-400">{memberLabel} Terdaftar</p>
                  <p className="text-xl font-extrabold tabular-nums text-stone-900 dark:text-white">
                    {approvedAlumni.length}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-stone-500 dark:text-zinc-400">Sedang Online</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.75)] animate-slow-blink shrink-0"
                    />
                    <p className="text-xl font-extrabold tabular-nums text-teal-800 dark:text-teal-400">
                      {data.onlineCount}
                    </p>
                  </div>
                </div>
              </div>
              {data.pendingCount > 0 && (
                <p className="text-xs text-amber-700 dark:text-amber-400 font-medium tabular-nums">
                  {data.pendingCount} pendaftar menunggu verifikasi pengurus
                </p>
              )}
            </div>

            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {(
                [
                  { id: 'landing' as const, label: 'Beranda & Tentang App', icon: Info },
                  { id: 'home' as const, label: `Direktori ${groupLabel}`, icon: Home },
                  { id: 'register' as const, label: `Daftar ${memberLabel} Baru`, icon: UserPlus },
                  { id: 'editProfile' as const, label: 'Ubah Foto & Profil Saya', icon: PencilLine },
                  { id: 'info' as const, label: 'Info & Pengumuman', icon: Megaphone },
                  ...(data.config.mengenang_enabled
                    ? [{ id: 'mengenang' as const, label: 'Mengenang / Wafat', icon: Heart }]
                    : []),
                  { id: 'saran' as const, label: 'Kotak Saran Pengurus', icon: MessageSquare },
                  { id: 'kerjasama' as const, label: 'Kerjasama & Peluang Usaha', icon: Handshake },
                  { id: 'pribadi' as const, label: 'Pribadi Hub (Ibadah)', icon: BookOpen },
                ]
              ).map((item) => {
                const Icon = item.icon;
                const active = item.id === 'landing' ? tentangOpen : !tentangOpen && activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === 'editProfile') setEditPrefillWa('');
                      navigate(item.id);
                    }}
                    className={`cursor-pointer w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-900 dark:text-teal-300 font-semibold'
                        : 'text-stone-700 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setBannerModalOpen(true);
                }}
                className="cursor-pointer w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors"
              >
                <Store className="w-4 h-4 shrink-0" />
                <span>Pasang Banner / Kas</span>
              </button>

              <div className="my-3 border-t border-stone-200 dark:border-zinc-800" />
              <p className="px-3.5 py-1 text-xs font-semibold text-stone-400">Pengurus &amp; Pengelola</p>

              <button
                type="button"
                onClick={() => navigate('admin1')}
                className={`cursor-pointer w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors ${
                  activeView === 'admin1'
                    ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-900 dark:text-teal-300 font-semibold'
                    : 'text-stone-700 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800'
                }`}
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Admin 1 (Pengurus)</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('admin2')}
                className={`cursor-pointer w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors ${
                  activeView === 'admin2'
                    ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-900 dark:text-teal-300 font-semibold'
                    : 'text-stone-700 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800'
                }`}
              >
                <Sliders className="w-4 h-4 shrink-0" />
                <span>Admin 2 (Tim App)</span>
              </button>
            </nav>

            <div className="p-4 border-t border-stone-200 dark:border-zinc-800 space-y-2.5">
              {data.config.pwa_install_enabled !== false && <PWAInstallButton />}
              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                className="cursor-pointer w-full min-h-[44px] px-4 rounded-xl border border-stone-200 dark:border-zinc-700 text-xs font-semibold text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 flex items-center justify-center gap-2 transition-colors"
              >
                {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
                <span>{darkMode ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* MAIN CONTENT */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-24 lg:pb-12">
        {liveLoadError && (
          <div
            role="alert"
            className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-900 dark:text-amber-200"
          >
            <p className="font-medium">
              Koneksi ke server data sedang lambat atau terputus. Data terbaru belum dapat dimuat.
            </p>
            <button
              type="button"
              onClick={() => {
                setLiveLoadError(false);
                loadData();
              }}
              className="cursor-pointer inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Coba Lagi</span>
            </button>
          </div>
        )}

        {/* Tentang tampil sebagai pop-up modal agar halaman utama langsung di Direktori */}

        {activeView === 'home' && (
          <div className="space-y-7">
            <BannerSlider
              banners={data.banners}
              maxSlots={data.config.banner_slot_count}
              onOpenPackageModal={() => setBannerModalOpen(true)}
            />

            {/* SEARCH, FILTER (KELAS 1-3 HANYA DI MODE ALUMNI) & PILIHAN TAMPILAN */}
            <section aria-label="Pencarian dan filter direktori" className="space-y-3.5">
              <div className="flex flex-col lg:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      isKomunitas
                        ? 'Cari nama anggota, bidang profesi, usaha anggota, atau kota...'
                        : 'Cari nama alumni, profesi, usaha anggota, atau kota...'
                    }
                    className="w-full min-h-[44px] pl-10 pr-10 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Hapus pencarian"
                      className="cursor-pointer absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-stone-400 hover:text-stone-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className={isKomunitas ? 'flex items-center gap-2' : 'grid grid-cols-3 sm:flex sm:items-center gap-2'}>
                  {!isKomunitas && (
                    <>
                      <select
                        value={filterK1}
                        onChange={(e) => setFilterK1(e.target.value)}
                        aria-label="Filter Kelas 1"
                        className="cursor-pointer min-h-[44px] px-2.5 sm:px-3 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-700"
                      >
                        <option value="">Kelas 1</option>
                        {KELAS_1_LIST.map((k) => (
                          <option key={k} value={k}>
                            {k}
                          </option>
                        ))}
                      </select>

                      <select
                        value={filterK2}
                        onChange={(e) => setFilterK2(e.target.value)}
                        aria-label="Filter Kelas 2"
                        className="cursor-pointer min-h-[44px] px-2.5 sm:px-3 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-700"
                      >
                        <option value="">Kelas 2</option>
                        {KELAS_2_LIST.map((k) => (
                          <option key={k} value={k}>
                            {k}
                          </option>
                        ))}
                      </select>

                      <select
                        value={filterK3}
                        onChange={(e) => setFilterK3(e.target.value)}
                        aria-label="Filter Kelas 3"
                        className="cursor-pointer min-h-[44px] px-2.5 sm:px-3 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-700"
                      >
                        <option value="">Kelas 3</option>
                        {KELAS_3_LIST.map((k) => (
                          <option key={k} value={k}>
                            {k}
                          </option>
                        ))}
                      </select>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => setOnlyUmkm((v) => !v)}
                    className={`cursor-pointer ${
                      isKomunitas ? 'w-full sm:w-auto' : 'col-span-3 sm:col-span-1'
                    } min-h-[44px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                      onlyUmkm
                        ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                        : 'border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-stone-700 dark:text-zinc-300 hover:bg-stone-50 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <Store className="w-3.5 h-3.5" />
                    <span>Usaha Anggota</span>
                  </button>
                </div>
              </div>

              {/* BAR STATISTIK + INDIKATOR ONLINE BERKEDIP PELAN + SWITCHER TAMPILAN */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-zinc-400">
                  <span>
                    Menampilkan{' '}
                    <strong className="text-stone-900 dark:text-white tabular-nums">
                      {filteredAlumni.length}
                    </strong>{' '}
                    dari <span className="tabular-nums">{approvedAlumni.length}</span>{' '}
                    {memberLabel.toLowerCase()}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-teal-800 dark:text-teal-400 tabular-nums">
                    <span
                      aria-hidden="true"
                      className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.75)] animate-slow-blink shrink-0"
                    />
                    <span>{data.onlineCount} online</span>
                  </span>
                  {hasActiveFilter && (
                    <>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="cursor-pointer inline-flex items-center gap-1 text-teal-800 dark:text-teal-400 font-semibold hover:underline"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Reset</span>
                      </button>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditPrefillWa('');
                      navigate('editProfile');
                    }}
                    className="cursor-pointer inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-amber-400 text-xs font-semibold text-stone-700 dark:text-zinc-200 transition-colors"
                  >
                    <PencilLine className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>Edit Profil</span>
                  </button>

                  {/* Segmented Control: List | Grid 2 | Grid 3 */}
                  <div
                    role="group"
                    aria-label="Pilih mode tampilan direktori"
                    className="inline-flex items-center gap-1 p-1 rounded-xl bg-stone-200/75 dark:bg-zinc-800/90"
                  >
                    {(
                      [
                        { id: 'list', label: 'List', icon: List },
                        { id: 'grid2', label: 'Grid 2', icon: Grid2x2 },
                        { id: 'grid3', label: 'Grid 3', icon: Grid3x3 },
                      ] as const
                    ).map((mode) => {
                      const Icon = mode.icon;
                      const active = directoryLayout === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setDirectoryLayout(mode.id)}
                          className={`cursor-pointer inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-white dark:bg-zinc-900 text-teal-800 dark:text-teal-300 shadow-xs'
                              : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{mode.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* DIREKTORI ANGGOTA (LIST / GRID 2 / GRID 3) */}
            <section aria-label="Direktori anggota">
              {filteredAlumni.length === 0 ? (
                <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 py-14 px-6 text-center space-y-2">
                  <Users className="w-8 h-8 mx-auto text-stone-400" />
                  <h2 className="text-base font-bold text-stone-900 dark:text-white">
                    {memberLabel} tidak ditemukan
                  </h2>
                  <p className="text-sm text-stone-500 dark:text-zinc-400 max-w-sm mx-auto">
                    {isKomunitas
                      ? 'Ubah kata kunci pencarian atau matikan filter usaha anggota.'
                      : 'Ubah kata kunci pencarian atau pilih ulang filter Kelas 1, Kelas 2, dan Kelas 3.'}
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="cursor-pointer mt-2 inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold"
                  >
                    Tampilkan Semua {memberLabel}
                  </button>
                </div>
              ) : (
                <div className={gridContainerClass}>
                  {filteredAlumni.map((alumni) => (
                    <AlumniGridCard
                      key={alumni.id}
                      alumni={alumni}
                      layout={directoryLayout}
                      appMode={data.config.app_mode}
                      onSelect={setSelectedAlumni}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* SAMBUNGAN OPSIONAL KE KOMUNITAS / PASAR LEBIH LUAS (DIKONTROL PENGURUS DI ADMIN 1) */}
            {data.config.market_connect_enabled &&
              Array.isArray(data.config.market_connect_links) &&
              data.config.market_connect_links.length > 0 && (
                <section
                  aria-label="Jaringan komunitas dan pasar lebih luas"
                  className="pt-4 border-t border-stone-200 dark:border-zinc-800 space-y-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Globe className="w-4 h-4 text-teal-800 dark:text-teal-400 shrink-0" />
                      <h2 className="text-sm sm:text-base font-bold text-stone-900 dark:text-white">
                        {data.config.market_connect_title || 'Jaringan Komunitas & Pasar Lebih Luas'}
                      </h2>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {data.config.market_connect_links.map((item) => {
                      const safeUrl = /^https?:\/\//i.test(item.url.trim())
                        ? item.url.trim()
                        : `https://${item.url.trim()}`;
                      return (
                        <a
                          key={item.id}
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-teal-700 dark:hover:border-teal-500 p-4 flex items-center justify-between gap-3 transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-teal-800 dark:text-teal-400">
                              {item.kategori || 'Komunitas / Pasar'}
                            </p>
                            <p className="text-sm font-bold text-stone-900 dark:text-white truncate mt-0.5">
                              {item.nama}
                            </p>
                            {item.deskripsi && (
                              <p className="text-xs text-stone-500 dark:text-zinc-400 line-clamp-1 mt-0.5">
                                {item.deskripsi}
                              </p>
                            )}
                          </div>
                          <ExternalLink className="w-4 h-4 text-stone-400 group-hover:text-teal-700 dark:group-hover:text-teal-400 shrink-0 transition-colors" />
                        </a>
                      );
                    })}
                  </div>
                </section>
              )}
          </div>
        )}

        {activeView === 'register' && (
          <RegisterAlumniView
            appMode={data.config.app_mode}
            maxEtalase={data.config.max_etalase_count}
            onSubmit={handleRegisterAlumni}
            onBack={goBack}
          />
        )}

        {activeView === 'editProfile' && (
          <EditProfileView
            appMode={data.config.app_mode}
            maxEtalase={data.config.max_etalase_count}
            waPengurus={data.config.wa_pengurus}
            prefillWa={editPrefillWa}
            onVerify={handleVerifyOwnProfile}
            onSaveProfile={handleSaveOwnProfile}
            onBack={goBack}
          />
        )}

        {activeView === 'kerjasama' && (
          <KerjasamaView
            config={data.config}
            initialIntent={kerjasamaIntent}
            onSubmit={handleSubmitKerjasama}
            onBack={goBack}
          />
        )}

        {activeView === 'info' && <InfoView pengumuman={data.pengumuman} />}
        {activeView === 'mengenang' && (
          <MengenangView config={data.config} list={data.mengenang} onBack={goBack} />
        )}
        {activeView === 'saran' && (
          <SaranView saranList={data.saran} onSubmit={handleSubmitSaran} onBack={goBack} />
        )}
        {activeView === 'pribadi' && <PribadiHubView />}

        {activeView === 'admin1' && (
          <Admin1View
            data={data}
            isLiveGas={backendMode === 'gas'}
            adminPin={admin1Pin}
            onLogin={handleAdmin1Login}
            onLogout={() => setAdmin1Pin(null)}
            onBack={goBack}
            onApproveAlumni={handleApproveAlumni}
            onRejectAlumni={handleRejectAlumni}
            onEditAlumni={handleAdmin1EditAlumni}
            onUpdateKerjasamaStatus={handleAdmin1UpdateKerjasama}
            onDeleteRow={handleDeleteRow}
            onActivateBanner={handleActivateBanner}
            onAddBanner={handleAdmin1AddBanner}
            onEditBanner={handleAdmin1EditBanner}
            onAddPengumuman={handleAddPengumuman}
            onAddMengenang={handleAddMengenang}
            onEditMengenang={handleEditMengenang}
            onSaveConfig={handleAdmin1SaveConfig}
          />
        )}

        {activeView === 'admin2' && (
          <Admin2View
            config={data.config}
            banners={data.banners}
            kerjasama={data.kerjasama}
            isLiveGas={backendMode === 'gas'}
            adminPin={admin2Pin}
            onLogin={handleAdmin2Login}
            onLogout={() => setAdmin2Pin(null)}
            onBack={goBack}
            onSaveConfig={handleAdmin2SaveConfig}
            onAddBanner={handleAdmin2AddBanner}
            onEditBanner={handleAdmin2EditBanner}
            onActivateBanner={handleAdmin2ActivateBanner}
            onDeleteBanner={handleAdmin2DeleteBanner}
            onUpdateKerjasamaStatus={handleAdmin2UpdateKerjasama}
            onDeleteKerjasama={handleAdmin2DeleteKerjasama}
            onReplaySplash={() => setSplashVisible(true)}
            onRefreshFromBackend={loadData}
            onResetDemoData={handleResetDemo}
          />
        )}

        {/* GLOBAL FOOTER ON PUBLIC PAGES (ZERO TECHNICAL JARGON + KERJASAMA KOMUNITAS LAIN) */}
        {(activeView === 'landing' ||
          activeView === 'home' ||
          activeView === 'info' ||
          activeView === 'mengenang' ||
          activeView === 'pribadi') && (
          <footer className="pt-8 mt-12 border-t border-stone-200 dark:border-zinc-800 space-y-5 text-xs text-stone-500 dark:text-zinc-400">
            {/* Ajak Kerjasama Komunitas Lain */}
            <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Handshake className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-stone-900 dark:text-white">
                    Punya Komunitas Lain &amp; Ingin Bekerjasama?
                  </p>
                  <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                    Ajukan kolaborasi kegiatan atau sinergi lintas komunitas langsung ke Pengurus dan Tim App.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('kerjasama')}
                className="cursor-pointer min-h-[42px] px-4 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
              >
                <Handshake className="w-4 h-4" />
                <span>Ajukan Kerjasama Komunitas</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="font-semibold text-stone-800 dark:text-zinc-200">
                  {data.config.footer_copyright}
                </p>
                <p>{data.config.footer_subtext}</p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setEditPrefillWa('');
                    navigate('editProfile');
                  }}
                  className="cursor-pointer hover:text-stone-900 dark:hover:text-white transition-colors"
                >
                  Ubah Profil
                </button>
                <button
                  type="button"
                  onClick={() => navigate('kerjasama')}
                  className="cursor-pointer hover:text-stone-900 dark:hover:text-white transition-colors"
                >
                  Kerjasama Komunitas
                </button>
                {data.config.mengenang_enabled && (
                  <button
                    type="button"
                    onClick={() => navigate('mengenang')}
                    className="cursor-pointer hover:text-stone-900 dark:hover:text-white transition-colors"
                  >
                    Mengenang
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate('saran')}
                  className="cursor-pointer hover:text-stone-900 dark:hover:text-white transition-colors"
                >
                  Kotak Saran
                </button>
                <button
                  type="button"
                  onClick={() => navigate('admin1')}
                  className="cursor-pointer hover:text-stone-900 dark:hover:text-white transition-colors"
                >
                  Panel Pengurus
                </button>
                <button
                  type="button"
                  onClick={() => navigate('admin2')}
                  className="cursor-pointer hover:text-stone-900 dark:hover:text-white transition-colors"
                >
                  Panel Tim App
                </button>
              </div>
            </div>
          </footer>
        )}
      </main>

      {/* MOBILE FIXED BOTTOM TAB BAR */}
      <nav
        aria-label="Navigasi utama bawah"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md border-t border-stone-200 dark:border-zinc-800 pb-safe"
      >
        <div className="grid grid-cols-4 h-15">
          {(
            [
              { id: 'landing', label: 'Tentang', icon: Info },
              { id: 'home', label: 'Direktori', icon: Home },
              { id: 'pribadi', label: 'Ibadah', icon: BookOpen },
              { id: 'info', label: 'Info', icon: Megaphone },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = item.id === 'landing' ? tentangOpen : !tentangOpen && activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`cursor-pointer flex flex-col items-center justify-center gap-1 transition-colors ${
                  active
                    ? 'text-teal-800 dark:text-teal-400 font-semibold'
                    : 'text-stone-500 dark:text-zinc-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* MODALS & OFFLINE INDICATOR */}
      <AlumniProfileModal
        alumni={selectedAlumni}
        appMode={data.config.app_mode}
        appTitle={data.config.app_title}
        isFromShare={openedFromShare}
        onClose={() => {
          setSelectedAlumni(null);
          setOpenedFromShare(false);
          clearSharedQueryParam();
        }}
        onGoHome={() => {
          setSelectedAlumni(null);
          setOpenedFromShare(false);
          clearSharedQueryParam();
          navigate('home');
        }}
        onEditProfile={(person) => {
          setSelectedAlumni(null);
          setOpenedFromShare(false);
          clearSharedQueryParam();
          setEditPrefillWa(person.izinWa ? person.noWa : '');
          navigate('editProfile');
        }}
      />

      {tentangOpen && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Tentang Aplikasi & Peluang Usaha"
          onClick={(e) => {
            if (e.target === e.currentTarget) setTentangOpen(false);
          }}
        >
          <div className="w-full max-w-5xl max-h-[92vh] rounded-3xl bg-stone-50 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden">
            <div className="px-4 sm:px-6 py-3.5 bg-white dark:bg-zinc-900 border-b border-stone-200 dark:border-zinc-800 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/70 text-teal-800 dark:text-teal-300 flex items-center justify-center shrink-0">
                  <Info className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-stone-900 dark:text-white truncate">
                    Tentang {shortBrand}
                  </h2>
                  <p className="text-[11px] text-stone-500 dark:text-zinc-400 truncate">
                    Profil komunitas, fitur aplikasi &amp; peluang usaha kerjasama
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTentangOpen(false)}
                aria-label="Tutup pop-up Tentang"
                className="cursor-pointer w-10 h-10 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-stone-700 dark:text-zinc-200 flex items-center justify-center shrink-0 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-5 sm:py-7">
              <LandingAndAboutView
                config={data.config}
                alumni={data.alumni}
                onlineCount={data.onlineCount}
                mengenangCount={data.mengenang.length}
                onNavigate={(view) => {
                  setTentangOpen(false);
                  navigate(view);
                }}
                onOpenKerjasama={openKerjasama}
                onSelectAlumni={(person) => {
                  setTentangOpen(false);
                  setSelectedAlumni(person);
                }}
                onOpenBannerModal={() => {
                  setTentangOpen(false);
                  setBannerModalOpen(true);
                }}
              />
            </div>
            <div className="px-4 sm:px-6 py-3 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border-t border-stone-200 dark:border-zinc-800 flex items-center gap-2.5 shrink-0 pb-safe">
              <button
                type="button"
                onClick={() => {
                  setTentangOpen(false);
                  navigate('home');
                }}
                className="cursor-pointer flex-1 min-h-[44px] px-4 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Home className="w-4 h-4 shrink-0" />
                <span>Kembali ke Direktori</span>
              </button>
              <button
                type="button"
                onClick={() => setTentangOpen(false)}
                className="cursor-pointer min-h-[44px] px-4 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-stone-800 dark:text-zinc-100 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors"
              >
                <X className="w-4 h-4 shrink-0" />
                <span>Tutup</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <BannerPackageModal
        open={bannerModalOpen}
        config={data.config}
        onClose={() => setBannerModalOpen(false)}
        onSubmit={handleSubmitBannerRequest}
      />

      {toast && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/65 backdrop-blur-xs p-4"
          onClick={() => setToast(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 text-center shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <CheckCircle2 className="w-10 h-10 mx-auto text-teal-700 dark:text-teal-400" />
            <h3 className="text-base font-bold text-stone-900 dark:text-white">{toast.title}</h3>
            <p className="text-sm text-stone-600 dark:text-zinc-300 leading-relaxed">
              {toast.message}
            </p>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="cursor-pointer w-full min-h-[44px] rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-sm font-semibold transition-colors"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
