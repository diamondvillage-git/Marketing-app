"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { cn } from "@/lib/utils/cn";
import { opsiBulan } from "@/lib/utils/bulan";
import type { TahunBulanPeriode } from "@/types";

type Props = {
  nilai: TahunBulanPeriode;
  periodeBerjalan: TahunBulanPeriode;
  opsiTahun: number[];
};

/** Memilih Tahun-Bulan-Periode lewat alamat (?tahun=&bulan=&periode=) sehingga data dimuat ulang di server. */
export function PemilihPeriode({ nilai, periodeBerjalan, opsiTahun }: Props) {
  const router = useRouter();
  const [sedangPindah, mulaiPindah] = useTransition();
  const sedangBerjalan =
    nilai.tahun === periodeBerjalan.tahun && nilai.bulan === periodeBerjalan.bulan && nilai.periode === periodeBerjalan.periode;

  function pindah(baru: TahunBulanPeriode) {
    mulaiPindah(() => router.replace(`/admin?tahun=${baru.tahun}&bulan=${baru.bulan}&periode=${baru.periode}`));
  }

  return (
    <div className={cn("flex flex-wrap items-center gap-3", sedangPindah && "opacity-60")} aria-busy={sedangPindah}>
      <Select
        aria-label="Bulan"
        className="w-auto min-w-36"
        value={nilai.bulan}
        onChange={(e) => pindah({ ...nilai, bulan: Number(e.target.value) })}
      >
        {opsiBulan().map((b) => (
          <option key={b.value} value={b.value}>
            {b.label}
          </option>
        ))}
      </Select>
      <Select
        aria-label="Tahun"
        className="w-auto min-w-24"
        value={nilai.tahun}
        onChange={(e) => pindah({ ...nilai, tahun: Number(e.target.value) })}
      >
        {opsiTahun.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </Select>
      <Select
        aria-label="Periode"
        className="w-auto min-w-44"
        value={nilai.periode}
        onChange={(e) => pindah({ ...nilai, periode: Number(e.target.value) === 2 ? 2 : 1 })}
      >
        <option value={1}>Periode 1 (tgl 1-15)</option>
        <option value={2}>Periode 2 (tgl 16-akhir)</option>
      </Select>
      {sedangBerjalan ? null : (
        <Button variant="outline" size="sm" onClick={() => mulaiPindah(() => router.replace("/admin"))}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          Periode berjalan
        </Button>
      )}
    </div>
  );
}
