import "server-only";
import type { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types";

export type KlienServer = Awaited<ReturnType<typeof createClient>>;

/** Catat ke log_perubahan sebagai pengguna sendiri (RLS: aktor_id harus = auth.uid()). Jangan pernah mengisi password. */
export async function catatLogMarketing(
  supabase: KlienServer,
  aktorId: string,
  aksi: string,
  target: string,
  detail: Json | null,
): Promise<void> {
  const { error } = await supabase.from("log_perubahan").insert({ aktor_id: aktorId, aksi, target, detail });
  if (error) console.error("Gagal mencatat log_perubahan:", error.code, error.message);
}
