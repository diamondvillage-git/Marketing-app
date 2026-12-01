import { z } from "zod";
import type { TahunBulanPeriode } from "@/types";

export type ParameterAlamat = Promise<Record<string, string | string[] | undefined>>;

const skemaPeriode = z.object({
  tahun: z.coerce.number().int().min(2020).max(2100),
  bulan: z.coerce.number().int().min(1).max(12),
  periode: z.coerce.number().pipe(z.union([z.literal(1), z.literal(2)])),
});

const pertama = (n: string | string[] | undefined): string | undefined => (Array.isArray(n) ? n[0] : n);

/** ?tahun=&bulan=&periode= dari alamat; tidak lengkap atau tidak valid -> `bawaan`. */
export function bacaPeriodeAlamat(param: Record<string, string | string[] | undefined>, bawaan: TahunBulanPeriode): TahunBulanPeriode {
  const hasil = skemaPeriode.safeParse({ tahun: pertama(param.tahun), bulan: pertama(param.bulan), periode: pertama(param.periode) });
  return hasil.success ? hasil.data : bawaan;
}

export function alamatPeriode(dasar: string, p: TahunBulanPeriode): string {
  return `${dasar}?tahun=${p.tahun}&bulan=${p.bulan}&periode=${p.periode}`;
}
