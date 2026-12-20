/**
 * ============================================================================
 * ALUMNI CONNECT — GOOGLE APPS SCRIPT BACKEND (PRODUCTION AUDITED v2)
 * Arsitektur: Cloudflare Pages + Google Apps Script + Google Sheets
 *             + GitHub Repository + jsDelivr CDN
 * ============================================================================
 *
 * FITUR BARU v2:
 * - Edit Profil Mandiri (Opsi 1: Nomor WA + PIN 6 digit -> update otomatis langsung!)
 * - Multi-Etalase Usaha (1–4 produk/brosur per alumni, batas diatur Admin 2)
 * - Form Kerjasama Komunitas Lain (muncul di dashboard Admin 1 & Admin 2)
 * - Edit Alumni & Reset PIN oleh Admin 1
 * - Marquee running text configurable
 */

const SS = SpreadsheetApp.getActiveSpreadsheet();
const TIMEZONE = 'Asia/Jakarta';
const MAX_UPLOAD_BYTES = 1500000;
const DELETABLE_SHEETS = ['Data_Alumni', 'Banner_Slider', 'Pengumuman', 'Kotak_Saran', 'Kerjasama_Komunitas', 'Mengenang_Wafat'];
const TEXT_COLUMNS = ['Kelas_1', 'Kelas_2', 'Kelas_3', 'No_WA', 'Pin_Profil', 'Tanggal_Wafat'];

const SHEET_SCHEMAS = {
  Data_Alumni: [
    'ID', 'Timestamp', 'Nama', 'Kelas_1', 'Kelas_2', 'Kelas_3',
    'Foto_URL', 'Kategori_Profesi', 'Profesi', 'Kelurahan', 'Kecamatan', 'Kota_Kab',
    'Alamat_Privat', 'Nama_Usaha', 'Deskripsi_Usaha', 'Brosur_URL', 'Etalase_JSON',
    'No_WA', 'Izin_WA', 'Link_Sosmed', 'Izin_Sosmed', 'Link_Web', 'Izin_Web', 'Pin_Profil', 'Status'
  ],
  Banner_Slider: [
    'ID', 'Urutan', 'Judul', 'Subtitle', 'Nama_Pemasang', 'Gambar_URL',
    'Link_Tujuan', 'Paket_Durasi', 'Nominal_Kas', 'Tgl_Mulai', 'Tgl_Selesai', 'Status'
  ],
  Pengumuman: ['ID', 'Tanggal', 'Judul', 'Kategori', 'Isi', 'Status'],
  Kotak_Saran: ['ID', 'Tanggal', 'Nama', 'Kategori', 'Isi', 'Status_Tampil'],
  Kerjasama_Komunitas: [
    'ID', 'Tanggal', 'Nama_Pengusul', 'Nama_Komunitas', 'Bidang_Komunitas',
    'Bentuk_Kerjasama', 'No_WA', 'Catatan', 'Status', 'Kode_Referral'
  ],
  Mengenang_Wafat: [
    'ID', 'Timestamp', 'Nama', 'Keterangan', 'Tanggal_Wafat', 'Tempat_Makam', 'Pesan_Doa', 'Foto_URL'
  ],
  App_Config: ['Key', 'Value'],
  Active_Users: ['Session_ID', 'Last_Seen'],
  Admin_Users: ['Role', 'Pin', 'Label']
};

function initSheets() {
  Object.keys(SHEET_SCHEMAS).forEach(function (sheetName) {
    let sheet = SS.getSheetByName(sheetName);
    if (!sheet) {
      sheet = SS.insertSheet(sheetName);
    }
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(SHEET_SCHEMAS[sheetName]);
      sheet.getRange(1, 1, 1, SHEET_SCHEMAS[sheetName].length).setFontWeight('bold');
    } else {
      // Pastikan kolom baru (Etalase_JSON, Pin_Profil) ditambahkan bila migrasi dari v1
      const existingHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      SHEET_SCHEMAS[sheetName].forEach(function (colName) {
        if (existingHeaders.indexOf(colName) === -1) {
          const nextCol = sheet.getLastColumn() + 1;
          sheet.getRange(1, nextCol).setValue(colName).setFontWeight('bold');
        }
      });
    }
    if (sheetName === 'Data_Alumni' || sheetName === 'Mengenang_Wafat') {
      formatTextColumnsOnSheet(sheet);
    }
  });

  const adminSheet = SS.getSheetByName('Admin_Users');
  if (adminSheet.getLastRow() < 2) {
    adminSheet.appendRow(['Admin_1', '111111', 'Pengurus Alumni']);
    adminSheet.appendRow(['Admin_2', '222222', 'Tim Aplikasi']);
  }

  const cfgSheet = SS.getSheetByName('App_Config');
  const existingKeys = cfgSheet.getLastRow() >= 2
    ? cfgSheet.getRange(2, 1, cfgSheet.getLastRow() - 1, 1).getValues().map(function (r) { return String(r[0]); })
    : [];

  const defaults = [
    ['app_mode', 'alumni'],
    ['app_title', 'IKATAN ALUMNI SMAN NUSANTARA'],
    ['app_tagline', 'Menyambung Silaturahmi, Menguatkan Sinergi, & Berbagi Manfaat Lintas Generasi'],
    ['intro_logo_shape', 'circle'],
    ['intro_logo', ''],
    ['banner_slot_count', '4'],
    ['max_etalase_count', '3'],
    ['marquee_text', 'Selamat datang di Portal Resmi Keluarga Besar Ikatan Alumni · Perbarui profil & usaha Anda melalui menu Edit Profil Saya.'],
    ['tarif_15', '50000'],
    ['tarif_30', '90000'],
    ['tarif_60', '150000'],
    ['wa_pengurus', '6281234567890'],
    ['footer_copyright', '© 2026 Ikatan Alumni SMAN Nusantara. Keluarga Besar Lintas Angkatan.'],
    ['footer_subtext', 'Menyambung Silaturahmi · Menguatkan Sinergi · Berbagi Manfaat'],
    ['about_community_title', 'Ikatan Alumni SMAN Nusantara'],
    ['about_community_region', 'Jabodetabek & Seluruh Indonesia'],
    ['about_community_story', 'Wadah resmi silaturahmi, kolaborasi usaha, dan aksi sosial keluarga besar alumni yang dikelola pengurus bersama Tim App.'],
    ['partner_offer_enabled', 'true'],
    ['partner_offer_title', 'Peluang Usaha: Jadi Koordinator / Pengelola App Alumni & Komunitas'],
    ['partner_annual_fee', '1500000'],
    ['partner_offer_summary', 'Terbuka bagi siapa pun yang ingin menjadi koordinator / pengelola aplikasi untuk alumni SD/SMP/SMA, komunitas wilayah, UMKM, atau paguyuban dengan biaya tahunan yang sudah termasuk domain dan langsung jalan.'],
    ['partner_offer_benefits', 'Sudah termasuk domain resmi (.com / .id) & langsung jalan\nBisa pilih Mode Alumni (Kelas 1–3) atau Mode Komunitas (Tanpa Kelas)\nDashboard Pengurus & Tim App lengkap + kendali penuh data anggota\nDukungan teknis setup awal dan pembaruan berkala dari Tim App'],
    ['partner_contract_text', 'PERJANJIAN KERJASAMA KOORDINATOR / PENGELOLA APP\n\n1. Ruang Lingkup: Tim App menyediakan aplikasi siap pakai beserta domain resmi untuk alumni sekolah, komunitas, atau wilayah.\n2. Biaya Tahunan: Sesuai paket tahunan aktif yang disepakati, sudah termasuk aktivasi domain dan sistem langsung jalan.\n3. Hak & Kepemilikan Data: Data anggota sepenuhnya milik komunitas/pengurus; privasi anggota dijaga sesuai aturan aplikasi.\n4. Perpanjangan: Perpanjangan tahunan dikonfirmasi 30 hari sebelum masa aktif domain berakhir.'],
    ['partner_wa_tim_app', '6281234567890'],
    ['market_connect_enabled', 'false'],
    ['market_connect_title', 'Jaringan Komunitas & Pasar Lebih Luas'],
    ['market_connect_links', '[]'],
    ['mengenang_enabled', 'true'],
    ['pwa_install_enabled', 'true'],
    ['mengenang_title', 'Mengenang · In Memoriam'],
    ['mengenang_subtitle', 'Mendoakan dan mengenang kebaikan para sahabat, sesepuh, serta anggota keluarga besar yang telah mendahului kita.']
  ];

  defaults.forEach(function (row) {
    if (existingKeys.indexOf(row[0]) === -1) {
      cfgSheet.appendRow(row);
    }
  });
}

