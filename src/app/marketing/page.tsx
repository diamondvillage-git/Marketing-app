import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui/card";
import { PageTitle } from "@/components/ui/page-title";

export const metadata: Metadata = { title: "Dashboard" };

export default function MarketingBeranda() {
  return (
    <div className="space-y-6">
      <PageTitle label="Marketing" judul="Dashboard" kataKunci="saya" />
      <Card>
        <CardContent className="text-sm text-muted">
          Anda masuk sebagai marketing. Dashboard, Profil, Pengajuan Dana, dan Laporan Evaluasi dibuat pada Tahap 4.
        </CardContent>
      </Card>
    </div>
  );
}
