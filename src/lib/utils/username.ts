import { DOMAIN_EMAIL_INTERNAL } from "@/lib/constants";

/**
 * Aturan username (asumsi, bisa diubah): 3-30 karakter, huruf kecil, angka, titik, strip, garis bawah.
 * Dipakai untuk membuat email internal username@marketing.app.
 */
export const POLA_USERNAME = /^[a-z0-9._-]{3,30}$/;

export function normalisasiUsername(username: string): string {
  return username.trim().toLowerCase();
}

export function usernameValid(username: string): boolean {
  return POLA_USERNAME.test(normalisasiUsername(username));
}

export function usernameKeEmail(username: string): string {
  return `${normalisasiUsername(username)}@${DOMAIN_EMAIL_INTERNAL}`;
}

export function emailKeUsername(email: string): string {
  const akhiran = `@${DOMAIN_EMAIL_INTERNAL}`;
  const huruf = email.toLowerCase();
  return huruf.endsWith(akhiran) ? huruf.slice(0, -akhiran.length) : huruf;
}