function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    const action = params.action || 'getAllData';

    if (action === 'ping') {
      return jsonResponse({ status: 'success', message: 'Koneksi aktif', timestamp: new Date().toISOString() });
    }

    if (action === 'getAllData') {
      const sessionId = sanitizeSessionId(params.sessionId || '');
      if (sessionId) {
        withScriptLock(function () { updateHeartbeat(sessionId); });
      }
      return jsonResponse(getAllAppData());
    }

    return jsonResponse({ status: 'error', message: 'Aksi GET tidak dikenali.' });
  } catch (err) {
    return jsonResponse({ status: 'error', message: err.message || String(err) });
  }
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ status: 'error', message: 'Payload POST kosong.' });
    }

    const payload = JSON.parse(e.postData.contents);
    const action = String(payload.action || '');

    // --- 1. PENDAFTARAN ANGGOTA BARU (ALUMNI SD/SMP/SMA ATAU KOMUNITAS TANPA KELAS) ---
    if (action === 'registerAlumni') {
      const d = payload.data || {};
      const cfg = getConfigMap();
      const isKomunitas = cfg.app_mode === 'komunitas';
      if (!d.nama || !d.profesi || (!isKomunitas && (!d.kelas1 || !d.kelas2 || !d.kelas3))) {
        return jsonResponse({ status: 'error', message: isKomunitas ? 'Nama dan Profesi/Bidang wajib diisi.' : 'Nama, Kelas 1-3, dan Profesi wajib diisi.' });
      }
      const pinClean = sanitizePin(d.pinProfil || '');
      if (pinClean.length < 4) {
        return jsonResponse({ status: 'error', message: 'PIN Pribadi minimal 4-6 angka untuk akses edit profil.' });
      }

      const id = 'ALM-' + new Date().getTime();
      let fotoUrl = sanitizeHttpUrl(d.fotoUrl || '');
      if (isBase64Image(d.fotoBase64)) {
        const upFoto = uploadFileToGithub('foto/' + id + '.webp', stripBase64Prefix(d.fotoBase64), 'Foto profil ' + sanitizeCommitText(d.nama));
        fotoUrl = upFoto.cdnUrl;
      }

      const maxEtalase = Math.min(4, Math.max(1, Number(getConfigMap().max_etalase_count || 3)));
      const processedEtalase = processEtalaseUploads(id, d.etalaseItems || [], maxEtalase);

      let brosurUrl = sanitizeHttpUrl(d.brosurUrl || '');
      if (isBase64Image(d.brosurBase64)) {
        const upBrosur = uploadFileToGithub('brosur/' + id + '.webp', stripBase64Prefix(d.brosurBase64), 'Brosur usaha ' + sanitizeCommitText(d.namaUsaha || d.nama));
        brosurUrl = upBrosur.cdnUrl;
      } else if (!brosurUrl && processedEtalase.length > 0) {
        brosurUrl = processedEtalase[0].gambarUrl || '';
      }

      const primaryUsaha = String(d.namaUsaha || (processedEtalase[0] ? processedEtalase[0].judul : '')).trim();
      const primaryDesc = String(d.deskripsiUsaha || (processedEtalase[0] ? processedEtalase[0].deskripsi : '')).trim();

      withScriptLock(function () {
        const sheet = getOrCreateSheet('Data_Alumni');
        const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
        const rowObj = {
          ID: id,
          Timestamp: new Date(),
          Nama: String(d.nama).trim(),
          Kelas_1: String(d.kelas1 || '').trim(),
          Kelas_2: String(d.kelas2 || '').trim(),
          Kelas_3: String(d.kelas3 || '').trim(),
          Foto_URL: fotoUrl,
          Kategori_Profesi: String(d.kategoriProfesi || 'Lainnya').trim(),
          Profesi: String(d.profesi).trim(),
          Kelurahan: String(d.kelurahan || '').trim(),
          Kecamatan: String(d.kecamatan || '').trim(),
          Kota_Kab: String(d.kotaKab || '').trim(),
          Alamat_Privat: String(d.alamatPrivat || '').trim(),
          Nama_Usaha: primaryUsaha,
          Deskripsi_Usaha: primaryDesc,
          Brosur_URL: brosurUrl,
          Etalase_JSON: JSON.stringify(processedEtalase),
          No_WA: sanitizePhone(d.noWa || ''),
          Izin_WA: d.izinWa ? 'TRUE' : 'FALSE',
          Link_Sosmed: sanitizeHttpUrl(d.linkSosmed || ''),
          Izin_Sosmed: d.izinSosmed ? 'TRUE' : 'FALSE',
          Link_Web: sanitizeHttpUrl(d.linkWeb || ''),
          Izin_Web: d.izinWeb ? 'TRUE' : 'FALSE',
          Pin_Profil: pinClean,
          Status: 'PENDING'
        };
        const nextRow = sheet.getLastRow() + 1;
        headers.forEach(function (h, idx) {
          if (TEXT_COLUMNS.indexOf(h) >= 0) {
            sheet.getRange(nextRow, idx + 1).setNumberFormat('@');
          }
        });
        sheet.getRange(nextRow, 1, 1, headers.length).setValues([
          headers.map(function (h) { return rowObj[h] !== undefined ? rowObj[h] : ''; })
        ]);
      });

      return jsonResponse({ status: 'success', id: id, message: 'Pendaftaran terkirim, menunggu verifikasi pengurus.' });
    }

    // --- 2. VERIFIKASI EDIT PROFIL MANDIRI (OPSI 1: NO WA + PIN PRIBADI) ---
    if (action === 'verifyMemberProfile') {
      const wa = sanitizePhone(payload.noWa || '');
      const pin = sanitizePin(payload.pin || '');
      if (!wa || !pin) return jsonResponse({ status: 'error', message: 'Nomor WA dan PIN Pribadi wajib diisi.' });

      const all = getSheetObjects('Data_Alumni');
      const found = all.find(function (r) {
        return sanitizePhone(r.No_WA) === wa && sanitizePin(r.Pin_Profil) === pin;
      });
      if (!found) {
        return jsonResponse({ status: 'error', message: 'Nomor WA atau PIN Pribadi tidak cocok.' });
      }
      const safeProfile = normalizeAlumniRow(found);
      delete safeProfile.Pin_Profil;
      return jsonResponse({ status: 'success', profile: safeProfile });
    }

    // --- 3. SIMPAN EDIT PROFIL MANDIRI (LANGSUNG BERUBAH OTOMATIS!) ---
    if (action === 'updateOwnProfile') {
      const d = payload.data || {};
      const waAuth = sanitizePhone(d.currentWa || '');
      const pinAuth = sanitizePin(d.currentPin || '');
      if (!waAuth || !pinAuth) {
        return jsonResponse({ status: 'error', message: 'Autentikasi Nomor WA dan PIN wajib diisi.' });
      }

      const all = getSheetObjects('Data_Alumni');
      const existing = all.find(function (r) {
        return String(r.ID) === String(d.id) && sanitizePhone(r.No_WA) === waAuth && sanitizePin(r.Pin_Profil) === pinAuth;
      });
      if (!existing) {
        return jsonResponse({ status: 'error', message: 'Verifikasi gagal. Nomor WA atau PIN tidak sesuai.' });
      }

      let fotoUrl = sanitizeHttpUrl(d.keepExistingFotoUrl || existing.Foto_URL || '');
      if (isBase64Image(d.fotoBase64)) {
        const upFoto = uploadFileToGithub('foto/' + existing.ID + '-' + new Date().getTime() + '.webp', stripBase64Prefix(d.fotoBase64), 'Update foto ' + sanitizeCommitText(d.nama || existing.Nama));
        fotoUrl = upFoto.cdnUrl;
      }

      const maxEtalase = Math.min(4, Math.max(1, Number(getConfigMap().max_etalase_count || 3)));
      const processedEtalase = processEtalaseUploads(existing.ID, d.etalaseItems || [], maxEtalase);
      let brosurUrl = processedEtalase.length > 0 ? (processedEtalase[0].gambarUrl || '') : sanitizeHttpUrl(d.keepExistingBrosurUrl || '');
      if (isBase64Image(d.brosurBase64)) {
        const upBrosur = uploadFileToGithub('brosur/' + existing.ID + '-' + new Date().getTime() + '.webp', stripBase64Prefix(d.brosurBase64), 'Update brosur ' + sanitizeCommitText(d.namaUsaha || existing.Nama));
        brosurUrl = upBrosur.cdnUrl;
      }

      const updates = {
        Nama: String(d.nama || existing.Nama).trim(),
        Kelas_1: String(d.kelas1 || existing.Kelas_1).trim(),
        Kelas_2: String(d.kelas2 || existing.Kelas_2).trim(),
        Kelas_3: String(d.kelas3 || existing.Kelas_3).trim(),
        Foto_URL: fotoUrl,
        Kategori_Profesi: String(d.kategoriProfesi || existing.Kategori_Profesi).trim(),
        Profesi: String(d.profesi || existing.Profesi).trim(),
        Kelurahan: String(d.kelurahan || existing.Kelurahan).trim(),
        Kecamatan: String(d.kecamatan || existing.Kecamatan).trim(),
        Kota_Kab: String(d.kotaKab || existing.Kota_Kab).trim(),
        Alamat_Privat: String(d.alamatPrivat !== undefined ? d.alamatPrivat : (existing.Alamat_Privat || '')).trim(),
        Nama_Usaha: String(d.namaUsaha || (processedEtalase[0] ? processedEtalase[0].judul : '')).trim(),
        Deskripsi_Usaha: String(d.deskripsiUsaha || (processedEtalase[0] ? processedEtalase[0].deskripsi : '')).trim(),
        Brosur_URL: brosurUrl,
        Etalase_JSON: JSON.stringify(processedEtalase),
        No_WA: sanitizePhone(d.noWa || existing.No_WA),
        Izin_WA: d.izinWa ? 'TRUE' : 'FALSE',
        Link_Sosmed: sanitizeHttpUrl(d.linkSosmed || ''),
        Izin_Sosmed: d.izinSosmed ? 'TRUE' : 'FALSE',
        Link_Web: sanitizeHttpUrl(d.linkWeb || ''),
        Izin_Web: d.izinWeb ? 'TRUE' : 'FALSE'
      };
      if (d.newPin && sanitizePin(d.newPin).length >= 4) {
        updates.Pin_Profil = sanitizePin(d.newPin);
      }

      withScriptLock(function () {
        updateRowById('Data_Alumni', existing.ID, updates);
      });

      return jsonResponse({ status: 'success', message: 'Profil Anda berhasil diperbarui dan langsung tayang!' });
    }

    // --- 4. KOTAK SARAN ---
    if (action === 'submitSaran') {
      const isi = String(payload.isi || '').trim();
      if (!isi) return jsonResponse({ status: 'error', message: 'Isi saran tidak boleh kosong.' });
      const id = 'SRN-' + new Date().getTime();
      const tgl = Utilities.formatDate(new Date(), TIMEZONE, 'dd MMM yyyy');
      withScriptLock(function () {
        const sheet = getOrCreateSheet('Kotak_Saran');
        sheet.appendRow([id, tgl, String(payload.nama || 'Alumni (Anonim)').trim(), String(payload.kategori || 'Umum').trim(), isi, 'TAMPIL']);
      });
      return jsonResponse({ status: 'success', id: id, message: 'Saran berhasil dikirim ke pengurus.' });
    }

    // --- 5. FORM KERJASAMA KOMUNITAS LAIN (MUNCUL DI ADMIN 1 & ADMIN 2) ---
    if (action === 'submitKerjasama') {
      const d = payload.data || {};
      if (!d.namaPengusul || !d.namaKomunitas || !d.bentukKerjasama || !d.noWa) {
        return jsonResponse({ status: 'error', message: 'Nama pengusul, komunitas, bentuk kerjasama, dan No. WA wajib diisi.' });
      }
      const id = 'KJS-' + new Date().getTime();
      const tgl = Utilities.formatDate(new Date(), TIMEZONE, 'dd MMM yyyy');
      const cleanRef = String(d.kodeReferral || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32);
      withScriptLock(function () {
        const sheet = getOrCreateSheet('Kerjasama_Komunitas');
        sheet.appendRow([
          id, tgl,
          String(d.namaPengusul).trim(),
          String(d.namaKomunitas).trim(),
          String(d.bidangKomunitas || 'Umum').trim(),
          String(d.bentukKerjasama).trim(),
          sanitizePhone(d.noWa),
          String(d.catatan || '').trim(),
          'BARU',
          cleanRef
        ]);
      });
      return jsonResponse({ status: 'success', id: id, message: 'Usulan kerjasama komunitas diterima oleh pengurus & tim pengelola.' });
    }

    // --- 6. PENGAJUAN BANNER ---
    if (action === 'submitBannerRequest') {
      const d = payload.data || {};
      if (!d.judul) return jsonResponse({ status: 'error', message: 'Judul banner wajib diisi.' });
      const id = 'BNR-' + new Date().getTime();
      let gambarUrl = sanitizeHttpUrl(d.gambarUrl || '');
      if (isBase64Image(d.gambarBase64)) {
        const upBanner = uploadFileToGithub('banner/' + id + '.webp', stripBase64Prefix(d.gambarBase64), 'Banner slider ' + sanitizeCommitText(d.judul));
        gambarUrl = upBanner.cdnUrl;
      }
      const reqMulai = /^\d{4}-\d{2}-\d{2}$/.test(String(d.tglMulai || '').trim()) ? String(d.tglMulai).trim() : '';
      const reqSelesai = /^\d{4}-\d{2}-\d{2}$/.test(String(d.tglSelesai || '').trim()) ? String(d.tglSelesai).trim() : '';
      withScriptLock(function () {
        const sheet = getOrCreateSheet('Banner_Slider');
        sheet.appendRow([
          id, 99, String(d.judul).trim(), String(d.subtitle || '').trim(),
          String(d.namaPemasang || '').trim(), gambarUrl, sanitizeHttpUrl(d.linkTujuan || ''),
          String(d.paketDurasi || '30 Hari').trim(), Number(d.nominalKas || 0), reqMulai, reqSelesai, 'PENDING'
        ]);
      });
      return jsonResponse({ status: 'success', id: id, message: 'Pengajuan banner diterima, silakan konfirmasi ke pengurus.', gambarUrl: gambarUrl });
    }

    // --- 7. AKSI ADMIN (PIN + RBAC) ---
    if (action.indexOf('admin_') === 0) {
      const role = String(payload.role || '');
      const pin = String(payload.pin || '');
      if (!verifyAdminPin(role, pin)) {
        return jsonResponse({ status: 'error', message: 'PIN Admin tidak valid!' });
      }

      if (action === 'admin_getDashboardData') {
        const allKerjasama = getSheetObjects('Kerjasama_Komunitas').reverse();
        const config = getConfigMap();
        return jsonResponse({
          status: 'success',
          role: role,
          config: config,
          kerjasama: allKerjasama, // Muncul di dashboard Admin 1 DAN Admin 2!
          alumni: role === 'Admin_1' ? getSheetObjects('Data_Alumni').map(normalizeAlumniRow) : [],
          banners: getSheetObjects('Banner_Slider').map(normalizeBannerRow), // Muncul di Admin 1 DAN Admin 2!
          pengumuman: role === 'Admin_1' ? getSheetObjects('Pengumuman').reverse() : [],
          saran: role === 'Admin_1' ? getSheetObjects('Kotak_Saran').reverse() : [],
          mengenang: role === 'Admin_1' ? getSheetObjects('Mengenang_Wafat').map(normalizeMengenangRow).reverse() : []
        });
      }

      if (action === 'admin_updateKerjasamaStatus') {
        const allowed = ['BARU', 'DITINDAKLANJUTI', 'SELESAI'];
        if (allowed.indexOf(payload.status) === -1) return jsonResponse({ status: 'error', message: 'Status kerjasama tidak valid.' });
        withScriptLock(function () {
          updateRowById('Kerjasama_Komunitas', payload.id, { Status: payload.status });
        });
        return jsonResponse({ status: 'success', message: 'Status kerjasama diperbarui.' });
      }

      if (action === 'admin_updateAlumniStatus') {
        if (role !== 'Admin_1') return jsonResponse({ status: 'error', message: 'Hanya Admin 1 yang berwenang.' });
        withScriptLock(function () {
          updateRowById('Data_Alumni', payload.id, { Status: payload.status });
        });
        return jsonResponse({ status: 'success' });
      }

      if (action === 'admin_editAlumni') {
        if (role !== 'Admin_1') return jsonResponse({ status: 'error', message: 'Hanya Admin 1 yang berwenang.' });
        const d = payload.data || {};
        const updates = {};
        if (d.nama !== undefined) updates.Nama = String(d.nama).trim();
        if (d.profesi !== undefined) updates.Profesi = String(d.profesi).trim();
        if (d.kotaKab !== undefined) updates.Kota_Kab = String(d.kotaKab).trim();
        if (d.noWa !== undefined) updates.No_WA = sanitizePhone(d.noWa);
        if (d.pinProfil && sanitizePin(d.pinProfil).length >= 4) updates.Pin_Profil = sanitizePin(d.pinProfil);
        if (isBase64Image(d.fotoBase64)) {
          const up = uploadFileToGithub('foto/' + payload.id + '-adm-' + new Date().getTime() + '.webp', stripBase64Prefix(d.fotoBase64), 'Admin update foto ' + payload.id);
          updates.Foto_URL = up.cdnUrl;
        }
        withScriptLock(function () {
          updateRowById('Data_Alumni', payload.id, updates);
        });
        return jsonResponse({ status: 'success', message: 'Data alumni diperbarui oleh Admin 1.' });
      }

      if (action === 'admin_deleteRow') {
        const admin2Allowed = ['Kerjasama_Komunitas', 'Banner_Slider'];
        if (role !== 'Admin_1' && admin2Allowed.indexOf(payload.sheetName) === -1) {
          return jsonResponse({ status: 'error', message: 'Tidak memiliki izin menghapus sheet ini.' });
        }
        if (DELETABLE_SHEETS.indexOf(payload.sheetName) === -1) {
          return jsonResponse({ status: 'error', message: 'Sheet tidak diizinkan untuk penghapusan.' });
        }
        withScriptLock(function () {
          deleteRowById(payload.sheetName, payload.id);
        });
        return jsonResponse({ status: 'success' });
      }

      if (action === 'admin_addBanner') {
        const d = payload.data || {};
        if (!String(d.judul || '').trim()) {
          return jsonResponse({ status: 'error', message: 'Judul banner wajib diisi.' });
        }
        const id = 'BNR-' + new Date().getTime();
        let gambarUrl = sanitizeHttpUrl(d.gambarUrl || '');
        if (isBase64Image(d.gambarBase64)) {
          const upBanner = uploadFileToGithub('banner/' + id + '.webp', stripBase64Prefix(d.gambarBase64), 'Admin tambah banner ' + sanitizeCommitText(d.judul));
          gambarUrl = upBanner.cdnUrl;
        }
        const reqMulai = /^\d{4}-\d{2}-\d{2}$/.test(String(d.tglMulai || '').trim()) ? String(d.tglMulai).trim() : Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd');
        const reqSelesai = /^\d{4}-\d{2}-\d{2}$/.test(String(d.tglSelesai || '').trim()) ? String(d.tglSelesai).trim() : '';
        const allowedStatus = ['AKTIF', 'PENDING', 'EXPIRED'];
        const finalStatus = allowedStatus.indexOf(String(d.status || '').toUpperCase()) >= 0 ? String(d.status).toUpperCase() : 'AKTIF';
        const finalUrutan = Number(d.urutan || 1);
        withScriptLock(function () {
          const sheet = getOrCreateSheet('Banner_Slider');
          sheet.appendRow([
            id, finalUrutan, String(d.judul).trim(), String(d.subtitle || '').trim(),
            String(d.namaPemasang || '').trim(), gambarUrl, sanitizeHttpUrl(d.linkTujuan || ''),
            String(d.paketDurasi || '30 Hari').trim(), Number(d.nominalKas || 0), reqMulai, reqSelesai, finalStatus
          ]);
        });
        return jsonResponse({ status: 'success', id: id, gambarUrl: gambarUrl, message: 'Banner baru berhasil ditambahkan.' });
      }

      if (action === 'admin_editBanner') {
        const d = payload.data || {};
        if (!payload.id) return jsonResponse({ status: 'error', message: 'ID banner tidak ditemukan.' });
        if (!String(d.judul || '').trim()) return jsonResponse({ status: 'error', message: 'Judul banner wajib diisi.' });
        const allowedStatus = ['AKTIF', 'PENDING', 'EXPIRED'];
        const finalStatus = allowedStatus.indexOf(String(d.status || '').toUpperCase()) >= 0 ? String(d.status).toUpperCase() : 'AKTIF';
        const updates = {
          Urutan: Number(d.urutan || 1),
          Judul: String(d.judul).trim(),
          Subtitle: String(d.subtitle || '').trim(),
          Nama_Pemasang: String(d.namaPemasang || '').trim(),
          Link_Tujuan: sanitizeHttpUrl(d.linkTujuan || ''),
          Paket_Durasi: String(d.paketDurasi || '30 Hari').trim(),
          Nominal_Kas: Number(d.nominalKas || 0),
          Tgl_Mulai: /^\d{4}-\d{2}-\d{2}$/.test(String(d.tglMulai || '').trim()) ? String(d.tglMulai).trim() : '',
          Tgl_Selesai: /^\d{4}-\d{2}-\d{2}$/.test(String(d.tglSelesai || '').trim()) ? String(d.tglSelesai).trim() : '',
          Status: finalStatus
        };
        if (d.removeGambar === true) {
          updates.Gambar_URL = '';
        } else if (isBase64Image(d.gambarBase64)) {
          const upBanner = uploadFileToGithub('banner/' + payload.id + '-edt-' + new Date().getTime() + '.webp', stripBase64Prefix(d.gambarBase64), 'Admin edit banner ' + payload.id);
          updates.Gambar_URL = upBanner.cdnUrl;
        }
        withScriptLock(function () {
          updateRowById('Banner_Slider', payload.id, updates);
        });
        return jsonResponse({ status: 'success', gambarUrl: updates.Gambar_URL, message: 'Perubahan banner berhasil disimpan.' });
      }

      if (action === 'admin_activateBanner') {
        withScriptLock(function () {
          const sheet = getOrCreateSheet('Banner_Slider');
          const data = sheet.getDataRange().getValues();
          const headers = data[0];
          const colPaket = headers.indexOf('Paket_Durasi');
          const colUrutan = headers.indexOf('Urutan') + 1;
          const colMulai = headers.indexOf('Tgl_Mulai') + 1;
          const colSelesai = headers.indexOf('Tgl_Selesai') + 1;
          const colStatus = headers.indexOf('Status') + 1;
          const now = new Date();
          for (let i = 1; i < data.length; i++) {
            if (String(data[i][0]) === String(payload.id)) {
              const paket = String(data[i][colPaket] || '30 Hari');
              let days = 30;
              if (paket.indexOf('15') >= 0) days = 15;
              else if (paket.indexOf('60') >= 0) days = 60;
              const existingMulai = colMulai > 0 ? formatDateCell(data[i][colMulai - 1]) : '';
              const existingSelesai = colSelesai > 0 ? formatDateCell(data[i][colSelesai - 1]) : '';
              const finalMulai = existingMulai || Utilities.formatDate(now, TIMEZONE, 'yyyy-MM-dd');
              const endDate = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
              const finalSelesai = existingSelesai || Utilities.formatDate(endDate, TIMEZONE, 'yyyy-MM-dd');
              if (colUrutan > 0) sheet.getRange(i + 1, colUrutan).setValue(Number(payload.urutan || 1));
              if (colMulai > 0) sheet.getRange(i + 1, colMulai).setValue(finalMulai);
              if (colSelesai > 0) sheet.getRange(i + 1, colSelesai).setValue(finalSelesai);
              if (colStatus > 0) sheet.getRange(i + 1, colStatus).setValue('AKTIF');
              break;
            }
          }
        });
        return jsonResponse({ status: 'success' });
      }

      if (action === 'admin_addPengumuman') {
        if (role !== 'Admin_1') return jsonResponse({ status: 'error', message: 'Hanya Admin 1 yang berwenang.' });
        const id = 'INF-' + new Date().getTime();
        const tgl = Utilities.formatDate(new Date(), TIMEZONE, 'dd MMM yyyy');
        withScriptLock(function () {
          getOrCreateSheet('Pengumuman').appendRow([id, tgl, String(payload.judul).trim(), String(payload.kategori || 'Info Pengurus').trim(), String(payload.isi).trim(), 'AKTIF']);
        });
        return jsonResponse({ status: 'success', id: id });
      }

      if (action === 'admin_addMengenang') {
        if (role !== 'Admin_1') return jsonResponse({ status: 'error', message: 'Hanya Admin 1 yang berwenang.' });
        const d = payload.data || {};
        if (!d.nama || !String(d.nama).trim()) {
          return jsonResponse({ status: 'error', message: 'Nama anggota yang dikenang wajib diisi.' });
        }
        const id = 'MNG-' + new Date().getTime();
        let fotoUrl = sanitizeHttpUrl(d.fotoUrl || '');
        if (isBase64Image(d.fotoBase64)) {
          const up = uploadFileToGithub('mengenang/' + id + '.webp', stripBase64Prefix(d.fotoBase64), 'Foto mengenang ' + sanitizeCommitText(d.nama));
          fotoUrl = up.cdnUrl;
        }
        const tglCreated = Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd');
        withScriptLock(function () {
          const sheet = getOrCreateSheet('Mengenang_Wafat');
          const nextRow = sheet.getLastRow() + 1;
          sheet.getRange(nextRow, 5).setNumberFormat('@');
          sheet.getRange(nextRow, 1, 1, 8).setValues([[
            id,
            tglCreated,
            String(d.nama || '').trim(),
            String(d.keterangan || '').trim(),
            String(d.tanggalWafat || '').trim(),
            String(d.tempatMakam || '').trim(),
            String(d.pesanDoa || '').trim(),
            fotoUrl
          ]]);
        });
        return jsonResponse({ status: 'success', id: id, fotoUrl: fotoUrl, message: 'Data mengenang berhasil ditambahkan.' });
      }

      if (action === 'admin_editMengenang') {
        if (role !== 'Admin_1') return jsonResponse({ status: 'error', message: 'Hanya Admin 1 yang berwenang.' });
        const d = payload.data || {};
        if (!payload.id) return jsonResponse({ status: 'error', message: 'ID data tidak ditemukan.' });
        const updates = {};
        if (d.nama !== undefined) updates.Nama = String(d.nama).trim();
        if (d.keterangan !== undefined) updates.Keterangan = String(d.keterangan).trim();
        if (d.tanggalWafat !== undefined) updates.Tanggal_Wafat = String(d.tanggalWafat).trim();
        if (d.tempatMakam !== undefined) updates.Tempat_Makam = String(d.tempatMakam).trim();
        if (d.pesanDoa !== undefined) updates.Pesan_Doa = String(d.pesanDoa).trim();
        let fotoUrl;
        if (d.removeFoto) {
          updates.Foto_URL = '';
          fotoUrl = '';
        } else if (isBase64Image(d.fotoBase64)) {
          const up = uploadFileToGithub('mengenang/' + payload.id + '-' + new Date().getTime() + '.webp', stripBase64Prefix(d.fotoBase64), 'Update foto mengenang ' + sanitizeCommitText(d.nama || payload.id));
          updates.Foto_URL = up.cdnUrl;
          fotoUrl = up.cdnUrl;
        }
        withScriptLock(function () {
          updateRowById('Mengenang_Wafat', payload.id, updates);
        });
        return jsonResponse({ status: 'success', fotoUrl: fotoUrl, message: 'Data mengenang berhasil diperbarui.' });
      }

      if (action === 'admin_saveConfig') {
        const admin1Keys = [
          'banner_slot_count', 'tarif_15', 'tarif_30', 'tarif_60', 'wa_pengurus', 'marquee_text',
          'market_connect_enabled', 'market_connect_title', 'market_connect_links',
          'mengenang_enabled', 'mengenang_title', 'mengenang_subtitle'
        ];
        const admin2Keys = [
          'app_mode', 'app_title', 'app_tagline', 'intro_logo_shape', 'intro_logo',
          'max_etalase_count', 'marquee_text', 'footer_copyright', 'footer_subtext',
          'about_community_title', 'about_community_story', 'about_community_region',
          'partner_offer_enabled', 'partner_offer_title', 'partner_annual_fee',
          'partner_offer_summary', 'partner_offer_benefits', 'partner_contract_text', 'partner_wa_tim_app',
          'market_connect_enabled', 'market_connect_title', 'market_connect_links',
          'mengenang_enabled', 'mengenang_title', 'mengenang_subtitle',
          'pwa_install_enabled'
        ];
        const allowedKeys = role === 'Admin_1' ? admin1Keys : (role === 'Admin_2' ? admin2Keys : []);
        const incoming = payload.configs || {};
        const filteredCfg = {};
        Object.keys(incoming).forEach(function (k) {
          if (allowedKeys.indexOf(k) >= 0) filteredCfg[k] = String(incoming[k]);
        });
        if (role === 'Admin_2' && isBase64Image(payload.introLogoBase64)) {
          const upLogo = uploadFileToGithub('logo/intro-logo-' + new Date().getTime() + '.webp', stripBase64Prefix(payload.introLogoBase64), 'Update logo intro');
          filteredCfg.intro_logo = upLogo.cdnUrl;
        }
        withScriptLock(function () { saveConfigBulk(filteredCfg); });
        return jsonResponse({ status: 'success', config: getConfigMap() });
      }
    }

    return jsonResponse({ status: 'error', message: 'Aksi POST tidak dikenali.' });
  } catch (err) {
    return jsonResponse({ status: 'error', message: err.message || String(err) });
  }
}

