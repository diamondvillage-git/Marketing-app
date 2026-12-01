"use client";

import type { ReactNode } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, Paperclip } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TBody, Td, THead, Th, Tr } from "@/components/ui/table";
import {
  LABEL_JENIS,
  teksMedia,
  type BarisSummary,
  type Grup,
  type KunciUrut,
  type Subtotal,
  type TabSummary,
  type Urutan,
} from "@/lib/admin/summary-hitung";
import { labelBulanTahun } from "@/lib/utils/bulan";
import { formatPersen, formatRupiah, formatRupiahRingkas, formatTanggalWaktu } from "@/lib/utils/format";

export const BARIS_PER_HALAMAN = 25;
export const GRUP_PER_HALAMAN = 10;

function Uang({ nilai }: { nilai: number | null }) {
  if (nilai === null) return <span className="text-muted">-</span>;
  return <span title={formatRupiah(nilai)}>{formatRupiahRingkas(nilai)}</span>;
}

type Kolom = {
  id: string;
  label: string;
  urut?: KunciUrut;
  kanan?: boolean;
  sel: (b: BarisSummary) => ReactNode;
};

function kolomTabel(tab: TabSummary, bukaLampiran: (b: BarisSummary) => void, pribadi: boolean): Kolom[] {
  const kolom = kolomSemua(tab, bukaLampiran);
  return pribadi ? kolom.filter((k) => k.id !== "marketing") : kolom;
}

function kolomSemua(tab: TabSummary, bukaLampiran: (b: BarisSummary) => void): Kolom[] {
  const waktu: Kolom = {
    id: "waktu",
    label: "Periode",
    urut: "waktu",
    sel: (b) => (
      <span className="whitespace-nowrap">
        {labelBulanTahun(b.tahun, b.bulan)} · P{b.periode}
      </span>
    ),
  };
  const marketing: Kolom = { id: "marketing", label: "Marketing", urut: "marketing", sel: (b) => <span className="font-semibold">{b.marketing}</span> };
  const perumahan: Kolom = {
    id: "perumahan",
    label: "Perumahan",
    sel: (b) => <span className="block max-w-56 whitespace-normal">{b.perumahan.join(", ") || "-"}</span>,
  };
  const media: Kolom = {
    id: "media",
    label: "Media",
    sel: (b) => <span className="block max-w-48 whitespace-normal">{teksMedia(b) || "-"}</span>,
  };
  const uang = (id: string, label: string, kunci: "diajukan" | "tersisa" | "terpakai"): Kolom => ({
    id,
    label,
    urut: kunci,
    kanan: true,
    sel: (b) => <Uang nilai={b[kunci]} />,
  });
  const lampiran: Kolom = {
    id: "lampiran",
    label: "Lampiran",
    sel: (b) =>
      b.lampiran.length === 0 ? (
        <span className="text-muted">-</span>
      ) : (
        <Button variant="ghost" size="sm" onClick={() => bukaLampiran(b)} aria-label={`Lihat ${b.lampiran.length} lampiran ${b.marketing}`}>
          <Paperclip className="h-4 w-4" aria-hidden />
          {b.lampiran.length}
        </Button>
      ),
  };
  const diperbarui: Kolom = {
    id: "diperbarui",
    label: "Diperbarui",
    urut: "diperbarui",
    sel: (b) => (
      <span className="flex items-center gap-2 whitespace-nowrap">
        {formatTanggalWaktu(b.diperbarui)}
        {b.diedit ? <Badge variant="info">Diedit</Badge> : null}
      </span>
    ),
  };

  if (tab === "pengajuan") return [waktu, marketing, perumahan, media, uang("diajukan", "Dana diajukan", "diajukan"), diperbarui];
  if (tab === "evaluasi") return [waktu, marketing, perumahan, media, uang("tersisa", "Dana tersisa", "tersisa"), lampiran, diperbarui];
  return [
    waktu,
    marketing,
    perumahan,
    media,
    uang("diajukan", "Diajukan", "diajukan"),
    uang("tersisa", "Tersisa", "tersisa"),
    uang("terpakai", "Terpakai", "terpakai"),
    {
      id: "serapan",
      label: "Serapan",
      kanan: true,
      sel: (b) => (b.diajukan !== null && b.terpakai !== null && b.diajukan > 0 ? formatPersen(b.terpakai, b.diajukan) : <span className="text-muted">-</span>),
    },
    {
      id: "status",
      label: "Evaluasi",
      sel: (b) => <Badge variant={b.sudahEvaluasi ? "sukses" : "peringatan"}>{b.sudahEvaluasi ? "Sudah" : "Belum"}</Badge>,
    },
    lampiran,
    diperbarui,
  ];
}

/** Ringkasan subtotal untuk judul grup dan baris total, sesuai kolom uang tiap tab. */
export function RingkasSubtotal({ tab, sub, gelap = false }: { tab: TabSummary; sub: Subtotal; gelap?: boolean }) {
  const bagian: [string, number][] =
    tab === "pengajuan"
      ? [["Diajukan", sub.diajukan]]
      : tab === "evaluasi"
        ? [["Tersisa", sub.tersisa]]
        : [
            ["Diajukan", sub.diajukan],
            ["Tersisa", sub.tersisa],
            ["Terpakai", sub.terpakai],
          ];
  return (
    <span className={`flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium ${gelap ? "text-mist" : "text-muted"}`}>
      {bagian.map(([label, nilai]) => (
        <span key={label} title={formatRupiah(nilai)}>
          {label} <span className={`font-semibold ${gelap ? "text-white" : "text-navy"}`}>{formatRupiahRingkas(nilai)}</span>
        </span>
      ))}
    </span>
  );
}

