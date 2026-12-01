import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { SkeletonHalaman } from "@/components/admin/skeleton-halaman";
import { EvaluasiKlien } from "@/components/marketing/evaluasi-klien";
import { PageTitle } from "@/components/ui/page-title";
import { wajibRole } from "@/lib/auth/session";
import { ambilPerumahanAktif, ambilRiwayatEvaluasi, ambilRiwayatPengajuan } from "@/lib/marketing/data";
import { bacaPeriodeAlamat, type ParameterAlamat } from "@/lib/marketing/param";
import { opsiTahun } from "@/lib/utils/bulan";
import { periodeBerjalan } from "@/lib/utils/periode";

export const metadata: Metadata = { title: "Laporan Evaluasi" };

export default function HalamanEvaluasi({ searchParams }: { searchParams: ParameterAlamat }) {
  return (
    <div className="space-y-6">
      <PageTitle
        label="Marketing"
        judul="Laporan"
        kataKunci="evaluasi"
        deskripsi="Laporkan sisa dana dan unggah bukti penggunaan. Data pengajuan terisi otomatis."
      />
      <Suspense fallback={<SkeletonHalaman />}>
        <MuatEvaluasi searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function MuatEvaluasi({ searchParams }: { searchParams: ParameterAlamat }) {
  const sesi = await wajibRole("marketing");
  await connection();

  const berjalan = periodeBerjalan();
  const awal = bacaPeriodeAlamat(await searchParams, berjalan);
  const [perumahanAktif, pengajuan, evaluasi] = await Promise.all([
    ambilPerumahanAktif(),
    ambilRiwayatPengajuan(sesi.id),
    ambilRiwayatEvaluasi(sesi.id),
  ]);

  return (
    <EvaluasiKlien
      uid={sesi.id}
      perumahanAktif={perumahanAktif}
      pengajuan={pengajuan}
      evaluasi={evaluasi}
      awal={awal}
      opsiTahun={opsiTahun(berjalan.tahun, 2, 1)}
    />
  );
}
