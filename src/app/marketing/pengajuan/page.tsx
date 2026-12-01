import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { SkeletonHalaman } from "@/components/admin/skeleton-halaman";
import { PengajuanKlien } from "@/components/marketing/pengajuan-klien";
import { PageTitle } from "@/components/ui/page-title";
import { wajibRole } from "@/lib/auth/session";
import { ambilPerumahanAktif, ambilRiwayatEvaluasi, ambilRiwayatPengajuan } from "@/lib/marketing/data";
import { bacaPeriodeAlamat, type ParameterAlamat } from "@/lib/marketing/param";
import { opsiTahun } from "@/lib/utils/bulan";
import { kunciPeriode, periodeBerjalan } from "@/lib/utils/periode";

export const metadata: Metadata = { title: "Pengajuan Dana" };

export default function HalamanPengajuan({ searchParams }: { searchParams: ParameterAlamat }) {
  return (
    <div className="space-y-6">
      <PageTitle
        label="Marketing"
        judul="Pengajuan"
        kataKunci="dana"
        deskripsi="Ajukan dana promosi per periode. Periode yang sudah diisi tidak dibuat ulang, tetapi diedit."
      />
      <Suspense fallback={<SkeletonHalaman />}>
        <MuatPengajuan searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function MuatPengajuan({ searchParams }: { searchParams: ParameterAlamat }) {
  const sesi = await wajibRole("marketing");
  await connection();

  const berjalan = periodeBerjalan();
  const awal = bacaPeriodeAlamat(await searchParams, berjalan);
  const [perumahanAktif, riwayat, evaluasi] = await Promise.all([
    ambilPerumahanAktif(),
    ambilRiwayatPengajuan(sesi.id),
    ambilRiwayatEvaluasi(sesi.id),
  ]);

  return (
    <PengajuanKlien
      perumahanAktif={perumahanAktif}
      riwayat={riwayat}
      kunciEvaluasi={evaluasi.map(kunciPeriode)}
      awal={awal}
      opsiTahun={opsiTahun(berjalan.tahun, 2, 1)}
    />
  );
}
