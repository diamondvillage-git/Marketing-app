import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { z } from "zod";
import { IsiDashboard } from "@/components/admin/dashboard/isi-dashboard";
import { PemilihPeriode } from "@/components/admin/dashboard/pemilih-periode";
import { SkeletonDashboard } from "@/components/admin/dashboard/skeleton-dashboard";
import { PageTitle } from "@/components/ui/page-title";
import { ambilDashboard } from "@/lib/admin/dashboard";
import { wajibRole } from "@/lib/auth/session";
import { opsiTahun } from "@/lib/utils/bulan";
import { labelPeriode, periodeBerjalan } from "@/lib/utils/periode";
import type { TahunBulanPeriode } from "@/types";

export const metadata: Metadata = { title: "Dashboard" };

type ParameterAlamat = Promise<Record<string, string | string[] | undefined>>;

const skemaPeriode = z.object({
  tahun: z.coerce.number().int().min(2020).max(2100),
  bulan: z.coerce.number().int().min(1).max(12),
  periode: z.coerce.number().pipe(z.union([z.literal(1), z.literal(2)])),
});

function pertama(nilai: string | string[] | undefined): string | undefined {
  return Array.isArray(nilai) ? nilai[0] : nilai;
}

export default function AdminBeranda({ searchParams }: { searchParams: ParameterAlamat }) {
  return (
    <div className="space-y-6">
      <PageTitle label="Admin" judul="Dashboard" kataKunci="rekap" />
      {/* Membaca alamat, sesi, dan database = konten dinamis: dibungkus Suspense (aturan Cache Components). */}
      <Suspense fallback={<SkeletonDashboard />}>
        <MuatDashboard searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function MuatDashboard({ searchParams }: { searchParams: ParameterAlamat }) {
  await wajibRole("admin");
  await connection();

  const param = await searchParams;
  const berjalan = periodeBerjalan();
  const hasil = skemaPeriode.safeParse({
    tahun: pertama(param.tahun),
    bulan: pertama(param.bulan),
    periode: pertama(param.periode),
  });
  // Alamat tidak lengkap atau tidak valid -> tampilkan periode yang sedang berjalan.
  const dipilih: TahunBulanPeriode = hasil.success ? hasil.data : berjalan;

  const data = await ambilDashboard(dipilih);
  const tahunOpsi = Array.from(new Set([...opsiTahun(berjalan.tahun, 3, 1), dipilih.tahun])).sort((a, b) => b - a);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Menampilkan <span className="font-semibold text-navy">{labelPeriode(dipilih)}</span>
        </p>
        <PemilihPeriode nilai={dipilih} periodeBerjalan={berjalan} opsiTahun={tahunOpsi} />
      </div>
      <IsiDashboard data={data} />
    </div>
  );
}
