import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  GraduationCap,
  Handshake,
  Heart,
  MapPin,
  Megaphone,
  MessageCircle,
  Share2,
  Shield,
  Store,
  UserPlus,
  Users,
} from 'lucide-react';
import type { AlumniRecord, AppConfig, AppView } from '../types';
import {
  buildReferralShareUrl,
  getMyReferralCode,
  sanitizeReferralCode,
  saveMyReferralCode,
} from '../utils/referral';
import { PWAInstallButton } from './PWAInstallButton';

export type KerjasamaIntent = 'koordinator' | 'komunitas';

interface LandingAndAboutViewProps {
  config: AppConfig;
  alumni: AlumniRecord[];
  onlineCount: number;
  mengenangCount: number;
  onNavigate: (view: AppView) => void;
  onOpenKerjasama: (intent: KerjasamaIntent) => void;
  onSelectAlumni: (alumni: AlumniRecord) => void;
  onOpenBannerModal: () => void;
}

const formatRupiah = (amount: number): string =>
  new Intl.NumberFormat('id-ID').format(Math.max(0, Math.round(amount || 0)));

const sanitizeUrl = (url: string): string => {
  const trimmed = url.trim();
  if (!trimmed) return '#';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

export const LandingAndAboutView: React.FC<LandingAndAboutViewProps> = ({
  config,
  alumni,
  onlineCount,
  mengenangCount,
  onNavigate,
  onOpenKerjasama,
  onOpenBannerModal,
}) => {
  const [showContract, setShowContract] = useState(false);
  const [myRefCode, setMyRefCode] = useState<string>(() => getMyReferralCode());
  const [refFeedback, setRefFeedback] = useState<string>('');
  const peluangUsahaRef = useRef<HTMLElement | null>(null);

  const cleanMyRef = sanitizeReferralCode(myRefCode);
  const refShareUrl = buildReferralShareUrl(undefined, cleanMyRef);

  const handleMyRefChange = (val: string) => {
    const clean = sanitizeReferralCode(val);
    setMyRefCode(clean);
    saveMyReferralCode(clean);
    setRefFeedback('');
  };

  const handleShareReferral = async () => {
    const shareText = cleanMyRef
      ? `Yuk kenali ${config.app_title}! Bisa dipakai untuk ikatan alumni maupun komunitas lengkap dengan domain sendiri & fitur kas banner (kode referral: ${cleanMyRef}):`
      : `Yuk kenali ${config.app_title}! Bisa dipakai untuk ikatan alumni maupun komunitas lengkap dengan domain sendiri & fitur kas banner:`;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: config.app_title,
          text: shareText,
          url: refShareUrl,
        });
        setRefFeedback(
          cleanMyRef
            ? `Berhasil dibagikan dengan kode referral ${cleanMyRef}!`
            : 'Berhasil dibagikan!'
        );
        window.setTimeout(() => setRefFeedback(''), 3500);
        return;
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
    }

    try {
      await navigator.clipboard.writeText(`${shareText}\n${refShareUrl}`);
      setRefFeedback('Link & pesan referral disalin — siap tempel ke WhatsApp!');
      window.setTimeout(() => setRefFeedback(''), 4000);
    } catch {
      setRefFeedback(refShareUrl);
    }
  };

  const handleCopyReferralLink = async () => {
    try {
      await navigator.clipboard.writeText(refShareUrl);
      setRefFeedback(
        cleanMyRef
          ? `Link referral (${cleanMyRef}) berhasil disalin!`
          : 'Link aplikasi berhasil disalin!'
      );
      window.setTimeout(() => setRefFeedback(''), 3500);
    } catch {
      setRefFeedback(refShareUrl);
    }
  };

  const scrollToPeluangUsaha = () => {
    if (peluangUsahaRef.current) {
      peluangUsahaRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      onOpenKerjasama('koordinator');
    }
  };

  const isKomunitas = config.app_mode === 'komunitas';
  const memberLabel = isKomunitas ? 'Anggota' : 'Alumni';
  const groupLabel = isKomunitas ? 'Komunitas' : 'Alumni';

  const approved = alumni.filter((a) => a.status === 'APPROVED');
  const umkmCount = approved.filter((a) => Boolean(a.namaUsaha)).length;

  const benefitItems = (config.partner_offer_benefits || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const cleanTimAppWa = (config.partner_wa_tim_app || config.wa_pengurus || '').replace(/[^\d]/g, '');
  const waKoordinatorUrl = cleanTimAppWa
    ? `https://wa.me/${cleanTimAppWa}?text=${encodeURIComponent(
        `Halo Tim App, saya tertarik dengan Peluang Usaha Koordinator / Pengelola App Alumni & Komunitas (biaya Rp. ${formatRupiah(
          config.partner_annual_fee
        )}/tahun sudah termasuk domain). Mohon informasi lebih lanjut.`
      )}`
    : '';

  const showMarketLinks =
    config.market_connect_enabled && Array.isArray(config.market_connect_links) && config.market_connect_links.length > 0;

  return (
    <div className="space-y-14 sm:space-y-20 pb-6">
      {/* 01. HERO SECTION — ASYMMETRIC MODERN EDITORIAL SPLIT */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center pt-2 sm:pt-6">
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-semibold tracking-wide text-teal-800 dark:text-teal-400">
              {config.app_title}
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-stone-900 dark:text-white leading-[1.12]">
              {isKomunitas
                ? 'Satu rumah digital untuk menyambung silaturahmi & usaha komunitas.'
                : 'Satu rumah digital untuk menyambung silaturahmi alumni.'}
            </h1>
            <p className="text-base text-stone-600 dark:text-zinc-300 leading-relaxed max-w-xl">
              {config.app_tagline}.{' '}
              {isKomunitas
                ? 'Temukan sesama anggota berdasarkan bidang profesi dan wilayah domisili, promosikan etalase usaha, serta ikuti kabar kegiatan komunitas dalam satu aplikasi yang tenang dan tertata.'
                : 'Temukan kembali sahabat sekelas dari Kelas 1 hingga Kelas 3, dukung usaha sesama anggota, dan ikuti kabar kegiatan angkatan dalam satu tempat yang tenang dan tertata.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="cursor-pointer min-h-[48px] px-6 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Buka Direktori {groupLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="cursor-pointer min-h-[48px] px-5 rounded-xl border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-stone-50 dark:hover:bg-zinc-800 text-stone-800 dark:text-zinc-100 text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              <span>Daftar {memberLabel}</span>
            </button>

            <button
              type="button"
              onClick={scrollToPeluangUsaha}
              className="cursor-pointer min-h-[48px] px-5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-zinc-950 text-sm font-bold inline-flex items-center gap-2 shadow-md shadow-amber-500/20 transition-all whitespace-nowrap shrink-0"
            >
              <Briefcase className="w-4 h-4" />
              <span>Kerjasama &amp; Peluang Usaha</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {config.pwa_install_enabled !== false && <PWAInstallButton compact />}
          </div>

          <div className="pt-6 border-t border-stone-200 dark:border-zinc-800 grid grid-cols-3 gap-4 max-w-md">
            <div>
              <p className="text-2xl font-extrabold tabular-nums text-stone-900 dark:text-white">
                {approved.length}
              </p>
              <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">{memberLabel} Aktif</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold tabular-nums text-stone-900 dark:text-white">
                {umkmCount}
              </p>
              <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">Usaha Anggota</p>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.75)] animate-slow-blink shrink-0"
                />
                <p className="text-2xl font-extrabold tabular-nums text-teal-800 dark:text-teal-400">
                  {onlineCount}
                </p>
              </div>
              <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">Sedang Online</p>
            </div>
          </div>
        </div>

        {/* Clean Landing Overview Card — Member cards stay exclusively in Direktori */}
        <div className="lg:col-span-6">
          <div className="rounded-3xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex items-center gap-4 pb-5 border-b border-stone-100 dark:border-zinc-800">
              {config.intro_logo ? (
                <img
                  src={config.intro_logo}
                  alt={config.app_title}
                  className={`w-14 h-14 object-cover border border-stone-200 dark:border-zinc-700 shrink-0 ${
                    config.intro_logo_shape === 'circle' ? 'rounded-full' : 'rounded-2xl'
                  }`}
                />
              ) : (
                <div className="w-14 h-14 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 flex items-center justify-center shrink-0">
                  <GraduationCap className="w-7 h-7" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                  Portal Resmi
                </p>
                <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-stone-900 dark:text-white truncate">
                  {config.about_community_title || config.app_title}
                </h2>
                {config.about_community_region && (
                  <p className="text-xs text-stone-500 dark:text-zinc-400 flex items-center gap-1 mt-0.5 truncate">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{config.about_community_region}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="cursor-pointer w-full text-left p-3.5 rounded-2xl border border-stone-200/80 dark:border-zinc-800 bg-stone-50/70 dark:bg-zinc-800/40 hover:border-teal-600/50 hover:bg-teal-50/40 dark:hover:bg-teal-950/30 flex items-center justify-between gap-3 transition-colors group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/70 text-teal-800 dark:text-teal-300 flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-stone-900 dark:text-white">
                      Direktori {groupLabel}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-zinc-400 truncate">
                      {isKomunitas
                        ? 'Daftar anggota lengkap berdasarkan profesi & kota'
                        : 'Daftar alumni lengkap beserta filter Kelas 1–3'}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-teal-700 dark:group-hover:text-teal-400 shrink-0 transition-colors" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="cursor-pointer w-full text-left p-3.5 rounded-2xl border border-stone-200/80 dark:border-zinc-800 bg-stone-50/70 dark:bg-zinc-800/40 hover:border-teal-600/50 hover:bg-teal-50/40 dark:hover:bg-teal-950/30 flex items-center justify-between gap-3 transition-colors group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <Store className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-stone-900 dark:text-white">
                      Etalase Usaha &amp; Banner Promo
                    </p>
                    <p className="text-xs text-stone-500 dark:text-zinc-400 truncate">
                      Dukung usaha sesama anggota &amp; pasang banner promosi
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-teal-700 dark:group-hover:text-teal-400 shrink-0 transition-colors" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('info')}
                className="cursor-pointer w-full text-left p-3.5 rounded-2xl border border-stone-200/80 dark:border-zinc-800 bg-stone-50/70 dark:bg-zinc-800/40 hover:border-teal-600/50 hover:bg-teal-50/40 dark:hover:bg-teal-950/30 flex items-center justify-between gap-3 transition-colors group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-400 flex items-center justify-center shrink-0">
                    <Megaphone className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-stone-900 dark:text-white">
                      Pengumuman &amp; Kegiatan
                    </p>
                    <p className="text-xs text-stone-500 dark:text-zinc-400 truncate">
                      Kabar resmi, agenda silaturahmi &amp; info pengurus
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-teal-700 dark:group-hover:text-teal-400 shrink-0 transition-colors" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('pribadi')}
                className="cursor-pointer w-full text-left p-3.5 rounded-2xl border border-stone-200/80 dark:border-zinc-800 bg-stone-50/70 dark:bg-zinc-800/40 hover:border-teal-600/50 hover:bg-teal-50/40 dark:hover:bg-teal-950/30 flex items-center justify-between gap-3 transition-colors group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-stone-900 dark:text-white">
                      Pribadi Hub (Ibadah)
                    </p>
                    <p className="text-xs text-stone-500 dark:text-zinc-400 truncate">
                      Ruang tenang pengingat &amp; panduan ibadah harian
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-teal-700 dark:group-hover:text-teal-400 shrink-0 transition-colors" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 02. BAGIAN 1 — TENTANG 1 KOMUNITAS / IKATAN PENGGUNA APP INI */}
      <section className="pt-8 border-t border-stone-200 dark:border-zinc-800 space-y-6">
        <div className="flex items-center gap-2 text-xs font-semibold text-teal-800 dark:text-teal-400">
          <span className="font-mono text-stone-400 dark:text-zinc-500">BAGIAN 01</span>
          <span>·</span>
          <span>Tentang Komunitas Pengguna App Ini</span>
        </div>

        <div className="rounded-3xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              {config.intro_logo ? (
                <img
                  src={config.intro_logo}
                  alt={config.app_title}
                  className={`w-12 h-12 object-cover border border-stone-200 dark:border-zinc-700 shrink-0 ${
                    config.intro_logo_shape === 'circle' ? 'rounded-full' : 'rounded-xl'
                  }`}
                />
              ) : (
                <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 flex items-center justify-center shrink-0">
                  <Building2 className="w-6 h-6" />
                </div>
              )}
              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900 dark:text-white leading-tight">
                  {config.about_community_title || config.app_title}
                </h2>
                {config.about_community_region && (
                  <p className="text-xs font-medium text-stone-500 dark:text-zinc-400 inline-flex items-center gap-1 mt-1">
                    <MapPin className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                    <span>{config.about_community_region}</span>
                  </p>
                )}
              </div>
            </div>

            <p className="text-sm sm:text-base text-stone-600 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
              {config.about_community_story}
            </p>
          </div>

          <div className="lg:col-span-4 rounded-2xl bg-stone-50 dark:bg-zinc-950 border border-stone-200/80 dark:border-zinc-800 p-5 space-y-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-teal-800 dark:text-teal-400">
                Pengelola Resmi
              </p>
              <p className="text-sm font-bold text-stone-900 dark:text-white">
                {config.app_title}
              </p>
              <p className="text-xs text-stone-500 dark:text-zinc-400 leading-relaxed">
                Aplikasi ini dipasang dan dikelola oleh pengurus {config.app_title} melalui kerjasama resmi bersama Tim App.
              </p>
            </div>
            <div className="pt-3 border-t border-stone-200 dark:border-zinc-800 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => onNavigate('info')}
                className="cursor-pointer min-h-[42px] px-4 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 hover:border-teal-600 text-stone-800 dark:text-zinc-100 text-xs font-semibold inline-flex items-center justify-between transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <Megaphone className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                  <span>Pengumuman Pengurus</span>
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-stone-400" />
              </button>
              {config.mengenang_enabled && (
                <button
                  type="button"
                  onClick={() => onNavigate('mengenang')}
                  className="cursor-pointer min-h-[42px] px-4 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 hover:border-amber-500 text-stone-800 dark:text-zinc-100 text-xs font-semibold inline-flex items-center justify-between transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <Heart className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>Mengenang / Wafat ({mengenangCount})</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-stone-400" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('saran')}
                className="cursor-pointer min-h-[42px] px-4 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 hover:border-teal-600 text-stone-800 dark:text-zinc-100 text-xs font-semibold inline-flex items-center justify-between transition-colors"
              >
                <span>Kirim Saran &amp; Masukan</span>
                <ArrowRight className="w-3.5 h-3.5 text-stone-400" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 03. BAGIAN 2 — TENTANG APP ALUMNI & KOMUNITAS INI (2 FUNGSI) */}
      <section className="space-y-8 pt-8 border-t border-stone-200 dark:border-zinc-800">
        <div className="max-w-2xl space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-teal-800 dark:text-teal-400">
            <span className="font-mono text-stone-400 dark:text-zinc-500">BAGIAN 02</span>
            <span>·</span>
            <span>Tentang App Alumni &amp; Komunitas Ini</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900 dark:text-white leading-tight">
            Satu aplikasi dengan 2 fungsi: untuk Alumni Sekolah maupun Komunitas Umum.
          </h2>
          <p className="text-sm sm:text-base text-stone-600 dark:text-zinc-300 leading-relaxed">
            App ini dirancang fleksibel agar bisa dipakai oleh ikatan alumni sekolah maupun organisasi non-sekolah cukup dengan satu tombol fungsi di pengaturan pengelola.
          </p>
        </div>

        {/* 2 Fungsi Utama Comparison Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div
            className={`rounded-2xl border p-6 space-y-3 transition-colors ${
              !isKomunitas
                ? 'border-teal-700 dark:border-teal-500 bg-teal-50/50 dark:bg-teal-950/30'
                : 'border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="w-10 h-10 rounded-xl bg-teal-800 text-white flex items-center justify-center">
                <GraduationCap className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300">
                {!isKomunitas ? 'Mode Aktif Saat Ini' : 'Fungsi 1'}
              </span>
            </div>
            <h3 className="text-lg font-bold text-stone-900 dark:text-white">
              App Alumni (SD / SMP / SMA / Kampus)
            </h3>
            <p className="text-sm text-stone-600 dark:text-zinc-300 leading-relaxed">
              Dilengkapi pencarian khusus riwayat <strong>Kelas 1, Kelas 2, dan Kelas 3</strong>, profesi, kota domisili, hingga etalase usaha sesama alumni satu angkatan atau lintas angkatan.
            </p>
          </div>

          <div
            className={`rounded-2xl border p-6 space-y-3 transition-colors ${
              isKomunitas
                ? 'border-teal-700 dark:border-teal-500 bg-teal-50/50 dark:bg-teal-950/30'
                : 'border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                {isKomunitas ? 'Mode Aktif Saat Ini' : 'Fungsi 2'}
              </span>
            </div>
            <h3 className="text-lg font-bold text-stone-900 dark:text-white">
              App Komunitas / Paguyuban / Wilayah (Tanpa Kelas)
            </h3>
            <p className="text-sm text-stone-600 dark:text-zinc-300 leading-relaxed">
              Seluruh kolom kelas otomatis disembunyikan agar rapi dan relevan untuk komunitas UMKM, majelis, warga perumahan/RT-RW, hobi, organisasi profesi, maupun paguyuban daerah.
            </p>
          </div>
        </div>

        {/* 4 Core Features Bento */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-7 rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-semibold text-stone-400">01</span>
                <Users className="w-5 h-5 text-teal-700 dark:text-teal-400" />
              </div>
              <h3 className="text-lg font-bold text-stone-900 dark:text-white">
                {isKomunitas
                  ? 'Direktori Anggota Fleksibel Berdasarkan Bidang & Wilayah'
                  : 'Direktori Lengkap Kelas 1, Kelas 2, dan Kelas 3'}
              </h3>
              <p className="text-sm text-stone-600 dark:text-zinc-300 leading-relaxed">
                {isKomunitas
                  ? 'Cari sesama anggota berdasarkan nama, profesi, atau kota domisili. Tersedia tampilan daftar ringkas, grid 2 kolom, hingga grid 3 kolom serta fitur ubah profil mandiri.'
                  : 'Cari kawan lama berdasarkan nama, profesi, kota domisili, atau riwayat kelas secara presisi. Tersedia tampilan daftar ringkas, grid 2 kolom, atau grid 3 kolom serta ubah profil mandiri.'}
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 dark:text-teal-400 hover:underline"
              >
                <span>Jelajahi Direktori</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="md:col-span-5 rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-semibold text-stone-400">02</span>
                <Store className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              </div>
              <h3 className="text-lg font-bold text-stone-900 dark:text-white">
                Etalase Usaha &amp; Promosi Kas {groupLabel}
              </h3>
              <p className="text-sm text-stone-600 dark:text-zinc-300 leading-relaxed">
                Anggota dapat memajang hingga {config.max_etalase_count} foto produk/jasa dari galeri ponsel, serta memasang banner promosi yang kontribusinya masuk ke kas sosial bersama.
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={onOpenBannerModal}
                className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline"
              >
                <span>Lihat Paket Banner</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="md:col-span-5 rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-semibold text-stone-400">03</span>
                <BookOpen className="w-5 h-5 text-teal-700 dark:text-teal-400" />
              </div>
              <h3 className="text-lg font-bold text-stone-900 dark:text-white">
                Pribadi Hub — Ibadah Harian
              </h3>
              <p className="text-sm text-stone-600 dark:text-zinc-300 leading-relaxed">
                Dilengkapi jadwal shalat kota-kota Indonesia sesuai tanggal, kompas arah Kiblat, serta Al-Qur&apos;an 114 surah lengkap teks Arab, arti, dan murottal berjalan ayat demi ayat.
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('pribadi')}
                className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 dark:text-teal-400 hover:underline"
              >
                <span>Buka Pribadi Hub</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="md:col-span-7 rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-semibold text-stone-400">04</span>
                <Shield className="w-5 h-5 text-stone-700 dark:text-zinc-300" />
              </div>
              <h3 className="text-lg font-bold text-stone-900 dark:text-white">
                Kendali Privasi Penuh &amp; Moderasi Pengurus
              </h3>
              <p className="text-sm text-stone-600 dark:text-zinc-300 leading-relaxed">
                Setiap anggota bebas menentukan apakah tombol WhatsApp, media sosial, atau website ditampilkan. Alamat rumah lengkap dirahasiakan, dan anggota dapat mengubah foto/profil sendiri memakai PIN pribadi.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => onNavigate('editProfile')}
                className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 dark:text-teal-400 hover:underline"
              >
                <span>Ubah Profil Mandiri</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onOpenKerjasama('komunitas')}
                className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700 dark:text-zinc-300 hover:text-teal-800 dark:hover:text-teal-400"
              >
                <Handshake className="w-3.5 h-3.5" />
                <span>Ajukan Kerjasama Komunitas</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 04. PELUANG USAHA KOORDINATOR / PENGELOLA APP (DIEDIT DI ADMIN 2) */}
      {config.partner_offer_enabled && (
        <section
          ref={peluangUsahaRef}
          id="peluang-usaha"
          className="scroll-mt-4 pt-8 border-t border-stone-200 dark:border-zinc-800 space-y-6"
        >
          <div className="rounded-3xl border-2 border-amber-300/80 dark:border-amber-500/40 bg-gradient-to-br from-amber-50/80 via-white to-stone-50 dark:from-zinc-900 dark:via-zinc-900 dark:to-amber-950/20 p-6 sm:p-9 space-y-7">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 inline-flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4" />
                  <span>Tawaran Kerjasama · Peluang Usaha</span>
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900 dark:text-white leading-tight">
                  {config.partner_offer_title || 'Peluang Usaha: Jadi Koordinator / Pengelola App'}
                </h2>
                <p className="text-sm sm:text-base text-stone-600 dark:text-zinc-300 leading-relaxed">
                  {config.partner_offer_summary}
                </p>
              </div>

              {/* Price & Ready-to-Run Highlight Card */}
              <div className="lg:col-span-5 rounded-2xl bg-teal-950 text-white p-6 space-y-3 shadow-sm">
                <p className="text-xs font-semibold text-amber-300">
                  Biaya Aktivasi &amp; Pengelolaan
                </p>
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span className="text-3xl sm:text-4xl font-extrabold tabular-nums tracking-tight">
                    Rp. {formatRupiah(config.partner_annual_fee)}
                  </span>
                  <span className="text-sm font-medium text-teal-200">/ tahun</span>
                </div>
                <p className="text-xs font-semibold text-emerald-300 inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Sudah termasuk domain &amp; langsung jalan siap pakai</span>
                </p>
                <p className="text-xs text-teal-100/80 leading-relaxed pt-1 border-t border-white/10">
                  Terbuka untuk perorangan, pengurus alumni SD/SMP/SMA, koordinator wilayah, maupun pengelola komunitas usaha &amp; paguyuban.
                </p>
              </div>
            </div>

            {/* Benefits Grid */}
            {benefitItems.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {benefitItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2.5 rounded-xl bg-white/90 dark:bg-zinc-950/70 border border-stone-200/80 dark:border-zinc-800 px-4 py-3"
                  >
                    <CheckCircle2 className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
                    <span className="text-sm text-stone-700 dark:text-zinc-200 leading-snug">{item}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Keuntungan Jelas untuk Pereferensi & Pengurus Komunitas */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
              <div className="rounded-2xl bg-white/95 dark:bg-zinc-950/80 border border-amber-300/70 dark:border-amber-500/35 p-5 space-y-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <UserPlus className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                      Keuntungan Individu
                    </p>
                    <h3 className="text-sm sm:text-base font-extrabold text-stone-900 dark:text-white leading-snug">
                      Bagi yang Mereferensikan App Ini
                    </h3>
                  </div>
                </div>
                <ul className="space-y-2 text-xs sm:text-sm text-stone-700 dark:text-zinc-200 leading-snug">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Apresiasi / uang kopi kemitraan</strong> untuk setiap alumni atau komunitas baru yang aktif bekerjasama.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      Punya <strong>kode &amp; link referral pribadi</strong> sehingga setiap rekomendasi tercatat rapi atas nama Anda.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Tanpa repot teknis:</strong> Anda cukup mengenalkan ke pengurus, urusan domain &amp; penyiapan ditangani Tim App.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      Bisa direferensikan ke banyak grup sekaligus — alumni SD/SMP/SMA, paguyuban, RT/RW, majelis, atau komunitas UMKM.
                    </span>
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl bg-white/95 dark:bg-zinc-950/80 border border-teal-600/30 dark:border-teal-500/35 p-5 space-y-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/70 text-teal-800 dark:text-teal-300 flex items-center justify-center shrink-0">
                    <Building2 className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-teal-800 dark:text-teal-400">
                      Keuntungan Organisasi
                    </p>
                    <h3 className="text-sm sm:text-base font-extrabold text-stone-900 dark:text-white leading-snug">
                      Bagi Pengurus Alumni &amp; Komunitas
                    </h3>
                  </div>
                </div>
                <ul className="space-y-2 text-xs sm:text-sm text-stone-700 dark:text-zinc-200 leading-snug">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
                    <span>
                      Langsung punya <strong>portal resmi &amp; domain sendiri</strong> yang rapi dan siap pakai tanpa biaya pengembangan besar.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Sumber kas mandiri</strong> dari pemasangan banner promosi usaha anggota (tarif &amp; slot diatur pengurus sendiri).
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Data anggota aman &amp; terkendali:</strong> verifikasi anggota, pengumuman, kotak saran, dan privasi kontak langsung di Panel Pengurus.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
                    <span>
                      Silaturahmi makin aktif berkat <strong>etalase usaha anggota</strong>, jadwal shalat, kiblat, dan Al-Qur&apos;an 114 surah.
                    </span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Kotak Buat & Bagikan Link Referral Pribadi */}
            <div className="rounded-2xl border border-amber-400/50 dark:border-amber-500/40 bg-amber-50/70 dark:bg-zinc-950/90 p-5 space-y-3.5">
              <div className="flex items-start gap-3">
                <span className="w-9 h-9 rounded-xl bg-amber-500 text-zinc-950 flex items-center justify-center shrink-0">
                  <Share2 className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-stone-900 dark:text-white leading-snug">
                    Bagikan &amp; Catat Kode Referral Anda
                  </h3>
                  <p className="text-xs text-stone-600 dark:text-zinc-300 mt-0.5 leading-relaxed">
                    Isi kode / nama singkat Anda sekali — otomatis tersimpan dan ikut terbawa saat Anda klik <strong>Bagikan</strong> di sini maupun di halaman profil anggota.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={myRefCode}
                  onChange={(e) => handleMyRefChange(e.target.value)}
                  placeholder="BUDI89 / NAMA ANDA"
                  aria-label="Kode referral pribadi Anda"
                  className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-zinc-900 border border-stone-300 dark:border-zinc-700 text-xs sm:text-sm font-mono uppercase text-stone-900 dark:text-white placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <div className="grid grid-cols-2 sm:flex gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleShareReferral}
                    className="cursor-pointer min-h-[44px] px-3 sm:px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-zinc-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                  >
                    <Share2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Bagikan</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyReferralLink}
                    className="cursor-pointer min-h-[44px] px-3 sm:px-4 rounded-xl border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-stone-50 dark:hover:bg-zinc-800 text-stone-800 dark:text-zinc-100 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                  >
                    {refFeedback ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>Salin Link</span>
                  </button>
                </div>
              </div>

              <div className="rounded-xl bg-white/80 dark:bg-zinc-900/80 border border-stone-200/80 dark:border-zinc-800 px-3 py-2 text-[11px] font-mono text-stone-600 dark:text-zinc-300 break-all">
                {refShareUrl}
              </div>

              {refFeedback && (
                <p className="text-[11px] font-semibold text-teal-800 dark:text-teal-300">
                  {refFeedback}
                </p>
              )}

              <p className="text-[11px] text-stone-500 dark:text-zinc-400 leading-relaxed">
                Saat penerima membuka link Anda lalu mengisi form <strong>Kerjasama / Koordinator</strong>, kode Anda otomatis terisi &amp; tercatat di Dashboard Tim App.
              </p>
            </div>

            {/* Expandable Perjanjian / Kontrak Kerjasama */}
            {config.partner_contract_text && (
              <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowContract((prev) => !prev)}
                  className="cursor-pointer w-full min-h-[50px] px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-stone-50 dark:hover:bg-zinc-900 transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5 text-sm font-bold text-stone-900 dark:text-white">
                    <FileText className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                    <span>Baca Perjanjian / Kontrak Kerjasama Koordinator &amp; Komunitas</span>
                  </span>
                  {showContract ? (
                    <ChevronUp className="w-4 h-4 text-stone-500 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-stone-500 shrink-0" />
                  )}
                </button>
                {showContract && (
                  <div className="px-5 pb-5 pt-2 border-t border-stone-100 dark:border-zinc-800">
                    <div className="max-h-72 overflow-y-auto rounded-xl bg-stone-50 dark:bg-zinc-900/70 p-4 text-xs sm:text-sm text-stone-700 dark:text-zinc-300 leading-relaxed whitespace-pre-line font-normal">
                      {config.partner_contract_text}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenKerjasama('koordinator')}
                className="cursor-pointer w-full sm:w-auto min-h-[48px] px-4 sm:px-6 py-2.5 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-sm font-bold inline-flex items-center justify-center gap-2 text-center leading-tight transition-colors"
              >
                <Handshake className="w-4 h-4 shrink-0" />
                <span>Daftar Koordinator / Pengelola</span>
              </button>

              {waKoordinatorUrl && (
                <a
                  href={waKoordinatorUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cursor-pointer w-full sm:w-auto min-h-[48px] px-4 sm:px-5 py-2.5 rounded-xl border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-stone-50 dark:hover:bg-zinc-800 text-stone-800 dark:text-zinc-100 text-sm font-semibold inline-flex items-center justify-center gap-2 text-center leading-tight transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Konsultasi via WA Tim App</span>
                </a>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 05. JARINGAN KOMUNITAS & PASAR LEBIH LUAS (OPSIONAL — KONTROL PENGURUS) */}
      {showMarketLinks && (
        <section className="pt-8 border-t border-stone-200 dark:border-zinc-800 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-teal-800 dark:text-teal-400 inline-flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" />
                <span>Jaringan Terhubung</span>
              </p>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-stone-900 dark:text-white">
                {config.market_connect_title || 'Jaringan Komunitas & Pasar Lebih Luas'}
              </h2>
            </div>
            <p className="text-xs text-stone-500 dark:text-zinc-400 max-w-sm">
              Akses pilihan dari pengurus untuk memperluas jangkauan silaturahmi dan pemasaran usaha anggota.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {config.market_connect_links.map((item) => (
              <a
                key={item.id}
                href={sanitizeUrl(item.url)}
                target="_blank"
                rel="noopener noreferrer"
                className="group rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-teal-700 dark:hover:border-teal-500 p-5 flex flex-col justify-between gap-4 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-teal-800 dark:text-teal-400">
                      {item.kategori || 'Komunitas / Pasar'}
                    </span>
                    <ExternalLink className="w-4 h-4 text-stone-400 group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors shrink-0" />
                  </div>
                  <h3 className="text-base font-bold text-stone-900 dark:text-white group-hover:text-teal-800 dark:group-hover:text-teal-300 transition-colors">
                    {item.nama}
                  </h3>
                  {item.deskripsi && (
                    <p className="text-xs text-stone-600 dark:text-zinc-400 leading-relaxed">
                      {item.deskripsi}
                    </p>
                  )}
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 dark:text-teal-400">
                  <span>Buka Jaringan</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* 06. CLOSING INVITATION BANNER */}
      <section className="rounded-3xl bg-teal-950 text-white p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="max-w-xl space-y-2">
          <p className="text-xs font-semibold text-teal-300">Bergabung Sekarang</p>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug">
            {isKomunitas
              ? 'Belum terdaftar di direktori anggota komunitas?'
              : 'Belum terdaftar di direktori keluarga besar alumni?'}
          </h2>
          <p className="text-sm text-teal-100/85 leading-relaxed">
            {config.pwa_install_enabled !== false
              ? 'Daftarkan profil dan usaha Anda dalam dua menit, atau pasang App di layar utama ponsel agar lebih praktis dibuka kapan saja.'
              : 'Daftarkan profil dan usaha Anda dalam dua menit untuk terhubung dan saling mendukung di dalam komunitas.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="cursor-pointer min-h-[48px] px-6 rounded-xl bg-white hover:bg-stone-100 text-teal-950 text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <span>Daftar {memberLabel} Baru</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          {config.pwa_install_enabled !== false && (
            <PWAInstallButton compact variant="outline" />
          )}
        </div>
      </section>
    </div>
  );
};
