import { INITIAL_APP_DATA } from '../data/masterData';
import type {
  AdminRole,
  AlumniRecord,
  AlumniStatus,
  AppConfig,
  AppStateData,
  BannerAdminPayload,
  BannerRecord,
  BannerRequestPayload,
  EtalaseItem,
  KerjasamaPayload,
  KerjasamaRecord,
  KerjasamaStatus,
  MengenangPayload,
  MengenangRecord,
  PengumumanRecord,
  RegisterAlumniPayload,
  SaranRecord,
  UpdateOwnProfilePayload,
} from '../types';

const STORAGE_KEY = 'alumni_connect_state_v4';
const LIVE_CACHE_PREFIX = 'alumni_connect_live_cache_v1:';
const GAS_URL_KEY = 'alumni_connect_gas_url';
const SESSION_KEY = 'alumni_connect_session_id';

export function getOrCreateSessionId(): string {
  try {
    let sid = localStorage.getItem(SESSION_KEY);
    if (!sid) {
      sid = `SES-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem(SESSION_KEY, sid);
    }
    return sid;
  } catch {
    return `SES-${Date.now()}`;
  }
}

export function getGasApiUrl(): string {
  try {
    const saved = localStorage.getItem(GAS_URL_KEY);
    if (saved && saved.trim()) return saved.trim();
  } catch {
    // ignore
  }
  const envUrl = import.meta.env.VITE_GAS_API_URL;
  return typeof envUrl === 'string' ? envUrl.trim() : '';
}

export function setGasApiUrl(url: string): void {
  try {
    const cleaned = url.trim();
    if (cleaned) {
      localStorage.setItem(GAS_URL_KEY, cleaned);
    } else {
      localStorage.removeItem(GAS_URL_KEY);
    }
  } catch {
    // ignore
  }
}

function getLiveCacheKey(gasUrl: string): string {
  return `${LIVE_CACHE_PREFIX}${gasUrl}`;
}

export function loadLiveCache(gasUrl: string): AppStateData | null {
  try {
    const raw = localStorage.getItem(getLiveCacheKey(gasUrl));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AppStateData;
    if (parsed && parsed.config && Array.isArray(parsed.alumni)) {
      return {
        ...parsed,
        config: { ...getEmptyLiveState().config, ...parsed.config },
        kerjasama: Array.isArray(parsed.kerjasama) ? parsed.kerjasama : [],
        mengenang: Array.isArray(parsed.mengenang) ? parsed.mengenang : [],
      };
    }
  } catch {
    // ignore corrupt cache
  }
  return null;
}

export function saveLiveCache(gasUrl: string, state: AppStateData): void {
  try {
    localStorage.setItem(getLiveCacheKey(gasUrl), JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function getEmptyLiveState(): AppStateData {
  const envTitle =
    typeof import.meta.env.VITE_APP_NAME === 'string' && import.meta.env.VITE_APP_NAME.trim()
      ? import.meta.env.VITE_APP_NAME.trim()
      : 'ALUMNI n KOMUNITAS App';
  return {
    onlineCount: 1,
    pendingCount: 0,
    config: {
      ...INITIAL_APP_DATA.config,
      app_title: envTitle,
      marquee_text: `${envTitle} · Menyambung Silaturahmi & Sinergi Usaha Anggota`,
      about_community_title: envTitle,
      about_community_story: 'Memuat informasi komunitas...',
      about_community_region: '',
      footer_copyright: `© ${new Date().getFullYear()} ${envTitle}`,
      market_connect_enabled: false,
      market_connect_links: [],
      mengenang_enabled: true,
      pwa_install_enabled: true,
    },
    alumni: [],
    banners: [],
    pengumuman: [],
    saran: [],
    kerjasama: [],
    mengenang: [],
  };
}

export function getInitialAppState(): AppStateData {
  const gasUrl = getGasApiUrl();
  if (!gasUrl) {
    return loadLocalState();
  }
  return loadLiveCache(gasUrl) || getEmptyLiveState();
}

export function loadLocalState(): AppStateData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppStateData;
      if (parsed && parsed.config && Array.isArray(parsed.alumni)) {
        return {
          ...INITIAL_APP_DATA,
          ...parsed,
          config: { ...INITIAL_APP_DATA.config, ...parsed.config },
          kerjasama: Array.isArray(parsed.kerjasama) ? parsed.kerjasama : INITIAL_APP_DATA.kerjasama,
          mengenang: Array.isArray(parsed.mengenang) ? parsed.mengenang : INITIAL_APP_DATA.mengenang,
        };
      }
    }
  } catch {
    // fallback
  }
  return structuredClone(INITIAL_APP_DATA);
}

export function saveLocalState(state: AppStateData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function resetLocalDemoState(): AppStateData {
  const fresh = structuredClone(INITIAL_APP_DATA);
  saveLocalState(fresh);
  return fresh;
}

function parseEtalaseJson(raw: unknown): EtalaseItem[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw as EtalaseItem[];
  try {
    const parsed = JSON.parse(String(raw));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function parseMarketLinksJson(
  raw: unknown,
  fallback: AppConfig['market_connect_links']
): AppConfig['market_connect_links'] {
  if (!raw) return fallback;
  if (Array.isArray(raw)) return raw as AppConfig['market_connect_links'];
  try {
    const parsed = JSON.parse(String(raw));
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function normalizeKelasText(raw: unknown, isKelas1 = false): string {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) {
    const parsed = new Date(s);
    if (!Number.isNaN(parsed.getTime())) {
      const wib = new Date(parsed.getTime() + 7 * 60 * 60 * 1000);
      const day = wib.getUTCDate();
      const month = wib.getUTCMonth() + 1;
      return isKelas1 ? `1-${day === 1 ? month : day}` : `${day}-${month}`;
    }
  }
  return s;
}

function mapGasAlumni(row: Record<string, unknown>): AlumniRecord {
  const etalaseItems = parseEtalaseJson(row.Etalase_JSON);
  return {
    id: String(row.ID || ''),
    nama: String(row.Nama || ''),
    kelas1: normalizeKelasText(row.Kelas_1, true),
    kelas2: normalizeKelasText(row.Kelas_2, false),
    kelas3: normalizeKelasText(row.Kelas_3, false),
    fotoUrl: String(row.Foto_URL || ''),
    kategoriProfesi: String(row.Kategori_Profesi || 'Lainnya'),
    profesi: String(row.Profesi || ''),
    kelurahan: String(row.Kelurahan || ''),
    kecamatan: String(row.Kecamatan || ''),
    kotaKab: String(row.Kota_Kab || ''),
    alamatPrivat: row.Alamat_Privat ? String(row.Alamat_Privat) : undefined,
    namaUsaha: String(row.Nama_Usaha || ''),
    deskripsiUsaha: String(row.Deskripsi_Usaha || ''),
    brosurUrl: String(row.Brosur_URL || ''),
    etalaseItems,
    noWa: String(row.No_WA || ''),
    izinWa: String(row.Izin_WA).toUpperCase() === 'TRUE',
    linkSosmed: String(row.Link_Sosmed || ''),
    izinSosmed: String(row.Izin_Sosmed).toUpperCase() === 'TRUE',
    linkWeb: String(row.Link_Web || ''),
    izinWeb: String(row.Izin_Web).toUpperCase() === 'TRUE',
    status: String(row.Status || 'APPROVED').toUpperCase() as AlumniStatus,
  };
}

function mapGasBanner(row: Record<string, unknown>, idx: number): BannerRecord {
  const themes: Array<BannerRecord['accentTheme']> = ['teal', 'emerald', 'amber', 'slate', 'rose'];
  return {
    id: String(row.ID || `BNR-${idx}`),
    urutan: Number(row.Urutan || idx + 1),
    judul: String(row.Judul || ''),
    subtitle: String(row.Subtitle || ''),
    namaPemasang: String(row.Nama_Pemasang || ''),
    gambarUrl: String(row.Gambar_URL || ''),
    linkTujuan: String(row.Link_Tujuan || ''),
    paketDurasi: String(row.Paket_Durasi || '30 Hari'),
    nominalKas: Number(row.Nominal_Kas || 0),
    tglMulai: String(row.Tgl_Mulai || ''),
    tglSelesai: String(row.Tgl_Selesai || ''),
    status: String(row.Status || 'AKTIF').toUpperCase() as BannerRecord['status'],
    accentTheme: themes[idx % themes.length],
  };
}

function mapGasPengumuman(row: Record<string, unknown>): PengumumanRecord {
  return {
    id: String(row.ID || ''),
    tanggal: String(row.Tanggal || ''),
    judul: String(row.Judul || ''),
    kategori: String(row.Kategori || 'Info Pengurus'),
    isi: String(row.Isi || ''),
    status: String(row.Status || 'AKTIF').toUpperCase() === 'AKTIF' ? 'AKTIF' : 'ARSIP',
  };
}

function mapGasSaran(row: Record<string, unknown>): SaranRecord {
  return {
    id: String(row.ID || ''),
    tanggal: String(row.Tanggal || ''),
    nama: String(row.Nama || 'Alumni (Anonim)'),
    kategori: String(row.Kategori || 'Umum'),
    isi: String(row.Isi || ''),
    statusTampil: String(row.Status_Tampil || 'TAMPIL').toUpperCase() === 'TAMPIL' ? 'TAMPIL' : 'ARSIP',
  };
}

function mapGasKerjasama(row: Record<string, unknown>): KerjasamaRecord {
  const st = String(row.Status || 'BARU').toUpperCase();
  const status: KerjasamaStatus =
    st === 'DITINDAKLANJUTI' || st === 'SELESAI' ? st : 'BARU';
  return {
    id: String(row.ID || ''),
    tanggal: String(row.Tanggal || ''),
    namaPengusul: String(row.Nama_Pengusul || ''),
    namaKomunitas: String(row.Nama_Komunitas || ''),
    bidangKomunitas: String(row.Bidang_Komunitas || 'Umum'),
    bentukKerjasama: String(row.Bentuk_Kerjasama || ''),
    noWa: String(row.No_WA || ''),
    catatan: String(row.Catatan || ''),
    kodeReferral: String(row.Kode_Referral || '').trim().toUpperCase(),
    status,
  };
}

function mapGasMengenang(row: Record<string, unknown>): MengenangRecord {
  return {
    id: String(row.ID || ''),
    nama: String(row.Nama || ''),
    keterangan: String(row.Keterangan || ''),
    tanggalWafat: String(row.Tanggal_Wafat || ''),
    tempatMakam: String(row.Tempat_Makam || ''),
    pesanDoa: String(row.Pesan_Doa || ''),
    fotoUrl: String(row.Foto_URL || ''),
    createdAt: row.Timestamp ? String(row.Timestamp) : undefined,
  };
}

function parseBoolConfig(raw: string | undefined, fallback: boolean): boolean {
  if (raw === undefined) return fallback;
  const v = String(raw).trim().toLowerCase();
  if (v === 'true' || v === '1') return true;
  if (v === 'false' || v === '0') return false;
  return fallback;
}

function mergeConfig(raw: Record<string, string> | undefined, fallback: AppConfig): AppConfig {
  if (!raw) return fallback;
  return {
    app_mode: raw.app_mode === 'komunitas' ? 'komunitas' : (raw.app_mode === 'alumni' ? 'alumni' : fallback.app_mode),
    app_title: raw.app_title || fallback.app_title,
    app_tagline: raw.app_tagline || fallback.app_tagline,
    intro_logo_shape: raw.intro_logo_shape === 'square' ? 'square' : 'circle',
    intro_logo: raw.intro_logo ?? fallback.intro_logo,
    banner_slot_count: Math.min(10, Math.max(1, Number(raw.banner_slot_count || fallback.banner_slot_count))),
    max_etalase_count: Math.min(4, Math.max(1, Number(raw.max_etalase_count || fallback.max_etalase_count))),
    marquee_text: raw.marquee_text ?? fallback.marquee_text,
    tarif_15: Number(raw.tarif_15 || fallback.tarif_15),
    tarif_30: Number(raw.tarif_30 || fallback.tarif_30),
    tarif_60: Number(raw.tarif_60 || fallback.tarif_60),
    wa_pengurus: raw.wa_pengurus || fallback.wa_pengurus,
    footer_copyright: raw.footer_copyright || fallback.footer_copyright,
    footer_subtext: raw.footer_subtext || fallback.footer_subtext,
    about_community_title: raw.about_community_title ?? fallback.about_community_title,
    about_community_story: raw.about_community_story ?? fallback.about_community_story,
    about_community_region: raw.about_community_region ?? fallback.about_community_region,
    partner_offer_enabled: parseBoolConfig(raw.partner_offer_enabled, fallback.partner_offer_enabled),
    partner_offer_title: raw.partner_offer_title ?? fallback.partner_offer_title,
    partner_annual_fee: Number(raw.partner_annual_fee || fallback.partner_annual_fee),
    partner_offer_summary: raw.partner_offer_summary ?? fallback.partner_offer_summary,
    partner_offer_benefits: raw.partner_offer_benefits ?? fallback.partner_offer_benefits,
    partner_contract_text: raw.partner_contract_text ?? fallback.partner_contract_text,
    partner_wa_tim_app: raw.partner_wa_tim_app ?? fallback.partner_wa_tim_app,
    market_connect_enabled: parseBoolConfig(raw.market_connect_enabled, fallback.market_connect_enabled),
    market_connect_title: raw.market_connect_title ?? fallback.market_connect_title,
    market_connect_links: parseMarketLinksJson(raw.market_connect_links, fallback.market_connect_links),
    mengenang_enabled: parseBoolConfig(raw.mengenang_enabled, fallback.mengenang_enabled),
    mengenang_title: raw.mengenang_title ?? fallback.mengenang_title,
    mengenang_subtitle: raw.mengenang_subtitle ?? fallback.mengenang_subtitle,
    pwa_install_enabled: parseBoolConfig(raw.pwa_install_enabled, fallback.pwa_install_enabled),
  };
}

async function postToGas<T = Record<string, unknown>>(gasUrl: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(gasUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let json: Record<string, unknown>;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error('Respons server tidak valid. Pastikan izin deployment diatur ke "Anyone".');
  }
  if (json.status === 'error') {
    throw new Error(String(json.message || 'Terjadi kesalahan saat memproses permintaan.'));
  }
  return json as T;
}

export async function testGasConnection(url: string): Promise<{ ok: boolean; message: string }> {
  const cleanUrl = url.trim();
  if (!/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/i.test(cleanUrl)) {
    return { ok: false, message: 'Format URL harus diawali https://script.google.com/macros/s/... dan diakhiri /exec.' };
  }
  try {
    const res = await fetch(`${cleanUrl}?action=ping`);
    const data = await res.json();
    if (data.status === 'success') {
      return { ok: true, message: data.message || 'Koneksi berhasil.' };
    }
    return { ok: false, message: data.message || 'Koneksi gagal.' };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : 'Gagal menghubungi server.' };
  }
}

export async function fetchAllData(): Promise<{ data: AppStateData; mode: 'gas' | 'local' }> {
  const gasUrl = getGasApiUrl();
  if (!gasUrl) {
    return { data: loadLocalState(), mode: 'local' };
  }

  const sessionId = getOrCreateSessionId();
  let lastError: unknown = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const cacheBuster = Date.now();
      const res = await fetch(
        `${gasUrl}?action=getAllData&sessionId=${encodeURIComponent(sessionId)}&_t=${cacheBuster}`,
        { cache: 'no-store' }
      );
      const json = await res.json();
      if (json.status !== 'success') throw new Error(json.message || 'Gagal memuat data.');

      const emptyBase = getEmptyLiveState().config;
      const state: AppStateData = {
        config: mergeConfig(json.config, emptyBase),
        alumni: Array.isArray(json.alumni) ? json.alumni.map(mapGasAlumni) : [],
        banners: Array.isArray(json.banners) ? json.banners.map(mapGasBanner) : [],
        pengumuman: Array.isArray(json.pengumuman) ? json.pengumuman.map(mapGasPengumuman) : [],
        saran: Array.isArray(json.saran) ? json.saran.map(mapGasSaran) : [],
        kerjasama: [],
        mengenang: Array.isArray(json.mengenang) ? json.mengenang.map(mapGasMengenang) : [],
        onlineCount: Number(json.stats?.onlineCount || 1),
        pendingCount: Number(json.stats?.pendingCount || 0),
      };
      saveLiveCache(gasUrl, state);
      return { data: state, mode: 'gas' };
    } catch (err) {
      lastError = err;
      if (attempt === 0) {
        await new Promise((resolve) => window.setTimeout(resolve, 1200));
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Gagal terhubung ke server data.');
}

function normalizeEtalaseLocal(items: RegisterAlumniPayload['etalaseItems']): EtalaseItem[] {
  if (!Array.isArray(items)) return [];
  return items
    .map((it) => ({
      judul: it.judul.trim(),
      deskripsi: it.deskripsi.trim(),
      gambarUrl: it.gambarBase64 || it.gambarUrl || '',
    }))
    .filter((it) => it.judul || it.deskripsi || it.gambarUrl);
}

export async function submitAlumniRegistrationApi(
  payload: RegisterAlumniPayload,
  currentState: AppStateData
): Promise<{ nextState: AppStateData; message: string }> {
  const gasUrl = getGasApiUrl();
  if (gasUrl) {
    const res = await postToGas<{ message?: string }>(gasUrl, { action: 'registerAlumni', data: payload });
    const refreshed = await fetchAllData();
    return { nextState: refreshed.data, message: res.message || 'Pendaftaran terkirim.' };
  }

  const etalaseItems = normalizeEtalaseLocal(payload.etalaseItems);
  const firstItem = etalaseItems[0];
  const newItem: AlumniRecord = {
    id: `ALM-${Date.now()}`,
    nama: payload.nama.trim(),
    kelas1: payload.kelas1,
    kelas2: payload.kelas2,
    kelas3: payload.kelas3,
    fotoUrl: payload.fotoBase64 || '',
    kategoriProfesi: payload.kategoriProfesi,
    profesi: payload.profesi.trim(),
    kelurahan: payload.kelurahan.trim(),
    kecamatan: payload.kecamatan.trim(),
    kotaKab: payload.kotaKab.trim(),
    alamatPrivat: payload.alamatPrivat.trim(),
    namaUsaha: payload.namaUsaha.trim() || firstItem?.judul || '',
    deskripsiUsaha: payload.deskripsiUsaha.trim() || firstItem?.deskripsi || '',
    brosurUrl: payload.brosurBase64 || firstItem?.gambarUrl || '',
    etalaseItems,
    noWa: payload.noWa.replace(/[^0-9]/g, ''),
    izinWa: payload.izinWa,
    linkSosmed: payload.linkSosmed.trim(),
    izinSosmed: payload.izinSosmed,
    linkWeb: payload.linkWeb.trim(),
    izinWeb: payload.izinWeb,
    pinProfil: payload.pinProfil.replace(/[^0-9]/g, ''),
    status: 'PENDING',
  };

  const nextState: AppStateData = {
    ...currentState,
    alumni: [newItem, ...currentState.alumni],
    pendingCount: currentState.alumni.filter((a) => a.status === 'PENDING').length + 1,
  };
  saveLocalState(nextState);
  return {
    nextState,
    message: 'Data Anda berhasil dikirim dan menunggu verifikasi pengurus sebelum tayang di direktori utama.',
  };
}

export async function verifyMemberProfileApi(
  noWa: string,
  pin: string,
  currentState: AppStateData
): Promise<AlumniRecord> {
  const cleanWa = noWa.replace(/[^0-9]/g, '');
  const cleanPin = pin.replace(/[^0-9]/g, '');
  const gasUrl = getGasApiUrl();
  if (gasUrl) {
    const res = await postToGas<{ profile: Record<string, unknown> }>(gasUrl, {
      action: 'verifyMemberProfile',
      noWa: cleanWa,
      pin: cleanPin,
    });
    return mapGasAlumni(res.profile);
  }

  const found = currentState.alumni.find((a) => {
    const aWa = a.noWa.replace(/[^0-9]/g, '');
    const expectedPin = a.pinProfil || '123456'; // Default demo PIN untuk profil contoh
    return aWa === cleanWa && expectedPin === cleanPin;
  });
  if (!found) {
    throw new Error('Nomor WA atau PIN Pribadi tidak cocok. (Untuk profil contoh, PIN: 123456)');
  }
  return found;
}

export async function updateOwnProfileApi(
  payload: UpdateOwnProfilePayload,
  currentState: AppStateData
): Promise<{ nextState: AppStateData; message: string }> {
  const gasUrl = getGasApiUrl();
  if (gasUrl) {
    const res = await postToGas<{ message?: string }>(gasUrl, { action: 'updateOwnProfile', data: payload });
    const refreshed = await fetchAllData();
    return { nextState: refreshed.data, message: res.message || 'Profil berhasil diperbarui.' };
  }

  const etalaseItems = normalizeEtalaseLocal(payload.etalaseItems);
  const firstItem = etalaseItems[0];

  const updatedAlumni = currentState.alumni.map((a) => {
    if (a.id !== payload.id) return a;
    return {
      ...a,
      nama: payload.nama.trim(),
      kelas1: payload.kelas1,
      kelas2: payload.kelas2,
      kelas3: payload.kelas3,
      fotoUrl: payload.fotoBase64 || payload.keepExistingFotoUrl || a.fotoUrl,
      kategoriProfesi: payload.kategoriProfesi,
      profesi: payload.profesi.trim(),
      kelurahan: payload.kelurahan.trim(),
      kecamatan: payload.kecamatan.trim(),
      kotaKab: payload.kotaKab.trim(),
      alamatPrivat: payload.alamatPrivat.trim(),
      namaUsaha: payload.namaUsaha.trim() || firstItem?.judul || '',
      deskripsiUsaha: payload.deskripsiUsaha.trim() || firstItem?.deskripsi || '',
      brosurUrl: payload.brosurBase64 || firstItem?.gambarUrl || payload.keepExistingBrosurUrl || '',
      etalaseItems,
      noWa: payload.noWa.replace(/[^0-9]/g, ''),
      izinWa: payload.izinWa,
      linkSosmed: payload.linkSosmed.trim(),
      izinSosmed: payload.izinSosmed,
      linkWeb: payload.linkWeb.trim(),
      izinWeb: payload.izinWeb,
      pinProfil: payload.newPin && payload.newPin.replace(/[^0-9]/g, '').length >= 4
        ? payload.newPin.replace(/[^0-9]/g, '')
        : a.pinProfil || payload.currentPin,
    };
  });

  const nextState: AppStateData = { ...currentState, alumni: updatedAlumni };
  saveLocalState(nextState);
  return { nextState, message: 'Perubahan profil Anda berhasil disimpan dan langsung tayang!' };
}

export async function submitSaranApi(
  nama: string,
  kategori: string,
  isi: string,
  currentState: AppStateData
): Promise<{ nextState: AppStateData; message: string }> {
  const gasUrl = getGasApiUrl();
  if (gasUrl) {
    const res = await postToGas<{ message?: string }>(gasUrl, {
      action: 'submitSaran',
      nama: nama.trim() || 'Alumni (Anonim)',
      kategori,
      isi: isi.trim(),
    });
    const refreshed = await fetchAllData();
    return { nextState: refreshed.data, message: res.message || 'Saran berhasil dikirim.' };
  }

  const item: SaranRecord = {
    id: `SRN-${Date.now()}`,
    tanggal: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }),
    nama: nama.trim() || 'Alumni (Anonim)',
    kategori,
    isi: isi.trim(),
    statusTampil: 'TAMPIL',
  };
  const nextState: AppStateData = { ...currentState, saran: [item, ...currentState.saran] };
  saveLocalState(nextState);
  return { nextState, message: 'Terima kasih atas masukan Anda untuk pengurus ikatan alumni.' };
}

export async function submitKerjasamaApi(
  payload: KerjasamaPayload,
  currentState: AppStateData
): Promise<{ nextState: AppStateData; message: string }> {
  const gasUrl = getGasApiUrl();
  if (gasUrl) {
    const res = await postToGas<{ message?: string }>(gasUrl, { action: 'submitKerjasama', data: payload });
    return { nextState: currentState, message: res.message || 'Usulan kerjasama diterima.' };
  }

  const item: KerjasamaRecord = {
    id: `KJS-${Date.now()}`,
    tanggal: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }),
    namaPengusul: payload.namaPengusul.trim(),
    namaKomunitas: payload.namaKomunitas.trim(),
    bidangKomunitas: payload.bidangKomunitas.trim(),
    bentukKerjasama: payload.bentukKerjasama.trim(),
    noWa: payload.noWa.replace(/[^0-9]/g, ''),
    catatan: payload.catatan.trim(),
    kodeReferral: (payload.kodeReferral || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, ''),
    status: 'BARU',
  };
  const nextState: AppStateData = {
    ...currentState,
    kerjasama: [item, ...currentState.kerjasama],
  };
  saveLocalState(nextState);
  return {
    nextState,
    message: 'Usulan kerjasama komunitas Anda sudah tercatat dan diteruskan ke Pengurus serta Tim Pengelola App.',
  };
}

export async function submitBannerRequestApi(
  payload: BannerRequestPayload,
  currentState: AppStateData
): Promise<{ nextState: AppStateData; message: string }> {
  const gasUrl = getGasApiUrl();
  if (gasUrl) {
    const res = await postToGas<{ message?: string }>(gasUrl, { action: 'submitBannerRequest', data: payload });
    const refreshed = await fetchAllData();
    return { nextState: refreshed.data, message: res.message || 'Pengajuan banner diterima.' };
  }

  const item: BannerRecord = {
    id: `BNR-${Date.now()}`,
    urutan: 99,
    judul: payload.judul.trim(),
    subtitle: payload.subtitle.trim(),
    namaPemasang: payload.namaPemasang.trim(),
    gambarUrl: payload.gambarBase64 || '',
    linkTujuan: payload.linkTujuan.trim(),
    paketDurasi: payload.paketDurasi,
    nominalKas: payload.nominalKas,
    tglMulai: payload.tglMulai || '',
    tglSelesai: payload.tglSelesai || '',
    status: 'PENDING',
    accentTheme: 'amber',
  };
  const nextState: AppStateData = { ...currentState, banners: [item, ...currentState.banners] };
  saveLocalState(nextState);
  return {
    nextState,
    message: 'Pengajuan banner masuk ke antrean Pengurus untuk konfirmasi & aktivasi tayang.',
  };
}

export async function verifyAndFetchAdminDashboard(
  role: AdminRole,
  pin: string,
  currentState: AppStateData
): Promise<{
  alumni: AlumniRecord[];
  banners: BannerRecord[];
  pengumuman: PengumumanRecord[];
  saran: SaranRecord[];
  kerjasama: KerjasamaRecord[];
  mengenang: MengenangRecord[];
  config: AppConfig;
}> {
  const gasUrl = getGasApiUrl();
  if (gasUrl) {
    const res = await postToGas<{
      alumni?: Record<string, unknown>[];
      banners?: Record<string, unknown>[];
      pengumuman?: Record<string, unknown>[];
      saran?: Record<string, unknown>[];
      kerjasama?: Record<string, unknown>[];
      mengenang?: Record<string, unknown>[];
      config?: Record<string, string>;
    }>(gasUrl, { action: 'admin_getDashboardData', role, pin });
    return {
      alumni: Array.isArray(res.alumni) && res.alumni.length > 0 ? res.alumni.map(mapGasAlumni) : currentState.alumni,
      banners: Array.isArray(res.banners) ? res.banners.map(mapGasBanner) : currentState.banners,
      pengumuman: Array.isArray(res.pengumuman) && res.pengumuman.length > 0 ? res.pengumuman.map(mapGasPengumuman) : currentState.pengumuman,
      saran: Array.isArray(res.saran) && res.saran.length > 0 ? res.saran.map(mapGasSaran) : currentState.saran,
      kerjasama: Array.isArray(res.kerjasama) ? res.kerjasama.map(mapGasKerjasama) : currentState.kerjasama,
      mengenang: Array.isArray(res.mengenang) ? res.mengenang.map(mapGasMengenang) : currentState.mengenang,
      config: mergeConfig(res.config, currentState.config),
    };
  }

  const expectedPin = role === 'Admin_1' ? '111111' : '222222';
  if (pin.trim() !== expectedPin) {
    throw new Error(`PIN tidak valid. (Gunakan PIN default: ${expectedPin})`);
  }

  return {
    alumni: currentState.alumni,
    banners: currentState.banners,
    pengumuman: currentState.pengumuman,
    saran: currentState.saran,
    kerjasama: currentState.kerjasama,
    mengenang: currentState.mengenang,
    config: currentState.config,
  };
}

export async function adminUpdateAlumniStatusApi(
  pin: string,
  id: string,
  status: AlumniStatus,
  currentState: AppStateData
): Promise<AppStateData> {
  const gasUrl = getGasApiUrl();
  if (gasUrl) {
    await postToGas(gasUrl, { action: 'admin_updateAlumniStatus', role: 'Admin_1', pin, id, status });
  }
  const updatedAlumni = currentState.alumni.map((a) => (a.id === id ? { ...a, status } : a));
  const nextState: AppStateData = {
    ...currentState,
    alumni: updatedAlumni,
    pendingCount: updatedAlumni.filter((a) => a.status === 'PENDING').length,
  };
  if (!gasUrl) saveLocalState(nextState);
  return nextState;
}

export async function adminEditAlumniApi(
  pin: string,
  id: string,
  updates: { nama: string; profesi: string; kotaKab: string; noWa: string; pinProfil?: string; fotoBase64?: string },
  currentState: AppStateData
): Promise<AppStateData> {
  const gasUrl = getGasApiUrl();
  if (gasUrl) {
    await postToGas(gasUrl, { action: 'admin_editAlumni', role: 'Admin_1', pin, id, data: updates });
  }
  const updatedAlumni = currentState.alumni.map((a) => {
    if (a.id !== id) return a;
    return {
      ...a,
      nama: updates.nama.trim(),
      profesi: updates.profesi.trim(),
      kotaKab: updates.kotaKab.trim(),
      noWa: updates.noWa.replace(/[^0-9]/g, ''),
      fotoUrl: updates.fotoBase64 || a.fotoUrl,
      pinProfil: updates.pinProfil && updates.pinProfil.replace(/[^0-9]/g, '').length >= 4
        ? updates.pinProfil.replace(/[^0-9]/g, '')
        : a.pinProfil,
    };
  });
  const nextState: AppStateData = { ...currentState, alumni: updatedAlumni };
  if (!gasUrl) saveLocalState(nextState);
  return nextState;
}

export async function adminUpdateKerjasamaStatusApi(
  role: AdminRole,
  pin: string,
  id: string,
  status: KerjasamaStatus,
  currentState: AppStateData
): Promise<AppStateData> {
  const gasUrl = getGasApiUrl();
  if (gasUrl) {
    await postToGas(gasUrl, { action: 'admin_updateKerjasamaStatus', role, pin, id, status });
  }
  const nextState: AppStateData = {
    ...currentState,
    kerjasama: currentState.kerjasama.map((k) => (k.id === id ? { ...k, status } : k)),
  };
  if (!gasUrl) saveLocalState(nextState);
  return nextState;
}

export async function adminDeleteRowApi(
  role: AdminRole,
  pin: string,
  sheetName:
    | 'Data_Alumni'
    | 'Banner_Slider'
    | 'Pengumuman'
    | 'Kotak_Saran'
    | 'Kerjasama_Komunitas'
    | 'Mengenang_Wafat',
  id: string,
  currentState: AppStateData
): Promise<AppStateData> {
  const gasUrl = getGasApiUrl();
  if (gasUrl) {
    await postToGas(gasUrl, { action: 'admin_deleteRow', role, pin, sheetName, id });
  }

  let nextState = { ...currentState };
  if (sheetName === 'Data_Alumni') {
    const alumni = currentState.alumni.filter((a) => a.id !== id);
    nextState = { ...nextState, alumni, pendingCount: alumni.filter((a) => a.status === 'PENDING').length };
  } else if (sheetName === 'Banner_Slider') {
    nextState = { ...nextState, banners: currentState.banners.filter((b) => b.id !== id) };
  } else if (sheetName === 'Pengumuman') {
    nextState = { ...nextState, pengumuman: currentState.pengumuman.filter((p) => p.id !== id) };
  } else if (sheetName === 'Kotak_Saran') {
    nextState = { ...nextState, saran: currentState.saran.filter((s) => s.id !== id) };
  } else if (sheetName === 'Kerjasama_Komunitas') {
    nextState = { ...nextState, kerjasama: currentState.kerjasama.filter((k) => k.id !== id) };
  } else if (sheetName === 'Mengenang_Wafat') {
    nextState = { ...nextState, mengenang: currentState.mengenang.filter((m) => m.id !== id) };
  }
  if (!gasUrl) saveLocalState(nextState);
  return nextState;
}

export async function adminActivateBannerApi(
  role: AdminRole,
  pin: string,
  id: string,
  urutan: number,
  currentState: AppStateData
): Promise<AppStateData> {
  const gasUrl = getGasApiUrl();
  if (gasUrl) {
    await postToGas(gasUrl, { action: 'admin_activateBanner', role, pin, id, urutan });
  }
  const now = new Date();
  const banners = currentState.banners.map((b) => {
    if (b.id !== id) return b;
    let days = 30;
    if (b.paketDurasi.includes('15')) days = 15;
    else if (b.paketDurasi.includes('60')) days = 60;
    const end = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
    const defaultStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
    const defaultEnd = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(
      end.getDate()
    ).padStart(2, '0')}`;
    return {
      ...b,
      urutan,
      tglMulai: b.tglMulai || defaultStart,
      tglSelesai: b.tglSelesai || defaultEnd,
      status: 'AKTIF' as const,
    };
  });
  const nextState: AppStateData = { ...currentState, banners };
  if (!gasUrl) saveLocalState(nextState);
  return nextState;
}

