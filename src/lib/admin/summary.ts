import "server-only";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { LampiranItem } from "@/types";
import { filterRentangPostgrest, type TahunBulan } from "./summary-rentang";
import type { BarisSummary } from "./summary-hitung";

/** Batas baris per tabel yang dimuat; bila tercapai, data terpotong dan pengguna diberi tahu. */
const MAKS_BARIS = 5000;
const UKURAN_HALAMAN = 1000; // batas baris per permintaan Supabase

export type DataSummary = {
  pengajuan: BarisSummary[];
  evaluasi: BarisSummary[];
  gabungan: BarisSummary[];
  terpotong: boolean;
  pilihanMarketing: { id: string; nama: string }[];
  pilihanPerumahan: string[];
  pilihanMedia: string[];
};

type Halaman<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>;

/** Mengambil semua baris dengan memecah permintaan per 1000 baris (batas Supabase). */
async function ambilSemua<T>(ambil: (dari: number, sampai: number) => Halaman<T>): Promise<{ baris: T[]; terpotong: boolean }> {
  const baris: T[] = [];
  for (let dari = 0; dari < MAKS_BARIS; dari += UKURAN_HALAMAN) {
    const { data, error } = await ambil(dari, dari + UKURAN_HALAMAN - 1);
    if (error) throw new Error(`Gagal memuat data summary: ${error.message}`);
    const isi = data ?? [];
    baris.push(...isi);
    if (isi.length < UKURAN_HALAMAN) return { baris, terpotong: false };
  }
  return { baris, terpotong: true };
}

const diedit = (dibuat: string, diubah: string): boolean => Math.abs(Date.parse(diubah) - Date.parse(dibuat)) >= 1000;
const lebihBaru = (a: string, b: string): string => (Date.parse(a) >= Date.parse(b) ? a : b);

export async function ambilSummary(dari: TahunBulan, sampai: TahunBulan): Promise<DataSummary> {
  await connection();
  const supabase = await createClient();
  const rentang = filterRentangPostgrest(dari, sampai);

  const [profil, pengajuanSemua, evaluasiSemua] = await Promise.all([
    supabase.from("profiles").select("id, nama_marketing"),
    ambilSemua((a, b) =>
      supabase
        .from("pengajuan_dana")
        .select("id, marketing_id, tahun, bulan, periode, dana_diajukan, perumahan, media, media_lainnya, created_at, updated_at")
        .or(rentang)
        .order("tahun")
        .order("bulan")
        .order("periode")
        .order("id")
        .range(a, b),
    ),
    ambilSemua((a, b) =>
      supabase
        .from("evaluasi_dana")
        .select("id, marketing_id, pengajuan_id, tahun, bulan, periode, dana_tersisa, perumahan, media, media_lainnya, lampiran, created_at, updated_at")
        .or(rentang)
        .order("tahun")
        .order("bulan")
        .order("periode")
        .order("id")
        .range(a, b),
    ),
  ]);
  if (profil.error) throw new Error(`Gagal memuat marketing: ${profil.error.message}`);

  const namaPerId = new Map(profil.data.map((p) => [p.id, p.nama_marketing]));
  const nama = (id: string): string => namaPerId.get(id) ?? "Akun dihapus";
  const daftarLampiran = (nilai: LampiranItem[] | null): LampiranItem[] => (Array.isArray(nilai) ? nilai : []);

  const evaluasiPerPengajuan = new Map(
    evaluasiSemua.baris.flatMap((e) => (e.pengajuan_id ? [[e.pengajuan_id, e] as const] : [])),
  );

  const pengajuan: BarisSummary[] = pengajuanSemua.baris.map((p) => ({
    id: p.id,
    marketingId: p.marketing_id,
    marketing: nama(p.marketing_id),
    tahun: p.tahun,
    bulan: p.bulan,
    periode: p.periode,
    diajukan: Number(p.dana_diajukan),
    tersisa: null,
    terpakai: null,
    perumahan: p.perumahan,
    media: p.media,
    mediaLainnya: p.media_lainnya,
    lampiran: [],
    diedit: diedit(p.created_at, p.updated_at),
    diperbarui: p.updated_at,
    sudahEvaluasi: evaluasiPerPengajuan.has(p.id),
  }));

  const evaluasi: BarisSummary[] = evaluasiSemua.baris.map((e) => ({
    id: e.id,
    marketingId: e.marketing_id,
    marketing: nama(e.marketing_id),
    tahun: e.tahun,
    bulan: e.bulan,
    periode: e.periode,
    diajukan: null,
    tersisa: Number(e.dana_tersisa),
    terpakai: null,
    perumahan: e.perumahan,
    media: e.media,
    mediaLainnya: e.media_lainnya,
    lampiran: daftarLampiran(e.lampiran),
    diedit: diedit(e.created_at, e.updated_at),
    diperbarui: e.updated_at,
    sudahEvaluasi: true,
  }));

  // Gabungan = pengajuan + evaluasinya (sama dengan view v_rekap), dibangun di sini agar penanda "Diedit" tersedia.
  const pengajuanAsli = new Map(pengajuanSemua.baris.map((p) => [p.id, p]));
  const gabungan: BarisSummary[] = pengajuan.map((b) => {
    const e = evaluasiPerPengajuan.get(b.id);
    const p = pengajuanAsli.get(b.id);
    if (!e || !p) return b;
    const tersisa = Number(e.dana_tersisa);
    return {
      ...b,
      tersisa,
      terpakai: (b.diajukan ?? 0) - tersisa,
      lampiran: daftarLampiran(e.lampiran),
      diedit: b.diedit || diedit(e.created_at, e.updated_at),
      diperbarui: lebihBaru(p.updated_at, e.updated_at),
    };
  });

  const semua = [...pengajuan, ...evaluasi];
  const urutId = (a: { nama: string }, b: { nama: string }): number => a.nama.localeCompare(b.nama, "id");
  const marketingUnik = new Map(semua.map((b) => [b.marketingId, b.marketing]));

  return {
    pengajuan,
    evaluasi,
    gabungan,
    terpotong: pengajuanSemua.terpotong || evaluasiSemua.terpotong,
    pilihanMarketing: Array.from(marketingUnik, ([id, namaMarketing]) => ({ id, nama: namaMarketing })).sort(urutId),
    pilihanPerumahan: Array.from(new Set(semua.flatMap((b) => b.perumahan))).sort((a, b) => a.localeCompare(b, "id")),
    pilihanMedia: Array.from(new Set(semua.flatMap((b) => b.media))).sort((a, b) => a.localeCompare(b, "id")),
  };
}
