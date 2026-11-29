/** Rentang Tahun-Bulan untuk Summary. Fungsi murni, tanpa ketergantungan lain. */
export type TahunBulan = { tahun: number; bulan: number };

export const MAKS_BULAN_RENTANG = 60;

export function bacaBulan(teks: string | undefined): TahunBulan | null {
  const cocok = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(teks ?? "");
  if (!cocok) return null;
  const tahun = Number(cocok[1]);
  return tahun >= 2020 && tahun <= 2100 ? { tahun, bulan: Number(cocok[2]) } : null;
}

export function keTeksBulan(b: TahunBulan): string {
  return `${b.tahun}-${String(b.bulan).padStart(2, "0")}`;
}

/** Nomor urut bulan (untuk membandingkan dan menghitung selisih). */
export function indeksBulan(b: TahunBulan): number {
  return b.tahun * 12 + (b.bulan - 1);
}

export function geserBulan(b: TahunBulan, selisih: number): TahunBulan {
  const idx = indeksBulan(b) + selisih;
  return { tahun: Math.floor(idx / 12), bulan: (idx % 12) + 1 };
}

/** Rentang valid: dari <= sampai dan tidak lebih dari MAKS_BULAN_RENTANG bulan. */
export function rentangValid(dari: TahunBulan, sampai: TahunBulan): boolean {
  const panjang = indeksBulan(sampai) - indeksBulan(dari) + 1;
  return panjang >= 1 && panjang <= MAKS_BULAN_RENTANG;
}

/** Rentang bawaan: 6 bulan berakhir di bulan `sekarang`. */
export function rentangBawaan(sekarang: TahunBulan): { dari: TahunBulan; sampai: TahunBulan } {
  return { dari: geserBulan(sekarang, -5), sampai: sekarang };
}

/**
 * Potongan filter PostgREST (untuk .or()) yang memilih baris dengan tahun+bulan di dalam rentang.
 * Hanya berisi angka, jadi aman disusun menjadi teks.
 */
export function filterRentangPostgrest(dari: TahunBulan, sampai: TahunBulan): string {
  if (dari.tahun === sampai.tahun) {
    return `and(tahun.eq.${dari.tahun},bulan.gte.${dari.bulan},bulan.lte.${sampai.bulan})`;
  }
  return [
    `and(tahun.eq.${dari.tahun},bulan.gte.${dari.bulan})`,
    `and(tahun.gt.${dari.tahun},tahun.lt.${sampai.tahun})`,
    `and(tahun.eq.${sampai.tahun},bulan.lte.${sampai.bulan})`,
  ].join(",");
}
