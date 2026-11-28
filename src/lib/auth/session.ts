import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { ProfilRow, Role } from "@/types";
import { rumahUntukRole, urlLogin } from "./rute";

export type SesiPengguna = Pick<ProfilRow, "id" | "username" | "nama_marketing" | "foto_url" | "role">;

/**
 * Pengguna yang sedang login DAN aktif, atau null.
 * Memakai getUser() (diverifikasi ke server Supabase), bukan hanya membaca cookie.
 * Di-cache per request supaya layout dan halaman tidak query berulang.
 */
export const ambilSesi = cache(async (): Promise<SesiPengguna | null> => {
  await connection(); // sesi selalu dibaca saat ada request, bukan saat prerender
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;

  const { data: profil } = await supabase
    .from("profiles")
    .select("id, username, nama_marketing, foto_url, role, aktif")
    .eq("id", auth.user.id)
    .maybeSingle();

  if (!profil || !profil.aktif) return null;
  return {
    id: profil.id,
    username: profil.username,
    nama_marketing: profil.nama_marketing,
    foto_url: profil.foto_url,
    role: profil.role,
  };
});

/**
 * Untuk layout/halaman/server action: pastikan peran sesuai, kalau tidak, alihkan.
 * Lapisan kedua setelah proxy.ts (pertahanan berlapis).
 */
export async function wajibRole(role: Role): Promise<SesiPengguna> {
  const sesi = await ambilSesi();
  if (!sesi) redirect(urlLogin());
  if (sesi.role !== role) redirect(rumahUntukRole(sesi.role));
  return sesi;
}

/**
 * Untuk API route (proxy.ts TIDAK melindungi /api). Pemakaian:
 *   const gerbang = await gerbangApi("admin");
 *   if ("respons" in gerbang) return gerbang.respons;
 *   const { sesi } = gerbang;
 */
export async function gerbangApi(
  role: Role,
): Promise<{ sesi: SesiPengguna } | { respons: NextResponse }> {
  const sesi = await ambilSesi();
  if (!sesi) {
    return { respons: NextResponse.json({ pesan: "Silakan login terlebih dahulu." }, { status: 401 }) };
  }
  if (sesi.role !== role) {
    return { respons: NextResponse.json({ pesan: "Anda tidak berhak mengakses ini." }, { status: 403 }) };
  }
  return { sesi };
}