function processEtalaseUploads(alumniId, items, maxCount) {
  if (!Array.isArray(items)) return [];
  const out = [];
  for (let i = 0; i < Math.min(items.length, maxCount); i++) {
    const it = items[i] || {};
    const judul = String(it.judul || '').trim();
    const deskripsi = String(it.deskripsi || '').trim();
    let gambarUrl = sanitizeHttpUrl(it.gambarUrl || '');
    if (isBase64Image(it.gambarBase64)) {
      const up = uploadFileToGithub(
        'brosur/' + alumniId + '-item-' + (i + 1) + '-' + new Date().getTime() + '.webp',
        stripBase64Prefix(it.gambarBase64),
        'Etalase usaha ' + sanitizeCommitText(judul || alumniId)
      );
      gambarUrl = up.cdnUrl;
    }
    if (judul || deskripsi || gambarUrl) {
      out.push({ judul: judul, deskripsi: deskripsi, gambarUrl: gambarUrl });
    }
  }
  return out;
}

function uploadFileToGithub(repoPath, base64Content, commitMessage) {
  const cfg = getGithubSettings();
  if (!cfg.owner || !cfg.repo || !cfg.token) {
    throw new Error('Script Properties GITHUB_OWNER, GITHUB_REPO, dan GITHUB_TOKEN belum diatur.');
  }
  if (base64Content.length * 0.75 > MAX_UPLOAD_BYTES) {
    throw new Error('Ukuran gambar melebihi batas maksimum 1.5 MB.');
  }
  const cleanPath = String(repoPath).replace(/^\/+/, '');
  const apiUrl = 'https://api.github.com/repos/' + encodeURIComponent(cfg.owner) + '/' + encodeURIComponent(cfg.repo) + '/contents/' + cleanPath;
  const headers = {
    Authorization: 'Bearer ' + cfg.token,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'GAS-Alumni-Connect'
  };
  let existingSha = '';
  const checkRes = UrlFetchApp.fetch(apiUrl + '?ref=' + encodeURIComponent(cfg.branch), { method: 'get', headers: headers, muteHttpExceptions: true });
  if (checkRes.getResponseCode() === 200) existingSha = JSON.parse(checkRes.getContentText()).sha || '';

  const body = { message: commitMessage || ('Upload ' + cleanPath), content: base64Content, branch: cfg.branch };
  if (existingSha) body.sha = existingSha;

  const putRes = UrlFetchApp.fetch(apiUrl, { method: 'put', contentType: 'application/json', headers: headers, payload: JSON.stringify(body), muteHttpExceptions: true });
  const code = putRes.getResponseCode();
  const resText = putRes.getContentText();
  if (code !== 200 && code !== 201) throw new Error('Gagal upload ke GitHub (HTTP ' + code + '): ' + resText);
  const resJson = JSON.parse(resText);
  const finalPath = (resJson.content && resJson.content.path) ? resJson.content.path : cleanPath;
  return {
    path: finalPath,
    downloadUrl: resJson.content ? resJson.content.download_url : '',
    cdnUrl: 'https://cdn.jsdelivr.net/gh/' + cfg.owner + '/' + cfg.repo + '@' + cfg.branch + '/' + finalPath
  };
}

