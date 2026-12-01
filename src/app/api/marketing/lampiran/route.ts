import { NextResponse } from "next/server";
import { z } from "zod";
import { gerbangApi } from "@/lib/auth/session";
import { BUCKET_LAMPIRAN, SIGNED_URL_DETIK } from "@/lib/constants";
import { bacaJson, galatServer, permintaanRusak } from "@/lib/marketing/api-server";
import { createClient } from "@/lib/supabase/server";

const skema = z.object({ paths: z.array(z.string().max(400)).min(1).max(10) });

/** Signed URL sementara untuk lampiran milik sendiri. Path di luar folder sendiri ditolak. */
export async function POST(request: Request) {
  const gerbang = await gerbangApi("marketing");
  if ("respons" in gerbang) return gerbang.respons;
  const { sesi } = gerbang;

  const body = await bacaJson(request);
  if (body === undefined) return permintaanRusak();
  const hasil = skema.safeParse(body);
  if (!hasil.success) return NextResponse.json({ pesan: "Daftar file tidak valid." }, { status: 422 });

  const sah = (p: string): boolean => p.startsWith(`${sesi.id}/`) && !p.includes("..") && !p.includes("\\");
  if (!hasil.data.paths.every(sah)) return NextResponse.json({ pesan: "File tidak ditemukan." }, { status: 403 });

  const supabase = await createClient();
  const { data, error } = await supabase.storage.from(BUCKET_LAMPIRAN).createSignedUrls(hasil.data.paths, SIGNED_URL_DETIK);
  if (error) {
    console.error("Gagal membuat signed URL:", error.message);
    return galatServer("Gagal menyiapkan tautan file.");
  }
  const urls: Record<string, string | null> = {};
  for (const item of data) if (item.path) urls[item.path] = item.error ? null : item.signedUrl;
  return NextResponse.json({ urls }, { headers: { "Cache-Control": "no-store" } });
}
