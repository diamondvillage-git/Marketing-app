"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { emailKeUsername, normalisasiUsername, usernameKeEmail, usernameValid } from "@/lib/utils/username";
import { skemaLogin } from "./schema";
import { catatGagal, resetGagal, sedangDibatasi } from "./rate-limit";
import { rumahUntukRole, urlLogin } from "./rute";
import type { StatusLogin } from "./tipe";

const PESAN_SALAH = "Username atau password salah.";
const PESAN_TERLALU_BANYAK = "Terlalu banyak percobaan. Coba lagi dalam beberapa menit.";
const PESAN_NONAKTIF = "Akun Anda tidak aktif atau belum siap dipakai. Hubungi admin.";
const PESAN_GANGGUAN = "Tidak dapat memverifikasi akun saat ini. Coba lagi sebentar lagi.";

function teks(nilai: FormDataEntryValue | null): string {
  return typeof nilai === "string" ? nilai : "";
}

async function ambilIp(): Promise<string> {
  const daftar = await headers();
  return daftar.get("x-forwarded-for")?.split(",")[0]?.trim() || daftar.get("x-real-ip") || "tak-dikenal";
}

/** Login: username + password -> email internal -> signInWithPassword, lalu cek profil aktif. */
export async function masuk(_sebelumnya: StatusLogin, formData: FormData): Promise<StatusLogin> {
  const usernameMentah = teks(formData.get("username")).trim().slice(0, 50);

  const hasil = skemaLogin.safeParse({
    username: formData.get("username"),
    password: formData.get("password"),
  });
  if (!hasil.success) {
    const galat = z.flattenError(hasil.error).fieldErrors;
    return {
      username: usernameMentah,
      galat: { username: galat.username?.[0], password: galat.password?.[0] },
    };
  }

  const username = emailKeUsername(normalisasiUsername(hasil.data.username));
  const kunci = `${await ambilIp()}|${username}`;

  if (sedangDibatasi(kunci)) return { username, pesan: PESAN_TERLALU_BANYAK };

  // Format username tidak valid pasti bukan akun kita: jawab sama dengan password salah.
  if (!usernameValid(username)) {
    catatGagal(kunci);
    return { username, pesan: PESAN_SALAH };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: usernameKeEmail(username),
    password: hasil.data.password,
  });

  if (error || !data.user) {
    if (error?.status === 429) return { username, pesan: PESAN_TERLALU_BANYAK };
    if (error?.code === "user_banned") return { username, pesan: PESAN_NONAKTIF };
    catatGagal(kunci);
    return { username, pesan: PESAN_SALAH };
  }

  const { data: profil, error: galatProfil } = await supabase
    .from("profiles")
    .select("role, aktif")
    .eq("id", data.user.id)
    .maybeSingle();

  if (galatProfil) {
      console.error("Gagal membaca profil:", galatProfil.code, galatProfil.message);
    await supabase.auth.signOut({ scope: "local" });
    return { username, pesan: PESAN_GANGGUAN };
  }
  if (!profil || !profil.aktif) {
    await supabase.auth.signOut();
    return { username, pesan: PESAN_NONAKTIF };
  }

  resetGagal(kunci);
  redirect(rumahUntukRole(profil.role)); // melempar NEXT_REDIRECT, harus di luar try/catch
}

/** Logout dari perangkat ini. */
export async function keluar(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect(urlLogin());
}
