import { labelBulanTahun } from "@/lib/utils/bulan";
import { formatTanggalWaktu } from "@/lib/utils/format";
import type { LampiranItem } from "@/types";

/** Logika murni Summary admin: filter, urutan, pengelompokan, subtotal, dan susunan ekspor. */

export type TabSummary = "pengajuan" | "evaluasi" | "gabungan";
export type JenisGrup = "bulan_tahun" | "periode" | "marketing" | "perumahan" | "media";
export type KunciUrut = "waktu" | "marketing" | "diajukan" | "tersisa" | "terpakai" | "diperbarui";
export type Urutan = { kunci: KunciUrut; arah: "asc" | "desc" };

export type BarisSummary = {
  id: string;
  marketingId: string;
  marketing: string;
  tahun: number;
  bulan: number;
  periode: 1 | 2;
  diajukan: number | null;
  tersisa: number | null;
  terpakai: number | null;
  perumahan: string[];
  media: string[];
  mediaLainnya: string | null;
  lampiran: LampiranItem[];
  /** updated_at berbeda dari created_at pada pengajuan atau evaluasi terkait. */
  diedit: boolean;
  diperbarui: string;
  sudahEvaluasi: boolean;
};

export type FilterSummary = {
  periode: 1 | 2 | null;
  marketingId: string | null;
  perumahan: string | null;
  media: string | null;
  cari: string;
};
export const FILTER_KOSONG: FilterSummary = { periode: null, marketingId: null, perumahan: null, media: null, cari: "" };

export const LABEL_JENIS: Record<JenisGrup, string> = {
  bulan_tahun: "Bulan-Tahun",
  periode: "Periode",
  marketing: "Marketing",
  perumahan: "Perumahan",
  media: "Media",
};

const pad = (n: number): string => String(n).padStart(2, "0");
const banding = (a: string, b: string): number => a.localeCompare(b, "id");

/** Media sebagai teks; "Lainnya" disertai isian bebasnya. */
export function teksMedia(b: Pick<BarisSummary, "media" | "mediaLainnya">): string {
  return b.media.map((m) => (m === "Lainnya" && b.mediaLainnya ? `Lainnya (${b.mediaLainnya})` : m)).join(", ");
}

export function kunciWaktu(b: Pick<BarisSummary, "tahun" | "bulan" | "periode">): number {
  return (b.tahun * 100 + b.bulan) * 10 + b.periode;
}

/* ---------------- filter & urutan ---------------- */

export function saring(baris: BarisSummary[], f: FilterSummary): BarisSummary[] {
  const kata = f.cari.trim().toLowerCase();
  return baris.filter((b) => {
    if (f.periode !== null && b.periode !== f.periode) return false;
    if (f.marketingId !== null && b.marketingId !== f.marketingId) return false;
    if (f.perumahan !== null && !b.perumahan.includes(f.perumahan)) return false;
    if (f.media !== null && !b.media.includes(f.media)) return false;
    if (kata) {
      const gudang = [b.marketing, b.perumahan.join(" "), teksMedia(b), labelBulanTahun(b.tahun, b.bulan)]
        .join(" ")
        .toLowerCase();
      if (!gudang.includes(kata)) return false;
    }
    return true;
  });
}

function nilaiUrut(b: BarisSummary, kunci: KunciUrut): string | number | null {
  switch (kunci) {
    case "waktu":
      return kunciWaktu(b);
    case "marketing":
      return b.marketing;
    case "diajukan":
      return b.diajukan;
    case "tersisa":
      return b.tersisa;
    case "terpakai":
      return b.terpakai;
    case "diperbarui":
      return Date.parse(b.diperbarui) || 0;
  }
}

/** Urutan stabil; nilai kosong (null) selalu di bawah. */
export function urutkan(baris: BarisSummary[], u: Urutan): BarisSummary[] {
  const arah = u.arah === "asc" ? 1 : -1;
  return [...baris].sort((a, b) => {
    const x = nilaiUrut(a, u.kunci);
    const y = nilaiUrut(b, u.kunci);
    if (x === null && y === null) return 0;
    if (x === null) return 1;
    if (y === null) return -1;
    const hasil = typeof x === "string" && typeof y === "string" ? banding(x, y) : Number(x) - Number(y);
    return hasil * arah;
  });
}

