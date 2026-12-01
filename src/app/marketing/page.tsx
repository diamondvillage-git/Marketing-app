import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { SkeletonDashboard } from "@/components/admin/dashboard/skeleton-dashboard";
import { IsiDashboardMarketing } from "@/components/marketing/dashboard/isi-dashboard";
import { PageTitle } from "@/components/ui/page-title";
import { wajibRole } from "@/lib/auth/session";
import { ambilDashboardMarketing } from "@/lib/marketing/dashboard";
import { periodeBerjalan } from "@/lib/utils/periode";

export const metadata: Metadata = { title: "Dashboard" };

export default function MarketingBeranda() {
  return (
    <div className="space-y-6">
      <PageTitle label="Marketing" judul="Dashboard" kataKunci="saya" />
      {/* Sesi dan database = konten dinamis: dibungkus Suspense (aturan Cache Components). */}
      <Suspense fallback={<SkeletonDashboard />}>
        <MuatDashboard />
      </Suspense>
    </div>
  );
}

async function MuatDashboard() {
  const sesi = await wajibRole("marketing");
  await connection();
  const data = await ambilDashboardMarketing(sesi.id, periodeBerjalan());
  return (
    <>
      <p className="-mt-2 text-sm text-muted">
        Halo, <span className="font-semibold text-navy">{sesi.nama_marketing}</span>.
      </p>
      <IsiDashboardMarketing data={data} />
    </>
  );
}