function getGithubSettings() {
  const props = PropertiesService.getScriptProperties();
  return {
    owner: props.getProperty('GITHUB_OWNER') || '',
    repo: props.getProperty('GITHUB_REPO') || '',
    branch: props.getProperty('GITHUB_BRANCH') || 'main',
    token: props.getProperty('GITHUB_TOKEN') || ''
  };
}

function getAllAppData() {
  const alumniRaw = getSheetObjects('Data_Alumni');
  const approvedAlumni = alumniRaw
    .filter(function (r) { return String(r.Status).toUpperCase() === 'APPROVED'; })
    .map(function (r) {
      const clean = normalizeAlumniRow(r);
      delete clean.Alamat_Privat;
      delete clean.Pin_Profil;
      if (String(clean.Izin_WA).toUpperCase() !== 'TRUE') clean.No_WA = '';
      if (String(clean.Izin_Sosmed).toUpperCase() !== 'TRUE') clean.Link_Sosmed = '';
      if (String(clean.Izin_Web).toUpperCase() !== 'TRUE') clean.Link_Web = '';
      return clean;
    });

  const pendingCount = alumniRaw.filter(function (r) { return String(r.Status).toUpperCase() === 'PENDING'; }).length;
  const todayStr = Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd');
  const activeBanners = getSheetObjects('Banner_Slider')
    .map(normalizeBannerRow)
    .filter(function (b) {
      return (
        String(b.Status).toUpperCase() === 'AKTIF' &&
        (!b.Tgl_Mulai || b.Tgl_Mulai <= todayStr) &&
        (!b.Tgl_Selesai || b.Tgl_Selesai >= todayStr)
      );
    })
    .sort(function (a, b) {
      var aDate = a.Tgl_Mulai || '9999-12-31';
      var bDate = b.Tgl_Mulai || '9999-12-31';
      if (aDate !== bDate) return aDate < bDate ? -1 : 1;
      var aOrd = Number(a.Urutan || 99);
      var bOrd = Number(b.Urutan || 99);
      if (aOrd !== bOrd) return aOrd - bOrd;
      return String(a.ID || '').localeCompare(String(b.ID || ''));
    });

  return {
    status: 'success',
    stats: { totalAlumni: approvedAlumni.length, pendingCount: pendingCount, onlineCount: countOnlineUsers() },
    config: getConfigMap(),
    banners: activeBanners,
    alumni: approvedAlumni,
    pengumuman: getSheetObjects('Pengumuman').filter(function (p) { return String(p.Status).toUpperCase() === 'AKTIF'; }).reverse(),
    saran: getSheetObjects('Kotak_Saran').filter(function (s) { return String(s.Status_Tampil).toUpperCase() === 'TAMPIL'; }).reverse(),
    mengenang: getSheetObjects('Mengenang_Wafat').map(normalizeMengenangRow).reverse()
  };
}

