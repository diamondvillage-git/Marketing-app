import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { getSupabasePublicConfig } from "./config";

/**
 * Klien dengan service role key: MELEWATI RLS.
 * Hanya boleh dipakai di API route/server setelah role admin diverifikasi.
 * Import "server-only" membuat build gagal bila file ini ikut terbawa ke kode client.
 */
export function createAdminClient() {
  const { url } = getSupabasePublicConfig();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!serviceKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY belum diisi di environment server.");
  }

  return createSupabaseClient<Database>(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
