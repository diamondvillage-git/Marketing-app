"use client";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function GalatMarketing({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <EmptyState
      judul="Halaman tidak dapat dimuat"
      pesan={`Terjadi gangguan saat mengambil data. Coba muat ulang. Jika berulang, hubungi admin${error.digest ? ` dan sebutkan kode ${error.digest}` : ""}.`}
      aksi={<Button onClick={reset}>Muat ulang</Button>}
    />
  );
}