export async function adminAddBannerApi(
  role: AdminRole,
  pin: string,
  payload: BannerAdminPayload,
  currentState: AppStateData
): Promise<AppStateData> {
  const gasUrl = getGasApiUrl();
  let newId = `BNR-${Date.now()}`;
  let gambarUrl = payload.gambarUrl || payload.gambarBase64 || '';

  if (gasUrl) {
    const res = await postToGas<{ id?: string; gambarUrl?: string }>(gasUrl, {
      action: 'admin_addBanner',
      role,
      pin,
      data: payload,
    });
    if (res.id) newId = res.id;
    if (typeof res.gambarUrl === 'string') gambarUrl = res.gambarUrl;
  }

  const item: BannerRecord = {
    id: newId,
    urutan: payload.urutan || 1,
    judul: payload.judul.trim(),
    subtitle: payload.subtitle.trim(),
    namaPemasang: payload.namaPemasang.trim(),
    gambarUrl,
    linkTujuan: payload.linkTujuan.trim(),
    paketDurasi: payload.paketDurasi.trim() || '30 Hari',
    nominalKas: Number(payload.nominalKas || 0),
    tglMulai: payload.tglMulai || '',
    tglSelesai: payload.tglSelesai || '',
    status: payload.status || 'AKTIF',
    accentTheme: 'teal',
  };
  const nextState: AppStateData = {
    ...currentState,
    banners: [item, ...currentState.banners].sort((a, b) => a.urutan - b.urutan),
  };
  if (!gasUrl) saveLocalState(nextState);
  return nextState;
}

