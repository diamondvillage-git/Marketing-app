import "server-only";

/**
 * Pembatas percobaan login sederhana, disimpan di memori proses server.
 * Keterbatasan: di Vercel (serverless) memori tidak dibagi antar instance dan hilang saat instance
 * berganti, jadi ini hanya lapisan tambahan. Pembatas utama tetap rate limit bawaan Supabase Auth.
 */
const MAKS_GAGAL = 5;
const JENDELA_MS = 15 * 60 * 1000;
const BATAS_UKURAN_MAP = 5000;

type Catatan = { jumlah: number; kedaluwarsa: number };
const catatan = new Map<string, Catatan>();

function bersihkan(sekarang: number): void {
  if (catatan.size < 500) return;
  for (const [kunci, nilai] of catatan) {
    if (nilai.kedaluwarsa <= sekarang) catatan.delete(kunci);
  }
  if (catatan.size > BATAS_UKURAN_MAP) catatan.clear();
}

export function sedangDibatasi(kunci: string, sekarang: number = Date.now()): boolean {
  const c = catatan.get(kunci);
  if (!c) return false;
  if (c.kedaluwarsa <= sekarang) {
    catatan.delete(kunci);
    return false;
  }
  return c.jumlah >= MAKS_GAGAL;
}

export function catatGagal(kunci: string, sekarang: number = Date.now()): void {
  bersihkan(sekarang);
  const c = catatan.get(kunci);
  if (!c || c.kedaluwarsa <= sekarang) {
    catatan.set(kunci, { jumlah: 1, kedaluwarsa: sekarang + JENDELA_MS });
    return;
  }
  c.jumlah += 1;
}

export function resetGagal(kunci: string): void {
  catatan.delete(kunci);
}
