import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Halaman tidak ditemukan", robots: { index: false } };

export default function TidakDitemukan() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg items-center px-4">
      <EmptyState
        className="w-full"
        judul="Halaman tidak ditemukan"
        pesan="Alamat yang Anda buka tidak ada atau sudah dipindahkan."
        aksi={
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-gold-gradient px-6 text-sm font-semibold text-navy shadow-card hover:brightness-105"
          >
            Kembali ke beranda
          </Link>
        }
      />
    </main>
  );
}
