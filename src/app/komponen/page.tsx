import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Skeleton } from "@/components/ui/skeleton";
import { Showcase } from "./showcase";

export const metadata = { title: "Contoh Komponen" };

/** Halaman uji Tahap 1. Tidak tersedia di production. */
export default function HalamanKomponen() {
  return (
    <Suspense fallback={<Skeleton className="m-8 h-40" />}>
      <IsiHalaman />
    </Suspense>
  );
}

async function IsiHalaman() {
  if (process.env.NODE_ENV === "production") notFound();
  // Waktu sekarang hanya boleh dibaca saat request (aturan Cache Components).
  await connection();
  return <Showcase sekarangIso={new Date().toISOString()} />;
}
