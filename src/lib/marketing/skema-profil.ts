import { z } from "zod";
import { skemaPasswordBaru } from "@/lib/admin/skema";
import { usernameValid } from "@/lib/utils/username";

/** Skema bersama client dan server untuk Profil dan Pengaturan Akun. */
const teks = (maks: number) => z.string().trim().max(maks, `Maksimal ${maks} karakter`);

export const skemaProfil = z.object({
  nama_marketing: z.string().trim().min(1, "Nama marketing wajib diisi").max(100, "Maksimal 100 karakter"),
  pic: teks(100),
  facebook: teks(200),
  instagram: teks(200),
  tiktok: teks(200),
  /** undefined = foto tidak berubah, null = hapus foto, teks = path file baru di bucket avatar. */
  foto_path: z.string().max(300).nullable().optional(),
});

export const skemaUbahAkun = z
  .object({
    username_lama: z.string().trim().toLowerCase(),
    username_baru: z.string().trim().toLowerCase(),
    password_lama: z.string().min(1, "Password lama wajib diisi").max(72, "Maksimal 72 karakter"),
    password_baru: z.string().max(72, "Maksimal 72 karakter"),
    konfirmasi: z.string().max(72, "Maksimal 72 karakter"),
  })
  .refine((v) => v.username_baru === "" || usernameValid(v.username_baru), {
    message: "3-30 karakter: huruf kecil, angka, titik, strip, atau garis bawah",
    path: ["username_baru"],
  })
  .refine((v) => v.password_baru === "" || skemaPasswordBaru.safeParse(v.password_baru).success, {
    message: "Minimal 8 karakter",
    path: ["password_baru"],
  })
  .refine((v) => v.password_baru === v.konfirmasi, { message: "Konfirmasi tidak sama dengan password baru", path: ["konfirmasi"] })
  .refine((v) => (v.username_baru !== "" && v.username_baru !== v.username_lama) || v.password_baru !== "", {
    message: "Isi username baru atau password baru",
    path: ["username_baru"],
  });

export type InputProfil = z.infer<typeof skemaProfil>;
export type InputUbahAkun = z.infer<typeof skemaUbahAkun>;
