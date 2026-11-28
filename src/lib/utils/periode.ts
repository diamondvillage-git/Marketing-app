import { ZONA_WAKTU } from "@/lib/constants";
import type { TahunBulanPeriode } from "@/types";
import { namaBulan, namaBulanSingkat } from "./bulan";

/**
 * Periode 1 = tanggal 1-15, Periode 2 = tanggal 16 sampai akhir bulan,
 * dihitung menurut zona waktu Asia/Jakarta (bukan zona server/browser).
 */

const pemisahTanggal = new Intl.DateTimeFormat("en-CA", {
  timeZone: ZONA_WAKTU,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Tahun, bulan (1-12), dan tanggal dari sebuah momen, menurut waktu Jakarta. */
export function tanggalJakarta(sekarang: Date = new Date()): { tahun: number; bulan: number; tanggal: number } {
  const bagian = pemisahTanggal.formatToParts(sekarang);
  const ambil = (jenis: string): number => Number(bagian.find((b) => b.type === jenis)?.value);
  return { tahun: ambil("year"), bulan: ambil("month"), tanggal: ambil("day") };
}

export function periodeDariTanggal(tanggal: number): 1 | 2 {
  return tanggal <= 15 ? 1 : 2;
}

/** Periode yang sedang berjalan saat ini (waktu Jakarta). */
export function periodeBerjalan(sekarang: Date = new Date()): TahunBulanPeriode {
  const { tahun, bulan, tanggal } = tanggalJakarta(sekarang);
  return { tahun, bulan, periode: periodeDariTanggal(tanggal) };
}

export function periodeSebelumnya(p: TahunBulanPeriode): TahunBulanPeriode {
  if (p.periode === 2) return { ...p, periode: 1 };
  return p.bulan === 1
    ? { tahun: p.tahun - 1, bulan: 12, periode: 2 }
    : { tahun: p.tahun, bulan: p.bulan - 1, periode: 2 };
}

export function periodeBerikutnya(p: TahunBulanPeriode): TahunBulanPeriode {
  if (p.periode === 1) return { ...p, periode: 2 };
  return p.bulan === 12
    ? { tahun: p.tahun + 1, bulan: 1, periode: 1 }
    : { tahun: p.tahun, bulan: p.bulan + 1, periode: 1 };
}

/** `jumlah` periode berakhir di `sampai`, urut dari terlama ke terbaru (untuk grafik tren). */
export function periodeTerakhir(jumlah: number, sampai: TahunBulanPeriode = periodeBerjalan()): TahunBulanPeriode[] {
  const hasil: TahunBulanPeriode[] = [];
  let kini = sampai;
  for (let i = 0; i < jumlah; i++) {
    hasil.unshift(kini);
    kini = periodeSebelumnya(kini);
  }
  return hasil;
}

/** Kunci teks yang bisa diurutkan: "2026-11-P1". */
export function kunciPeriode(p: TahunBulanPeriode): string {
  return `${p.tahun}-${String(p.bulan).padStart(2, "0")}-P${p.periode}`;
}

/** Pembanding untuk Array.sort (terlama dulu). */
export function bandingkanPeriode(a: TahunBulanPeriode, b: TahunBulanPeriode): number {
  return kunciPeriode(a).localeCompare(kunciPeriode(b));
}

export function samaPeriode(a: TahunBulanPeriode, b: TahunBulanPeriode): boolean {
  return a.tahun === b.tahun && a.bulan === b.bulan && a.periode === b.periode;
}

/** "Periode 1 November 2026" */
export function labelPeriode(p: TahunBulanPeriode): string {
  return `Periode ${p.periode} ${namaBulan(p.bulan)} ${p.tahun}`;
}

/** Singkat untuk sumbu grafik: "P1 Nov 26" */
export function labelPeriodeSingkat(p: TahunBulanPeriode): string {
  return `P${p.periode} ${namaBulanSingkat(p.bulan)} ${String(p.tahun).slice(-2)}`;
}

export function jumlahHariDalamBulan(tahun: number, bulan: number): number {
  return new Date(Date.UTC(tahun, bulan, 0)).getUTCDate();
}

/** Rentang tanggal periode dalam format YYYY-MM-DD (berguna untuk tampilan/filter). */
export function rentangTanggalPeriode(p: TahunBulanPeriode): { mulai: string; selesai: string } {
  const bln = String(p.bulan).padStart(2, "0");
  const akhir = p.periode === 1 ? 15 : jumlahHariDalamBulan(p.tahun, p.bulan);
  const awal = p.periode === 1 ? 1 : 16;
  return {
    mulai: `${p.tahun}-${bln}-${String(awal).padStart(2, "0")}`,
    selesai: `${p.tahun}-${bln}-${String(akhir).padStart(2, "0")}`,
  };
}
