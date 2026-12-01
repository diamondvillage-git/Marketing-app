import { z } from "zod";
import { LAMPIRAN_MAKS_JUMLAH, MEDIA_LAINNYA_LABEL, MEDIA_OPSI } from "@/lib/constants";

/** Skema bersama: dipakai form di browser DAN API route di server (validasi dua sisi). */
export const MEDIA_SEMUA = [...MEDIA_OPSI, MEDIA_LAINNYA_LABEL] as const;
export const DANA_MAKS = 99_999_999_999;

const kunciPeriode = {
  tahun: z.number({ error: "Pilih tahun" }).int().min(2020, "Tahun tidak valid").max(2100, "Tahun tidak valid"),
  bulan: z.number({ error: "Pilih bulan" }).int().min(1, "Bulan tidak valid").max(12, "Bulan tidak valid"),
  periode: z.union([z.literal(1), z.literal(2)], { error: "Pilih periode" }),
};

const perumahan = z
  .array(z.string().trim().min(1).max(100))
  .min(1, "Pilih minimal satu perumahan")
  .max(50, "Terlalu banyak perumahan");
const media = z.array(z.enum(MEDIA_SEMUA)).min(1, "Pilih minimal satu media");
const mediaLainnya = z.string().trim().max(100, "Maksimal 100 karakter");

const wajibLainnya = (v: { media: readonly string[]; media_lainnya: string }): boolean =>
  !v.media.includes(MEDIA_LAINNYA_LABEL) || v.media_lainnya.length > 0;
const pesanLainnya = { message: "Isi nama media lainnya", path: ["media_lainnya"] };

const danaDiajukan = z
  .number({ error: "Dana yang diajukan wajib diisi" })
  .int("Harus bilangan bulat")
  .min(1, "Dana harus lebih dari 0")
  .max(DANA_MAKS, "Nilai terlalu besar");
const danaTersisa = z
  .number({ error: "Dana tersisa wajib diisi (isi 0 bila habis)" })
  .int("Harus bilangan bulat")
  .min(0, "Tidak boleh negatif")
  .max(DANA_MAKS, "Nilai terlalu besar");

export const skemaPengajuan = z
  .object({ ...kunciPeriode, dana_diajukan: danaDiajukan, perumahan, media, media_lainnya: mediaLainnya })
  .refine(wajibLainnya, pesanLainnya);

export const skemaLampiranBaru = z.object({
  path: z.string().min(1).max(400),
  nama: z.string().trim().min(1).max(200),
});

export const skemaEvaluasi = z
  .object({
    ...kunciPeriode,
    dana_tersisa: danaTersisa,
    perumahan,
    media,
    media_lainnya: mediaLainnya,
    lampiran_dipertahankan: z.array(z.string().max(400)).max(LAMPIRAN_MAKS_JUMLAH),
    lampiran_baru: z.array(skemaLampiranBaru).max(LAMPIRAN_MAKS_JUMLAH),
  })
  .refine(wajibLainnya, pesanLainnya)
  .refine((v) => v.lampiran_dipertahankan.length + v.lampiran_baru.length <= LAMPIRAN_MAKS_JUMLAH, {
    message: `Maksimal ${LAMPIRAN_MAKS_JUMLAH} file lampiran`,
    path: ["lampiran"],
  });

export type InputPengajuan = z.infer<typeof skemaPengajuan>;
export type InputEvaluasi = z.infer<typeof skemaEvaluasi>;

/** Pesan galat pertama per kolom. */
export function galatKolom(error: z.ZodError): Record<string, string | undefined> {
  const per = z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
  return Object.fromEntries(Object.entries(per).map(([k, v]) => [k, v?.[0]]));
}
