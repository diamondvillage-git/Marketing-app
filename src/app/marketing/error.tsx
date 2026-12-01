"use client";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function GalatMarketing({ reset }: { error: Error; reset: () => void }) {
  return (
    <EmptyState
      judul="Halaman tidak dapat dimuat"
      pesan="Terjadi gangguan saat mengambil data. Coba muat ulang. Jika berulang, periksa koneksi atau hak akses tabel di Supabase."
      aksi={<Button onClick={reset}>Muat ulang</Button>}
    />
  );
}