export async function adminEditBannerApi(
  role: AdminRole,
  pin: string,
  id: string,
  payload: BannerAdminPayload,
  currentState: AppStateData
): Promise<AppStateData> {
  const gasUrl = getGasApiUrl();
  let updatedGambarUrl: string | undefined = payload.removeGambar
    ? ''
    : payload.gambarBase64
      ? payload.gambarBase64
      : undefined;

  if (gasUrl) {
    const res = await postToGas<{ gambarUrl?: string }>(gasUrl, {
      action: 'admin_editBanner',
      role,
      pin,
      id,
      data: payload,
    });
    if (typeof res.gambarUrl === 'string') {
      updatedGambarUrl = res.gambarUrl;
    }
  }

  const banners = currentState.banners.map((b) => {
    if (b.id !== id) return b;
    return {
      ...b,
      urutan: payload.urutan || 1,
      judul: payload.judul.trim(),
      subtitle: payload.subtitle.trim(),
      namaPemasang: payload.namaPemasang.trim(),
      linkTujuan: payload.linkTujuan.trim(),
      paketDurasi: payload.paketDurasi.trim() || '30 Hari',
      nominalKas: Number(payload.nominalKas || 0),
      tglMulai: payload.tglMulai || '',
      tglSelesai: payload.tglSelesai || '',
      status: payload.status,
      gambarUrl: updatedGambarUrl !== undefined ? updatedGambarUrl : b.gambarUrl,
    };
  });
  const nextState: AppStateData = {
    ...currentState,
    banners: banners.sort((a, b) => a.urutan - b.urutan),
  };
  if (!gasUrl) saveLocalState(nextState);
  return nextState;
}

