import { NextResponse } from "next/server";
import { z } from "zod";
import { gerbangApi } from "@/lib/auth/session";
import { catatLog } from "@/lib/admin/log";
import { skemaBuatAkun } from "@/lib/admin/skema";
import { createAdminClient } from "@/lib/supabase/admin";
import { usernameKeEmail } from "@/lib/utils/username";

/** Buat akun marketing. Hanya admin; memakai service role di server. */
export async function POST(request: Request) {
  const gerbang = await gerbangApi("admin");
  if ("respons" in gerbang) return gerbang.respons;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ pesan: "Permintaan tidak valid." }, { status: 400 });
  }

  const hasil = skemaBuatAkun.safeParse(body);
  if (!hasil.success) {
    return NextResponse.json(
      { pesan: "Data belum benar.", galat: z.flattenError(hasil.error).fieldErrors },
      { status: 422 },
    );
  }
  const { username, password, nama_marketing } = hasil.data;
  const pic = hasil.data.pic || null;

  const admin = createAdminClient();

  const { data: ada, error: galatCek } = await admin
    .from("profiles")
    .select("id")
    .eq("username", username)
    .maybeSingle();
  if (galatCek) {
    console.error("Gagal cek username:", galatCek.code, galatCek.message);
    return NextResponse.json({ pesan: "Gagal memeriksa username. Coba lagi." }, { status: 500 });
  }
  if (ada) {
    return NextResponse.json(
      { pesan: "Username sudah dipakai.", galat: { username: ["Username sudah dipakai"] } },
      { status: 409 },
    );
  }

  const { data: dibuat, error: galatAuth } = await admin.auth.admin.createUser({
    email: usernameKeEmail(username),
    password,
    email_confirm: true,
  });
  if (galatAuth || !dibuat.user) {
    if (galatAuth?.code === "email_exists") {
      return NextResponse.json(
        { pesan: "Username sudah dipakai.", galat: { username: ["Username sudah dipakai"] } },
        { status: 409 },
      );
    }
    console.error("Gagal membuat user auth:", galatAuth?.code, galatAuth?.message);
    return NextResponse.json({ pesan: "Gagal membuat akun. Coba lagi." }, { status: 500 });
  }

  const { error: galatProfil } = await admin
    .from("profiles")
    .insert({ id: dibuat.user.id, username, nama_marketing, pic, role: "marketing" });
  if (galatProfil) {
    // Batalkan user auth supaya tidak ada akun yatim tanpa profil.
    await admin.auth.admin.deleteUser(dibuat.user.id);
    console.error("Gagal membuat profil:", galatProfil.code, galatProfil.message);
    const bentrok = galatProfil.code === "23505";
    return NextResponse.json(
      { pesan: bentrok ? "Username sudah dipakai." : "Gagal membuat akun. Coba lagi." },
      { status: bentrok ? 409 : 500 },
    );
  }

  await catatLog(admin, gerbang.sesi.id, "akun_dibuat", username, { nama_marketing, pic });
  return NextResponse.json({ pesan: "Akun dibuat.", id: dibuat.user.id }, { status: 201 });
}
