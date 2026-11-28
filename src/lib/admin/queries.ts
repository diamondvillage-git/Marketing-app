import "server-only";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Semua kueri berjalan sebagai admin yang login (RLS berlaku), bukan service role. */

export async function ambilProfilSemua() {
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, username, nama_marketing, pic, foto_url, aktif, created_at, role")
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Gagal memuat akun: ${error.message}`);
  return data;
}

export async function ambilPerumahan() {
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase.from("perumahan").select("id, nama, aktif").order("nama");
  if (error) throw new Error(`Gagal memuat perumahan: ${error.message}`);
  return data;
}

export async function ambilLog(batas = 300) {
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("log_perubahan")
    .select("id, aktor_id, aksi, target, detail, created_at")
    .order("created_at", { ascending: false })
    .limit(batas);
  if (error) throw new Error(`Gagal memuat riwayat: ${error.message}`);
  return data;
}
