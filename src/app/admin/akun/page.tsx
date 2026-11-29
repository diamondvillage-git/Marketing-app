import { Suspense } from "react";
import type { Metadata } from "next";
import { PageTitle } from "@/components/ui/page-title";
import { ambilLog, ambilPerumahan, ambilProfilSemua } from "@/lib/admin/queries";
import { wajibRole } from "@/lib/auth/session";
import { AkunTabs } from "@/components/admin/akun-tabs";
import { SkeletonHalaman } from "@/components/admin/skeleton-halaman";

export const metadata: Metadata = { title: "Akun Marketing" };

export default function HalamanAkun() {
  return (
    <div className="space-y-6">
      <PageTitle label="Admin" judul="Akun" kataKunci="marketing" deskripsi="Kelola akun marketing, riwayat perubahan, dan daftar perumahan." />
      {/* Pengambilan data = data saat request, jadi harus di dalam <Suspense> (aturan Cache Components). */}
      <Suspense fallback={<SkeletonHalaman />}>
        <MuatAkun />
      </Suspense>
    </div>
  );
}

async function MuatAkun() {
  const sesi = await wajibRole("admin");
  const [profil, perumahan, log] = await Promise.all([ambilProfilSemua(), ambilPerumahan(), ambilLog()]);

  const namaPerId = new Map(profil.map((p) => [p.id, p.nama_marketing]));
  const akun = profil
    .filter((p) => p.role === "marketing")
    .map((p) => ({
      id: p.id,
      username: p.username,
      nama_marketing: p.nama_marketing,
      pic: p.pic,
      foto_url: p.foto_url,
      aktif: p.aktif,
      created_at: p.created_at,
    }));
  const riwayat = log.map((l) => ({
    ...l,
    aktor_nama: l.aktor_id ? (namaPerId.get(l.aktor_id) ?? "Akun dihapus") : "Sistem",
  }));

  return <AkunTabs akun={akun} perumahan={perumahan} riwayat={riwayat} aktorId={sesi.id} />;
}
