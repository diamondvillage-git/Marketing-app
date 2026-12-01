import { periodeBerjalan, periodeSebelumnya } from "@/lib/utils/periode";
import type { TahunBulanPeriode } from "@/types";

/** Periode terdekat (mundur dari periode berjalan, maksimal 36 periode) yang memenuhi `cocok`; tidak ada -> periode berjalan. */
export function cariPeriode(cocok: (p: TahunBulanPeriode) => boolean): TahunBulanPeriode {
  const acuan = periodeBerjalan();
  let p = acuan;
  for (let i = 0; i < 36; i++) {
    if (cocok(p)) return p;
    p = periodeSebelumnya(p);
  }
  return acuan;
}
