import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import { formatRupiah, formatRupiahRingkas } from "@/lib/utils/format";

export function Card({ className, ...sisa }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-2xl border border-navy/5 bg-surface shadow-card", className)} {...sisa} />;
}

export function CardHeader({ className, ...sisa }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-wrap items-start justify-between gap-3 p-5 pb-0", className)} {...sisa} />;
}

export function CardTitle({ className, ...sisa }: HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn("text-base font-semibold text-navy", className)} {...sisa} />;
}

export function CardContent({ className, ...sisa }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5", className)} {...sisa} />;
}

type StatCardProps = {
  label: string;
  /** Angka biasa atau teks. Untuk uang, pakai prop `rupiah`. */
  nilai?: ReactNode;
  /** Nilai uang: tampil ringkas (Rp 12,5 jt), nilai penuh muncul saat disentuh/diarahkan kursor. */
  rupiah?: number;
  keterangan?: string;
  ikon?: ReactNode;
  className?: string;
};

/** Kartu ringkasan untuk dashboard. */
export function StatCard({ label, nilai, rupiah, keterangan, ikon, className }: StatCardProps) {
  return (
    <Card className={cn("p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-muted">{label}</p>
        {ikon ? <span className="text-gold-dark" aria-hidden>{ikon}</span> : null}
      </div>
      <p
        className="tabular mt-2 text-2xl font-bold text-navy"
        title={rupiah !== undefined ? formatRupiah(rupiah) : undefined}
      >
        {rupiah !== undefined ? formatRupiahRingkas(rupiah) : nilai}
      </p>
      {keterangan ? <p className="mt-1 text-xs text-muted">{keterangan}</p> : null}
    </Card>
  );
}