function withScriptLock(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function getOrCreateSheet(name) {
  let sheet = SS.getSheetByName(name);
  if (!sheet) {
    sheet = SS.insertSheet(name);
    if (SHEET_SCHEMAS[name]) sheet.appendRow(SHEET_SCHEMAS[name]);
  }
  return sheet;
}

function getSheetObjects(name) {
  const sheet = SS.getSheetByName(name);
  if (!sheet) return [];
  const data = sheet.getDataRange().getValues();
  if (data.length < 2) return [];
  const headers = data[0];
  return data.slice(1).map(function (row) {
    const obj = {};
    headers.forEach(function (h, idx) { obj[h] = row[idx]; });
    return obj;
  });
}

function getConfigMap() {
  const rows = getSheetObjects('App_Config');
  const map = {};
  rows.forEach(function (r) { if (r.Key) map[String(r.Key)] = String(r.Value === undefined || r.Value === null ? '' : r.Value); });
  return map;
}

function normalizeBannerRow(b) {
  const copy = Object.assign({}, b);
  copy.Tgl_Mulai = formatDateCell(b.Tgl_Mulai);
  copy.Tgl_Selesai = formatDateCell(b.Tgl_Selesai);
  return copy;
}

function formatDateCell(val) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, TIMEZONE, 'yyyy-MM-dd');
  }
  return String(val).trim();
}

