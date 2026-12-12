export interface ComputedPrayerTimes {
  Subuh: string;
  Terbit: string;
  Dzuhur: string;
  Ashar: string;
  Maghrib: string;
  Isya: string;
  source: 'kemenag-api' | 'astronomi';
}

export interface IndonesianCity {
  id: string;
  name: string;
  kemenagId: string; // ID kota pada API MyQuran Kemenag v2
  tzOffset: number; // 7 (WIB), 8 (WITA), 9 (WIT)
  tzLabel: 'WIB' | 'WITA' | 'WIT';
  lat: number;
  lng: number;
}

export const INDONESIAN_CITIES: IndonesianCity[] = [
  { id: 'jakarta', name: 'DKI Jakarta', kemenagId: '1301', tzOffset: 7, tzLabel: 'WIB', lat: -6.2088, lng: 106.8456 },
  { id: 'tangerang', name: 'Kota Tangerang', kemenagId: '1107', tzOffset: 7, tzLabel: 'WIB', lat: -6.1783, lng: 106.6319 },
  { id: 'tangsel', name: 'Kota Tangerang Selatan', kemenagId: '1108', tzOffset: 7, tzLabel: 'WIB', lat: -6.2886, lng: 106.7179 },
  { id: 'serang', name: 'Kota Serang / Banten', kemenagId: '1106', tzOffset: 7, tzLabel: 'WIB', lat: -6.12, lng: 106.1503 },
  { id: 'bekasi', name: 'Kota Bekasi', kemenagId: '1221', tzOffset: 7, tzLabel: 'WIB', lat: -6.2383, lng: 106.9756 },
  { id: 'depok', name: 'Kota Depok', kemenagId: '1225', tzOffset: 7, tzLabel: 'WIB', lat: -6.4025, lng: 106.7942 },
  { id: 'bogor', name: 'Kota Bogor', kemenagId: '1222', tzOffset: 7, tzLabel: 'WIB', lat: -6.5971, lng: 106.806 },
  { id: 'bandung', name: 'Kota Bandung', kemenagId: '1219', tzOffset: 7, tzLabel: 'WIB', lat: -6.9175, lng: 107.6191 },
  { id: 'semarang', name: 'Kota Semarang', kemenagId: '1433', tzOffset: 7, tzLabel: 'WIB', lat: -6.9667, lng: 110.4167 },
  { id: 'yogyakarta', name: 'DI Yogyakarta', kemenagId: '1505', tzOffset: 7, tzLabel: 'WIB', lat: -7.7956, lng: 110.3695 },
  { id: 'surabaya', name: 'Kota Surabaya', kemenagId: '1638', tzOffset: 7, tzLabel: 'WIB', lat: -7.2575, lng: 112.7521 },
  { id: 'medan', name: 'Kota Medan', kemenagId: '0228', tzOffset: 7, tzLabel: 'WIB', lat: 3.5952, lng: 98.6722 },
  { id: 'palembang', name: 'Kota Palembang', kemenagId: '0816', tzOffset: 7, tzLabel: 'WIB', lat: -2.9761, lng: 104.7754 },
  { id: 'denpasar', name: 'Kota Denpasar', kemenagId: '1709', tzOffset: 8, tzLabel: 'WITA', lat: -8.6705, lng: 115.2126 },
  { id: 'makassar', name: 'Kota Makassar', kemenagId: '2622', tzOffset: 8, tzLabel: 'WITA', lat: -5.1477, lng: 119.4327 },
  { id: 'balikpapan', name: 'Kota Balikpapan', kemenagId: '2308', tzOffset: 8, tzLabel: 'WITA', lat: -1.2379, lng: 116.8529 },
];

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

function julianDate(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524.5;
}

function sunPosition(jd: number): { decl: number; eqt: number } {
  const d = jd - 2451545.0;
  const g = (357.529 + 0.98560028 * d) % 360;
  const q = (280.459 + 0.98564736 * d) % 360;
  const l = (q + 1.915 * Math.sin(g * DEG2RAD) + 0.02 * Math.sin(2 * g * DEG2RAD)) % 360;
  const e = 23.439 - 0.00000036 * d;
  const ra = Math.atan2(Math.cos(e * DEG2RAD) * Math.sin(l * DEG2RAD), Math.cos(l * DEG2RAD)) * RAD2DEG;
  let raHours = ra / 15;
  while (raHours < 0) raHours += 24;
  while (raHours >= 24) raHours -= 24;
  let qHours = q / 15;
  while (qHours < 0) qHours += 24;
  while (qHours >= 24) qHours -= 24;
  let eqt = qHours - raHours;
  if (eqt > 12) eqt -= 24;
  if (eqt < -12) eqt += 24;
  const decl = Math.asin(Math.sin(e * DEG2RAD) * Math.sin(l * DEG2RAD)) * RAD2DEG;
  return { decl, eqt };
}