type Props = {
  tab: TabSummary;
  /** Baris yang sudah disaring dan diurutkan. */
  baris: BarisSummary[];
  /** Pohon grup; kosong bila tidak ada pengelompokan. */
  grup: Grup[];
  urutan: Urutan;
  onUrut: (kunci: KunciUrut) => void;
  halaman: number;
  onHalaman: (halaman: number) => void;
  tertutup: ReadonlySet<string>;
  onToggleGrup: (jalur: string) => void;
  onBukaLampiran: (b: BarisSummary) => void;
  adaDataAwal: boolean;
  /** Tampilan marketing: tanpa kolom Marketing dan dengan pesan kosong yang sesuai. */
  pribadi?: boolean;
};

export function TabelSummary({ tab, baris, grup, urutan, onUrut, halaman, onHalaman, tertutup, onToggleGrup, onBukaLampiran, adaDataAwal, pribadi = false }: Props) {
  const kolom = kolomTabel(tab, onBukaLampiran, pribadi);
  const bergrup = grup.length > 0;

  const jumlahItem = bergrup ? grup.length : baris.length;
  const perHalaman = bergrup ? GRUP_PER_HALAMAN : BARIS_PER_HALAMAN;
  const jumlahHalaman = Math.max(1, Math.ceil(jumlahItem / perHalaman));
  const sekarang = Math.min(halaman, jumlahHalaman);
  const potong = <T,>(daftar: T[]): T[] => daftar.slice((sekarang - 1) * perHalaman, sekarang * perHalaman);

  const barisData = (b: BarisSummary, indent = 0): ReactNode => (
    <Tr key={`${b.id}-${indent}`}>
      {kolom.map((k, i) => (
        <Td key={k.id} className={k.kanan ? "text-right tabular" : undefined} style={i === 0 && indent ? { paddingLeft: `${1 + indent * 1.25}rem` } : undefined}>
          {k.sel(b)}
        </Td>
      ))}
    </Tr>
  );

  const renderGrup = (g: Grup): ReactNode[] => {
    const terbuka = !tertutup.has(g.jalur);
    const judul = (
      <Tr key={g.jalur} className="bg-navy/5">
        <Td colSpan={kolom.length} style={{ paddingLeft: `${1 + g.tingkat * 1.25}rem` }}>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <button
              type="button"
              onClick={() => onToggleGrup(g.jalur)}
              aria-expanded={terbuka}
              className="flex min-h-11 items-center gap-2 text-left text-sm font-semibold text-navy md:min-h-0"
            >
              {terbuka ? <ChevronDown className="h-4 w-4 shrink-0" aria-hidden /> : <ChevronRight className="h-4 w-4 shrink-0" aria-hidden />}
              <span className="text-xs font-medium uppercase tracking-wide text-muted">{LABEL_JENIS[g.jenis]}</span>
              {g.label}
              <Badge variant="netral">{g.subtotal.jumlah} data</Badge>
            </button>
            <RingkasSubtotal tab={tab} sub={g.subtotal} />
          </div>
        </Td>
      </Tr>
    );
    if (!terbuka) return [judul];
    return [judul, ...g.anak.flatMap(renderGrup), ...g.baris.map((b) => barisData(b, g.tingkat + 1))];
  };

  if (jumlahItem === 0) {
    return adaDataAwal ? (
      <EmptyState judul="Tidak ada data yang cocok" pesan="Ubah atau kosongkan filter dan pencarian." />
    ) : (
      <EmptyState judul="Belum ada data pada rentang ini" pesan={pribadi ? "Ubah rentang bulan di atas, atau isi Pengajuan Dana dan Laporan Evaluasi lebih dulu." : "Ubah rentang bulan di atas, atau tunggu marketing mengisi pengajuan dan evaluasi."} />
    );
  }

  return (
    <div className="space-y-3">
      <Table>
        <THead>
          <tr>
            {kolom.map((k) => (
              <Th
                key={k.id}
                className={k.kanan ? "text-right" : "text-left"}
                arah={k.urut && urutan.kunci === k.urut ? urutan.arah : undefined}
                onUrut={k.urut ? () => onUrut(k.urut as KunciUrut) : undefined}
              >
                {k.label}
              </Th>
            ))}
          </tr>
        </THead>
        <TBody>{bergrup ? potong(grup).flatMap(renderGrup) : potong(baris).map((b) => barisData(b))}</TBody>
      </Table>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
        <p>
          {bergrup ? `Grup ${(sekarang - 1) * perHalaman + 1}-${Math.min(sekarang * perHalaman, jumlahItem)} dari ${jumlahItem}` : `Data ${(sekarang - 1) * perHalaman + 1}-${Math.min(sekarang * perHalaman, jumlahItem)} dari ${jumlahItem}`}
        </p>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => onHalaman(sekarang - 1)} disabled={sekarang <= 1} aria-label="Halaman sebelumnya">
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </Button>
          <span aria-live="polite">
            Halaman {sekarang} dari {jumlahHalaman}
          </span>
          <Button variant="outline" size="sm" onClick={() => onHalaman(sekarang + 1)} disabled={sekarang >= jumlahHalaman} aria-label="Halaman berikutnya">
            <ChevronRight className="h-4 w-4" aria-hidden />
          </Button>
        </div>
      </div>
    </div>
  );
}