function formatTextColumnsOnSheet(sheet) {
  if (!sheet || sheet.getLastColumn() === 0) return;
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const maxRows = Math.max(sheet.getMaxRows() - 1, 1);
  headers.forEach(function (h, idx) {
    if (TEXT_COLUMNS.indexOf(h) >= 0) {
      sheet.getRange(2, idx + 1, maxRows, 1).setNumberFormat('@');
    }
  });
}

function normalizeKelasCell(val, isKelas1) {
  if (val === null || val === undefined || val === '') return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    const day = Number(Utilities.formatDate(val, TIMEZONE, 'd'));
    const month = Number(Utilities.formatDate(val, TIMEZONE, 'M'));
    if (isKelas1) return '1-' + (day === 1 ? month : day);
    return day + '-' + month;
  }
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) {
    const parsed = new Date(s);
    if (!isNaN(parsed.getTime())) {
      const day = Number(Utilities.formatDate(parsed, TIMEZONE, 'd'));
      const month = Number(Utilities.formatDate(parsed, TIMEZONE, 'M'));
      if (isKelas1) return '1-' + (day === 1 ? month : day);
      return day + '-' + month;
    }
  }
  return s;
}

function normalizeAlumniRow(r) {
  const copy = Object.assign({}, r);
  copy.Kelas_1 = normalizeKelasCell(r.Kelas_1, true);
  copy.Kelas_2 = normalizeKelasCell(r.Kelas_2, false);
  copy.Kelas_3 = normalizeKelasCell(r.Kelas_3, false);
  return copy;
}