/* ---------------- subtotal & pengelompokan ---------------- */

export type Subtotal = { jumlah: number; diajukan: number; tersisa: number; terpakai: number };

export function hitungSubtotal(baris: BarisSummary[]): Subtotal {
  const hasil: Subtotal = { jumlah: baris.length, diajukan: 0, tersisa: 0, terpakai: 0 };
  for (const b of baris) {
    hasil.diajukan += b.diajukan ?? 0;
    hasil.tersisa += b.tersisa ?? 0;
    hasil.terpakai += b.terpakai ?? 0;
  }
  return hasil;
}

export type Grup = {
  /** Jalur unik, dipakai sebagai kunci buka/tutup. */
  jalur: string;
  jenis: JenisGrup;
  label: string;
  tingkat: number;
  subtotal: Subtotal;
  anak: Grup[];
  baris: BarisSummary[];
};

function kunciDanLabel(b: BarisSummary, jenis: JenisGrup): { kunci: string; label: string }[] {
  const daftar = (nilai: string[], kosong: string) =>
    Array.from(new Set(nilai.length ? nilai : [""])).map((n) => ({ kunci: n, label: n || kosong }));
  switch (jenis) {
    case "bulan_tahun":
      return [{ kunci: `${b.tahun}-${pad(b.bulan)}`, label: labelBulanTahun(b.tahun, b.bulan) }];
    case "periode":
      return [{ kunci: String(b.periode), label: `Periode ${b.periode}` }];
    case "marketing":
      return [{ kunci: b.marketingId, label: b.marketing }];
    case "perumahan":
      return daftar(b.perumahan, "(Tanpa perumahan)");
    case "media":
      return daftar(b.media, "(Tanpa media)");
  }
}

/**
 * Pohon grup berurutan sesuai `daftarJenis` (tingkat pertama = jenis pertama).
 * Baris dengan beberapa perumahan/media masuk ke SETIAP grup-nya, sehingga jumlah subtotal
 * sejajar bisa lebih besar dari total keseluruhan. Subtotal tiap grup dihitung dari baris unik grup itu.
 */
export function kelompokkan(baris: BarisSummary[], daftarJenis: JenisGrup[], jalurInduk = "", tingkat = 0): Grup[] {
  const jenis = daftarJenis[0];
  if (!jenis) return [];
  const sisa = daftarJenis.slice(1);

  const ember = new Map<string, { label: string; isi: BarisSummary[] }>();
  for (const b of baris) {
    for (const { kunci, label } of kunciDanLabel(b, jenis)) {
      const ada = ember.get(kunci);
      if (ada) ada.isi.push(b);
      else ember.set(kunci, { label, isi: [b] });
    }
  }

  return Array.from(ember, ([kunci, { label, isi }]) => {
    const jalur = `${jalurInduk}/${jenis}:${kunci}`;
    return {
      jalur,
      jenis,
      label,
      tingkat,
      subtotal: hitungSubtotal(isi),
      anak: sisa.length ? kelompokkan(isi, sisa, jalur, tingkat + 1) : [],
      baris: sisa.length ? [] : isi,
      _kunci: kunci,
    };
  })
    .sort((a, b) => {
      if (jenis === "bulan_tahun") return banding(b._kunci, a._kunci); // terbaru dulu
      if (jenis === "periode") return banding(a._kunci, b._kunci);
      return banding(a.label, b.label);
    })
    .map((g) => {
      const { _kunci, ...grup } = g;
      void _kunci;
      return grup;
    });
}

/* ---------------- ekspor ---------------- */

export type SelEkspor = string | number | null;
export type TabelEkspor = { header: string[]; baris: SelEkspor[][] };

type KolomEkspor = {
  header: string;
  nilai: (b: BarisSummary) => SelEkspor;
  /** Kolom uang yang diisi subtotal pada baris judul grup dan baris total. */
  jumlah?: "diajukan" | "tersisa" | "terpakai";
};

