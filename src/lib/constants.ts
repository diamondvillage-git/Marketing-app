/** Konstanta bersama. Ubah di sini, jangan menulis ulang angka/teks yang sama di banyak tempat. */

export const ZONA_WAKTU = "Asia/Jakarta";
export const DOMAIN_EMAIL_INTERNAL = "marketing.app";

export const BUCKET_AVATAR = "avatar";
export const BUCKET_LAMPIRAN = "lampiran-evaluasi";

export const MEDIA_OPSI = ["Meta Ads", "TikTok Ads", "Google Ads"] as const;
export const MEDIA_LAINNYA_LABEL = "Lainnya";

export const LAMPIRAN_MAKS_UKURAN = 5 * 1024 * 1024; // 5 MB per file
export const LAMPIRAN_MAKS_JUMLAH = 10;
export const LAMPIRAN_TIPE_DIIZINKAN: Record<string, string> = {
  "image/jpeg": "JPG",
  "image/png": "PNG",
  "application/pdf": "PDF",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "DOCX",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "XLSX",
};

export const AVATAR_MAKS_UKURAN = 1 * 1024 * 1024; // 1 MB setelah dikompres di client
export const SIGNED_URL_DETIK = 60 * 60;

/** Warna grafik (recharts) — merujuk CSS variable di globals.css. */
export const WARNA_GRAFIK = [
  "var(--color-navy)",
  "var(--color-gold)",
  "var(--color-navy-500)",
  "var(--color-gold-dark)",
  "var(--color-navy-300)",
] as const;
