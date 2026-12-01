import type { Json } from "@/types";

type Nilai = string | number | null | string[];

const normal = (n: Nilai): Nilai => (Array.isArray(n) ? [...n].sort((a, b) => a.localeCompare(b, "id")) : n);
const sama = (a: Nilai, b: Nilai): boolean => JSON.stringify(normal(a)) === JSON.stringify(normal(b));

/** Hanya kolom yang berubah: { kolom: { lama, baru } }. Susunan daftar tidak dianggap perubahan. */
export function bandingkan(lama: Record<string, Nilai>, baru: Record<string, Nilai>): { [kolom: string]: Json } {
  const hasil: { [kolom: string]: Json } = {};
  for (const kolom of Object.keys(baru)) {
    const l = lama[kolom] ?? null;
    const b = baru[kolom] ?? null;
    if (!sama(l, b)) hasil[kolom] = { lama: l, baru: b };
  }
  return hasil;
}
