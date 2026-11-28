import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/types";

/** Catat ke log_perubahan. Kegagalan mencatat tidak boleh menggagalkan aksi utama. JANGAN pernah mengisi password di detail. */
export async function catatLog(
  admin: ReturnType<typeof createAdminClient>,
  aktorId: string,
  aksi: string,
  target: string | null,
  detail: Json | null,
): Promise<void> {
  const { error } = await admin.from("log_perubahan").insert({ aktor_id: aktorId, aksi, target, detail });
  if (error) console.error("Gagal mencatat log_perubahan:", error.code, error.message);
}
