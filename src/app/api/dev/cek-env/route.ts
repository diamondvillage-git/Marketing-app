import { NextResponse } from "next/server";
import { connection } from "next/server";

/**
 * Hanya untuk pengujian lokal Tahap 1: memastikan variabel environment terisi.
 * Mengembalikan true/false saja (tidak pernah nilainya) dan mati di production.
 */
export async function GET() {
  // Dibaca saat request, bukan dibekukan saat build (aturan Cache Components).
  await connection();
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ pesan: "Tidak tersedia" }, { status: 404 });
  }
  return NextResponse.json({
    NEXT_PUBLIC_SUPABASE_URL: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    SUPABASE_SERVICE_ROLE_KEY: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
  });
}
