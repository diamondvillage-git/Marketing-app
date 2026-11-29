import { NextResponse } from "next/server";
import { z } from "zod";
import { BUCKET_LAMPIRAN, SIGNED_URL_DETIK } from "@/lib/constants";
import { gerbangApi } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

/** Bentuk path yang sah: "<id-user>/<nama-file>" (bisa bertingkat), tanpa ".." atau garis miring terbalik. */
const polaPath = /^[0-9a-fA-F-]{36}\/[^\\]{1,300}$/;
const skema = z.object({
  paths: z
    .array(z.string().refine((p) => polaPath.test(p) && !p.split("/").includes(".."), "Path tidak valid"))
    .min(1)
    .max(10),
});

/**
 * Membuat signed URL sementara untuk lampiran evaluasi. Hanya admin.
 * Berjalan sebagai admin yang login, jadi kebijakan storage tetap berlaku.
 */
export async function POST(request: Request) {
  const gerbang = await gerbangApi("admin");
  if ("respons" in gerbang) return gerbang.respons;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ pesan: "Permintaan tidak valid." }, { status: 400 });
  }
  const hasil = skema.safeParse(body);
  if (!hasil.success) return NextResponse.json({ pesan: "Daftar file tidak valid." }, { status: 422 });

  const supabase = await createClient();
  const { data, error } = await supabase.storage.from(BUCKET_LAMPIRAN).createSignedUrls(hasil.data.paths, SIGNED_URL_DETIK);
  if (error) {
    console.error("Gagal membuat signed URL:", error.message);
    return NextResponse.json({ pesan: "Gagal menyiapkan tautan file." }, { status: 500 });
  }

  const urls: Record<string, string | null> = {};
  for (const item of data) {
    if (item.path) urls[item.path] = item.error ? null : item.signedUrl;
  }
  return NextResponse.json({ urls }, { headers: { "Cache-Control": "no-store" } });
}
