import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Clock,
  Compass,
  Loader2,
  Play,
  Search,
} from 'lucide-react';
import { calculateQiblaBearing } from '../data/masterData';
import { POPULAR_SURAH_NUMBERS, SURAHS_LIST } from '../data/surahs';
import { QuranModal } from './QuranModal';
import {
  INDONESIAN_CITIES,
  calculateKemenagPrayerTimes,
  fetchPrayerTimesForCityDate,
  getLocalDateIso,
  type ComputedPrayerTimes,
} from '../utils/prayerTimes';

type PribadiTab = 'shalat' | 'kiblat' | 'quran';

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

export const PribadiHubView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<PribadiTab>('shalat');
  const [cityId, setCityId] = useState<string>('jakarta');
  const [selectedDate, setSelectedDate] = useState<string>(() => getLocalDateIso(0));
  const [loadingPrayer, setLoadingPrayer] = useState<boolean>(false);

  // Kiblat state
  const [headingDeg, setHeadingDeg] = useState<number>(0);
  const [sensorMessage, setSensorMessage] = useState<string>('');

  // Al-Qur'an Modal state
  const [surahQuery, setSurahQuery] = useState<string>('');
  const [quranModalOpen, setQuranModalOpen] = useState<boolean>(false);
  const [quranModalSurahNo, setQuranModalSurahNo] = useState<number | null>(null);
  const [quranModalAutoPlay, setQuranModalAutoPlay] = useState<boolean>(false);

  const openQuranModal = (surahNo: number | null = null, autoPlay = false) => {
    setQuranModalSurahNo(surahNo);
    setQuranModalAutoPlay(autoPlay);
    setQuranModalOpen(true);
  };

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
  }, [surahQuery]);

  const popularSurahs = useMemo(
    () => SURAHS_LIST.filter((s) => POPULAR_SURAH_NUMBERS.includes(s.number)),
    []
  );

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

      {/* TAB 3: AL-QUR'AN 114 SURAH — LAUNCHER KE QURAN MODAL AUDIO-SYNCED */}
      {activeTab === 'quran' && (
        <div className="space-y-4">
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <BookOpen className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-outfit text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                    Al-Qur&apos;an Digital · 114 Surah
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Murottal 3 Qari tersinkron, ikuti ayat otomatis, mode ulang hafalan &amp; kecepatan audio.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => openQuranModal(null, false)}
                className="cursor-pointer min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
              >
                <BookOpen className="w-4 h-4" />
                <span>Buka Mushaf</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {popularSurahs.map((s) => (
                <button
                  key={s.number}
                  type="button"
                  onClick={() => openQuranModal(s.number, false)}
                  className="cursor-pointer min-h-[32px] px-3 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-xs font-semibold text-emerald-800 dark:text-emerald-300 transition-colors"
                >
                  {s.englishName}
                </button>
              ))}
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={surahQuery}
              onChange={(e) => setSurahQuery(e.target.value)}
              placeholder='Cari nama surah, arti, nomor, atau "juz 30"...'
              className="w-full min-h-[46px] pl-10 pr-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            />
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 max-h-[540px] overflow-y-auto">
            {filteredSurahs.length === 0 ? (
              <div className="py-14 px-6 text-center text-sm text-slate-500 dark:text-slate-400">
                Surah tidak ditemukan. Coba kata lain atau ketik &ldquo;juz 30&rdquo;.
              </div>
            ) : (
              filteredSurahs.map((s) => (
                <div
                  key={s.number}
                  className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-emerald-50/45 dark:hover:bg-slate-800/55 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => openQuranModal(s.number, false)}
                    className="cursor-pointer flex items-center gap-3.5 min-w-0 flex-1 text-left"
                  >
                    <span className="w-9 h-9 rounded-xl font-mono text-xs font-bold tabular-nums bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 border border-emerald-500/20 flex items-center justify-center shrink-0">
                      {s.number}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-outfit text-sm font-bold text-slate-900 dark:text-white truncate">
                        {s.englishName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {s.englishNameTranslation} ·{' '}
                        <span className="tabular-nums">{s.numberOfAyahs}</span> ayat · Juz{' '}
                        <span className="tabular-nums">{s.juz}</span>
                      </p>
                    </div>
                    <span
                      dir="rtl"
                      className="hidden sm:block font-arabic text-xl text-emerald-700 dark:text-emerald-300 shrink-0 pl-2"
                    >
                      {s.name}
                    </span>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openQuranModal(s.number, false)}
                      className="cursor-pointer min-h-[36px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                    >
                      Baca
                    </button>
                    <button
                      type="button"
                      onClick={() => openQuranModal(s.number, true)}
                      aria-label={`Putar murottal Surah ${s.englishName}`}
                      className="cursor-pointer min-h-[36px] w-9 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-700 dark:text-amber-300 flex items-center justify-center transition-colors"
                    >
                      <Play className="w-3.5 h-3.5 ml-0.5 fill-current" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      <QuranModal
        isOpen={quranModalOpen}
        onClose={() => setQuranModalOpen(false)}
        initialSurahNumber={quranModalSurahNo}
        autoPlayOnOpen={quranModalAutoPlay}
      />
    </div>
  );
};
