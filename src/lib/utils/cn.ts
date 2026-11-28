/** Gabungkan nama class secara kondisional (pengganti sederhana untuk clsx). */
export type ClassValue = string | false | null | undefined;

export function cn(...kelas: ClassValue[]): string {
  return kelas.filter(Boolean).join(" ");
}
