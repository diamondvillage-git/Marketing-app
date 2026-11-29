import { Card } from "@/components/ui/card";
import { Skeleton, SkeletonTable } from "@/components/ui/skeleton";

/** Kerangka loading umum halaman admin: baris filter, tab, lalu tabel. */
export function SkeletonHalaman() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Memuat halaman">
      <Skeleton className="h-11 w-full max-w-xl" />
      <div className="flex gap-2">
        <Skeleton className="h-11 w-28 rounded-full" />
        <Skeleton className="h-11 w-28 rounded-full" />
        <Skeleton className="h-11 w-28 rounded-full" />
      </div>
      <Card>
        <SkeletonTable baris={6} kolom={5} />
      </Card>
    </div>
  );
}
