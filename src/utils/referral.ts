const INCOMING_REF_KEY = 'alumni_connect_ref_code';
const OWN_REF_KEY = 'alumni_connect_my_ref_code';

export function sanitizeReferralCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 32);
}

/** Simpan kode referral yang dibawa dari link (?ref=KODE) agar tidak hilang saat pindah/tutup tab */
export function captureIncomingReferralFromUrl(): string {
  try {
    const ref = new URLSearchParams(window.location.search).get('ref');
    if (!ref) return '';
    const clean = sanitizeReferralCode(ref);
    if (!clean) return '';
    sessionStorage.setItem(INCOMING_REF_KEY, clean);
    localStorage.setItem(INCOMING_REF_KEY, clean);
    return clean;
  } catch {
    return '';
  }
}

/** Ambil kode referral masuk untuk mengisi otomatis formulir Kerjasama */
export function getIncomingReferralCode(): string {
  try {
    const fromSession = sessionStorage.getItem(INCOMING_REF_KEY) || '';
    if (fromSession) return sanitizeReferralCode(fromSession);
    const fromLocal = localStorage.getItem(INCOMING_REF_KEY) || '';
    return sanitizeReferralCode(fromLocal);
  } catch {
    return '';
  }
}

/** Simpan kode referral milik pengguna sendiri agar otomatis ikut saat klik Bagikan */
export function saveMyReferralCode(code: string): string {
  const clean = sanitizeReferralCode(code);
  try {
    if (clean) {
      localStorage.setItem(OWN_REF_KEY, clean);
    } else {
      localStorage.removeItem(OWN_REF_KEY);
    }
  } catch {
    // ignore
  }
  return clean;
}

export function getMyReferralCode(): string {
  try {
    return sanitizeReferralCode(localStorage.getItem(OWN_REF_KEY) || '');
  } catch {
    return '';
  }
}

/** Kode referral aktif yang otomatis ditempelkan pada link Bagikan (prioritas: kode milik sendiri, lalu kode masuk) */
export function getActiveShareReferralCode(): string {
  return getMyReferralCode() || getIncomingReferralCode();
}

export function buildReferralShareUrl(extraParams?: Record<string, string>, explicitRef?: string): string {
  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams();
  if (extraParams) {
    for (const [k, v] of Object.entries(extraParams)) {
      if (v) params.set(k, v);
    }
  }
  const ref = sanitizeReferralCode(explicitRef ?? getActiveShareReferralCode());
  if (ref) {
    params.set('ref', ref);
  }
  const qs = params.toString();
  return qs ? `${baseUrl}?${qs}` : baseUrl;
}
