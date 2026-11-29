import type { TahunBulanPeriode, VRekapRow } from "@/types";

/** Fungsi murni (tanpa akses database) untuk angka dashboard admin, supaya mudah diuji. */

export type BarisRekap = Pick<
  VRekapRow,
  | "marketing_id"
  | "nama_marketing"
  | "tahun"
  | "bulan"
  | "periode"
  | "dana_diajukan"
  | "dana_tersisa"
  | "dana_terpakai"
  | "media"
  | "evaluasi_id"
>;
export type MarketingAktif = { id: string; nama_marketing: string };

export type Ringkasan = {
  marketingAktif: number;
  sudahMengajukan: number;
  belumMengajukan: number;
  sudahEvaluasi: number;
  belumEvaluasi: number;
  totalDiajukan: number;
  totalTersisa: number;
  totalTerpakai: number;
  /** Dana diajukan HANYA dari pengajuan yang sudah dievaluasi: penyebut persentase serapan. */
  diajukanTerevaluasi: number;
};

const angka = (n: number | null | undefined): number => (n === null || n === undefined ? 0 : Number(n) || 0);
const jumlah = (daftar: number[]): number => daftar.reduce((a, b) => a + b, 0);
const sudahDievaluasi = (b: BarisRekap): boolean => b.evaluasi_id !== null;

export function barisPeriode(baris: BarisRekap[], p: TahunBulanPeriode): BarisRekap[] {
  return baris.filter((b) => b.tahun === p.tahun && b.bulan === p.bulan && b.periode === p.periode);
}

/**
 * Hitungan status (sudah/belum) hanya untuk marketing AKTIF. Total uang menjumlahkan semua pengajuan
 * periode itu, termasuk dari marketing yang kini nonaktif, karena dananya tetap nyata.
 */
export function hitungRingkasan(aktif: MarketingAktif[], baris: BarisRekap[]): Ringkasan {
  const idAktif = new Set(aktif.map((a) => a.id));
  const mengajukan = new Set(baris.filter((b) => idAktif.has(b.marketing_id)).map((b) => b.marketing_id));
  const mengevaluasi = new Set(
    baris.filter((b) => idAktif.has(b.marketing_id) && sudahDievaluasi(b)).map((b) => b.marketing_id),
  );
  const terevaluasi = baris.filter(sudahDievaluasi);

  return {
    marketingAktif: aktif.length,
    sudahMengajukan: mengajukan.size,
    belumMengajukan: aktif.length - mengajukan.size,
    sudahEvaluasi: mengevaluasi.size,
    belumEvaluasi: aktif.length - mengevaluasi.size,
    totalDiajukan: jumlah(baris.map((b) => angka(b.dana_diajukan))),
    totalTersisa: jumlah(terevaluasi.map((b) => angka(b.dana_tersisa))),
    totalTerpakai: jumlah(terevaluasi.map((b) => angka(b.dana_terpakai))),
    diajukanTerevaluasi: jumlah(terevaluasi.map((b) => angka(b.dana_diajukan))),
  };
}

/** Nilai 0..1; 0 bila belum ada evaluasi. */
export function hitungSerapan(r: Ringkasan): number {
  return r.diajukanTerevaluasi > 0 ? r.totalTerpakai / r.diajukanTerevaluasi : 0;
}

export type TitikBatang = { nama: string; diajukan: number; terpakai: number; sudahEvaluasi: boolean };

/** Per marketing yang mengajukan pada periode ini; terbesar dulu. Terpakai = 0 bila belum dievaluasi. */
export function dataBatang(baris: BarisRekap[]): TitikBatang[] {
  return baris
    .map((b) => ({
      nama: b.nama_marketing,
      diajukan: angka(b.dana_diajukan),
      terpakai: sudahDievaluasi(b) ? angka(b.dana_terpakai) : 0,
      sudahEvaluasi: sudahDievaluasi(b),
    }))
    .sort((a, b) => b.diajukan - a.diajukan || a.nama.localeCompare(b.nama, "id"));
}

export type IrisanMedia = { nama: string; jumlah: number };

/** Berapa pengajuan yang memakai tiap media pada periode ini (satu pengajuan bisa memakai beberapa media). */
export function komposisiMedia(baris: BarisRekap[]): IrisanMedia[] {
  const hitung = new Map<string, number>();
  for (const b of baris) {
    for (const media of new Set(b.media)) hitung.set(media, (hitung.get(media) ?? 0) + 1);
  }
  return Array.from(hitung, ([nama, jumlahPengajuan]) => ({ nama, jumlah: jumlahPengajuan })).sort(
    (a, b) => b.jumlah - a.jumlah || a.nama.localeCompare(b.nama, "id"),
  );
}

export type TitikTren = { periode: TahunBulanPeriode; diajukan: number; terpakai: number };

/** Total per periode, mengikuti urutan `daftarPeriode` (terlama ke terbaru). */
export function trenDana(baris: BarisRekap[], daftarPeriode: TahunBulanPeriode[]): TitikTren[] {
  return daftarPeriode.map((periode) => {
    const isi = barisPeriode(baris, periode);
    const terevaluasi = isi.filter(sudahDievaluasi);
    return {
      periode,
      diajukan: jumlah(isi.map((b) => angka(b.dana_diajukan))),
      terpakai: jumlah(terevaluasi.map((b) => angka(b.dana_terpakai))),
    };
  });
}

export type StatusMarketing = {
  id: string;
  nama: string;
  sudahMengajukan: boolean;
  sudahEvaluasi: boolean;
  diajukan: number | null;
  terpakai: number | null;
};

/** Satu baris per marketing aktif, urut nama. */
export function statusMarketing(aktif: MarketingAktif[], baris: BarisRekap[]): StatusMarketing[] {
  const perMarketing = new Map(baris.map((b) => [b.marketing_id, b]));
  return aktif
    .map((a) => {
      const b = perMarketing.get(a.id);
      return {
        id: a.id,
        nama: a.nama_marketing,
        sudahMengajukan: b !== undefined,
        sudahEvaluasi: b !== undefined && sudahDievaluasi(b),
        diajukan: b ? angka(b.dana_diajukan) : null,
        terpakai: b && sudahDievaluasi(b) ? angka(b.dana_terpakai) : null,
      };
    })
    .sort((a, b) => a.nama.localeCompare(b.nama, "id"));
}
