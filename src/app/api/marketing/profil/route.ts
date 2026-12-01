import { NextResponse } from "next/server";
import { gerbangApi } from "@/lib/auth/session";
import { AVATAR_MAKS_UKURAN, BUCKET_AVATAR } from "@/lib/constants";
import { bacaJson, galatKolomServer, galatServer, galatValidasi, permintaanRusak } from "@/lib/marketing/api-server";
import { bandingkan } from "@/lib/marketing/diff";
import { catatLogMarketing } from "@/lib/marketing/log";
import { skemaProfil } from "@/lib/marketing/skema-profil";
import { createClient } from "@/lib/supabase/server";

const SELECT_PROFIL = "id, username, nama_marketing, pic, foto_url, facebook, instagram, tiktok, created_at" as const;
const TIPE_FOTO = ["image/jpeg", "image/png", "image/webp"];

/** Path di dalam bucket dari URL publik avatar, atau null bila bukan milik bucket ini. */
function pathDariUrl(url: string | null): string | null {
  const penanda = `/object/public/${BUCKET_AVATAR}/`;
  const i = url?.indexOf(penanda) ?? -1;
  return url && i >= 0 ? decodeURIComponent(url.slice(i + penanda.length).split("?")[0] ?? "") : null;
}

/** Ubah profil sendiri (nama, PIC, media sosial, foto). Role, status, dan username tidak bisa diubah dari sini. */
export async function PATCH(request: Request) {
  const gerbang = await gerbangApi("marketing");
  if ("respons" in gerbang) return gerbang.respons;
  const { sesi } = gerbang;

  const body = await bacaJson(request);
  if (body === undefined) return permintaanRusak();
  const hasil = skemaProfil.safeParse(body);
  if (!hasil.success) return galatValidasi(hasil.error);
  const d = hasil.data;

  const supabase = await createClient();
  const { data: lama, error: galatBaca } = await supabase.from("profiles").select(SELECT_PROFIL).eq("id", sesi.id).maybeSingle();
  if (galatBaca || !lama) {
    console.error("Gagal membaca profil:", galatBaca?.code, galatBaca?.message);
    return galatServer();
  }

  let fotoBaru: string | null | undefined; // undefined = tidak berubah
  if (typeof d.foto_path === "string") {
    const sah = new RegExp(`^${sesi.id}/[A-Za-z0-9._-]{1,120}$`).test(d.foto_path);
    if (!sah) return galatKolomServer("foto", "Lokasi foto tidak valid.");
    // Bucket avatar tidak punya kebijakan SELECT (hanya insert/update/delete), jadi list() selalu kosong.
    // Bucket ini publik, maka file diperiksa lewat HEAD ke URL publiknya (ukuran dan tipe asli dari storage).
    const urlPublik = supabase.storage.from(BUCKET_AVATAR).getPublicUrl(d.foto_path).data.publicUrl;
    let ukuran = Number.NaN;
    let tipe = "";
    let ada = false;
    try {
      const res = await fetch(urlPublik, { method: "HEAD", cache: "no-store" });
      ada = res.ok;
      ukuran = Number(res.headers.get("content-length"));
      tipe = (res.headers.get("content-type") ?? "").split(";")[0]?.trim() ?? "";
    } catch (e) {
      console.error("Gagal memeriksa foto:", e instanceof Error ? e.message : e);
    }
    if (!ada) return galatKolomServer("foto", "Foto belum selesai diunggah. Coba simpan lagi.");
    if (!Number.isFinite(ukuran) || ukuran <= 0 || ukuran > AVATAR_MAKS_UKURAN || !TIPE_FOTO.includes(tipe)) {
      await supabase.storage.from(BUCKET_AVATAR).remove([d.foto_path]);
      return galatKolomServer("foto", "Foto harus JPG, PNG, atau WebP dan maksimal 1 MB.");
    }
    fotoBaru = urlPublik;
  } else if (d.foto_path === null) {
    fotoBaru = null;
  }

  const baru = {
    nama_marketing: d.nama_marketing,
    pic: d.pic || null,
    facebook: d.facebook || null,
    instagram: d.instagram || null,
    tiktok: d.tiktok || null,
  };
  const perubahan = bandingkan(
    { nama_marketing: lama.nama_marketing, pic: lama.pic, facebook: lama.facebook, instagram: lama.instagram, tiktok: lama.tiktok },
    baru,
  );
  if (fotoBaru !== undefined && fotoBaru !== lama.foto_url) {
    perubahan.foto = { lama: lama.foto_url ? "ada" : null, baru: fotoBaru ? "diganti" : "dihapus" };
  }
  if (Object.keys(perubahan).length === 0) return NextResponse.json({ pesan: "Tidak ada perubahan.", data: lama });

  const { data: tersimpan, error } = await supabase
    .from("profiles")
    .update({ ...baru, ...(fotoBaru !== undefined ? { foto_url: fotoBaru } : {}) })
    .eq("id", sesi.id)
    .select(SELECT_PROFIL)
    .single();
  if (error) {
    console.error("Gagal mengubah profil:", error.code, error.message);
    if (typeof d.foto_path === "string") await supabase.storage.from(BUCKET_AVATAR).remove([d.foto_path]);
    return galatServer("Gagal menyimpan profil. Coba lagi.");
  }

  // Foto lama dihapus setelah data baru aman tersimpan.
  const pathLama = pathDariUrl(lama.foto_url);
  if (fotoBaru !== undefined && fotoBaru !== lama.foto_url && pathLama?.startsWith(`${sesi.id}/`)) {
    const { error: galatHapus } = await supabase.storage.from(BUCKET_AVATAR).remove([pathLama]);
    if (galatHapus) console.error("Gagal menghapus foto lama:", galatHapus.message);
  }

  await catatLogMarketing(supabase, sesi.id, "profil_diubah", sesi.username, perubahan);
  return NextResponse.json({ pesan: "Profil tersimpan.", data: tersimpan });
}