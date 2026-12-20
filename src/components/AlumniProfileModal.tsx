import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  AtSign,
  Briefcase,
  Building2,
  Check,
  EyeOff,
  Globe,
  GraduationCap,
  Heart,
  Home,
  MapPin,
  MessageCircle,
  PencilLine,
  Pointer,
  RotateCcw,
  Scale,
  Share2,
  Stethoscope,
  Store,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { AlumniRecord, AppMode, EtalaseItem } from '../types';
import { buildReferralShareUrl, getActiveShareReferralCode } from '../utils/referral';

interface AlumniProfileModalProps {
  alumni: AlumniRecord | null;
  appMode?: AppMode;
  appTitle?: string;
  isFromShare?: boolean;
  onClose: () => void;
  onGoHome?: () => void;
  onEditProfile?: (alumni: AlumniRecord) => void;
}

export function getInitials(name: string): string {
  const cleaned = name.replace(/^(drg\.|dr\.|Dr\.|H\.|Hj\.|Ir\.|Prof\.)\s*/i, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function renderProfesiIcon(kategori: string) {
  switch (kategori) {
    case 'Wirausaha / UMKM':
      return <Store className="w-5 h-5" />;
    case 'ASN / BUMN / TNI-Polri':
      return <Building2 className="w-5 h-5" />;
    case 'Tenaga Medis / Kesehatan':
      return <Stethoscope className="w-5 h-5" />;
    case 'Pendidik / Akademisi':
      return <GraduationCap className="w-5 h-5" />;
    case 'Profesional / Konsultan':
      return <Scale className="w-5 h-5" />;
    case 'Ibu Rumah Tangga':
      return <Heart className="w-5 h-5" />;
    default:
      return <Briefcase className="w-5 h-5" />;
  }
}

function getEtalaseList(alumni: AlumniRecord): EtalaseItem[] {
  if (alumni.etalaseItems && alumni.etalaseItems.length > 0) {
    return alumni.etalaseItems.filter((it) => it.judul || it.deskripsi || it.gambarUrl);
  }
  if (alumni.namaUsaha || alumni.deskripsiUsaha || alumni.brosurUrl) {
    return [
      {
        judul: alumni.namaUsaha,
        deskripsi: alumni.deskripsiUsaha,
        gambarUrl: alumni.brosurUrl,
      },
    ];
  }
  return [];
}

export const AlumniProfileModal: React.FC<AlumniProfileModalProps> = ({
  alumni,
  appMode = 'alumni',
  appTitle = 'ALUMNI n KOMUNITAS App',
  isFromShare = false,
  onClose,
  onGoHome,
  onEditProfile,
}) => {
  const isKomunitas = appMode === 'komunitas';
  const [imgError, setImgError] = useState(false);
  const [lightboxImg, setLightboxImg] = useState<{ src: string; alt: string } | null>(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [shareFeedback, setShareFeedback] = useState<string>('');

  const openLightbox = (src: string, alt: string) => {
    setZoomLevel(1);
    setLightboxImg({ src, alt });
  };

  const closeLightbox = () => {
    setLightboxImg(null);
    setZoomLevel(1);
  };

  useEffect(() => {
    if (!alumni) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxImg) closeLightbox();
        else onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [alumni, lightboxImg, onClose]);

  if (!alumni) return null;

  const hasPhoto = Boolean(alumni.fotoUrl) && !imgError;
  const cleanWa = alumni.noWa.replace(/[^0-9]/g, '');
  const canShowWa = alumni.izinWa && cleanWa.length >= 8;
  const canShowSosmed = alumni.izinSosmed && Boolean(alumni.linkSosmed);
  const canShowWeb = alumni.izinWeb && Boolean(alumni.linkWeb);
  const hasAnyContact = canShowWa || canShowSosmed || canShowWeb;
  const etalaseList = getEtalaseList(alumni);
  const primaryUsahaTitle = etalaseList[0]?.judul || alumni.namaUsaha || '';

  const activeShareRef = getActiveShareReferralCode();

  const buildShareData = () => {
    const shareUrl = buildReferralShareUrl({ anggota: alumni.id }, activeShareRef);
    const shareText = primaryUsahaTitle
      ? `Lihat etalase usaha "${primaryUsahaTitle}" milik ${alumni.nama} di ${appTitle}:`
      : `Lihat profil ${alumni.nama} (${alumni.profesi}) di ${appTitle}:`;
    return {
      title: primaryUsahaTitle ? `${primaryUsahaTitle} — ${alumni.nama}` : alumni.nama,
      text: shareText,
      url: shareUrl,
    };
  };

  const handleShareProfile = async () => {
    const { title, text, url } = buildShareData();
    const fullText = `${text}\n${url}`;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({ title, text, url });
        setShareFeedback('Berhasil dibagikan!');
        window.setTimeout(() => setShareFeedback(''), 3000);
        return;
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
    }

    try {
      await navigator.clipboard.writeText(fullText);
      setShareFeedback('Link & info usaha disalin — siap ditempel ke WhatsApp!');
      window.setTimeout(() => setShareFeedback(''), 4000);
    } catch {
      setShareFeedback(url);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-zinc-950/75 backdrop-blur-xs p-0 sm:p-4"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label={`Profil ${alumni.nama}`}
      >
        <div
          className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto no-scrollbar rounded-t-3xl sm:rounded-3xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Bingkai Foto Profil Proporsi 9:16 Penuh Tanpa Terpotong */}
          <div className="relative bg-zinc-950 pt-5 pb-4 px-5 overflow-hidden">
            {hasPhoto && (
              <img
                src={alumni.fotoUrl}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-35"
              />
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup profil"
              className="cursor-pointer absolute top-3.5 right-3.5 z-20 min-h-[44px] min-w-[44px] rounded-full bg-zinc-950/65 hover:bg-zinc-950/85 text-white flex items-center justify-center backdrop-blur-xs transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="relative z-10 flex flex-col items-center">
              <div className="w-full max-w-[250px] sm:max-w-[270px] aspect-[9/16] rounded-2xl overflow-hidden border-2 border-amber-400/75 shadow-[0_12px_36px_rgba(0,0,0,0.55)] bg-zinc-900">
                {hasPhoto ? (
                  <button
                    type="button"
                    onClick={() => openLightbox(alumni.fotoUrl, alumni.nama)}
                    className="group cursor-pointer block w-full h-full relative text-left"
                    aria-label="Perbesar foto profil"
                  >
                    <img
                      src={alumni.fotoUrl}
                      alt={alumni.nama}
                      referrerPolicy="no-referrer"
                      onError={() => setImgError(true)}
                      className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    <span className="absolute inset-0 bg-zinc-950/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="w-10 h-10 rounded-full bg-amber-400 text-stone-950 flex items-center justify-center shadow-lg">
                        <Pointer className="w-5 h-5" />
                      </span>
                    </span>
                  </button>
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-teal-900 via-teal-950 to-zinc-950 flex items-center justify-center">
                    <span className="text-5xl font-extrabold tracking-tight text-teal-100/90">
                      {getInitials(alumni.nama)}
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-4 text-center text-white">
                {isKomunitas ? (
                  <p className="text-xs font-medium text-amber-300">
                    {alumni.kategoriProfesi} · {alumni.kotaKab}
                  </p>
                ) : (
                  <p className="text-xs font-medium text-amber-300 tabular-nums">
                    Kelas {alumni.kelas1} · {alumni.kelas2} · {alumni.kelas3}
                  </p>
                )}
                <h3 className="text-xl font-extrabold leading-tight mt-1">{alumni.nama}</h3>
              </div>
            </div>
          </div>

          <div className="p-5 space-y-5">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-teal-50 dark:bg-teal-950/70 text-teal-800 dark:text-teal-300 flex items-center justify-center shrink-0">
                {renderProfesiIcon(alumni.kategoriProfesi)}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-stone-500 dark:text-zinc-400">
                  {alumni.kategoriProfesi}
                </p>
                <p className="text-sm font-bold text-stone-900 dark:text-white mt-0.5">
                  {alumni.profesi}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 pt-4 border-t border-stone-100 dark:border-zinc-800">
              <div className="w-11 h-11 rounded-xl bg-stone-100 dark:bg-zinc-800 text-stone-600 dark:text-zinc-300 flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-stone-500 dark:text-zinc-400">
                  Domisili Wilayah
                </p>
                <p className="text-sm font-semibold text-stone-900 dark:text-zinc-100 mt-0.5">
                  Kel. {alumni.kelurahan}, Kec. {alumni.kecamatan}, {alumni.kotaKab}
                </p>
              </div>
            </div>

            {etalaseList.length > 0 && (
              <div className="pt-4 border-t border-stone-100 dark:border-zinc-800 space-y-3.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                    Etalase Usaha Anggota
                  </p>
                  {etalaseList.length > 1 && (
                    <span className="text-[11px] font-semibold text-stone-500 dark:text-zinc-400 tabular-nums">
                      {etalaseList.length} Produk / Jasa
                    </span>
                  )}
                </div>

                <div className="space-y-3.5">
                  {etalaseList.map((item, idx) => (
                    <div
                      key={`${item.judul}-${idx}`}
                      className="rounded-2xl border border-stone-200/80 dark:border-zinc-800 bg-stone-50/70 dark:bg-zinc-950/60 p-3.5 space-y-2.5"
                    >
                      <div>
                        <h4 className="text-sm sm:text-base font-bold text-stone-900 dark:text-white">
                          {item.judul || `Usaha ${idx + 1}`}
                        </h4>
                        {item.deskripsi && (
                          <p className="text-xs sm:text-sm text-stone-600 dark:text-zinc-300 mt-1 leading-relaxed">
                            {item.deskripsi}
                          </p>
                        )}
                      </div>

                      {item.gambarUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            openLightbox(
                              item.gambarUrl,
                              item.judul || `Produk ${alumni.nama}`
                            )
                          }
                          className="group cursor-pointer relative block w-full rounded-xl overflow-hidden border-2 border-stone-200 dark:border-zinc-800 hover:border-amber-400 hover:ring-2 hover:ring-amber-400/70 bg-stone-100 dark:bg-zinc-950 transition-all"
                          aria-label="Klik untuk perbesar / zoom flyer produk"
                        >
                          <img
                            src={item.gambarUrl}
                            alt={`Foto produk ${item.judul}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-auto block transition-transform duration-300 group-hover:scale-[1.01]"
                          />
                          <span className="pointer-events-none absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-950/75 text-white text-[11px] font-semibold backdrop-blur-xs shadow">
                            <ZoomIn className="w-3.5 h-3.5 text-amber-400" />
                            <span>Zoom</span>
                          </span>
                          <span className="pointer-events-none absolute inset-0 bg-zinc-950/15 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <span className="w-10 h-10 rounded-full bg-amber-400 text-stone-950 flex items-center justify-center shadow-lg">
                              <ZoomIn className="w-5 h-5" />
                            </span>
                          </span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-stone-100 dark:border-zinc-800 space-y-2.5">
              {canShowWa ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <a
                    href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
                      `Assalamualaikum ${alumni.nama}, saya melihat profil & usaha Anda di ${appTitle}.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cursor-pointer min-h-[44px] px-3 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleShareProfile}
                    className="cursor-pointer min-h-[44px] px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-950 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                  >
                    {shareFeedback ? (
                      <Check className="w-4 h-4 shrink-0" />
                    ) : (
                      <Share2 className="w-4 h-4 shrink-0" />
                    )}
                    <span>{shareFeedback ? 'Tersalin' : 'Bagikan'}</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleShareProfile}
                  className="cursor-pointer w-full min-h-[44px] px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-950 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  {shareFeedback ? (
                    <Check className="w-4 h-4 shrink-0" />
                  ) : (
                    <Share2 className="w-4 h-4 shrink-0" />
                  )}
                  <span>{shareFeedback ? 'Link Disalin!' : 'Bagikan Profil & Etalase Ini'}</span>
                </button>
              )}

              {shareFeedback && (
                <p className="text-[11px] font-medium text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/50 border border-teal-200/80 dark:border-teal-800/70 rounded-xl px-3 py-2 text-center break-all">
                  {shareFeedback}
                </p>
              )}

              {activeShareRef && (
                <p className="text-[11px] text-center text-amber-700 dark:text-amber-400 font-medium">
                  Link Bagikan otomatis menyertakan kode referral:{' '}
                  <span className="font-mono font-bold">{activeShareRef}</span>
                </p>
              )}

              {(canShowSosmed || canShowWeb) && (
                <div className={`grid gap-2.5 ${canShowSosmed && canShowWeb ? 'grid-cols-2' : 'grid-cols-1'}`}>
                  {canShowSosmed && (
                    <a
                      href={alumni.linkSosmed}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="cursor-pointer min-h-[44px] rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-800 hover:bg-stone-100 dark:hover:bg-zinc-700 text-stone-800 dark:text-zinc-100 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                    >
                      <AtSign className="w-4 h-4" />
                      <span>Media Sosial</span>
                    </a>
                  )}
                  {canShowWeb && (
                    <a
                      href={alumni.linkWeb}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="cursor-pointer min-h-[44px] rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-800 hover:bg-stone-100 dark:hover:bg-zinc-700 text-stone-800 dark:text-zinc-100 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                    >
                      <Globe className="w-4 h-4" />
                      <span>Website</span>
                    </a>
                  )}
                </div>
              )}

              {!hasAnyContact && (
                <div className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-stone-100 dark:bg-zinc-800/70 text-xs text-stone-500 dark:text-zinc-400">
                  <EyeOff className="w-4 h-4 shrink-0" />
                  <span>Anggota ini memilih menyembunyikan kontak langsung.</span>
                </div>
              )}

              {onGoHome && (
                <button
                  type="button"
                  onClick={onGoHome}
                  className="cursor-pointer w-full min-h-[44px] px-4 rounded-xl border border-teal-700/35 dark:border-teal-500/40 bg-teal-50/85 dark:bg-teal-950/45 hover:bg-teal-100 dark:hover:bg-teal-950/75 text-teal-900 dark:text-teal-200 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <Home className="w-4 h-4 shrink-0" />
                  <span>
                    {isFromShare
                      ? `Lihat Aplikasi ${appTitle} · Beranda`
                      : 'Lihat Aplikasi Ini · Beranda'}
                  </span>
                </button>
              )}

              {onEditProfile && (
                <button
                  type="button"
                  onClick={() => onEditProfile(alumni)}
                  className="cursor-pointer w-full min-h-[44px] rounded-xl border border-stone-200 dark:border-zinc-700 hover:border-amber-400 dark:hover:border-amber-400 text-stone-700 dark:text-zinc-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <PencilLine className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>Ini Profil Anda? Ubah Foto &amp; Data Mandiri</span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer w-full min-h-[44px] rounded-xl bg-stone-100 dark:bg-zinc-800 hover:bg-stone-200 dark:hover:bg-zinc-700 text-stone-800 dark:text-zinc-100 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali / Tutup</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Lightbox Perbesar & Zoom Interaktif Foto Profil / Flyer Produk */}
      {lightboxImg && (
        <div
          className="fixed inset-0 z-[60] bg-zinc-950/95 backdrop-blur-sm flex flex-col"
          onClick={closeLightbox}
          role="dialog"
          aria-modal="true"
          aria-label={`Pratinjau zoom ${lightboxImg.alt}`}
        >
          {/* Toolbar Zoom & Tutup */}
          <div
            className="shrink-0 flex items-center justify-between gap-2 px-3 sm:px-5 py-3 bg-zinc-950/80 border-b border-white/10 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-xs sm:text-sm font-semibold truncate max-w-[40vw] sm:max-w-sm">
              {lightboxImg.alt}
            </p>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
                disabled={zoomLevel <= 1}
                aria-label="Perkecil gambar"
                className="cursor-pointer min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white flex items-center justify-center transition-colors"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="min-w-[48px] text-center text-xs font-bold tabular-nums text-amber-300">
                {Math.round(zoomLevel * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.min(3, Number((z + 0.5).toFixed(1))))}
                disabled={zoomLevel >= 3}
                aria-label="Perbesar gambar"
                className="cursor-pointer min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white flex items-center justify-center transition-colors"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              {zoomLevel > 1 && (
                <button
                  type="button"
                  onClick={() => setZoomLevel(1)}
                  aria-label="Reset zoom ke 100%"
                  className="cursor-pointer min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={closeLightbox}
                aria-label="Tutup pratinjau foto"
                className="cursor-pointer min-h-[40px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5 ml-1 transition-colors"
              >
                <X className="w-4 h-4" />
                <span className="hidden sm:inline">Tutup</span>
              </button>
            </div>
          </div>

          {/* Area Gambar Scrollable / Pannable saat Di-zoom */}
          <div
            className="flex-1 overflow-auto p-3 sm:p-6 flex"
            onClick={closeLightbox}
          >
            <div
              className="m-auto flex items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={lightboxImg.src}
                alt={lightboxImg.alt}
                referrerPolicy="no-referrer"
                onClick={() => setZoomLevel((z) => (z < 2 ? 2 : 1))}
                style={
                  zoomLevel === 1
                    ? undefined
                    : {
                        width: `${Math.round(zoomLevel * 92)}vmin`,
                        maxWidth: 'none',
                        maxHeight: 'none',
                      }
                }
                className={`rounded-2xl shadow-2xl transition-all duration-200 select-none ${
                  zoomLevel === 1
                    ? 'max-w-[94vw] max-h-[78vh] object-contain cursor-zoom-in'
                    : 'h-auto object-contain cursor-zoom-out'
                }`}
              />
            </div>
          </div>

          {/* Petunjuk Singkat + Tombol Tutup Bawah untuk Mobile */}
          <div
            className="shrink-0 px-4 py-2.5 bg-zinc-950/80 border-t border-white/10 flex items-center justify-between gap-3 text-[11px] text-zinc-300"
            onClick={(e) => e.stopPropagation()}
          >
            <span>Ketuk gambar untuk zoom cepat · Geser layar saat diperbesar</span>
            <button
              type="button"
              onClick={closeLightbox}
              className="cursor-pointer sm:hidden min-h-[36px] px-3 rounded-lg bg-white/15 hover:bg-white/25 text-white font-semibold shrink-0"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </>
  );
};