/**
 * Teks yang diawali = + - @ dapat dijalankan sebagai rumus di Excel (CSV/formula injection).
 * Data marketing (mis. isian "Lainnya") tidak dipercaya, jadi diberi awalan apostrof.
 */
export function amankanSel(teks: string): string {
  return /^[=+\-@\t\r]/.test(teks) ? `'${teks}` : teks;
}

const serapan = (b: BarisSummary): number | null =>
  b.diajukan !== null && b.terpakai !== null && b.diajukan > 0 ? Math.round((b.terpakai / b.diajukan) * 1000) / 10 : null;

const kolomUmum: KolomEkspor[] = [
  { header: "Bulan-Tahun", nilai: (b) => labelBulanTahun(b.tahun, b.bulan) },
  { header: "Periode", nilai: (b) => `Periode ${b.periode}` },
  { header: "Marketing", nilai: (b) => b.marketing },
  { header: "Perumahan", nilai: (b) => b.perumahan.join(", ") },
  { header: "Media", nilai: (b) => teksMedia(b) },
];
const kolomAkhir: KolomEkspor[] = [
  { header: "Diedit", nilai: (b) => (b.diedit ? "Ya" : "Tidak") },
  { header: "Diperbarui", nilai: (b) => formatTanggalWaktu(b.diperbarui) },
];

export function kolomEkspor(tab: TabSummary): KolomEkspor[] {
  if (tab === "pengajuan") {
    return [...kolomUmum, { header: "Dana Diajukan", nilai: (b) => b.diajukan, jumlah: "diajukan" }, ...kolomAkhir];
  }
  if (tab === "evaluasi") {
    return [
      ...kolomUmum,
      { header: "Dana Tersisa", nilai: (b) => b.tersisa, jumlah: "tersisa" },
      { header: "Jumlah Lampiran", nilai: (b) => b.lampiran.length },
      ...kolomAkhir,
    ];
  }
  return [
    ...kolomUmum,
    { header: "Dana Diajukan", nilai: (b) => b.diajukan, jumlah: "diajukan" },
    { header: "Dana Tersisa", nilai: (b) => b.tersisa, jumlah: "tersisa" },
    { header: "Dana Terpakai", nilai: (b) => b.terpakai, jumlah: "terpakai" },
    { header: "Serapan (%)", nilai: serapan },
    { header: "Status Evaluasi", nilai: (b) => (b.sudahEvaluasi ? "Sudah" : "Belum") },
    { header: "Jumlah Lampiran", nilai: (b) => b.lampiran.length },
    ...kolomAkhir,
  ];
}

/**
 * Tabel ekspor sesuai filter, urutan, dan pengelompokan aktif. Dengan pengelompokan: setiap grup diawali
 * satu baris judul yang memuat subtotalnya. Diakhiri satu baris total keseluruhan (baris unik).
 */
export function bangunTabelEkspor(tab: TabSummary, baris: BarisSummary[], daftarJenis: JenisGrup[]): TabelEkspor {
  const kolom = kolomEkspor(tab);
  const aman = (v: SelEkspor): SelEkspor => (typeof v === "string" ? amankanSel(v) : v);
  const hasil: SelEkspor[][] = [];

  const barisSubtotal = (judul: string, sub: Subtotal): SelEkspor[] =>
    kolom.map((k, i) => (i === 0 ? aman(judul) : k.jumlah ? sub[k.jumlah] : null));

  const tulis = (grup: Grup[]): void => {
    for (const g of grup) {
      const judul = `${"    ".repeat(g.tingkat)}${LABEL_JENIS[g.jenis]}: ${g.label} (${g.subtotal.jumlah} data)`;
      hasil.push(barisSubtotal(judul, g.subtotal));
      if (g.anak.length) tulis(g.anak);
      for (const b of g.baris) hasil.push(kolom.map((k) => aman(k.nilai(b))));
    }
  };

  if (daftarJenis.length) tulis(kelompokkan(baris, daftarJenis));
  else for (const b of baris) hasil.push(kolom.map((k) => aman(k.nilai(b))));

  hasil.push(barisSubtotal(`TOTAL KESELURUHAN (${baris.length} data)`, hitungSubtotal(baris)));
  return { header: kolom.map((k) => k.header), baris: hasil };
}
