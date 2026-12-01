import "server-only";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { LampiranItem } from "@/types";
import type { KlienServer } from "./log";
import type { EvaluasiItem, PengajuanItem } from "./tipe";

/** Semua kueri berjalan sebagai marketing yang login (RLS berlaku). Kolom dipilih seperlunya. */
export const SELECT_PENGAJUAN =
  "id, tahun, bulan, periode, dana_diajukan, perumahan, media, media_lainnya, created_at, updated_at" as const;
export const SELECT_EVALUASI =
  "id, pengajuan_id, tahun, bulan, periode, dana_tersisa, perumahan, media, media_lainnya, lampiran, created_at, updated_at" as const;

const BATAS_RIWAYAT = 120; // 5 tahun lebih (2 periode per bulan)

type BarisPengajuan = Omit<PengajuanItem, "dana_diajukan"> & { dana_diajukan: number | string };
type BarisEvaluasi = Omit<EvaluasiItem, "dana_tersisa" | "lampiran"> & { dana_tersisa: number | string; lampiran: LampiranItem[] | null };

export function normalisasiPengajuan(p: BarisPengajuan): PengajuanItem {
  return { ...p, dana_diajukan: Number(p.dana_diajukan) };
}

export function normalisasiEvaluasi(e: BarisEvaluasi): EvaluasiItem {
  return { ...e, dana_tersisa: Number(e.dana_tersisa), lampiran: Array.isArray(e.lampiran) ? e.lampiran : [] };
}

/** Nama perumahan aktif, urut abjad. */
export async function namaPerumahanAktif(supabase: KlienServer): Promise<string[]> {
  const { data, error } = await supabase.from("perumahan").select("nama").eq("aktif", true).order("nama");
  if (error) throw new Error(`Gagal memuat daftar perumahan: ${error.message}`);
  return data.map((p) => p.nama);
}

export async function ambilPerumahanAktif(): Promise<string[]> {
  await connection();
  return namaPerumahanAktif(await createClient());
}

export async function ambilRiwayatPengajuan(marketingId: string): Promise<PengajuanItem[]> {
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pengajuan_dana")
    .select(SELECT_PENGAJUAN)
    .eq("marketing_id", marketingId)
    .order("tahun", { ascending: false })
    .order("bulan", { ascending: false })
    .order("periode", { ascending: false })
    .limit(BATAS_RIWAYAT);
  if (error) throw new Error(`Gagal memuat riwayat pengajuan: ${error.message}`);
  return data.map(normalisasiPengajuan);
}

export async function ambilRiwayatEvaluasi(marketingId: string): Promise<EvaluasiItem[]> {
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("evaluasi_dana")
    .select(SELECT_EVALUASI)
    .eq("marketing_id", marketingId)
    .order("tahun", { ascending: false })
    .order("bulan", { ascending: false })
    .order("periode", { ascending: false })
    .limit(BATAS_RIWAYAT);
  if (error) throw new Error(`Gagal memuat riwayat evaluasi: ${error.message}`);
  return data.map(normalisasiEvaluasi);
}