export async function adminAddPengumumanApi(
  pin: string,
  judul: string,
  kategori: string,
  isi: string,
  currentState: AppStateData
): Promise<AppStateData> {
  const gasUrl = getGasApiUrl();
  let newId = `INF-${Date.now()}`;
  if (gasUrl) {
    const res = await postToGas<{ id?: string }>(gasUrl, {
      action: 'admin_addPengumuman',
      role: 'Admin_1',
      pin,
      judul,
      kategori,
      isi,
    });
    if (res.id) newId = res.id;
  }
  const item: PengumumanRecord = {
    id: newId,
    tanggal: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }),
    judul: judul.trim(),
    kategori,
    isi: isi.trim(),
    status: 'AKTIF',
  };
  const nextState: AppStateData = { ...currentState, pengumuman: [item, ...currentState.pengumuman] };
  if (!gasUrl) saveLocalState(nextState);
  return nextState;
}

export async function adminAddMengenangApi(
  pin: string,
  payload: MengenangPayload,
  currentState: AppStateData
): Promise<AppStateData> {
  const gasUrl = getGasApiUrl();
  let newId = `MNG-${Date.now()}`;
  let resolvedFotoUrl = payload.fotoBase64 || payload.fotoUrl || '';

  if (gasUrl) {
    const res = await postToGas<{ id?: string; fotoUrl?: string }>(gasUrl, {
      action: 'admin_addMengenang',
      role: 'Admin_1',
      pin,
      data: payload,
    });
    if (res.id) newId = res.id;
    if (res.fotoUrl !== undefined) resolvedFotoUrl = res.fotoUrl;
  }

  const item: MengenangRecord = {
    id: newId,
    nama: payload.nama.trim(),
    keterangan: payload.keterangan.trim(),
    tanggalWafat: payload.tanggalWafat.trim(),
    tempatMakam: payload.tempatMakam.trim(),
    pesanDoa: payload.pesanDoa.trim(),
    fotoUrl: resolvedFotoUrl,
    createdAt: new Date().toISOString().slice(0, 10),
  };

  const nextState: AppStateData = {
    ...currentState,
    mengenang: [item, ...currentState.mengenang],
  };
  if (!gasUrl) saveLocalState(nextState);
  return nextState;
}

