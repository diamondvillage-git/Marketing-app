import { NextResponse } from "next/server";
import { z } from "zod";
import { gerbangApi } from "@/lib/auth/session";
import { catatLog } from "@/lib/admin/log";
import { skemaAksiAkun } from "@/lib/admin/skema";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/types";

/** Ubah akun marketing: edit profil, reset password, aktif/nonaktif. Hanya admin. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gerbang = await gerbangApi("admin");
  if ("respons" in gerbang) return gerbang.respons;

  const { id } = await params;
  if (!z.uuid().safeParse(id).success) {
    return NextResponse.json({ pesan: "ID akun tidak valid." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ pesan: "Permintaan tidak valid." }, { status: 400 });
  }
  const hasil = skemaAksiAkun.safeParse(body);
  if (!hasil.success) {
    return NextResponse.json(
      { pesan: "Data belum benar.", galat: z.flattenError(hasil.error).fieldErrors },
      { status: 422 },
    );
  }
  const perintah = hasil.data;

  const admin = createAdminClient();
  const { data: target, error: galatBaca } = await admin
    .from("profiles")
    .select("id, username, nama_marketing, pic, role, aktif")
    .eq("id", id)
    .maybeSingle();
  if (galatBaca) {
    console.error("Gagal membaca akun:", galatBaca.code, galatBaca.message);
    return NextResponse.json({ pesan: "Gagal membaca akun. Coba lagi." }, { status: 500 });
  }
  if (!target) return NextResponse.json({ pesan: "Akun tidak ditemukan." }, { status: 404 });
  if (target.role !== "marketing") {
    return NextResponse.json({ pesan: "Akun admin tidak dapat diubah dari sini." }, { status: 403 });
  }

  const aktorId = gerbang.sesi.id;

  if (perintah.aksi === "ubah_profil") {
    const picBaru = perintah.pic || null;
    const perubahan: { [kolom: string]: Json } = {};
    if (perintah.nama_marketing !== target.nama_marketing) {
      perubahan.nama_marketing = { lama: target.nama_marketing, baru: perintah.nama_marketing };
    }
    if (picBaru !== target.pic) perubahan.pic = { lama: target.pic, baru: picBaru };
    if (Object.keys(perubahan).length === 0) {
      return NextResponse.json({ pesan: "Tidak ada perubahan." });
    }
    const { error } = await admin
      .from("profiles")
      .update({ nama_marketing: perintah.nama_marketing, pic: picBaru })
      .eq("id", id);
    if (error) {
      console.error("Gagal mengubah profil:", error.code, error.message);
      return NextResponse.json({ pesan: "Gagal menyimpan perubahan." }, { status: 500 });
    }
    await catatLog(admin, aktorId, "profil_diubah", target.username, perubahan);
    return NextResponse.json({ pesan: "Profil diperbarui." });
  }

  if (perintah.aksi === "reset_password") {
    const { error } = await admin.auth.admin.updateUserById(id, { password: perintah.password });
    if (error) {
      console.error("Gagal reset password:", error.code, error.message);
      return NextResponse.json({ pesan: "Gagal mereset password." }, { status: 500 });
    }
    await catatLog(admin, aktorId, "password_direset", target.username, null); // password tidak pernah dicatat
    return NextResponse.json({ pesan: "Password direset." });
  }

  // set_aktif
  if (perintah.aktif === target.aktif) {
    return NextResponse.json({ pesan: "Status akun sudah sesuai." });
  }
  const { error: galatAktif } = await admin.from("profiles").update({ aktif: perintah.aktif }).eq("id", id);
  if (galatAktif) {
    console.error("Gagal mengubah status akun:", galatAktif.code, galatAktif.message);
    return NextResponse.json({ pesan: "Gagal mengubah status akun." }, { status: 500 });
  }
  // Blokir juga di Supabase Auth: mencegah pembaruan token (refresh) lewat API langsung oleh akun nonaktif.
  const { error: galatBlokir } = await admin.auth.admin.updateUserById(id, {
    ban_duration: perintah.aktif ? "none" : "876000h",
  });
  if (galatBlokir) console.error("Gagal mengatur blokir auth:", galatBlokir.code, galatBlokir.message);

  await catatLog(admin, aktorId, perintah.aktif ? "akun_diaktifkan" : "akun_dinonaktifkan", target.username, null);
  return NextResponse.json({ pesan: perintah.aktif ? "Akun diaktifkan." : "Akun dinonaktifkan." });
}
