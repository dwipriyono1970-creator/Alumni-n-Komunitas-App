import React, { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface PWAInstallButtonProps {
  compact?: boolean;
  variant?: 'primary' | 'outline';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  variant = 'outline',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const baseClass =
    variant === 'primary'
      ? 'bg-teal-800 hover:bg-teal-900 text-white border border-transparent'
      : 'border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-stone-50 dark:hover:bg-zinc-800 text-stone-800 dark:text-zinc-100';

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`cursor-pointer inline-flex items-center justify-center gap-2 min-h-[44px] rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${baseClass} ${
          compact ? 'px-4' : 'w-full px-4'
        }`}
      >
        <Download className="w-4 h-4" />
        <span>Pasang App</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={`cursor-pointer inline-flex items-center justify-center gap-2 min-h-[44px] rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${baseClass} ${
          compact ? 'px-4' : 'w-full px-4'
        }`}
      >
        <Download className={`w-4 h-4 ${variant === 'primary' ? 'text-white' : 'text-teal-700 dark:text-teal-400'}`} />
        <span>Pasang App</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/70 backdrop-blur-xs p-4"
          onClick={() => setShowGuide(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-stone-900 dark:text-white">
                  Pasang App di Ponsel Anda
                </h3>
                <p className="text-xs text-stone-500 dark:text-zinc-400 mt-1">
                  Buka direktori alumni lebih cepat langsung dari layar utama ponsel.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Tutup panduan pemasangan"
                className="cursor-pointer min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-stone-500 hover:bg-stone-100 dark:hover:bg-zinc-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-sm text-stone-700 dark:text-zinc-300 list-decimal list-inside">
                <li>
                  Ketuk ikon{' '}
                  <strong className="inline-flex items-center gap-1">
                    <Share className="w-3.5 h-3.5 inline" /> Bagikan
                  </strong>{' '}
                  di bagian bawah Safari.
                </li>
                <li>
                  Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama</strong>.
                </li>
                <li>
                  Ketuk <strong>Tambah</strong> untuk memasang App.
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-sm text-stone-700 dark:text-zinc-300 list-decimal list-inside">
                <li>Ketuk menu titik tiga di pojok kanan atas browser Anda.</li>
                <li>
                  Pilih <strong>Pasang Aplikasi</strong> atau <strong>Tambahkan ke Layar Utama</strong>.
                </li>
                <li>Konfirmasi agar ikon App Alumni muncul di layar utama ponsel.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="cursor-pointer w-full min-h-[44px] rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-sm font-semibold transition-colors"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 lg:bottom-5 left-4 z-40 inline-flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Sedang Offline — Menampilkan data tersimpan</span>
    </div>
  );
};
