"use client";

import { Lock } from "lucide-react";
import { Field, Input, Select } from "@/components/ui/input";
import { namaBulan, opsiBulan } from "@/lib/utils/bulan";
import type { TahunBulanPeriode } from "@/types";

type Props = {
  nilai: TahunBulanPeriode;
  onUbah: (baru: TahunBulanPeriode) => void;
  opsiTahun: number[];
  /** Mode edit: periode hanya baca (tidak boleh dipindahkan). */
  terkunci?: boolean;
};

/** Pilihan Tahun, Bulan, dan Periode (1 = tgl 1-15, 2 = tgl 16-akhir bulan). */
export function PemilihPeriodeForm({ nilai, onUbah, opsiTahun, terkunci = false }: Props) {
  const tahun = Array.from(new Set([...opsiTahun, nilai.tahun])).sort((a, b) => b - a);

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Field label="Bulan" wajib>
        {(p) =>
          terkunci ? (
            <Input {...p} readOnly value={namaBulan(nilai.bulan)} />
          ) : (
            <Select {...p} value={nilai.bulan} onChange={(e) => onUbah({ ...nilai, bulan: Number(e.target.value) })}>
              {opsiBulan().map((b) => (
                <option key={b.value} value={b.value}>
                  {b.label}
                </option>
              ))}
            </Select>
          )
        }
      </Field>
      <Field label="Tahun" wajib>
        {(p) =>
          terkunci ? (
            <Input {...p} readOnly value={String(nilai.tahun)} />
          ) : (
            <Select {...p} value={nilai.tahun} onChange={(e) => onUbah({ ...nilai, tahun: Number(e.target.value) })}>
              {tahun.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          )
        }
      </Field>
      <Field label="Periode" wajib>
        {(p) =>
          terkunci ? (
            <div className="relative">
              <Input {...p} readOnly value={nilai.periode === 1 ? "Periode 1 (tgl 1-15)" : "Periode 2 (tgl 16-akhir)"} className="pr-10" />
              <Lock className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
            </div>
          ) : (
            <Select {...p} value={nilai.periode} onChange={(e) => onUbah({ ...nilai, periode: Number(e.target.value) === 2 ? 2 : 1 })}>
              <option value={1}>Periode 1 (tgl 1-15)</option>
              <option value={2}>Periode 2 (tgl 16-akhir)</option>
            </Select>
          )
        }
      </Field>
    </div>
  );
}
