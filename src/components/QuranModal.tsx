import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  Loader2,
  Pause,
  Play,
  Repeat,
  Search,
  SkipBack,
  SkipForward,
  Volume2,
  X,
} from 'lucide-react';
import {
  OFFLINE_AYAT_DICT,
  QARI_LIST,
  SURAHS_LIST,
  getEveryAyahUrl,
  type AyatItem,
  type SurahInfo,
} from '../data/surahs';

interface QuranModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSurahNumber?: number | null;
  autoPlayOnOpen?: boolean;
}

const SPEED_OPTIONS = [1, 1.25, 0.85] as const;

const EqualizerBars: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span className={`inline-flex items-end gap-[2px] h-3.5 ${className}`} aria-hidden="true">
    <span className="w-[3px] h-full rounded-full bg-current eq-bar-1" />
    <span className="w-[3px] h-full rounded-full bg-current eq-bar-2" />
    <span className="w-[3px] h-full rounded-full bg-current eq-bar-3" />
  </span>
);

function formatSec(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const QuranModal: React.FC<QuranModalProps> = ({
  isOpen,
  onClose,
  initialSurahNumber = null,
  autoPlayOnOpen = false,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedSurah, setSelectedSurah] = useState<SurahInfo | null>(null);
  const [ayats, setAyats] = useState<AyatItem[]>([]);
  const [loadingAyats, setLoadingAyats] = useState<boolean>(false);
  const [offlineNotice, setOfflineNotice] = useState<string>('');

  // Tampilan & Kontrol Baca
  const [selectedQariIdx, setSelectedQariIdx] = useState<number>(0);
  const [autoScroll, setAutoScroll] = useState<boolean>(true);
  const [showLatin, setShowLatin] = useState<boolean>(true);
  const [showArti, setShowArti] = useState<boolean>(true);
  const [repeatAyat, setRepeatAyat] = useState<boolean>(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);

  // Audio Playback State
  const [activeAyatNo, setActiveAyatNo] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isBuffering, setIsBuffering] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [audioError, setAudioError] = useState<string>('');

  // Refs agar event listener audio selalu membaca state terbaru (tanpa stale closure)
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ayatRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const repeatRef = useRef<boolean>(repeatAyat);
  const ayatsRef = useRef<AyatItem[]>(ayats);
  const qariIdxRef = useRef<number>(selectedQariIdx);
  const rateRef = useRef<number>(playbackRate);
  const selectedSurahRef = useRef<SurahInfo | null>(selectedSurah);
  const activeAyatNoRef = useRef<number | null>(activeAyatNo);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const fallbackAttemptedRef = useRef<boolean>(false);
  const pendingAutoPlayRef = useRef<boolean>(false);
  const lastInitialOpenRef = useRef<string>('');

  useEffect(() => {
    repeatRef.current = repeatAyat;
  }, [repeatAyat]);

  useEffect(() => {
    ayatsRef.current = ayats;
  }, [ayats]);

  useEffect(() => {
    qariIdxRef.current = selectedQariIdx;
  }, [selectedQariIdx]);

  useEffect(() => {
    rateRef.current = playbackRate;
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  useEffect(() => {
    selectedSurahRef.current = selectedSurah;
  }, [selectedSurah]);

  useEffect(() => {
    activeAyatNoRef.current = activeAyatNo;
  }, [activeAyatNo]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  const stopAndClearAudio = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.onplay = null;
      audio.onpause = null;
      audio.onplaying = null;
      audio.onwaiting = null;
      audio.ontimeupdate = null;
      audio.onloadedmetadata = null;
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio.src = '';
      audioRef.current = null;
    }
    setIsPlaying(false);
    setIsBuffering(false);
    setCurrentTime(0);
    setDuration(0);
    setAudioError('');
    fallbackAttemptedRef.current = false;
  }, []);

  const playAyat = useCallback(
    (ayatNo: number, overrideQariIdx?: number, overrideSurah?: SurahInfo | null) => {
      const targetSurah = overrideSurah ?? selectedSurahRef.current;
      if (!targetSurah) return;

      const list = ayatsRef.current;
      const exists = list.some((a) => a.nomorAyat === ayatNo);
      if (!exists) return;

      const qIdx = overrideQariIdx ?? qariIdxRef.current;
      const qari = QARI_LIST[qIdx] || QARI_LIST[0];

      // Bersihkan audio lama agar tidak tumpang tindih atau memicu event telat
      if (audioRef.current) {
        audioRef.current.onplay = null;
        audioRef.current.onpause = null;
        audioRef.current.onplaying = null;
        audioRef.current.onwaiting = null;
        audioRef.current.ontimeupdate = null;
        audioRef.current.onloadedmetadata = null;
        audioRef.current.onended = null;
        audioRef.current.onerror = null;
        audioRef.current.pause();
        audioRef.current.src = '';
      }

      const audioUrl = getEveryAyahUrl(qari.folder, targetSurah.number, ayatNo);
      const audio = new Audio(audioUrl);
      audio.preload = 'auto';
      audio.playbackRate = rateRef.current;
      audioRef.current = audio;

      fallbackAttemptedRef.current = qari.folder === QARI_LIST[0].folder;
      setActiveAyatNo(ayatNo);
      activeAyatNoRef.current = ayatNo;
      setCurrentTime(0);
      setDuration(0);
      setAudioError('');
      setIsBuffering(true);

      audio.onplay = () => {
        setIsPlaying(true);
        isPlayingRef.current = true;
      };

      audio.onplaying = () => {
        setIsBuffering(false);
        setIsPlaying(true);
        isPlayingRef.current = true;
      };

      audio.onwaiting = () => {
        setIsBuffering(true);
      };

      audio.onpause = () => {
        if (!audio.ended) {
          setIsPlaying(false);
          isPlayingRef.current = false;
          setIsBuffering(false);
        }
      };

      audio.ontimeupdate = () => {
        setCurrentTime(audio.currentTime || 0);
      };

      audio.onloadedmetadata = () => {
        setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
        audio.playbackRate = rateRef.current;
      };

      audio.onended = () => {
        setCurrentTime(0);
        if (repeatRef.current) {
          // Mode ulang 1 ayat untuk hafalan
          audio.currentTime = 0;
          audio.playbackRate = rateRef.current;
          audio.play().catch(() => {
            setIsPlaying(false);
            setIsBuffering(false);
          });
          return;
        }
        const currentList = ayatsRef.current;
        const currIdx = currentList.findIndex((a) => a.nomorAyat === ayatNo);
        if (currIdx >= 0 && currIdx + 1 < currentList.length) {
          playAyat(currentList[currIdx + 1].nomorAyat);
        } else {
          setIsPlaying(false);
          isPlayingRef.current = false;
          setIsBuffering(false);
        }
      };

      audio.onerror = () => {
        // Auto-fallback ke Alafasy_128kbps sebelum menampilkan notifikasi offline
        if (!fallbackAttemptedRef.current) {
          fallbackAttemptedRef.current = true;
          const fallbackUrl = getEveryAyahUrl(QARI_LIST[0].folder, targetSurah.number, ayatNo);
          audio.src = fallbackUrl;
          audio.playbackRate = rateRef.current;
          audio.play().catch(() => {
            setIsPlaying(false);
            setIsBuffering(false);
            setAudioError('Audio ayat tidak dapat dimuat. Periksa koneksi internet Anda.');
          });
          return;
        }
        setIsPlaying(false);
        isPlayingRef.current = false;
        setIsBuffering(false);
        setAudioError('Suara sedang tidak tersedia (offline). Teks tetap dapat dibaca.');
      };

      audio.play().catch(() => {
        setIsPlaying(false);
        isPlayingRef.current = false;
        setIsBuffering(false);
        setAudioError('Ketuk tombol Putar untuk memulai suara murottal.');
      });
    },
    []
  );

  const openSurah = useCallback(
    async (surah: SurahInfo, shouldAutoPlay: boolean) => {
      stopAndClearAudio();
      setSelectedSurah(surah);
      selectedSurahRef.current = surah;
      setAyats([]);
      ayatsRef.current = [];
      setActiveAyatNo(null);
      activeAyatNoRef.current = null;
      setOfflineNotice('');
      setAudioError('');
      pendingAutoPlayRef.current = shouldAutoPlay;

      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }

      // 1. Cek cache lokal OFFLINE_AYAT_DICT terlebih dahulu
      const cached = OFFLINE_AYAT_DICT[surah.number];
      if (cached && cached.length > 0) {
        setAyats(cached);
        ayatsRef.current = cached;
        setActiveAyatNo(cached[0].nomorAyat);
        activeAyatNoRef.current = cached[0].nomorAyat;
        setLoadingAyats(false);
        if (shouldAutoPlay) {
          pendingAutoPlayRef.current = false;
          setTimeout(() => playAyat(cached[0].nomorAyat, undefined, surah), 60);
        }
        return;
      }

      // 2. Fetch ke equran.id API v2
      setLoadingAyats(true);
      try {
        const res = await fetch(`https://equran.id/api/v2/surat/${surah.number}`);
        if (!res.ok) throw new Error('Gagal memuat surah');
        const json = await res.json();
        const rows = Array.isArray(json?.data?.ayat) ? json.data.ayat : [];
        if (rows.length === 0) throw new Error('Data ayat kosong');

        const parsed: AyatItem[] = rows.map((item: Record<string, unknown>) => {
          const audioMap = (item.audio || {}) as Record<string, string>;
          return {
            nomorAyat: Number(item.nomorAyat || 1),
            teksArab: String(item.teksArab || ''),
            teksLatin: String(item.teksLatin || ''),
            teksIndonesia: String(item.teksIndonesia || ''),
            audioUrl: audioMap['05'] || audioMap['01'] || undefined,
          };
        });

        // Abaikan jika user sudah berpindah surah
        if (selectedSurahRef.current?.number !== surah.number) return;

        setAyats(parsed);
        ayatsRef.current = parsed;
        setActiveAyatNo(parsed[0].nomorAyat);
        activeAyatNoRef.current = parsed[0].nomorAyat;
        if (pendingAutoPlayRef.current) {
          pendingAutoPlayRef.current = false;
          setTimeout(() => playAyat(parsed[0].nomorAyat, undefined, surah), 80);
        }
      } catch {
        // 3. Fallback sekunder ke alquran.cloud sebelum placeholder offline
        try {
          const res2 = await fetch(
            `https://api.alquran.cloud/v1/surah/${surah.number}/editions/quran-uthmani,id.indonesian`
          );
          const json2 = await res2.json();
          const arAyahs = json2?.data?.[0]?.ayahs || [];
          const idAyahs = json2?.data?.[1]?.ayahs || [];
          if (arAyahs.length > 0 && selectedSurahRef.current?.number === surah.number) {
            const parsed2: AyatItem[] = arAyahs.map(
              (a: { numberInSurah: number; text: string }, idx: number) => ({
                nomorAyat: a.numberInSurah,
                teksArab: a.text,
                teksLatin: '',
                teksIndonesia: idAyahs[idx]?.text || '',
              })
            );
            setAyats(parsed2);
            ayatsRef.current = parsed2;
            setActiveAyatNo(parsed2[0].nomorAyat);
            activeAyatNoRef.current = parsed2[0].nomorAyat;
            if (pendingAutoPlayRef.current) {
              pendingAutoPlayRef.current = false;
              setTimeout(() => playAyat(parsed2[0].nomorAyat, undefined, surah), 80);
            }
            setLoadingAyats(false);
            return;
          }
        } catch {
          // Lanjut ke placeholder ringkasan offline
        }

        if (selectedSurahRef.current?.number !== surah.number) return;
        setOfflineNotice(
          'Mode offline: teks lengkap surah ini membutuhkan koneksi internet. Silakan coba muat ulang saat tersambung.'
        );
        const placeholder: AyatItem[] = [
          {
            nomorAyat: 1,
            teksArab: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
            teksLatin: 'Bismillāhir-raḥmānir-raḥīm(i).',
            teksIndonesia: `Ringkasan Surah ${surah.englishName} (${surah.englishNameTranslation}) · ${surah.numberOfAyahs} ayat · ${surah.revelationType} · Juz ${surah.juz}. Sambungkan internet untuk memuat seluruh ayat.`,
          },
        ];
        setAyats(placeholder);
        ayatsRef.current = placeholder;
        setActiveAyatNo(1);
        activeAyatNoRef.current = 1;
      } finally {
        if (selectedSurahRef.current?.number === surah.number) {
          setLoadingAyats(false);
        }
      }
    },
    [playAyat, stopAndClearAudio]
  );

  // Buka surah awal jika modal dipanggil langsung dari shortcut
  useEffect(() => {
    if (!isOpen) {
      stopAndClearAudio();
      lastInitialOpenRef.current = '';
      return;
    }

    const openKey = `${initialSurahNumber ?? 'list'}-${autoPlayOnOpen ? 'play' : 'read'}`;
    if (lastInitialOpenRef.current === openKey) return;
    lastInitialOpenRef.current = openKey;

    if (initialSurahNumber) {
      const found = SURAHS_LIST.find((s) => s.number === initialSurahNumber);
      if (found) {
        openSurah(found, autoPlayOnOpen);
        return;
      }
    }
    stopAndClearAudio();
    setSelectedSurah(null);
    selectedSurahRef.current = null;
  }, [isOpen, initialSurahNumber, autoPlayOnOpen, openSurah, stopAndClearAudio]);

  // Lock body scroll & Escape untuk menutup modal
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopAndClearAudio();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose, stopAndClearAudio]);

  // Pastikan audio dibersihkan saat unmount
  useEffect(() => {
    return () => {
      stopAndClearAudio();
    };
  }, [stopAndClearAudio]);

  // Auto-scroll halus mengikuti ayat aktif
  useEffect(() => {
    if (!isOpen || !selectedSurah || !autoScroll || activeAyatNo === null) return;
    const targetNode = ayatRefs.current[activeAyatNo];
    if (targetNode) {
      targetNode.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeAyatNo, autoScroll, isOpen, selectedSurah]);

  const handleBackToList = () => {
    stopAndClearAudio();
    setSelectedSurah(null);
    selectedSurahRef.current = null;
    setAyats([]);
    ayatsRef.current = [];
    setActiveAyatNo(null);
    setOfflineNotice('');
  };

  const handleClose = () => {
    stopAndClearAudio();
    onClose();
  };

  const handleTogglePlayPause = () => {
    if (!selectedSurah || ayats.length === 0) return;
    const audio = audioRef.current;
    const currentNo = activeAyatNo ?? ayats[0].nomorAyat;

    if (!audio || !audio.src) {
      playAyat(currentNo);
      return;
    }

    if (audio.paused) {
      audio.playbackRate = rateRef.current;
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          isPlayingRef.current = true;
          setAudioError('');
        })
        .catch(() => {
          playAyat(currentNo);
        });
    } else {
      audio.pause();
      setIsPlaying(false);
      isPlayingRef.current = false;
    }
  };

  const handleCardClick = (ayatNo: number) => {
    if (activeAyatNo === ayatNo && audioRef.current && audioRef.current.src) {
      handleTogglePlayPause();
    } else {
      playAyat(ayatNo);
    }
  };

  const handlePrevAyat = () => {
    if (ayats.length === 0) return;
    const idx = ayats.findIndex((a) => a.nomorAyat === activeAyatNo);
    if (idx > 0) {
      playAyat(ayats[idx - 1].nomorAyat);
    } else {
      playAyat(ayats[0].nomorAyat);
    }
  };

  const handleNextAyat = () => {
    if (ayats.length === 0) return;
    const idx = ayats.findIndex((a) => a.nomorAyat === activeAyatNo);
    if (idx >= 0 && idx + 1 < ayats.length) {
      playAyat(ayats[idx + 1].nomorAyat);
    } else if (idx < 0) {
      playAyat(ayats[0].nomorAyat);
    }
  };

  const handleQariChange = (newIdx: number) => {
    setSelectedQariIdx(newIdx);
    qariIdxRef.current = newIdx;
    // Jika sedang memutar, langsung pindah ke Qari baru di ayat yang sama
    if (isPlayingRef.current && activeAyatNoRef.current !== null && selectedSurahRef.current) {
      playAyat(activeAyatNoRef.current, newIdx, selectedSurahRef.current);
    }
  };

  const handleCycleSpeed = () => {
    const idx = SPEED_OPTIONS.findIndex((s) => s === playbackRate);
    const next = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    setPlaybackRate(next);
  };

  const filteredSurahs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SURAHS_LIST;

    const juzMatch = q.match(/^juz\s*(\d{1,2})$/);
    if (juzMatch) {
      const targetJuz = Number(juzMatch[1]);
      return SURAHS_LIST.filter((s) => s.juz === targetJuz);
    }

    return SURAHS_LIST.filter(
      (s) =>
        s.englishName.toLowerCase().includes(q) ||
        s.englishNameTranslation.toLowerCase().includes(q) ||
        String(s.number) === q ||
        `juz ${s.juz}`.includes(q)
    );
  }, [searchQuery]);

  if (!isOpen) return null;

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const activeIndex = ayats.findIndex((a) => a.nomorAyat === activeAyatNo);
  const canPrev = activeIndex > 0;
  const canNext = activeIndex >= 0 && activeIndex < ayats.length - 1;
  const currentDisplayNo = activeAyatNo ?? (ayats[0]?.nomorAyat || 1);
  const totalAyatsCount = selectedSurah?.numberOfAyahs || ayats.length;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Al-Qur'an Digital 114 Surah"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-3xl max-h-[92vh] overflow-hidden bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xl flex flex-col">
        {/* ==================== VIEW 1: DAFTAR 114 SURAH ==================== */}
        {!selectedSurah && (
          <>
            <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-outfit text-lg font-bold tracking-tight text-slate-900 dark:text-white truncate">
                    Al-Qur&apos;an Digital · 114 Surah
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    Baca per ayat dengan terjemahan &amp; murottal tersinkron
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Tutup Al-Qur'an"
                className="cursor-pointer w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-5 py-3.5 border-b border-slate-200/70 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/60 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder='Cari nama surah, arti, nomor, atau "juz 30"...'
                  className="w-full min-h-[44px] pl-10 pr-9 rounded-2xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Hapus pencarian"
                    className="cursor-pointer absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredSurahs.length === 0 ? (
                <div className="py-16 px-6 text-center space-y-1.5">
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    Surah tidak ditemukan
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Coba ketik nama surah (misal Yasin), nomor (36), atau &ldquo;juz 30&rdquo;.
                  </p>
                </div>
              ) : (
                filteredSurahs.map((surah) => (
                  <div
                    key={surah.number}
                    className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-emerald-50/45 dark:hover:bg-slate-800/55 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => openSurah(surah, false)}
                      className="cursor-pointer flex items-center gap-3.5 min-w-0 flex-1 text-left"
                    >
                      <span className="w-9 h-9 rounded-xl font-mono text-xs font-bold tabular-nums bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 border border-emerald-500/20 flex items-center justify-center shrink-0">
                        {surah.number}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-outfit text-sm font-bold text-slate-900 dark:text-white truncate">
                          {surah.englishName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {surah.englishNameTranslation} ·{' '}
                          <span className="tabular-nums">{surah.numberOfAyahs}</span> ayat · Juz{' '}
                          <span className="tabular-nums">{surah.juz}</span>
                        </p>
                      </div>
                      <span
                        dir="rtl"
                        className="hidden sm:block font-arabic text-xl text-emerald-700 dark:text-emerald-300 shrink-0 pl-2"
                      >
                        {surah.name}
                      </span>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openSurah(surah, false)}
                        className="cursor-pointer min-h-[36px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                      >
                        Baca
                      </button>
                      <button
                        type="button"
                        onClick={() => openSurah(surah, true)}
                        aria-label={`Putar murottal Surah ${surah.englishName}`}
                        title={`Langsung putar Surah ${surah.englishName}`}
                        className="cursor-pointer min-h-[36px] w-9 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-700 dark:text-amber-300 flex items-center justify-center transition-colors"
                      >
                        <Play className="w-3.5 h-3.5 ml-0.5 fill-current" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}

        {/* ==================== VIEW 2: MODE BACA PER AYAT ==================== */}
        {selectedSurah && (
          <>
            {/* Top Bar */}
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0 bg-white dark:bg-slate-900">
              <button
                type="button"
                onClick={handleBackToList}
                className="cursor-pointer inline-flex items-center gap-1 min-h-[38px] px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Daftar Surah</span>
                <span className="sm:hidden">Surah</span>
              </button>

              <div className="text-center min-w-0 flex-1 px-1">
                <h2 className="font-outfit text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                  {selectedSurah.number}. {selectedSurah.englishName}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {selectedSurah.englishNameTranslation} · {selectedSurah.revelationType} ·{' '}
                  <span className="tabular-nums">{selectedSurah.numberOfAyahs}</span> ayat · Juz{' '}
                  <span className="tabular-nums">{selectedSurah.juz}</span>
                </p>
              </div>

              <button
                type="button"
                onClick={handleClose}
                aria-label="Tutup Al-Qur'an"
                className="cursor-pointer w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Toolbar: Qari + 3 Toggle Buttons */}
            <div className="px-4 sm:px-5 py-2.5 border-b border-slate-200/70 dark:border-slate-800/80 bg-slate-50/80 dark:bg-slate-900/90 flex flex-wrap items-center gap-2 shrink-0">
              <div className="flex items-center gap-1.5 flex-1 min-w-[180px]">
                <Volume2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <select
                  value={selectedQariIdx}
                  onChange={(e) => handleQariChange(Number(e.target.value))}
                  aria-label="Pilih Qari murottal"
                  className="cursor-pointer w-full min-h-[34px] px-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                >
                  {QARI_LIST.map((qari, idx) => (
                    <option key={qari.id} value={idx}>
                      {qari.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setAutoScroll((v) => !v)}
                  className={`cursor-pointer min-h-[34px] px-2.5 rounded-xl text-[11px] font-semibold border transition-colors ${
                    autoScroll
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Ikuti Ayat: {autoScroll ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowLatin((v) => !v)}
                  className={`cursor-pointer min-h-[34px] px-2.5 rounded-xl text-[11px] font-semibold border transition-colors ${
                    showLatin
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Latin
                </button>
                <button
                  type="button"
                  onClick={() => setShowArti((v) => !v)}
                  className={`cursor-pointer min-h-[34px] px-2.5 rounded-xl text-[11px] font-semibold border transition-colors ${
                    showArti
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Arti
                </button>
              </div>
            </div>

            {/* Area Daftar Ayat Scrollable */}
            <div
              ref={scrollContainerRef}
              className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-3 bg-slate-50/50 dark:bg-slate-950/40"
            >
              {loadingAyats && (
                <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
                  <Loader2 className="w-6 h-6 animate-spin text-emerald-600 dark:text-emerald-400" />
                  <p className="text-sm font-medium">Memuat ayat &amp; terjemahan...</p>
                </div>
              )}

              {!loadingAyats && offlineNotice && (
                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-300">
                  {offlineNotice}
                </div>
              )}

              {!loadingAyats && audioError && (
                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
                  {audioError}
                </div>
              )}

              {/* Kartu Bismillah (kecuali Al-Fatihah [1] dan At-Taubah [9]) */}
              {!loadingAyats &&
                selectedSurah.number !== 1 &&
                selectedSurah.number !== 9 && (
                  <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 py-5 px-4 text-center">
                    <p
                      dir="rtl"
                      className="font-arabic text-2xl sm:text-3xl leading-[2.1] text-emerald-800 dark:text-emerald-200"
                    >
                      بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                    </p>
                  </div>
                )}

              {!loadingAyats &&
                ayats.map((ayat) => {
                  const isActive = activeAyatNo === ayat.nomorAyat;
                  const statusText = isActive
                    ? isBuffering
                      ? 'Memuat suara...'
                      : isPlaying
                        ? 'Sedang dibaca'
                        : 'Dijeda'
                    : '';

                  return (
                    <div
                      key={ayat.nomorAyat}
                      ref={(el) => {
                        ayatRefs.current[ayat.nomorAyat] = el;
                      }}
                      onClick={() => handleCardClick(ayat.nomorAyat)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleCardClick(ayat.nomorAyat);
                        }
                      }}
                      className={`relative overflow-hidden cursor-pointer rounded-2xl border p-4 sm:p-5 transition-all duration-200 text-left focus:outline-none focus:ring-2 focus:ring-emerald-500/40 ${
                        isActive
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 ring-2 ring-emerald-500/35 shadow-lg scale-[1.005]'
                          : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-8 h-8 rounded-xl font-mono text-xs font-bold tabular-nums flex items-center justify-center shrink-0 transition-colors ${
                              isActive
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {ayat.nomorAyat}
                          </span>
                          {isActive && (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                              {isPlaying && !isBuffering && (
                                <EqualizerBars className="text-amber-500 dark:text-amber-400" />
                              )}
                              <span>{statusText}</span>
                            </span>
                          )}
                        </div>

                        {isActive && (
                          <span className="font-mono text-[11px] tabular-nums text-emerald-700 dark:text-emerald-300 shrink-0">
                            {formatSec(currentTime)} / {formatSec(duration)}
                          </span>
                        )}
                      </div>

                      <p
                        dir="rtl"
                        className={`text-right font-arabic text-2xl sm:text-[28px] leading-[2.25] transition-colors ${
                          isActive
                            ? 'text-emerald-950 dark:text-amber-200 font-bold'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {ayat.teksArab}
                      </p>

                      {showLatin && ayat.teksLatin && (
                        <p className="mt-3 text-sm font-medium text-emerald-700 dark:text-emerald-300 leading-relaxed">
                          {ayat.teksLatin}
                        </p>
                      )}

                      {showArti && ayat.teksIndonesia && (
                        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {ayat.teksIndonesia}
                        </p>
                      )}

                      {/* Progress Bar tipis di dasar kartu ayat aktif */}
                      {isActive && (
                        <div className="absolute left-0 right-0 bottom-0 h-1 bg-slate-200/80 dark:bg-slate-800">
                          <div
                            className="h-full bg-gradient-to-r from-emerald-500 to-amber-500 transition-[width] duration-150 ease-linear"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>

            {/* Sticky Bottom Player Bar */}
            <div className="px-3.5 sm:px-5 py-3 border-t border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  disabled={!canPrev || loadingAyats}
                  onClick={handlePrevAyat}
                  aria-label="Ayat sebelumnya"
                  className="cursor-pointer w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-35 text-slate-700 dark:text-slate-200 flex items-center justify-center transition-colors"
                >
                  <SkipBack className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  disabled={loadingAyats || ayats.length === 0}
                  onClick={handleTogglePlayPause}
                  className="cursor-pointer min-h-[40px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-2 transition-colors shadow-sm"
                >
                  {isBuffering ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="w-4 h-4" />
                  ) : (
                    <Play className="w-4 h-4 ml-0.5 fill-current" />
                  )}
                  <span className="font-mono tabular-nums whitespace-nowrap">
                    Ayat {currentDisplayNo} / {totalAyatsCount}
                  </span>
                  {isPlaying && !isBuffering && <EqualizerBars className="text-amber-200" />}
                </button>

                <button
                  type="button"
                  disabled={!canNext || loadingAyats}
                  onClick={handleNextAyat}
                  aria-label="Ayat berikutnya"
                  className="cursor-pointer w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-35 text-slate-700 dark:text-slate-200 flex items-center justify-center transition-colors"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setRepeatAyat((v) => !v)}
                  title="Ulang 1 ayat (mode hafalan)"
                  className={`cursor-pointer min-h-[38px] px-2.5 sm:px-3 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors ${
                    repeatAyat
                      ? 'bg-amber-500/15 border-amber-500/50 text-amber-700 dark:text-amber-300'
                      : 'bg-slate-100 dark:bg-slate-800 border-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <Repeat className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Ulang</span>
                </button>

                <button
                  type="button"
                  onClick={handleCycleSpeed}
                  title="Ubah kecepatan audio"
                  className="cursor-pointer min-h-[38px] min-w-[48px] px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-mono text-xs font-bold tabular-nums transition-colors"
                >
                  {playbackRate}x
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
