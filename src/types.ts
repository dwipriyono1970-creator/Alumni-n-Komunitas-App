export type AppView =
  | 'landing'
  | 'home'
  | 'register'
  | 'editProfile'
  | 'info'
  | 'mengenang'
  | 'saran'
  | 'kerjasama'
  | 'pribadi'
  | 'admin1'
  | 'admin2';

export type AppMode = 'alumni' | 'komunitas';
export type DirectoryLayout = 'list' | 'grid2' | 'grid3';

export type AlumniStatus = 'APPROVED' | 'PENDING' | 'REJECTED';
export type BannerStatus = 'AKTIF' | 'PENDING' | 'EXPIRED';
export type KerjasamaStatus = 'BARU' | 'DITINDAKLANJUTI' | 'SELESAI';
export type AdminRole = 'Admin_1' | 'Admin_2';

export interface EtalaseItem {
  judul: string;
  deskripsi: string;
  gambarUrl: string;
}

export interface ExternalMarketLink {
  id: string;
  nama: string;
  kategori: string;
  url: string;
  deskripsi: string;
}

export interface AlumniRecord {
  id: string;
  nama: string;
  kelas1: string;
  kelas2: string;
  kelas3: string;
  fotoUrl: string;
  kategoriProfesi: string;
  profesi: string;
  kelurahan: string;
  kecamatan: string;
  kotaKab: string;
  alamatPrivat?: string;
  namaUsaha: string;
  deskripsiUsaha: string;
  brosurUrl: string;
  etalaseItems?: EtalaseItem[];
  noWa: string;
  izinWa: boolean;
  linkSosmed: string;
  izinSosmed: boolean;
  linkWeb: string;
  izinWeb: boolean;
  pinProfil?: string; // Hanya tersimpan di lokal/admin, tidak pernah ditampilkan di publik
  status: AlumniStatus;
  createdAt?: string;
}

export interface BannerRecord {
  id: string;
  urutan: number;
  judul: string;
  subtitle: string;
  namaPemasang?: string;
  gambarUrl?: string;
  linkTujuan?: string;
  paketDurasi: string;
  nominalKas: number;
  tglMulai?: string;
  tglSelesai?: string;
  status: BannerStatus;
  accentTheme?: 'teal' | 'amber' | 'slate' | 'emerald' | 'rose';
}

export interface PengumumanRecord {
  id: string;
  tanggal: string;
  judul: string;
  kategori: string;
  isi: string;
  status: 'AKTIF' | 'ARSIP';
}

export interface SaranRecord {
  id: string;
  tanggal: string;
  nama: string;
  kategori: string;
  isi: string;
  statusTampil: 'TAMPIL' | 'ARSIP';
}

export interface KerjasamaRecord {
  id: string;
  tanggal: string;
  namaPengusul: string;
  namaKomunitas: string;
  bidangKomunitas: string;
  bentukKerjasama: string;
  noWa: string;
  catatan: string;
  kodeReferral?: string;
  status: KerjasamaStatus;
}

export interface MengenangRecord {
  id: string;
  nama: string;
  keterangan: string;
  tanggalWafat: string;
  tempatMakam: string;
  pesanDoa: string;
  fotoUrl: string;
  createdAt?: string;
}

export interface MengenangPayload {
  nama: string;
  keterangan: string;
  tanggalWafat: string;
  tempatMakam: string;
  pesanDoa: string;
  fotoUrl?: string;
  fotoBase64?: string;
  removeFoto?: boolean;
}

export interface AppConfig {
  app_mode: AppMode;
  app_title: string;
  app_tagline: string;
  intro_logo_shape: 'circle' | 'square';
  intro_logo: string;
  banner_slot_count: number;
  max_etalase_count: number;
  marquee_text: string;
  tarif_15: number;
  tarif_30: number;
  tarif_60: number;
  wa_pengurus: string;
  footer_copyright: string;
  footer_subtext: string;
  // Bagian 1 Tentang: Profil 1 Komunitas / Ikatan Pengguna App Ini
  about_community_title: string;
  about_community_story: string;
  about_community_region: string;
  // Penawaran Peluang Usaha Koordinator / Pengelola App + Perjanjian (diedit Admin 2)
  partner_offer_enabled: boolean;
  partner_offer_title: string;
  partner_annual_fee: number;
  partner_offer_summary: string;
  partner_offer_benefits: string;
  partner_contract_text: string;
  partner_wa_tim_app: string;
  // Sambungan Opsional ke Komunitas / Pasar Lebih Luas (dikontrol Pengurus / Admin 1)
  market_connect_enabled: boolean;
  market_connect_title: string;
  market_connect_links: ExternalMarketLink[];
  // Daftar Mengenang / Anggota Wafat (ON/OFF & CRUD oleh Pengurus / Admin 1)
  mengenang_enabled: boolean;
  mengenang_title: string;
  mengenang_subtitle: string;
  // Saklar tampil/sembunyikan tombol "Pasang App" (dikontrol Tim App / Admin 2)
  pwa_install_enabled: boolean;
}

export interface AppStateData {
  config: AppConfig;
  alumni: AlumniRecord[];
  banners: BannerRecord[];
  pengumuman: PengumumanRecord[];
  saran: SaranRecord[];
  kerjasama: KerjasamaRecord[];
  mengenang: MengenangRecord[];
  onlineCount: number;
  pendingCount: number;
}

export interface EtalaseInputItem {
  judul: string;
  deskripsi: string;
  gambarUrl?: string;
  gambarBase64?: string;
}

export interface RegisterAlumniPayload {
  nama: string;
  kelas1: string;
  kelas2: string;
  kelas3: string;
  kategoriProfesi: string;
  profesi: string;
  kelurahan: string;
  kecamatan: string;
  kotaKab: string;
  alamatPrivat: string;
  namaUsaha: string;
  deskripsiUsaha: string;
  etalaseItems?: EtalaseInputItem[];
  noWa: string;
  izinWa: boolean;
  linkSosmed: string;
  izinSosmed: boolean;
  linkWeb: string;
  izinWeb: boolean;
  pinProfil: string;
  fotoBase64?: string;
  brosurBase64?: string;
}

export interface UpdateOwnProfilePayload extends Omit<RegisterAlumniPayload, 'pinProfil'> {
  id: string;
  currentWa: string;
  currentPin: string;
  newPin?: string;
  keepExistingFotoUrl?: string;
  keepExistingBrosurUrl?: string;
}

export interface BannerRequestPayload {
  judul: string;
  subtitle: string;
  namaPemasang: string;
  linkTujuan: string;
  paketDurasi: string;
  nominalKas: number;
  tglMulai?: string;
  tglSelesai?: string;
  gambarBase64?: string;
}

export interface BannerAdminPayload {
  judul: string;
  subtitle: string;
  namaPemasang: string;
  linkTujuan: string;
  paketDurasi: string;
  nominalKas: number;
  urutan: number;
  tglMulai: string;
  tglSelesai: string;
  status: BannerStatus;
  gambarUrl?: string;
  gambarBase64?: string;
  removeGambar?: boolean;
}

export interface KerjasamaPayload {
  namaPengusul: string;
  namaKomunitas: string;
  bidangKomunitas: string;
  bentukKerjasama: string;
  noWa: string;
  catatan: string;
  kodeReferral?: string;
}
