import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui/card";
import { PageTitle } from "@/components/ui/page-title";

export const metadata: Metadata = { title: "Dashboard" };

export default function AdminBeranda() {
  return (
    <div className="space-y-6">
      <PageTitle label="Admin" judul="Dashboard" kataKunci="admin" />
      <Card>
        <CardContent className="text-sm text-muted">
          Anda masuk sebagai admin. Dashboard, Summary, dan Akun Marketing dibuat pada Tahap 3.
        </CardContent>
      </Card>
    </div>
  );
}
