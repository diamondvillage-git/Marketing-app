import { ZONA_WAKTU } from "@/lib/constants";

const angkaId = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });
const angkaRingkas = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 0, maximumFractionDigits: 1 });

/** 1500000 -> "Rp 1.500.000" */
export function formatRupiah(nilai: number | null | undefined): string {
  if (nilai === null || nilai === undefined || Number.isNaN(nilai)) return "Rp 0";
  const bulat = Math.round(nilai);
  return `${bulat < 0 ? "-" : ""}Rp ${angkaId.format(Math.abs(bulat))}`;
}

const SATUAN: { batas: number; label: string }[] = [
  { batas: 1e12, label: "T" },
  { batas: 1e9, label: "M" },
  { batas: 1e6, label: "jt" },
  { batas: 1e3, label: "rb" },
];

/** 12500000 -> "Rp 12,5 jt"; 850000 -> "Rp 850 rb"; 2300000000 -> "Rp 2,3 M" */
export function formatRupiahRingkas(nilai: number | null | undefined): string {
  if (nilai === null || nilai === undefined || Number.isNaN(nilai)) return "Rp 0";
  const mutlak = Math.abs(nilai);
  const tanda = nilai < 0 ? "-" : "";

  for (let i = 0; i < SATUAN.length; i++) {
    const satuan = SATUAN[i];
    if (!satuan || mutlak < satuan.batas) continue;
    let hasil = Math.round((mutlak / satuan.batas) * 10) / 10;
    let label = satuan.label;
    // 999,96 rb dibulatkan menjadi 1000 rb -> naikkan ke satuan di atasnya
    const lebihBesar = SATUAN[i - 1];
    if (hasil >= 1000 && lebihBesar) {
      hasil = Math.round((mutlak / lebihBesar.batas) * 10) / 10;
      label = lebihBesar.label;
    }
    return `${tanda}Rp ${angkaRingkas.format(hasil)} ${label}`;
  }
  return `${tanda}Rp ${angkaId.format(Math.round(mutlak))}`;
}

/** Teks input -> angka. "1.500.000" -> 1500000; kosong -> null. */
export function parseRupiah(teks: string): number | null {
  const digit = teks.replace(/\D/g, "");
  return digit === "" ? null : Number(digit);
}

/** Angka -> teks untuk kolom input (tanpa "Rp"): 1500000 -> "1.500.000". */
export function formatAngkaInput(nilai: number | null | undefined): string {
  return nilai === null || nilai === undefined ? "" : angkaId.format(nilai);
}

/** Persentase: (0.756) -> "75,6%". Bagi nol -> "0%". */
export function formatPersen(bagian: number, total: number): string {
  if (!total) return "0%";
  return `${angkaRingkas.format((bagian / total) * 100)}%`;
}

// Intl dengan zona waktu tetap, supaya server (UTC) dan browser (WIB) menampilkan hasil yang sama.
const tanggalPanjang = new Intl.DateTimeFormat("id-ID", {
  timeZone: ZONA_WAKTU,
  day: "numeric",
  month: "long",
  year: "numeric",
});

const waktuSaja = new Intl.DateTimeFormat("id-ID", {
  timeZone: ZONA_WAKTU,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function keDate(nilai: string | Date | null | undefined): Date | null {
  if (!nilai) return null;
  const d = nilai instanceof Date ? nilai : new Date(nilai);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** "2026-11-27T10:00:00Z" -> "27 November 2026" (waktu Jakarta) */
export function formatTanggal(nilai: string | Date | null | undefined): string {
  const d = keDate(nilai);
  return d ? tanggalPanjang.format(d) : "-";
}

/** -> "27 November 2026, 17.00 WIB" */
export function formatTanggalWaktu(nilai: string | Date | null | undefined): string {
  const d = keDate(nilai);
  return d ? `${tanggalPanjang.format(d)}, ${waktuSaja.format(d)} WIB` : "-";
}

/** 1536000 -> "1,5 MB" (untuk ukuran lampiran) */
export function formatUkuranFile(byte: number): string {
  if (byte < 1024) return `${byte} B`;
  if (byte < 1024 * 1024) return `${angkaRingkas.format(byte / 1024)} KB`;
  return `${angkaRingkas.format(byte / (1024 * 1024))} MB`;
}
