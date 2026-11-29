import "server-only";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { labelPeriodeSingkat, periodeTerakhir } from "@/lib/utils/periode";
import type { TahunBulanPeriode } from "@/types";
import {
  barisPeriode,
  dataBatang,
  hitungRingkasan,
  hitungSerapan,
  komposisiMedia,
  statusMarketing,
  trenDana,
  type BarisRekap,
} from "./dashboard-hitung";

export const JUMLAH_PERIODE_TREN = 6;

export type DataDashboard = {
  periode: TahunBulanPeriode;
  ringkasan: ReturnType<typeof hitungRingkasan>;
  serapan: number;
  batang: ReturnType<typeof dataBatang>;
  media: ReturnType<typeof komposisiMedia>;
  tren: { label: string; diajukan: number; terpakai: number }[];
  status: ReturnType<typeof statusMarketing>;
};

/**
 * Semua data dashboard untuk satu periode. Berjalan sebagai admin yang login (RLS berlaku).
 * Catatan: Supabase membatasi 1000 baris per permintaan; 6 periode x marketing masih jauh di bawahnya
 * (sampai sekitar 160 marketing).
 */
export async function ambilDashboard(periode: TahunBulanPeriode): Promise<DataDashboard> {
  await connection();
  const supabase = await createClient();

  const daftarTren = periodeTerakhir(JUMLAH_PERIODE_TREN, periode);
  // Hanya angka yang disusun di sini, jadi aman dipakai di filter .or().
  const filterPeriode = daftarTren
    .map((p) => `and(tahun.eq.${p.tahun},bulan.eq.${p.bulan},periode.eq.${p.periode})`)
    .join(",");

  const [aktif, rekap] = await Promise.all([
    supabase.from("profiles").select("id, nama_marketing").eq("role", "marketing").eq("aktif", true),
    supabase
      .from("v_rekap")
      .select("marketing_id, nama_marketing, tahun, bulan, periode, dana_diajukan, dana_tersisa, dana_terpakai, media, evaluasi_id")
      .or(filterPeriode),
  ]);
  if (aktif.error) throw new Error(`Gagal memuat marketing aktif: ${aktif.error.message}`);
  if (rekap.error) throw new Error(`Gagal memuat rekap: ${rekap.error.message}`);

  const semua: BarisRekap[] = rekap.data;
  const periodeIni = barisPeriode(semua, periode);
  const ringkasan = hitungRingkasan(aktif.data, periodeIni);

  return {
    periode,
    ringkasan,
    serapan: hitungSerapan(ringkasan),
    batang: dataBatang(periodeIni),
    media: komposisiMedia(periodeIni),
    tren: trenDana(semua, daftarTren).map((t) => ({
      label: labelPeriodeSingkat(t.periode),
      diajukan: t.diajukan,
      terpakai: t.terpakai,
    })),
    status: statusMarketing(aktif.data, periodeIni),
  };
}
