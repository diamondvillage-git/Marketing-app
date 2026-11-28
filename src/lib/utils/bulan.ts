export const NAMA_BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
] as const;

export const NAMA_BULAN_SINGKAT = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
] as const;

/** Bulan 1-12 -> "Januari". Di luar rentang -> "-". */
export function namaBulan(bulan: number): string {
  return NAMA_BULAN[bulan - 1] ?? "-";
}

export function namaBulanSingkat(bulan: number): string {
  return NAMA_BULAN_SINGKAT[bulan - 1] ?? "-";
}

/** Contoh: (2026, 11) -> "November 2026" */
export function labelBulanTahun(tahun: number, bulan: number): string {
  return `${namaBulan(bulan)} ${tahun}`;
}

/** Opsi untuk dropdown bulan: [{ value: 1, label: "Januari" }, ...] */
export function opsiBulan(): { value: number; label: string }[] {
  return NAMA_BULAN.map((label, i) => ({ value: i + 1, label }));
}

/** Opsi tahun, mis. dari tahun ini mundur `mundur` tahun dan maju `maju` tahun. */
export function opsiTahun(tahunAcuan: number, mundur = 3, maju = 1): number[] {
  const hasil: number[] = [];
  for (let t = tahunAcuan + maju; t >= tahunAcuan - mundur; t--) hasil.push(t);
  return hasil;
}
