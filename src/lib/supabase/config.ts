/**
 * Konfigurasi publik Supabase. process.env.NEXT_PUBLIC_* harus ditulis persis
 * seperti di bawah agar Next.js bisa menyisipkannya ke bundle browser.
 */
export function getSupabasePublicConfig(): { url: string; anonKey: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY belum diisi. Salin .env.example menjadi .env.local.",
    );
  }
  return { url, anonKey };
}
