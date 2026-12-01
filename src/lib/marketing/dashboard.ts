import "server-only";
import { connection } from "next/server";
import { barisPeriode, komposisiMedia, trenDana, type BarisRekap, type IrisanMedia } from "@/lib/admin/dashboard-hitung";
import { createClient } from "@/lib/supabase/server";
import { labelPeriodeSingkat, periodeTerakhir } from "@/lib/utils/periode";
import type { TahunBulanPeriode } from "@/types";

export const JUMLAH_PERIODE_TREN = 6;

export type DataDashboardMarketing = {
  periode: TahunBulanPeriode;
  pengajuan: { diajukan: number } | null;
  evaluasi: { tersisa: number; terpakai: number } | null;
  /** 0..1; 0 bila belum dievaluasi. */
  serapan: number;
  tren: { label: string; diajukan: number; terpakai: number }[];
  media: IrisanMedia[];
};

/** Ringkasan pribadi untuk satu periode + tren dan media 6 periode terakhir. Hanya baris milik sendiri. */
export async function ambilDashboardMarketing(marketingId: string, periode: TahunBulanPeriode): Promise<DataDashboardMarketing> {
  await connection();
  const supabase = await createClient();

  const daftarTren = periodeTerakhir(JUMLAH_PERIODE_TREN, periode);
  // Hanya angka yang disusun di sini, jadi aman dipakai di filter .or().
  const filter = daftarTren.map((p) => `and(tahun.eq.${p.tahun},bulan.eq.${p.bulan},periode.eq.${p.periode})`).join(",");

  const { data, error } = await supabase
    .from("v_rekap")
    .select("marketing_id, nama_marketing, tahun, bulan, periode, dana_diajukan, dana_tersisa, dana_terpakai, media, evaluasi_id")
    .eq("marketing_id", marketingId)
    .or(filter);
  if (error) throw new Error(`Gagal memuat dashboard: ${error.message}`);

  const semua: BarisRekap[] = data;
  const ini = barisPeriode(semua, periode)[0];
  const diajukan = ini ? Number(ini.dana_diajukan) : 0;
  const dievaluasi = ini !== undefined && ini.evaluasi_id !== null;
  const terpakai = dievaluasi ? Number(ini.dana_terpakai ?? 0) : 0;

  return {
    periode,
    pengajuan: ini ? { diajukan } : null,
    evaluasi: dievaluasi ? { tersisa: Number(ini.dana_tersisa ?? 0), terpakai } : null,
    serapan: dievaluasi && diajukan > 0 ? terpakai / diajukan : 0,
    tren: trenDana(semua, daftarTren).map((t) => ({ label: labelPeriodeSingkat(t.periode), diajukan: t.diajukan, terpakai: t.terpakai })),
    media: komposisiMedia(semua),
  };
}
