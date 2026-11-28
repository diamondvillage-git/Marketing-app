import { z } from "zod";
import { usernameValid } from "@/lib/utils/username";

/** Skema bersama: dipakai form di browser DAN API route di server (validasi dua sisi). */
const nama = z.string().trim().min(1, "Nama marketing wajib diisi").max(100, "Maksimal 100 karakter");
const pic = z.string().trim().max(100, "Maksimal 100 karakter");
const kataSandi = z.string().min(8, "Minimal 8 karakter").max(72, "Maksimal 72 karakter");

export const skemaBuatAkun = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .refine(usernameValid, "3-30 karakter: huruf kecil, angka, titik, strip, atau garis bawah"),
  password: kataSandi,
  nama_marketing: nama,
  pic,
});

export const skemaAksiAkun = z.discriminatedUnion("aksi", [
  z.object({ aksi: z.literal("ubah_profil"), nama_marketing: nama, pic }),
  z.object({ aksi: z.literal("reset_password"), password: kataSandi }),
  z.object({ aksi: z.literal("set_aktif"), aktif: z.boolean() }),
]);

export const skemaPerumahan = z
  .string()
  .trim()
  .min(2, "Nama perumahan minimal 2 karakter")
  .max(100, "Maksimal 100 karakter");

export const skemaPasswordBaru = kataSandi;

/** Ambil pesan error pertama per kolom dari hasil safeParse. */
export function galatPerKolom(error: z.ZodError): Record<string, string | undefined> {
  const per = z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
  return Object.fromEntries(Object.entries(per).map(([kolom, pesan]) => [kolom, pesan?.[0]]));
}
