import { createClient as buatKlienTanpaSesi } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { catatLog } from "@/lib/admin/log";
import { catatGagal, resetGagal, sedangDibatasi } from "@/lib/auth/rate-limit";
import { gerbangApi } from "@/lib/auth/session";
import { bacaJson, galatKolomServer, galatServer, galatValidasi, permintaanRusak } from "@/lib/marketing/api-server";
import { skemaUbahAkun } from "@/lib/marketing/skema-profil";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { usernameKeEmail } from "@/lib/utils/username";

/**
 * Ubah username dan/atau password sendiri. Password lama WAJIB diverifikasi (login ulang di klien tanpa sesi)
 * sebelum apa pun diubah. Password tidak pernah dicatat ke log.
 */
export async function PATCH(request: Request) {
  const gerbang = await gerbangApi("marketing");
  if ("respons" in gerbang) return gerbang.respons;
  const { sesi } = gerbang;

  const kunciBatas = `akun|${sesi.id}`;
  if (sedangDibatasi(kunciBatas)) {
    return NextResponse.json({ pesan: "Terlalu banyak percobaan. Coba lagi dalam beberapa menit." }, { status: 429 });
  }

  const body = await bacaJson(request);
  if (body === undefined) return permintaanRusak();
  const hasil = skemaUbahAkun.safeParse(body);
  if (!hasil.success) return galatValidasi(hasil.error);
  const d = hasil.data;

  if (d.username_lama !== sesi.username) {
    catatGagal(kunciBatas);
    return galatKolomServer("username_lama", "Username lama tidak sesuai dengan akun Anda.");
  }

  // Verifikasi password lama memakai klien tanpa cookie, supaya sesi yang sedang aktif tidak tersentuh.
  const { url, anonKey } = getSupabasePublicConfig();
  const pemeriksa = buatKlienTanpaSesi(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const { error: galatLogin } = await pemeriksa.auth.signInWithPassword({
    email: usernameKeEmail(sesi.username),
    password: d.password_lama,
  });
  if (galatLogin) {
    catatGagal(kunciBatas);
    return galatKolomServer("password_lama", "Password lama salah.", 403);
  }
  resetGagal(kunciBatas);

  const usernameBaru = d.username_baru || sesi.username;
  const gantiUsername = usernameBaru !== sesi.username;
  const gantiPassword = d.password_baru !== "";
  const admin = createAdminClient();

  if (gantiUsername) {
    const { data: dipakai, error: galatCek } = await admin.from("profiles").select("id").eq("username", usernameBaru).maybeSingle();
    if (galatCek) {
      console.error("Gagal cek username:", galatCek.code, galatCek.message);
      return galatServer();
    }
    if (dipakai) return galatKolomServer("username_baru", "Username sudah dipakai.", 409);

    // Trigger protect_profile_columns hanya menahan klien biasa; service role (auth.uid() null) boleh.
    const { error: galatProfil } = await admin.from("profiles").update({ username: usernameBaru }).eq("id", sesi.id);
    if (galatProfil) {
      console.error("Gagal mengubah username:", galatProfil.code, galatProfil.message);
      if (galatProfil.code === "23505") return galatKolomServer("username_baru", "Username sudah dipakai.", 409);
      return galatServer("Gagal mengubah username. Coba lagi.");
    }
  }

  const { error: galatAuth } = await admin.auth.admin.updateUserById(sesi.id, {
    ...(gantiUsername ? { email: usernameKeEmail(usernameBaru), email_confirm: true } : {}),
    ...(gantiPassword ? { password: d.password_baru } : {}),
  });
  if (galatAuth) {
    console.error("Gagal memperbarui akun auth:", galatAuth.code, galatAuth.message);
    if (gantiUsername) await admin.from("profiles").update({ username: sesi.username }).eq("id", sesi.id); // batalkan
    return galatServer("Gagal memperbarui akun. Tidak ada yang diubah.");
  }

  if (gantiUsername) await catatLog(admin, sesi.id, "username_diubah", sesi.username, { username: { lama: sesi.username, baru: usernameBaru } });
  if (gantiPassword) await catatLog(admin, sesi.id, "password_diubah", usernameBaru, null);

  // Segarkan sesi di perangkat ini dengan kredensial baru.
  const supabase = await createClient();
  const { error: galatMasuk } = await supabase.auth.signInWithPassword({
    email: usernameKeEmail(usernameBaru),
    password: gantiPassword ? d.password_baru : d.password_lama,
  });

  return NextResponse.json({
    pesan: "Akun diperbarui.",
    data: { username: usernameBaru, perluLogin: galatMasuk !== null },
  });
}
