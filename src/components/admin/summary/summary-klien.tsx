"use client";

import { useMemo, useState } from "react";
import { Download, FileSpreadsheet, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import type { DataSummary } from "@/lib/admin/summary";
import {
  FILTER_KOSONG,
  LABEL_JENIS,
  bangunTabelEkspor,
  hitungSubtotal,
  kelompokkan,
  saring,
  urutkan,
  type BarisSummary,
  type FilterSummary,
  type Grup,
  type JenisGrup,
  type KunciUrut,
  type TabSummary,
  type Urutan,
} from "@/lib/admin/summary-hitung";
import { cn } from "@/lib/utils/cn";
import { ModalLampiran } from "./modal-lampiran";
import { unduhCsv, unduhExcel } from "./ekspor";
import { RingkasSubtotal, TabelSummary } from "./tabel-summary";

const TAB: { id: TabSummary; label: string }[] = [
  { id: "pengajuan", label: "Pengajuan" },
  { id: "evaluasi", label: "Evaluasi" },
  { id: "gabungan", label: "Gabungan" },
];
const JENIS_GRUP = Object.keys(LABEL_JENIS) as JenisGrup[];
/** Pengelompokan sederhana untuk marketing (data milik sendiri). */
const JENIS_GRUP_PRIBADI: JenisGrup[] = ["bulan_tahun", "periode", "media"];
const URUTAN_AWAL: Urutan = { kunci: "waktu", arah: "desc" };

function semuaJalur(grup: Grup[]): string[] {
  return grup.flatMap((g) => [g.jalur, ...semuaJalur(g.anak)]);
}

export function SummaryKlien({
  data,
  dari,
  sampai,
  pribadi = false,
}: {
  data: DataSummary;
  dari: string;
  sampai: string;
  /** Tampilan marketing: tanpa filter Marketing, pengelompokan sederhana, lampiran lewat API sendiri. */
  pribadi?: boolean;
}) {
  const toast = useToast();
  const [tab, setTab] = useState<TabSummary>("gabungan");
  const [filter, setFilter] = useState<FilterSummary>(FILTER_KOSONG);
  const [urutan, setUrutan] = useState<Urutan>(URUTAN_AWAL);
  const [jenisGrup, setJenisGrup] = useState<JenisGrup[]>([]);
  const [tertutup, setTertutup] = useState<ReadonlySet<string>>(new Set());
  const [halaman, setHalaman] = useState(1);
  const [lampiran, setLampiran] = useState<BarisSummary | null>(null);
  const [mengekspor, setMengekspor] = useState<"excel" | "csv" | null>(null);

  const sumber = data[tab];
  const berurut = useMemo(() => urutkan(saring(sumber, filter), urutan), [sumber, filter, urutan]);
  const grup = useMemo(() => kelompokkan(berurut, jenisGrup), [berurut, jenisGrup]);
  const total = useMemo(() => hitungSubtotal(berurut), [berurut]);
  const filterAktif = JSON.stringify(filter) !== JSON.stringify(FILTER_KOSONG);

  function ubahFilter(sebagian: Partial<FilterSummary>) {
    setFilter((f) => ({ ...f, ...sebagian }));
    setHalaman(1);
  }
  function gantiTab(baru: TabSummary) {
    setTab(baru);
    setUrutan(URUTAN_AWAL);
    setTertutup(new Set());
    setHalaman(1);
  }
  function ubahUrutan(kunci: KunciUrut) {
    setUrutan((u) => (u.kunci === kunci ? { kunci, arah: u.arah === "asc" ? "desc" : "asc" } : { kunci, arah: kunci === "marketing" ? "asc" : "desc" }));
    setHalaman(1);
  }
  function toggleJenis(jenis: JenisGrup) {
    setJenisGrup((daftar) => (daftar.includes(jenis) ? daftar.filter((j) => j !== jenis) : [...daftar, jenis]));
    setTertutup(new Set());
    setHalaman(1);
  }
  function toggleGrup(jalur: string) {
    setTertutup((awal) => {
      const baru = new Set(awal);
      if (!baru.delete(jalur)) baru.add(jalur);
      return baru;
    });
  }

  async function ekspor(format: "excel" | "csv") {
    if (mengekspor) return;
    setMengekspor(format);
    try {
      const tabel = bangunTabelEkspor(tab, berurut, jenisGrup);
      const nama = `${pribadi ? "summary-saya" : "summary"}-${tab}-${dari}-sd-${sampai}`;
      if (format === "excel") await unduhExcel(tabel, nama);
      else unduhCsv(tabel, nama);
      toast.sukses(`File ${format === "excel" ? "Excel" : "CSV"} diunduh.`);
    } catch {
      toast.gagal("Gagal membuat file ekspor. Coba lagi.");
    } finally {
      setMengekspor(null);
    }
  }

  const kelompokGanda = jenisGrup.includes("perumahan") || jenisGrup.includes("media");

  return (
    <div className="space-y-5">
      {data.terpotong ? (
        <p role="alert" className="rounded-xl border border-gold-dark/40 bg-gold/15 p-3 text-sm text-navy">
          Data pada rentang ini sangat banyak dan hanya sebagian yang dimuat. Persempit rentang bulan agar semua data tampil dan terhitung.
        </p>
      ) : null}

      <div role="tablist" aria-label="Jenis data" className="flex gap-1 overflow-x-auto border-b border-navy/10">
        {TAB.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => gantiTab(t.id)}
            className={cn(
              "min-h-11 shrink-0 border-b-2 px-4 text-sm font-semibold transition",
              tab === t.id ? "border-gold-dark text-navy" : "border-transparent text-muted hover:text-navy",
            )}
          >
            {t.label} <span className="text-xs font-normal text-muted">({data[t.id].length})</span>
          </button>
        ))}
      </div>

      <Card>
        <CardContent className="space-y-4">
          <div className={cn("grid gap-3 sm:grid-cols-2", pribadi ? "lg:grid-cols-4" : "lg:grid-cols-5")}>
            <div className="relative sm:col-span-2 lg:col-span-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
              <Input
                aria-label="Cari"
                placeholder={pribadi ? "Cari perumahan, media…" : "Cari marketing, perumahan…"}
                className="pl-9"
                value={filter.cari}
                onChange={(e) => ubahFilter({ cari: e.target.value })}
              />
            </div>
            <Select aria-label="Filter periode" value={filter.periode ?? ""} onChange={(e) => ubahFilter({ periode: e.target.value === "" ? null : e.target.value === "2" ? 2 : 1 })}>
              <option value="">Semua periode</option>
              <option value="1">Periode 1</option>
              <option value="2">Periode 2</option>
            </Select>
            {pribadi ? null : (
            <Select aria-label="Filter marketing" value={filter.marketingId ?? ""} onChange={(e) => ubahFilter({ marketingId: e.target.value || null })}>
              <option value="">Semua marketing</option>
              {data.pilihanMarketing.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nama}
                </option>
              ))}
            </Select>
            )}
            <Select aria-label="Filter perumahan" value={filter.perumahan ?? ""} onChange={(e) => ubahFilter({ perumahan: e.target.value || null })}>
              <option value="">Semua perumahan</option>
              {data.pilihanPerumahan.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Select>
            <Select aria-label="Filter media" value={filter.media ?? ""} onChange={(e) => ubahFilter({ media: e.target.value || null })}>
              <option value="">Semua media</option>
              {data.pilihanMedia.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-navy" id="label-kelompok">
              Kelompokkan:
            </span>
            <div role="group" aria-labelledby="label-kelompok" className="flex flex-wrap gap-2">
              {(pribadi ? JENIS_GRUP_PRIBADI : JENIS_GRUP).map((jenis) => {
                const urutKe = jenisGrup.indexOf(jenis) + 1;
                return (
                  <button
                    key={jenis}
                    type="button"
                    aria-pressed={urutKe > 0}
                    onClick={() => toggleJenis(jenis)}
                    className={cn(
                      "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition md:min-h-9 md:px-3.5",
                      urutKe > 0 ? "border-navy bg-navy text-white" : "border-navy/25 bg-surface text-navy hover:bg-navy/5",
                    )}
                  >
                    {urutKe > 0 ? <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gold text-xs text-navy">{urutKe}</span> : null}
                    {LABEL_JENIS[jenis]}
                  </button>
                );
              })}
            </div>
            {jenisGrup.length > 1 ? <span className="text-xs text-muted">Angka = urutan tingkat (sesuai urutan klik).</span> : null}
          </div>
          {kelompokGanda ? (
            <p className="text-xs text-muted">
              Catatan: satu pengajuan dengan beberapa perumahan atau media dihitung di setiap grup-nya, sehingga jumlah subtotal antar grup bisa lebih besar dari total keseluruhan.
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-navy/10 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              {filterAktif ? (
                <Button variant="ghost" size="sm" onClick={() => ubahFilter(FILTER_KOSONG)}>
                  <X className="h-4 w-4" aria-hidden />
                  Reset filter
                </Button>
              ) : null}
              {jenisGrup.length > 0 ? (
                <>
                  <Button variant="outline" size="sm" onClick={() => setTertutup(new Set())}>
                    Buka semua
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setTertutup(new Set(semuaJalur(grup)))}>
                    Tutup semua
                  </Button>
                </>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => ekspor("csv")} loading={mengekspor === "csv"} disabled={berurut.length === 0}>
                <Download className="h-4 w-4" aria-hidden />
                CSV
              </Button>
              <Button size="sm" onClick={() => ekspor("excel")} loading={mengekspor === "excel"} disabled={berurut.length === 0}>
                <FileSpreadsheet className="h-4 w-4" aria-hidden />
                Excel
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <TabelSummary
        tab={tab}
        baris={berurut}
        grup={grup}
        urutan={urutan}
        onUrut={ubahUrutan}
        halaman={halaman}
        onHalaman={setHalaman}
        tertutup={tertutup}
        onToggleGrup={toggleGrup}
        onBukaLampiran={setLampiran}
        adaDataAwal={sumber.length > 0}
        pribadi={pribadi}
      />

      {berurut.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-navy px-5 py-4 text-white">
          <p className="text-sm font-semibold">Total keseluruhan ({total.jumlah} data)</p>
          <RingkasSubtotal tab={tab} sub={total} gelap />
        </div>
      ) : null}

      {lampiran ? <ModalLampiran baris={lampiran} onTutup={() => setLampiran(null)} endpoint={pribadi ? "/api/marketing/lampiran" : undefined} /> : null}
    </div>
  );
}
