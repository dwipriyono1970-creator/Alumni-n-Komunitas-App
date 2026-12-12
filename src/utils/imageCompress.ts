export interface CompressedImageResult {
  dataUrl: string;
  originalKb: number;
  compressedKb: number;
  width: number;
  height: number;
}

/**
 * Mengompresi gambar di sisi browser menggunakan Canvas menjadi format WebP
 * agar ringan saat dikirim ke Google Apps Script -> GitHub -> jsDelivr CDN.
 */
export async function compressImageToWebP(
  file: File,
  maxWidth = 800,
  quality = 0.8
): Promise<CompressedImageResult> {
  const originalKb = Math.max(1, Math.round(file.size / 1024));

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        let targetW = img.width;
        let targetH = img.height;
        if (targetW > maxWidth) {
          targetH = Math.round((targetH * maxWidth) / targetW);
          targetW = maxWidth;
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context tidak tersedia.'));
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);

        let dataUrl = canvas.toDataURL('image/webp', quality);
        // Fallback JPEG jika browser lawas belum mendukung export image/webp
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }

        const base64Length = dataUrl.length - (dataUrl.indexOf(',') + 1);
        const compressedKb = Math.max(1, Math.round((base64Length * 0.75) / 1024));

        resolve({
          dataUrl,
          originalKb,
          compressedKb,
          width: targetW,
          height: targetH,
        });
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}