function normalizeMengenangRow(r) {
  const copy = Object.assign({}, r);
  copy.Tanggal_Wafat = formatDateCell(r.Tanggal_Wafat);
  copy.Timestamp = formatDateCell(r.Timestamp);
  return copy;
}

function updateRowById(sheetName, id, fieldUpdates) {
  const sheet = getOrCreateSheet(sheetName);
  const data = sheet.getDataRange().getValues();
  if (data.length < 2) return;
  const headers = data[0];
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(id)) {
      Object.keys(fieldUpdates).forEach(function (fieldName) {
        const colIndex = headers.indexOf(fieldName) + 1;
        if (colIndex > 0) {
          const cell = sheet.getRange(i + 1, colIndex);
          if (TEXT_COLUMNS.indexOf(fieldName) >= 0) cell.setNumberFormat('@');
          cell.setValue(fieldUpdates[fieldName]);
        }
      });
      break;
    }
  }
}

function deleteRowById(sheetName, id) {
  const sheet = SS.getSheetByName(sheetName);
  if (!sheet) return;
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(id)) { sheet.deleteRow(i + 1); break; }
  }
}

function saveConfigBulk(configs) {
  const sheet = getOrCreateSheet('App_Config');
  const data = sheet.getDataRange().getValues();
  Object.keys(configs).forEach(function (k) {
    let updated = false;
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(k)) { sheet.getRange(i + 1, 2).setValue(configs[k]); updated = true; break; }
    }
    if (!updated) sheet.appendRow([k, configs[k]]);
  });
}

