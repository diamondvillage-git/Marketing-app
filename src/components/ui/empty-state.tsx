import type { ReactNode } from "react";
import { Inbox } from "lucide-react";
import { cn } from "@/lib/utils/cn";

/** Tampilan kosong di luar tabel: jelaskan penyebab dan arahkan langkah berikutnya. */
export function EmptyState({
  judul,
  pesan,
  aksi,
  ikon,
  className,
}: {
  judul: string;
  pesan?: string;
  aksi?: ReactNode;
  ikon?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center rounded-2xl border border-dashed border-navy/20 bg-surface/60 px-6 py-12 text-center", className)}>
      <span className="mb-3 text-navy-300" aria-hidden>{ikon ?? <Inbox className="h-10 w-10" />}</span>
      <p className="font-semibold text-navy">{judul}</p>
      {pesan ? <p className="mt-1 max-w-sm text-sm text-muted">{pesan}</p> : null}
      {aksi ? <div className="mt-4">{aksi}</div> : null}
    </div>
  );
}
