"use client";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function GalatUmum({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg items-center px-4">
      <EmptyState
        className="w-full"
        judul="Terjadi gangguan"
        pesan={`Halaman tidak dapat ditampilkan saat ini. Coba lagi sebentar lagi.${error.digest ? ` Kode: ${error.digest}.` : ""}`}
        aksi={<Button onClick={reset}>Coba lagi</Button>}
      />
    </main>
  );
}
