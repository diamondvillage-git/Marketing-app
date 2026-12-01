"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils/cn";
import { bacaBulan, rentangValid } from "@/lib/admin/summary-rentang";

/** Memilih rentang Tahun-Bulan lewat alamat (?dari=&sampai=), sehingga server memuat ulang datanya. */
export function PemilihRentang({ dari, sampai, basePath = "/admin/summary" }: { dari: string; sampai: string; basePath?: string }) {
  const router = useRouter();
  const [sedangPindah, mulaiPindah] = useTransition();
  const [nilai, setNilai] = useState({ dari, sampai });
  const [galat, setGalat] = useState<string>();

  function ubah(kunci: "dari" | "sampai", teks: string) {
    const baru = { ...nilai, [kunci]: teks };
    setNilai(baru);
    const a = bacaBulan(baru.dari);
    const b = bacaBulan(baru.sampai);
    if (!a || !b) return setGalat("Pilih bulan dan tahun yang lengkap.");
    if (!rentangValid(a, b)) return setGalat("Rentang harus berurutan dan paling lama 60 bulan.");
    setGalat(undefined);
    mulaiPindah(() => router.replace(`${basePath}?dari=${baru.dari}&sampai=${baru.sampai}`));
  }

  return (
    <div className={cn("space-y-1", sedangPindah && "opacity-60")} aria-busy={sedangPindah}>
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
        <label htmlFor="rentang-dari">Dari</label>
        <Input id="rentang-dari" type="month" className="w-auto" value={nilai.dari} onChange={(e) => ubah("dari", e.target.value)} />
        <label htmlFor="rentang-sampai">sampai</label>
        <Input id="rentang-sampai" type="month" className="w-auto" value={nilai.sampai} onChange={(e) => ubah("sampai", e.target.value)} />
      </div>
      {galat ? (
        <p role="alert" className="text-xs text-crimson">
          {galat}
        </p>
      ) : null}
    </div>
  );
}
