import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { RUTE_ADMIN, RUTE_LOGIN, RUTE_MARKETING, rumahUntukRole, urlLogin, type AlasanLogin } from "@/lib/auth/rute";
import type { Database } from "@/types/database";

/**
 * Next.js 16: file ini menggantikan middleware.ts (nama fungsi: proxy).
 * Tugas: menyegarkan sesi, lalu
 *  - belum login            -> /login
 *  - akun nonaktif/tanpa profil -> dikeluarkan (signOut) lalu /login
 *  - admin hanya /admin, marketing hanya /marketing (salah rute -> dialihkan ke rumahnya)
 *  - sudah login membuka /login atau / -> dialihkan sesuai peran
 * Catatan: matcher di bawah TIDAK mencakup /api. Setiap API route wajib memanggil gerbangApi().
 */
export async function proxy(request: NextRequest) {
  const { url, anonKey } = getSupabasePublicConfig();
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headersBaru) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headersBaru).forEach(([kunci, nilai]) => response.headers.set(kunci, nilai));
      },
    },
  });

  function alihkan(tujuan: string): NextResponse {
    const [path, query] = tujuan.split("?");
    const alamat = request.nextUrl.clone();
    alamat.pathname = path;
    alamat.search = query ? `?${query}` : "";
    const hasil = NextResponse.redirect(alamat);
    // Bawa cookie sesi (hasil refresh token / signOut) dan header anti-cache ke respons pengalihan.
    response.cookies.getAll().forEach((cookie) => hasil.cookies.set(cookie));
    ["cache-control", "expires", "pragma"].forEach((nama) => {
      const nilai = response.headers.get(nama);
      if (nilai) hasil.headers.set(nama, nilai);
    });
    return hasil;
  }

  const path = request.nextUrl.pathname;
  const diLogin = path === RUTE_LOGIN;
  const diAdmin = path === RUTE_ADMIN || path.startsWith(`${RUTE_ADMIN}/`);
  const diMarketing = path === RUTE_MARKETING || path.startsWith(`${RUTE_MARKETING}/`);
  const dilindungi = diAdmin || diMarketing;

  // getClaims memverifikasi tanda tangan JWT (bukan sekadar membaca cookie). Dengan kunci penandatanganan
  // asimetrik Supabase, ini dicek lokal tanpa round-trip ke server Auth; dengan kunci lama ia otomatis
  // memakai pemeriksaan ke server. Status aktif/role tetap dicek ke tabel profiles di bawah, dan
  // ambilSesi() (server) memverifikasi ulang dengan getUser().
  const { data: klaim } = await supabase.auth.getClaims();
  const userId = klaim?.claims.sub;

  if (!userId) {
    return diLogin ? response : alihkan(urlLogin());
  }

  const { data: profil, error: galatProfil } = await supabase
    .from("profiles")
    .select("role, aktif")
    .eq("id", userId)
    .maybeSingle();

  if (galatProfil) {
    // Gagal memverifikasi (bukan berarti akun nonaktif): jangan mengeluarkan pengguna.
    const alasan: AlasanLogin = "gangguan";
    return diLogin ? response : alihkan(urlLogin(alasan));
  }

  if (!profil || !profil.aktif) {
    await supabase.auth.signOut();
    return diLogin ? response : alihkan(urlLogin("nonaktif"));
  }

  const rumah = rumahUntukRole(profil.role);

  if (!dilindungi) return alihkan(rumah); // "/" dan "/login" untuk yang sudah login
  if (diAdmin && profil.role !== "admin") return alihkan(rumah);
  if (diMarketing && profil.role !== "marketing") return alihkan(rumah);

  return response;
}

export const config = {
  matcher: ["/", "/login", "/admin/:path*", "/marketing/:path*"],
};
