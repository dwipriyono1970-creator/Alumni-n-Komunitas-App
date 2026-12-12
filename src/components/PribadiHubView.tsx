import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Clock,
  Compass,
  Loader2,
  Pause,
  Play,
  Search,
  SkipBack,
  SkipForward,
  Volume2,
} from 'lucide-react';
import { SURAH_LIST_114, calculateQiblaBearing } from '../data/masterData';
import {
  INDONESIAN_CITIES,
  calculateKemenagPrayerTimes,
  fetchPrayerTimesForCityDate,
  getLocalDateIso,
  type ComputedPrayerTimes,
} from '../utils/prayerTimes';

type PribadiTab = 'shalat' | 'kiblat' | 'quran';

interface AyatItem {
  nomorAyat: number;
  teksArab: string;
  teksLatin: string;
  teksIndonesia: string;
  audioUrl: string;
}

interface SurahDetail {
  nomor: number;
  namaLatin: string;
  namaArab: string;
  arti: string;
  jumlahAyat: number;
  tempatTurun: string;
  fullAudioUrl: string;
  ayat: AyatItem[];
}

// Fallback offline untuk surah populer agar selalu tampil walau jaringan lambat/offline
const OFFLINE_SURAH_FALLBACK: Record<number, AyatItem[]> = {
  1: [
    { nomorAyat: 1, teksArab: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', teksLatin: 'Bismillāhir-raḥmānir-raḥīm(i).', teksIndonesia: 'Dengan nama Allah Yang Maha Pengasih lagi Maha Penyayang.', audioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/1.mp3' },
    { nomorAyat: 2, teksArab: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ', teksLatin: 'Al-ḥamdu lillāhi rabbil-‘ālamīn(a).', teksIndonesia: 'Segala puji bagi Allah, Tuhan semesta alam.', audioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/2.mp3' },
    { nomorAyat: 3, teksArab: 'الرَّحْمَٰنِ الرَّحِيمِ', teksLatin: 'Ar-raḥmānir-raḥīm(i).', teksIndonesia: 'Yang Maha Pengasih lagi Maha Penyayang,', audioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/3.mp3' },
    { nomorAyat: 4, teksArab: 'مَالِكِ يَوْمِ الدِّينِ', teksLatin: 'Māliki yaumid-dīn(i).', teksIndonesia: 'Pemilik hari Pembalasan.', audioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/4.mp3' },
    { nomorAyat: 5, teksArab: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ', teksLatin: 'Iyyāka na‘budu wa iyyāka nasta‘īn(u).', teksIndonesia: 'Hanya kepada Engkaulah kami menyembah dan hanya kepada Engkaulah kami mohon pertolongan.', audioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/5.mp3' },
    { nomorAyat: 6, teksArab: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ', teksLatin: 'Ihdinaṣ-ṣirāṭal-mustaqīm(a).', teksIndonesia: 'Bimbinglah kami ke jalan yang lurus,', audioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/6.mp3' },
    { nomorAyat: 7, teksArab: 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ', teksLatin: 'Ṣirāṭal-lażīna an‘amta ‘alaihim gairil-magḍūbi ‘alaihim wa laḍ-ḍāllīn(a).', teksIndonesia: '(yaitu) jalan orang-orang yang telah Engkau beri nikmat, bukan (jalan) mereka yang dimurkai dan bukan (pula jalan) orang-orang yang sesat.', audioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/7.mp3' },
  ],
  112: [
    { nomorAyat: 1, teksArab: 'قُلْ هُوَ اللَّهُ أَحَدٌ', teksLatin: 'Qul huwallāhu aḥad(un).', teksIndonesia: 'Katakanlah (Nabi Muhammad), "Dialah Allah Yang Maha Esa.', audioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/6222.mp3' },
    { nomorAyat: 2, teksArab: 'اللَّهُ الصَّمَدُ', teksLatin: 'Allāhuṣ-ṣamad(u).', teksIndonesia: 'Allah tempat meminta segala sesuatu.', audioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/6223.mp3' },
    { nomorAyat: 3, teksArab: 'لَمْ يَلِدْ وَلَمْ يُولَدْ', teksLatin: 'Lam yalid wa lam yūlad.', teksIndonesia: 'Dia tidak beranak dan tidak pula diperanakkan,', audioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/6224.mp3' },
    { nomorAyat: 4, teksArab: 'وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ', teksLatin: 'Wa lam yakul lahū kufuwan aḥad(un).', teksIndonesia: 'serta tidak ada sesuatu pun yang setara dengan-Nya."', audioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/6225.mp3' },
  ],
};

function getNextPrayerKey(times: ComputedPrayerTimes): string {
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const ordered: Array<[string, string]> = [
    ['Subuh', times.Subuh],
    ['Dzuhur', times.Dzuhur],
    ['Ashar', times.Ashar],
    ['Maghrib', times.Maghrib],
    ['Isya', times.Isya],
  ];
  for (const [name, hhmm] of ordered) {
    const [h, m] = hhmm.split(':').map(Number);
    if (h * 60 + m > nowMinutes) return name;
  }
  return 'Subuh';
}

function formatDateIndonesian(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatTimeSec(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const PribadiHubView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<PribadiTab>('shalat');
  const [cityId, setCityId] = useState<string>('jakarta');
  const [selectedDate, setSelectedDate] = useState<string>(() => getLocalDateIso(0));
  const [loadingPrayer, setLoadingPrayer] = useState<boolean>(false);

  // Kiblat state
  const [headingDeg, setHeadingDeg] = useState<number>(0);
  const [sensorMessage, setSensorMessage] = useState<string>('');

  // Al-Qur'an Reader & Live Indicator state
  const [surahQuery, setSurahQuery] = useState<string>('');
  const [openedSurah, setOpenedSurah] = useState<SurahDetail | null>(null);
  const [loadingSurah, setLoadingSurah] = useState<boolean>(false);
  const [surahError, setSurahError] = useState<string>('');
  const [activeAyatNum, setActiveAyatNum] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [audioHint, setAudioHint] = useState<string>('');

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ayatRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const selectedCity = useMemo(
    () => INDONESIAN_CITIES.find((c) => c.id === cityId) || INDONESIAN_CITIES[0],
    [cityId]
  );

  const [prayerTimes, setPrayerTimes] = useState<ComputedPrayerTimes>(() =>
    calculateKemenagPrayerTimes(INDONESIAN_CITIES[0], getLocalDateIso(0))
  );

  useEffect(() => {
    let active = true;
    // Langsung hitung hisab astronomi Kemenag akurat agar tidak menunggu loading
    setPrayerTimes(calculateKemenagPrayerTimes(selectedCity, selectedDate));
    setLoadingPrayer(true);
    fetchPrayerTimesForCityDate(selectedCity, selectedDate)
      .then((res) => {
        if (active) setPrayerTimes(res);
      })
      .finally(() => {
        if (active) setLoadingPrayer(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCity, selectedDate]);

  const qiblaBearing = useMemo(
    () => Math.round(calculateQiblaBearing(selectedCity.lat, selectedCity.lng) * 10) / 10,
    [selectedCity]
  );

  const todayIso = getLocalDateIso(0);
  const tomorrowIso = getLocalDateIso(1);
  const isViewingToday = selectedDate === todayIso;
  const nextPrayer = useMemo(() => getNextPrayerKey(prayerTimes), [prayerTimes]);

  const filteredSurahs = useMemo(() => {
    const q = surahQuery.trim().toLowerCase();
    return SURAH_LIST_114.map((item, idx) => ({
      num: idx + 1,
      name: item[0],
      meaning: item[1],
      verses: item[2],
      type: item[3],
    })).filter(
      (s) =>
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.meaning.toLowerCase().includes(q) ||
        String(s.num) === q
    );
  }, [surahQuery]);

  useEffect(() => {
    return () => {
      window.removeEventListener('deviceorientation', handleDeviceOrientation);
    };
  }, []);

  function handleDeviceOrientation(event: DeviceOrientationEvent) {
    const webkitHeading = (event as DeviceOrientationEvent & { webkitCompassHeading?: number })
      .webkitCompassHeading;
    if (typeof webkitHeading === 'number' && !Number.isNaN(webkitHeading)) {
      setHeadingDeg(Math.round(webkitHeading));
    } else if (typeof event.alpha === 'number') {
      setHeadingDeg(Math.round((360 - event.alpha) % 360));
    }
  }

  const enableCompassSensor = async () => {
    try {
      const DeviceOrientationEvt = window.DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (DeviceOrientationEvt && typeof DeviceOrientationEvt.requestPermission === 'function') {
        const perm = await DeviceOrientationEvt.requestPermission();
        if (perm === 'granted') {
          window.addEventListener('deviceorientation', handleDeviceOrientation);
          setSensorMessage('Sensor kompas aktif. Pegang ponsel secara mendatar.');
        } else {
          setSensorMessage('Izin sensor ditolak. Gunakan slider kalibrasi manual.');
        }
      } else if ('ondeviceorientation' in window) {
        window.addEventListener('deviceorientation', handleDeviceOrientation);
        setSensorMessage('Sensor orientasi diaktifkan.');
      } else {
        setSensorMessage('Gunakan slider kalibrasi di bawah untuk mengarahkan kompas.');
      }
    } catch {
      setSensorMessage('Gunakan slider manual di bawah untuk menguji arah Kiblat.');
    }
  };

  const stopAudio = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, []);

  const playAyat = useCallback((surah: SurahDetail, ayatNumber: number) => {
    const ayat = surah.ayat.find((a) => a.nomorAyat === ayatNumber);
    if (!ayat) return;
    setActiveAyatNum(ayatNumber);
    setAudioHint('');
    setCurrentTime(0);

    const node = ayatRefs.current[ayatNumber];
    if (node) {
      node.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    const audio = audioRef.current;
    if (!audio) return;
    const src = ayat.audioUrl || surah.fullAudioUrl;
    if (!src) return;
    audio.src = src;
    audio
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => {
        setIsPlaying(false);
        setAudioHint('Ketuk tombol Putar di atas untuk memulai murottal ayat ini.');
      });
  }, []);

  const openSurahDetail = async (num: number, name: string, meaning: string, verses: number, type: string) => {
    stopAudio();
    setLoadingSurah(true);
    setSurahError('');
    setActiveAyatNum(1);
    const padded = String(num).padStart(3, '0');
    const fallbackFullAudio = `https://server8.mp3quran.net/afs/${padded}.mp3`;

    try {
      const res = await fetch(`https://equran.id/api/v2/surat/${num}`);
      if (!res.ok) throw new Error('Gagal memuat surah');
      const json = await res.json();
      const d = json.data;
      const ayatList: AyatItem[] = Array.isArray(d.ayat)
        ? d.ayat.map((a: Record<string, unknown>) => {
            const audioMap = (a.audio || {}) as Record<string, string>;
            return {
              nomorAyat: Number(a.nomorAyat || 1),
              teksArab: String(a.teksArab || ''),
              teksLatin: String(a.teksLatin || ''),
              teksIndonesia: String(a.teksIndonesia || ''),
              audioUrl: audioMap['05'] || audioMap['01'] || '',
            };
          })
        : [];

      const fullAudioMap = (d.audioFull || {}) as Record<string, string>;
      setOpenedSurah({
        nomor: num,
        namaLatin: String(d.namaLatin || name),
        namaArab: String(d.nama || ''),
        arti: String(d.arti || meaning),
        jumlahAyat: Number(d.jumlahAyat || verses),
        tempatTurun: String(d.tempatTurun || type),
        fullAudioUrl: fullAudioMap['05'] || fallbackFullAudio,
        ayat: ayatList,
      });
    } catch {
      // Fallback ke alquran.cloud atau data offline
      try {
        const res2 = await fetch(
          `https://api.alquran.cloud/v1/surah/${num}/editions/quran-uthmani,id.indonesian`
        );
        const json2 = await res2.json();
        const arAyahs = json2?.data?.[0]?.ayahs || [];
        const idAyahs = json2?.data?.[1]?.ayahs || [];
        if (arAyahs.length > 0) {
          const ayatList: AyatItem[] = arAyahs.map((a: { numberInSurah: number; number: number; text: string }, idx: number) => ({
            nomorAyat: a.numberInSurah,
            teksArab: a.text,
            teksLatin: '',
            teksIndonesia: idAyahs[idx]?.text || '',
            audioUrl: `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${a.number}.mp3`,
          }));
          setOpenedSurah({
            nomor: num,
            namaLatin: name,
            namaArab: json2?.data?.[0]?.name || '',
            arti: meaning,
            jumlahAyat: verses,
            tempatTurun: type,
            fullAudioUrl: fallbackFullAudio,
            ayat: ayatList,
          });
          setLoadingSurah(false);
          return;
        }
      } catch {
        // lanjut fallback lokal
      }

      const offlineAyat = OFFLINE_SURAH_FALLBACK[num];
      if (offlineAyat) {
        setOpenedSurah({
          nomor: num,
          namaLatin: name,
          namaArab: '',
          arti: meaning,
          jumlahAyat: verses,
          tempatTurun: type,
          fullAudioUrl: fallbackFullAudio,
          ayat: offlineAyat,
        });
      } else {
        setSurahError('Koneksi sedang tidak stabil untuk memuat ayat surah ini. Silakan coba lagi.');
      }
    } finally {
      setLoadingSurah(false);
    }
  };

  const handleTogglePlay = () => {
    if (!openedSurah) return;
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.src) {
      playAyat(openedSurah, activeAyatNum);
      return;
    }
    if (audio.paused) {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setAudioHint('Gagal memutar murottal. Periksa koneksi internet Anda.'));
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  };

  const handleAyatEnded = () => {
    if (!openedSurah) {
      setIsPlaying(false);
      return;
    }
    const nextNum = activeAyatNum + 1;
    if (nextNum <= openedSurah.ayat.length) {
      playAyat(openedSurah, nextNum);
    } else {
      setIsPlaying(false);
      setCurrentTime(0);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const nextSec = (Number(e.target.value) / 100) * duration;
    audio.currentTime = nextSec;
    setCurrentTime(nextSec);
  };

  const activeAyatObj = useMemo(
    () => openedSurah?.ayat.find((a) => a.nomorAyat === activeAyatNum) || null,
    [openedSurah, activeAyatNum]
  );

  const ayatProgressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const surahProgressPct =
    openedSurah && openedSurah.ayat.length > 0
      ? Math.min(100, ((activeAyatNum - 1 + ayatProgressPct / 100) / openedSurah.ayat.length) * 100)
      : 0;

  const qiblaNeedleAngle = qiblaBearing - headingDeg;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-teal-800 dark:text-teal-400">
            Pribadi Hub · Ibadah Harian
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 dark:text-white">
            Ruang Ibadah Harian
          </h1>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-stone-200/75 dark:bg-zinc-800/90 self-start sm:self-auto">
          {(
            [
              { id: 'shalat', label: 'Jadwal Shalat', icon: Clock },
              { id: 'kiblat', label: 'Kiblat', icon: Compass },
              { id: 'quran', label: "Al-Qur'an", icon: BookOpen },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`cursor-pointer inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-zinc-900 text-teal-800 dark:text-teal-300 shadow-xs'
                    : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: JADWAL SHALAT */}
      {activeTab === 'shalat' && (
        <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-stone-900 dark:text-white">
                Jadwal Shalat · {selectedCity.name}
              </h2>
              <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5 tabular-nums">
                {formatDateIndonesian(selectedDate)} · Kiblat {qiblaBearing}° Barat Laut
              </p>
            </div>
            <select
              value={cityId}
              onChange={(e) => setCityId(e.target.value)}
              aria-label="Pilih kota jadwal shalat"
              className="cursor-pointer min-h-[44px] px-3.5 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-teal-700"
            >
              {INDONESIAN_CITIES.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name} ({city.tzLabel})
                </option>
              ))}
            </select>
          </div>

          {/* Pemilih Tanggal: Hari Ini, Besok, atau Pilih Tanggal */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedDate(todayIso)}
                className={`cursor-pointer min-h-[38px] px-3.5 rounded-xl text-xs font-semibold transition-colors ${
                  selectedDate === todayIso
                    ? 'bg-teal-800 text-white'
                    : 'bg-stone-100 dark:bg-zinc-800 text-stone-700 dark:text-zinc-200 hover:bg-stone-200 dark:hover:bg-zinc-700'
                }`}
              >
                Hari Ini
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(tomorrowIso)}
                className={`cursor-pointer min-h-[38px] px-3.5 rounded-xl text-xs font-semibold transition-colors ${
                  selectedDate === tomorrowIso
                    ? 'bg-teal-800 text-white'
                    : 'bg-stone-100 dark:bg-zinc-800 text-stone-700 dark:text-zinc-200 hover:bg-stone-200 dark:hover:bg-zinc-700'
                }`}
              >
                Besok
              </button>
            </div>

            <label className="inline-flex items-center gap-2 min-h-[38px] px-3 rounded-xl bg-stone-50 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 text-xs font-semibold text-stone-700 dark:text-zinc-200">
              <Calendar className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) setSelectedDate(e.target.value);
                }}
                aria-label="Pilih tanggal jadwal shalat"
                className="bg-transparent text-xs font-mono focus:outline-none cursor-pointer"
              />
            </label>
          </div>

          <div className="divide-y divide-stone-100 dark:divide-zinc-800 border-t border-stone-100 dark:border-zinc-800">
            {(
              [
                ['Subuh', prayerTimes.Subuh],
                ['Terbit', prayerTimes.Terbit],
                ['Dzuhur', prayerTimes.Dzuhur],
                ['Ashar', prayerTimes.Ashar],
                ['Maghrib', prayerTimes.Maghrib],
                ['Isya', prayerTimes.Isya],
              ] as const
            ).map(([name, time]) => {
              const isNext = isViewingToday && name === nextPrayer;
              return (
                <div
                  key={name}
                  className={`flex items-center justify-between py-3.5 px-3 -mx-3 rounded-xl ${
                    isNext ? 'bg-teal-50/80 dark:bg-teal-950/35' : ''
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`text-sm font-bold ${
                        isNext
                          ? 'text-teal-800 dark:text-teal-300'
                          : name === 'Terbit'
                            ? 'text-stone-500 dark:text-zinc-400'
                            : 'text-stone-800 dark:text-zinc-200'
                      }`}
                    >
                      {name}
                    </span>
                    {isNext && (
                      <span className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                        · Berikutnya
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-sm font-bold tabular-nums text-stone-900 dark:text-white">
                    {time} {selectedCity.tzLabel}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-100 dark:border-zinc-800 text-[11px] text-stone-500 dark:text-zinc-400">
            <span>
              {prayerTimes.source === 'kemenag-api'
                ? 'Acuan Resmi Kemenag RI (terbarui otomatis)'
                : 'Hisab Standar Kemenag RI (Subuh -20°, Isya -18°)'}
            </span>
            {loadingPrayer && <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-700 shrink-0" />}
          </div>
        </div>
      )}

      {/* TAB 2: KIBLAT */}
      {activeTab === 'kiblat' && (
        <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 space-y-6 text-center">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-stone-900 dark:text-white">
              Penunjuk Arah Kiblat — {selectedCity.name}
            </h2>
            <p className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums">
              Azimuth Ka&apos;bah: <strong className="text-stone-900 dark:text-white">{qiblaBearing}°</strong> dari Utara sejati
            </p>
          </div>

          <div className="relative w-56 h-56 mx-auto rounded-full border-2 border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 flex items-center justify-center">
            <span className="absolute top-3 text-xs font-extrabold text-rose-600 dark:text-rose-400">U</span>
            <span className="absolute bottom-3 text-xs font-bold text-stone-400">S</span>
            <span className="absolute right-3.5 text-xs font-bold text-stone-400">T</span>
            <span className="absolute left-3.5 text-xs font-bold text-stone-400">B</span>

            <div
              className="w-44 h-44 relative flex items-center justify-center transition-transform duration-300 ease-out"
              style={{ transform: `rotate(${qiblaNeedleAngle}deg)` }}
            >
              <svg viewBox="0 0 120 120" className="w-full h-full" aria-label="Jarum arah Kiblat">
                <line x1="60" y1="18" x2="60" y2="102" stroke="#a8a29e" strokeWidth="3" strokeLinecap="round" />
                <polygon points="60,8 69,32 51,32" fill="#0f766e" />
                <rect x="52" y="22" width="16" height="16" rx="3" fill="#09090b" stroke="#fbbf24" strokeWidth="2" />
                <circle cx="60" cy="60" r="5" fill="#0f766e" />
              </svg>
            </div>
          </div>

          <div className="max-w-sm mx-auto space-y-3">
            <div className="flex items-center justify-between text-xs text-stone-500 dark:text-zinc-400">
              <span>Arah hadap perangkat</span>
              <span className="font-mono font-bold tabular-nums text-stone-800 dark:text-zinc-200">
                {headingDeg}°
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={360}
              value={headingDeg}
              onChange={(e) => setHeadingDeg(Number(e.target.value))}
              aria-label="Simulasi arah hadap ponsel"
              className="w-full accent-teal-800"
            />
            <button
              type="button"
              onClick={enableCompassSensor}
              className="cursor-pointer w-full min-h-[44px] rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Compass className="w-4 h-4" />
              <span>Aktifkan Sensor Kompas Ponsel</span>
            </button>
            {sensorMessage && (
              <p className="text-xs text-stone-600 dark:text-zinc-300">{sensorMessage}</p>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: AL-QUR'AN 114 SURAH + ARTI + BACAAN YANG SEDANG DIBACA + INDIKATOR BERJALAN */}
      {activeTab === 'quran' && (
        <div className="space-y-4">
          {/* Elemen audio tersembunyi yang menggerakkan indikator berjalan */}
          <audio
            ref={audioRef}
            preload="none"
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
            onEnded={handleAyatEnded}
          />

          {!openedSurah && !loadingSurah && (
            <>
              <div className="relative">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={surahQuery}
                  onChange={(e) => setSurahQuery(e.target.value)}
                  placeholder="Cari dari 114 surah (misal: Al-Fatihah, Yasin, Al-Kahf, Al-Mulk)..."
                  className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>

              {surahError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{surahError}</p>
              )}

              <div className="divide-y divide-stone-100 dark:divide-zinc-800 rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 max-h-[520px] overflow-y-auto">
                {filteredSurahs.map((s) => (
                  <button
                    key={s.num}
                    type="button"
                    onClick={() => openSurahDetail(s.num, s.name, s.meaning, s.verses, s.type)}
                    className="cursor-pointer w-full min-h-[62px] px-4 py-3 flex items-center justify-between text-left hover:bg-stone-50 dark:hover:bg-zinc-800/60 transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-stone-100 dark:bg-zinc-800 text-stone-700 dark:text-zinc-200 font-mono text-xs font-bold tabular-nums flex items-center justify-center shrink-0">
                        {s.num}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-stone-900 dark:text-white truncate">
                          {s.name}
                        </p>
                        <p className="text-xs text-stone-500 dark:text-zinc-400 truncate">
                          {s.meaning} · {s.type} · <span className="tabular-nums">{s.verses}</span> Ayat
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-teal-800 dark:text-teal-400 shrink-0">
                      Baca & Dengar
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}

          {loadingSurah && (
            <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 py-16 flex flex-col items-center justify-center gap-3 text-stone-500 dark:text-zinc-400">
              <Loader2 className="w-6 h-6 animate-spin text-teal-700" />
              <p className="text-sm font-medium">Memuat ayat, bacaan, dan terjemahan surah...</p>
            </div>
          )}

          {openedSurah && !loadingSurah && (
            <div className="space-y-4">
              {/* Bar Header Surah & Tombol Kembali */}
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    stopAudio();
                    setOpenedSurah(null);
                  }}
                  className="cursor-pointer inline-flex items-center gap-2 min-h-[42px] px-3.5 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-stone-50 dark:hover:bg-zinc-800 text-xs font-semibold text-stone-700 dark:text-zinc-200 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Daftar 114 Surah</span>
                </button>
                <div className="text-right">
                  <p className="text-sm font-bold text-stone-900 dark:text-white">
                    {openedSurah.nomor}. {openedSurah.namaLatin}
                  </p>
                  <p className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums">
                    {openedSurah.arti} · {openedSurah.jumlahAyat} Ayat
                  </p>
                </div>
              </div>

              {/* STICKY PANEL BACAAN YANG SEDANG DIBACA + INDIKATOR BERJALAN */}
              <div className="sticky top-16 z-20 rounded-2xl bg-teal-950 text-white p-4 sm:p-5 shadow-lg border border-teal-900 space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-teal-300 flex items-center gap-1.5">
                      <Volume2 className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {isPlaying ? 'Sedang Dibaca' : 'Siap Dibaca'} · Ayat{' '}
                        <span className="tabular-nums font-bold text-white">{activeAyatNum}</span> dari{' '}
                        <span className="tabular-nums">{openedSurah.jumlahAyat}</span>
                      </span>
                    </p>
                    {activeAyatObj && (
                      <p className="text-xs text-teal-100/90 line-clamp-1 mt-1">
                        {activeAyatObj.teksLatin || activeAyatObj.teksIndonesia}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={activeAyatNum <= 1}
                      onClick={() => playAyat(openedSurah, activeAyatNum - 1)}
                      aria-label="Ayat sebelumnya"
                      className="cursor-pointer min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-35 flex items-center justify-center transition-colors"
                    >
                      <SkipBack className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      aria-label={isPlaying ? 'Jeda murottal' : 'Putar murottal'}
                      className="cursor-pointer min-h-[44px] min-w-[44px] rounded-full bg-teal-400 hover:bg-teal-300 text-teal-950 flex items-center justify-center transition-colors"
                    >
                      {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                    </button>
                    <button
                      type="button"
                      disabled={activeAyatNum >= openedSurah.ayat.length}
                      onClick={() => playAyat(openedSurah, activeAyatNum + 1)}
                      aria-label="Ayat berikutnya"
                      className="cursor-pointer min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-35 flex items-center justify-center transition-colors"
                    >
                      <SkipForward className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Indikator Berjalan Ayat Aktif + Seekbar */}
                <div className="space-y-1.5">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(ayatProgressPct)}
                    onChange={handleSeek}
                    aria-label="Indikator berjalan bacaan ayat"
                    className="w-full h-1.5 accent-teal-400 cursor-pointer"
                  />
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-teal-200/90">
                    <span>
                      Ayat {activeAyatNum}: {formatTimeSec(currentTime)} / {formatTimeSec(duration)}
                    </span>
                    <span>Progres Surah {Math.round(surahProgressPct)}%</span>
                  </div>
                  {/* Indikator Berjalan Keseluruhan Surah */}
                  <div className="w-full h-1 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full bg-amber-300 rounded-full transition-all duration-200"
                      style={{ width: `${surahProgressPct}%` }}
                    />
                  </div>
                </div>

                {audioHint && <p className="text-xs text-amber-300">{audioHint}</p>}
              </div>

              {/* Basmalah untuk surah selain Al-Fatihah (1) dan At-Taubah (9) */}
              {openedSurah.nomor !== 1 && openedSurah.nomor !== 9 && (
                <div className="py-4 text-center">
                  <p className="text-2xl sm:text-3xl font-[var(--font-arabic)] text-stone-800 dark:text-zinc-100" dir="rtl">
                    بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                  </p>
                </div>
              )}

              {/* Daftar Ayat Lengkap: Arab + Bacaan Latin + Arti + Indikator Berjalan per Ayat */}
              <div className="space-y-3">
                {openedSurah.ayat.map((ayat) => {
                  const isActive = activeAyatNum === ayat.nomorAyat;
                  return (
                    <div
                      key={ayat.nomorAyat}
                      ref={(el) => {
                        ayatRefs.current[ayat.nomorAyat] = el;
                      }}
                      className={`rounded-2xl border p-5 transition-colors ${
                        isActive
                          ? 'bg-teal-50/85 dark:bg-teal-950/40 border-teal-600/50 dark:border-teal-500/50'
                          : 'bg-white dark:bg-zinc-900 border-stone-200 dark:border-zinc-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 mb-4">
                        <div className="flex items-center gap-2.5 text-xs">
                          <span
                            className={`w-8 h-8 rounded-lg font-mono font-bold tabular-nums flex items-center justify-center ${
                              isActive
                                ? 'bg-teal-800 text-white'
                                : 'bg-stone-100 dark:bg-zinc-800 text-stone-700 dark:text-zinc-200'
                            }`}
                          >
                            {ayat.nomorAyat}
                          </span>
                          {isActive && (
                            <span className="font-semibold text-teal-800 dark:text-teal-300">
                              {isPlaying ? 'Sedang dibaca' : 'Ayat terpilih'}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            if (isActive && isPlaying) {
                              handleTogglePlay();
                            } else {
                              playAyat(openedSurah, ayat.nomorAyat);
                            }
                          }}
                          className={`cursor-pointer inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl text-xs font-semibold transition-colors ${
                            isActive
                              ? 'bg-teal-800 text-white hover:bg-teal-900'
                              : 'bg-stone-100 dark:bg-zinc-800 text-stone-700 dark:text-zinc-200 hover:bg-stone-200 dark:hover:bg-zinc-700'
                          }`}
                        >
                          {isActive && isPlaying ? (
                            <>
                              <Pause className="w-3.5 h-3.5" />
                              <span>Jeda</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-3.5 h-3.5" />
                              <span>Putar Ayat</span>
                            </>
                          )}
                        </button>
                      </div>

                      <p
                        dir="rtl"
                        className="text-right text-2xl sm:text-3xl leading-[2.15] font-[var(--font-arabic)] text-stone-900 dark:text-white mb-4"
                      >
                        {ayat.teksArab}
                      </p>

                      {ayat.teksLatin && (
                        <p className="text-sm font-medium text-teal-900 dark:text-teal-300 leading-relaxed mb-1.5">
                          {ayat.teksLatin}
                        </p>
                      )}

                      <p className="text-sm text-stone-600 dark:text-zinc-300 leading-relaxed">
                        {ayat.teksIndonesia}
                      </p>

                      {/* Indikator Berjalan langsung pada ayat yang sedang dibaca */}
                      {isActive && (
                        <div className="mt-4 pt-3 border-t border-teal-200/70 dark:border-teal-900/70 space-y-1.5">
                          <div className="w-full h-1.5 rounded-full bg-teal-900/10 dark:bg-teal-950 overflow-hidden">
                            <div
                              className="h-full bg-teal-700 dark:bg-teal-400 rounded-full transition-all duration-150"
                              style={{ width: `${ayatProgressPct}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-teal-800 dark:text-teal-300">
                            <span>{isPlaying ? 'Bacaan berjalan...' : 'Siap diputar'}</span>
                            <span>
                              {formatTimeSec(currentTime)} / {formatTimeSec(duration)}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