function hourAngle(lat: number, decl: number, altitudeDeg: number): number {
  const num = Math.sin(altitudeDeg * DEG2RAD) - Math.sin(lat * DEG2RAD) * Math.sin(decl * DEG2RAD);
  const den = Math.cos(lat * DEG2RAD) * Math.cos(decl * DEG2RAD);
  const cosH = Math.max(-1, Math.min(1, num / den));
  return (Math.acos(cosH) * RAD2DEG) / 15;
}

function formatHour(hourFloat: number): string {
  const totalMinutes = Math.round(((hourFloat + 24) % 24) * 60);
  const h = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Perhitungan astronomi jadwal shalat standar Kemenag RI:
 * - Subuh: sudut matahari -20° + ihtiyat 2 menit
 * - Terbit: sudut matahari -0.833°
 * - Dzuhur: zawal + ihtiyat 2 menit
 * - Ashar: mazhab Syafi'i (bayangan = 1 + tan|lat - decl|) + ihtiyat 2 menit
 * - Maghrib: sudut matahari -0.833° + ihtiyat 2 menit
 * - Isya: sudut matahari -18° + ihtiyat 2 menit
 */
export function calculateKemenagPrayerTimes(city: IndonesianCity, dateStr: string): ComputedPrayerTimes {
  const [year, month, day] = dateStr.split('-').map(Number);
  const jd = julianDate(year, month, day) - city.lng / 360;
  const { decl, eqt } = sunPosition(jd + 0.5);

  const transit = 12 + city.tzOffset - city.lng / 15 - eqt;
  const ihtiyat = 2 / 60;

  const fajrH = hourAngle(city.lat, decl, -20);
  const sunriseH = hourAngle(city.lat, decl, -0.833);
  const asrAlt = Math.atan(1 / (1 + Math.tan(Math.abs(city.lat - decl) * DEG2RAD))) * RAD2DEG;
  const asrH = hourAngle(city.lat, decl, asrAlt);
  const ishaH = hourAngle(city.lat, decl, -18);

  return {
    Subuh: formatHour(transit - fajrH + ihtiyat),
    Terbit: formatHour(transit - sunriseH),
    Dzuhur: formatHour(transit + ihtiyat),
    Ashar: formatHour(transit + asrH + ihtiyat),
    Maghrib: formatHour(transit + sunriseH + ihtiyat),
    Isya: formatHour(transit + ishaH + ihtiyat),
    source: 'astronomi',
  };
}

/**
 * Mengambil jadwal shalat real-time Kemenag RI dari API MyQuran v2 berdasarkan
 * kota & tanggal (YYYY-MM-DD), dengan fallback otomatis ke perhitungan astronomi Kemenag.
 */
export async function fetchPrayerTimesForCityDate(
  city: IndonesianCity,
  dateStr: string
): Promise<ComputedPrayerTimes> {
  const [year, month, day] = dateStr.split('-');
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://api.myquran.com/v2/sholat/jadwal/${city.kemenagId}/${year}/${month}/${day}`,
      { signal: controller.signal }
    );
    window.clearTimeout(timer);
    if (res.ok) {
      const json = await res.json();
      const j = json?.data?.jadwal;
      if (j && j.subuh && j.dzuhur && j.ashar && j.maghrib && j.isya) {
        return {
          Subuh: String(j.subuh).slice(0, 5),
          Terbit: String(j.terbit || '05:30').slice(0, 5),
          Dzuhur: String(j.dzuhur).slice(0, 5),
          Ashar: String(j.ashar).slice(0, 5),
          Maghrib: String(j.maghrib).slice(0, 5),
          Isya: String(j.isya).slice(0, 5),
          source: 'kemenag-api',
        };
      }
    }
  } catch {
    // Fallback ke perhitungan astronomi Kemenag offline yang akurat
  }
  return calculateKemenagPrayerTimes(city, dateStr);
}

export function getLocalDateIso(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
