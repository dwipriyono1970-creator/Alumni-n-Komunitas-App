import React, { useState } from 'react';
import {
  Briefcase,
  Building2,
  EyeOff,
  Globe,
  GraduationCap,
  Heart,
  MapPin,
  MessageCircle,
  PencilLine,
  Pointer,
  Scale,
  Share2,
  Stethoscope,
  Store,
  X,
} from 'lucide-react';
import type { AlumniRecord, AppMode, EtalaseItem } from '../types';

interface AlumniProfileModalProps {
  alumni: AlumniRecord | null;
  appMode?: AppMode;
  onClose: () => void;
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
  onClose,
  onEditProfile,
}) => {
  const isKomunitas = appMode === 'komunitas';
  const [imgError, setImgError] = useState(false);
  const [lightboxImg, setLightboxImg] = useState<{ src: string; alt: string } | null>(null);

  if (!alumni) return null;

  const hasPhoto = Boolean(alumni.fotoUrl) && !imgError;
  const cleanWa = alumni.noWa.replace(/[^0-9]/g, '');
  const canShowWa = alumni.izinWa && cleanWa.length >= 8;
  const canShowSosmed = alumni.izinSosmed && Boolean(alumni.linkSosmed);
  const canShowWeb = alumni.izinWeb && Boolean(alumni.linkWeb);
  const hasAnyContact = canShowWa || canShowSosmed || canShowWeb;
  const etalaseList = getEtalaseList(alumni);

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
                    onClick={() => setLightboxImg({ src: alumni.fotoUrl, alt: alumni.nama })}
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
                            setLightboxImg({
                              src: item.gambarUrl,
                              alt: item.judul || `Produk ${alumni.nama}`,
                            })
                          }
                          className="group cursor-pointer relative block w-full rounded-xl overflow-hidden border-2 border-stone-200 dark:border-zinc-800 hover:border-amber-400 hover:ring-2 hover:ring-amber-400/70 bg-stone-100 dark:bg-zinc-800 transition-all"
                          aria-label="Lihat foto produk lebih besar"
                        >
                          <img
                            src={item.gambarUrl}
                            alt={`Foto produk ${item.judul}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-44 object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <span className="absolute inset-0 bg-zinc-950/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <span className="w-10 h-10 rounded-full bg-amber-400 text-stone-950 flex items-center justify-center shadow">
                              <Pointer className="w-5 h-5" />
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
              {canShowWa && (
                <a
                  href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
                    `Assalamualaikum ${alumni.nama}, salam silaturahmi dari Direktori ${isKomunitas ? 'Komunitas' : 'Ikatan Alumni'}.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cursor-pointer w-full min-h-[44px] rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Hubungi via WhatsApp</span>
                </a>
              )}

              {(canShowSosmed || canShowWeb) && (
                <div className="grid grid-cols-2 gap-2.5">
                  {canShowSosmed && (
                    <a
                      href={alumni.linkSosmed}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="cursor-pointer min-h-[44px] rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-800 hover:bg-stone-100 dark:hover:bg-zinc-700 text-stone-800 dark:text-zinc-100 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                    >
                      <Share2 className="w-4 h-4" />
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
            </div>
          </div>
        </div>
      </div>

      {/* Lightbox Perbesar Foto Profil / Produk */}
      {lightboxImg && (
        <div
          className="fixed inset-0 z-[60] bg-zinc-950/92 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxImg(null)}
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            onClick={() => setLightboxImg(null)}
            aria-label="Tutup pratinjau foto"
            className="cursor-pointer absolute top-4 right-4 min-h-[44px] min-w-[44px] rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxImg.src}
            alt={lightboxImg.alt}
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[85vh] rounded-2xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
};