export async function adminEditMengenangApi(
  pin: string,
  id: string,
  payload: MengenangPayload,
  currentState: AppStateData
): Promise<AppStateData> {
  const gasUrl = getGasApiUrl();
  let resolvedFotoUrl: string | undefined;

  if (gasUrl) {
    const res = await postToGas<{ fotoUrl?: string }>(gasUrl, {
      action: 'admin_editMengenang',
      role: 'Admin_1',
      pin,
      id,
      data: payload,
    });
    if (res.fotoUrl !== undefined) resolvedFotoUrl = res.fotoUrl;
  }

  const updatedList = currentState.mengenang.map((m) => {
    if (m.id !== id) return m;
    let nextFoto = m.fotoUrl;
    if (payload.removeFoto) {
      nextFoto = '';
    } else if (resolvedFotoUrl !== undefined) {
      nextFoto = resolvedFotoUrl;
    } else if (payload.fotoBase64) {
      nextFoto = payload.fotoBase64;
    }
    return {
      ...m,
      nama: payload.nama.trim(),
      keterangan: payload.keterangan.trim(),
      tanggalWafat: payload.tanggalWafat.trim(),
      tempatMakam: payload.tempatMakam.trim(),
      pesanDoa: payload.pesanDoa.trim(),
      fotoUrl: nextFoto,
    };
  });

  const nextState: AppStateData = { ...currentState, mengenang: updatedList };
  if (!gasUrl) saveLocalState(nextState);
  return nextState;
}

export async function adminSaveConfigApi(
  role: AdminRole,
  pin: string,
  partialConfig: Partial<AppConfig>,
  currentState: AppStateData,
  introLogoBase64?: string
): Promise<AppStateData> {
  const gasUrl = getGasApiUrl();
  const stringConfigs: Record<string, string> = {};
  Object.entries(partialConfig).forEach(([k, v]) => {
    if (v !== undefined) {
      stringConfigs[k] =
        Array.isArray(v) || (typeof v === 'object' && v !== null) ? JSON.stringify(v) : String(v);
    }
  });

  let updatedConfig: AppConfig = { ...currentState.config, ...partialConfig };
  if (gasUrl) {
    const res = await postToGas<{ config?: Record<string, string> }>(gasUrl, {
      action: 'admin_saveConfig',
      role,
      pin,
      configs: stringConfigs,
      introLogoBase64,
    });
    if (res.config) updatedConfig = mergeConfig(res.config, updatedConfig);
  } else if (introLogoBase64) {
    updatedConfig.intro_logo = introLogoBase64;
  }

  const nextState: AppStateData = { ...currentState, config: updatedConfig };
  if (!gasUrl) saveLocalState(nextState);
  return nextState;
}
