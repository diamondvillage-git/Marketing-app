import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { SkeletonHalaman } from "@/components/admin/skeleton-halaman";
import { ProfilKlien } from "@/components/marketing/profil-klien";
import { PageTitle } from "@/components/ui/page-title";
import { wajibRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Profil" };

export default function HalamanProfil() {
  return (
    <div className="space-y-6">
      <PageTitle label="Marketing" judul="Profil" kataKunci="saya" deskripsi="Perbarui data diri, foto, serta username dan password Anda." />
      <Suspense fallback={<SkeletonHalaman />}>
        <MuatProfil />
      </Suspense>
    </div>
  );
}

async function MuatProfil() {
  const sesi = await wajibRole("marketing");
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, username, nama_marketing, pic, foto_url, facebook, instagram, tiktok, created_at")
    .eq("id", sesi.id)
    .single();
  if (error) throw new Error(`Gagal memuat profil: ${error.message}`);
  // key: form dimuat ulang bila data dari server berubah (mis. setelah simpan)
  return <ProfilKlien key={`${data.username}|${data.foto_url ?? ""}|${data.nama_marketing}`} profil={data} />;
}
