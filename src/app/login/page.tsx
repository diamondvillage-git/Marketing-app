import { Suspense } from "react";
import type { Metadata } from "next";
import { Logo } from "@/components/layout/logo";
import { Card, CardContent } from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/page-title";
import { Skeleton } from "@/components/ui/skeleton";
import { FormLogin } from "./form-login";

export const metadata: Metadata = {
  title: "Masuk",
  robots: { index: false, follow: false },
};

export default function HalamanLogin() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-8">
        <div className="flex flex-col items-center gap-4 text-center">
          <Logo className="text-xl" />
          <div className="space-y-2">
            <Eyebrow className="justify-center">Marketing-app</Eyebrow>
            <h1 className="font-display text-2xl font-semibold uppercase leading-tight tracking-wide text-navy">
              Masuk ke <span className="text-gold-dark">akun</span>
            </h1>
            <p className="text-sm text-muted">Rekap dana promosi marketing perumahan.</p>
          </div>
        </div>

        <Card>
          <CardContent className="p-6">
            {/* useSearchParams di form membutuhkan Suspense (aturan Cache Components) */}
            <Suspense fallback={<Skeleton className="h-48 w-full" />}>
              <FormLogin />
            </Suspense>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted">
          Belum punya akun? Akun dibuat oleh admin. Hubungi admin Anda.
        </p>
      </div>
    </main>
  );
}
