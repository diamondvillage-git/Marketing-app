import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";
import { Card } from "./card";

export function Skeleton({ className, ...sisa }: HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden className={cn("rounded-lg bg-navy/10 motion-safe:animate-pulse", className)} {...sisa} />;
}

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <Card className={cn("space-y-3 p-5", className)} aria-busy="true">
      <Skeleton className="h-3 w-1/3" />
      <Skeleton className="h-7 w-2/3" />
      <Skeleton className="h-3 w-1/2" />
    </Card>
  );
}

export function SkeletonTable({ baris = 5, kolom = 4 }: { baris?: number; kolom?: number }) {
  return (
    <div className="space-y-3 p-4" aria-busy="true" aria-label="Memuat tabel">
      {Array.from({ length: baris }, (_, i) => (
        <div key={i} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${kolom}, minmax(0, 1fr))` }}>
          {Array.from({ length: kolom }, (_, j) => (
            <Skeleton key={j} className="h-5" />
          ))}
        </div>
      ))}
    </div>
  );
}