function updateHeartbeat(sessionId) {
  const sheet = getOrCreateSheet('Active_Users');
  const data = sheet.getDataRange().getValues();
  const now = new Date().getTime();
  const staleCutoff = now - (10 * 60 * 1000);
  let found = false;
  for (let i = data.length - 1; i >= 1; i--) {
    if (String(data[i][0]) === sessionId) { sheet.getRange(i + 1, 2).setValue(now); found = true; }
    else if (Number(data[i][1] || 0) < staleCutoff) { sheet.deleteRow(i + 1); }
  }
  if (!found) sheet.appendRow([sessionId, now]);
}

function countOnlineUsers() {
  const sheet = SS.getSheetByName('Active_Users');
  if (!sheet) return 1;
  const data = sheet.getDataRange().getValues();
  const cutoff = new Date().getTime() - (3 * 60 * 1000);
  let count = 0;
  for (let i = 1; i < data.length; i++) { if (Number(data[i][1] || 0) >= cutoff) count++; }
  return Math.max(count, 1);
}

function verifyAdminPin(role, pin) {
  return getSheetObjects('Admin_Users').some(function (a) { return String(a.Role) === String(role) && String(a.Pin) === String(pin); });
}

function stripBase64Prefix(str) { const s = String(str || '').trim(); const idx = s.indexOf(','); return idx >= 0 ? s.substring(idx + 1) : s; }
function isBase64Image(str) { return String(str || '').trim().indexOf('data:image/') === 0; }
function sanitizeHttpUrl(url) { const s = String(url || '').trim(); return /^https?:\/\//i.test(s) ? s : ''; }
function sanitizePhone(phone) { return String(phone || '').replace(/[^0-9]/g, '').slice(0, 16); }
function sanitizePin(pin) { return String(pin || '').replace(/[^0-9]/g, '').slice(0, 8); }
function sanitizeSessionId(sid) { return String(sid || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48); }
function sanitizeCommitText(txt) { return String(txt || 'asset').replace(/[\r\n]+/g, ' ').trim().slice(0, 60); }
function jsonResponse(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
