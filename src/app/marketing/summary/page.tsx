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

const pertama = (n: string | string[] | undefined): string | undefined => (Array.isArray(n) ? n[0] : n);

export default function HalamanSummaryMarketing({ searchParams }: { searchParams: ParameterAlamat }) {
  return (
    <div className="space-y-6">
      <PageTitle
        label="Marketing"
        judul="Summary"
        kataKunci="saya"
        deskripsi="Rekap pengajuan dan evaluasi Anda. Kelompokkan per bulan, periode, atau media, lalu ekspor ke Excel."
      />
      <Suspense fallback={<SkeletonHalaman />}>
        <MuatSummary searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function MuatSummary({ searchParams }: { searchParams: ParameterAlamat }) {
  await wajibRole("marketing");
  await connection();

  const param = await searchParams;
  const bawaan = rentangBawaan(periodeBerjalan());
  const a = bacaBulan(pertama(param.dari));
  const b = bacaBulan(pertama(param.sampai));
  const { dari, sampai } = a && b && rentangValid(a, b) ? { dari: a, sampai: b } : bawaan;

  // RLS memastikan hanya baris milik sendiri yang terbaca, sama seperti query admin tetapi tanpa hak admin.
  const data = await ambilSummary(dari, sampai);
  const teksDari = keTeksBulan(dari);
  const teksSampai = keTeksBulan(sampai);

  return (
    <div className="space-y-5">
      <PemilihRentang key={`pemilih_${teksDari}_${teksSampai}`} dari={teksDari} sampai={teksSampai} basePath="/marketing/summary" />
      <SummaryKlien key={`klien_${teksDari}_${teksSampai}`} data={data} dari={teksDari} sampai={teksSampai} pribadi />
    </div>
  );
}
