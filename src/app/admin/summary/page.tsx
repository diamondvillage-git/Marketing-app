import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { SkeletonHalaman } from "@/components/admin/skeleton-halaman";
import { PemilihRentang } from "@/components/admin/summary/pemilih-rentang";
import { SummaryKlien } from "@/components/admin/summary/summary-klien";
import { PageTitle } from "@/components/ui/page-title";
import { ambilSummary } from "@/lib/admin/summary";
import { bacaBulan, keTeksBulan, rentangBawaan, rentangValid } from "@/lib/admin/summary-rentang";
import { wajibRole } from "@/lib/auth/session";
import { periodeBerjalan } from "@/lib/utils/periode";

export const metadata: Metadata = { title: "Summary" };

type ParameterAlamat = Promise<Record<string, string | string[] | undefined>>;

function pertama(nilai: string | string[] | undefined): string | undefined {
  return Array.isArray(nilai) ? nilai[0] : nilai;
}

export default function HalamanSummary({ searchParams }: { searchParams: ParameterAlamat }) {
  return (
    <div className="space-y-6">
      <PageTitle
        label="Admin"
        judul="Summary"
        kataKunci="dana"
        deskripsi="Rekap pengajuan dan evaluasi semua marketing. Kelompokkan, saring, lalu ekspor ke Excel atau CSV."
      />
      <Suspense fallback={<SkeletonHalaman />}>
        <MuatSummary searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function MuatSummary({ searchParams }: { searchParams: ParameterAlamat }) {
  await wajibRole("admin");
  await connection();

  const param = await searchParams;
  const bawaan = rentangBawaan(periodeBerjalan());
  const a = bacaBulan(pertama(param.dari));
  const b = bacaBulan(pertama(param.sampai));
  // Alamat tidak lengkap, terbalik, atau terlalu panjang -> pakai 6 bulan terakhir.
  const { dari, sampai } = a && b && rentangValid(a, b) ? { dari: a, sampai: b } : bawaan;

  const data = await ambilSummary(dari, sampai);
  const teksDari = keTeksBulan(dari);
  const teksSampai = keTeksBulan(sampai);

  return (
    <div className="space-y-5">
      <PemilihRentang key={`pemilih_${teksDari}_${teksSampai}`} dari={teksDari} sampai={teksSampai} />
      <SummaryKlien key={`klien_${teksDari}_${teksSampai}`} data={data} dari={teksDari} sampai={teksSampai} />
    </div>
  );
}
