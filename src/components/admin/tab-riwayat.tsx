"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Table, TableEmpty, TBody, Td, THead, Th, Tr } from "@/components/ui/table";
import { labelAksi, ringkasDetail } from "@/lib/admin/log-label";
import type { LogItem } from "@/lib/admin/tipe";
import { formatTanggalWaktu } from "@/lib/utils/format";

const PER_HALAMAN = 20;

export function TabRiwayat({ riwayat }: { riwayat: LogItem[] }) {
  const [aksi, setAksi] = useState("");
  const [aktor, setAktor] = useState("");
  const [cari, setCari] = useState("");
  const [tampil, setTampil] = useState(PER_HALAMAN);

  const daftarAksi = useMemo(() => Array.from(new Set(riwayat.map((r) => r.aksi))).sort(), [riwayat]);
  const daftarAktor = useMemo(() => Array.from(new Set(riwayat.map((r) => r.aktor_nama))).sort(), [riwayat]);

  const tersaring = useMemo(() => {
    const kata = cari.trim().toLowerCase();
    return riwayat.filter(
      (r) =>
        (!aksi || r.aksi === aksi) &&
        (!aktor || r.aktor_nama === aktor) &&
        (!kata || (r.target ?? "").toLowerCase().includes(kata) || ringkasDetail(r.detail).toLowerCase().includes(kata)),
    );
  }, [riwayat, aksi, aktor, cari]);

  function ubahFilter(setter: (v: string) => void, nilai: string) {
    setter(nilai);
    setTampil(PER_HALAMAN);
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Select aria-label="Filter jenis aksi" value={aksi} onChange={(e) => ubahFilter(setAksi, e.target.value)}>
          <option value="">Semua aksi</option>
          {daftarAksi.map((a) => (
            <option key={a} value={a}>
              {labelAksi(a)}
            </option>
          ))}
        </Select>
        <Select aria-label="Filter pelaku" value={aktor} onChange={(e) => ubahFilter(setAktor, e.target.value)}>
          <option value="">Semua pelaku</option>
          {daftarAktor.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </Select>
        <Input aria-label="Cari target atau detail" placeholder="Cari target atau detail…" value={cari} onChange={(e) => ubahFilter(setCari, e.target.value)} />
      </div>

      <Table>
        <THead>
          <tr>
            <Th>Waktu</Th>
            <Th>Siapa</Th>
            <Th>Apa</Th>
            <Th>Target</Th>
            <Th>Detail</Th>
          </tr>
        </THead>
        <TBody>
          {tersaring.length === 0 ? (
            <TableEmpty
              colSpan={5}
              judul={riwayat.length === 0 ? "Belum ada riwayat" : "Tidak ada yang cocok"}
              pesan={riwayat.length === 0 ? "Perubahan akun, perumahan, pengajuan, dan evaluasi akan tercatat di sini." : "Ubah atau kosongkan filter."}
            />
          ) : (
            tersaring.slice(0, tampil).map((r) => (
              <Tr key={r.id}>
                <Td className="whitespace-nowrap">{formatTanggalWaktu(r.created_at)}</Td>
                <Td>{r.aktor_nama}</Td>
                <Td className="whitespace-nowrap font-semibold">{labelAksi(r.aksi)}</Td>
                <Td>{r.target ?? "-"}</Td>
                <Td className="max-w-xs whitespace-normal break-words text-muted">{ringkasDetail(r.detail) || "-"}</Td>
              </Tr>
            ))
          )}
        </TBody>
      </Table>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
        <p>
          Menampilkan {Math.min(tampil, tersaring.length)} dari {tersaring.length} catatan (maksimal 300 terbaru dimuat).
        </p>
        {tampil < tersaring.length ? (
          <Button variant="outline" onClick={() => setTampil((n) => n + PER_HALAMAN)}>
            Tampilkan lebih banyak
          </Button>
        ) : null}
      </div>
    </div>
  );
}
