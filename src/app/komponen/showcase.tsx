"use client";

import { useState } from "react";
import { Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, StatCard } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Checkbox, Field, Input, RupiahInput, Select } from "@/components/ui/input";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { PageTitle } from "@/components/ui/page-title";
import { Skeleton, SkeletonCard, SkeletonTable } from "@/components/ui/skeleton";
import { Table, TableEmpty, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { formatRupiah, formatTanggal } from "@/lib/utils/format";
import { opsiBulan } from "@/lib/utils/bulan";
import { labelPeriode, periodeBerjalan } from "@/lib/utils/periode";

const CONTOH = [
  { nama: "Budi Santoso", diajukan: 12_500_000, tersisa: 2_000_000, sudah: true },
  { nama: "Sari Wulandari", diajukan: 8_000_000, tersisa: 8_000_000, sudah: false },
  { nama: "Andi Pratama", diajukan: 950_000, tersisa: 120_000, sudah: true },
];

export function Showcase({ sekarangIso }: { sekarangIso: string }) {
  const toast = useToast();
  const [modal, setModal] = useState(false);
  const [konfirmasi, setKonfirmasi] = useState(false);
  const [dana, setDana] = useState<number | null>(1_500_000);
  const [memuat, setMemuat] = useState(false);
  const [urut, setUrut] = useState<"asc" | "desc">("asc");
  const [tampilKosong, setTampilKosong] = useState(false);
  const sekarang = periodeBerjalan(new Date(sekarangIso));

  const baris = [...CONTOH].sort((a, b) => (urut === "asc" ? 1 : -1) * a.nama.localeCompare(b.nama));

  function simulasiSimpan() {
    setMemuat(true);
    setTimeout(() => {
      setMemuat(false);
      toast.sukses("Data berhasil disimpan.");
    }, 1500);
  }

  return (
    <main className="mx-auto max-w-5xl space-y-8 p-4 md:p-8">
      <PageTitle
        label="Tahap 1"
        judul="Contoh"
        kataKunci="Komponen"
        deskripsi={`Periode berjalan: ${labelPeriode(sekarang)}. Hari ini ${formatTanggal(sekarangIso)}.`}
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="Total dana diajukan" rupiah={12_500_000} keterangan="Arahkan kursor / tahan untuk nilai penuh" ikon={<Wallet className="h-5 w-5" />} />
        <StatCard label="Marketing aktif" nilai={12} keterangan="dari 14 akun" />
        <StatCard label="Serapan" nilai="84,2%" />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Tombol</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button onClick={() => toast.sukses("Berhasil.")}>Utama (emas)</Button>
          <Button variant="secondary" onClick={() => toast.info("Informasi.")}>Navy</Button>
          <Button variant="outline" onClick={() => toast.gagal("Gagal menyimpan. Coba lagi.")}>Garis</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger" onClick={() => setKonfirmasi(true)}>Hapus</Button>
          <Button loading={memuat} onClick={simulasiSimpan}>Simpan Perubahan</Button>
          <Button disabled>Nonaktif</Button>
          <Button variant="outline" onClick={() => setModal(true)}>Buka modal</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Form</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Field label="Dana yang diajukan" wajib hint="Ketik angka, pemisah ribuan otomatis.">
            {(p) => <RupiahInput {...p} value={dana} onChange={setDana} placeholder="0" />}
          </Field>
          <Field label="Bulan">
            {(p) => (
              <Select {...p} defaultValue={sekarang.bulan}>
                {opsiBulan().map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Username" error="Username sudah dipakai.">
            {(p) => <Input {...p} defaultValue="budi" error="Username sudah dipakai." />}
          </Field>
          <Field label="Tahun (hanya baca)">
            {(p) => <Input {...p} value={sekarang.tahun} readOnly />}
          </Field>
          <div className="md:col-span-2">
            <Checkbox label="Meta Ads" defaultChecked />
            <Checkbox label="TikTok Ads" />
          </div>
          <p className="text-sm text-muted md:col-span-2">Nilai terisi: {formatRupiah(dana)}</p>
        </CardContent>
      </Card>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold uppercase tracking-wide">Tabel</h2>
          <Button size="sm" variant="outline" onClick={() => setTampilKosong((v) => !v)}>
            {tampilKosong ? "Tampilkan data" : "Tampilkan kosong"}
          </Button>
        </div>
        <Table>
          <THead>
            <Tr className="hover:bg-transparent">
              <Th arah={urut} onUrut={() => setUrut((u) => (u === "asc" ? "desc" : "asc"))}>Marketing</Th>
              <Th className="text-right">Diajukan</Th>
              <Th className="text-right">Tersisa</Th>
              <Th>Evaluasi</Th>
            </Tr>
          </THead>
          <TBody>
            {tampilKosong ? (
              <TableEmpty colSpan={4} judul="Belum ada pengajuan" pesan="Data akan muncul setelah marketing mengisi Pengajuan Dana pada periode ini." />
            ) : (
              baris.map((b) => (
                <Tr key={b.nama}>
                  <Td className="font-medium">{b.nama}</Td>
                  <Td className="tabular text-right" title={formatRupiah(b.diajukan)}>{formatRupiah(b.diajukan)}</Td>
                  <Td className="tabular text-right">{formatRupiah(b.tersisa)}</Td>
                  <Td><Badge variant={b.sudah ? "sukses" : "bahaya"}>{b.sudah ? "Sudah" : "Belum"}</Badge></Td>
                </Tr>
              ))
            )}
          </TBody>
        </Table>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold uppercase tracking-wide">Loading dan kosong</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
        <Card><SkeletonTable /></Card>
        <Skeleton className="h-10 w-48" />
        <EmptyState judul="Belum ada evaluasi" pesan="Isi Pengajuan Dana dulu, lalu buat laporan evaluasinya di sini." aksi={<Button size="sm">Isi Pengajuan Dana</Button>} />
      </section>

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title="Contoh modal"
        description="Esc, klik latar, atau tombol tutup menutup dialog. Fokus terkunci di dalam dialog."
        footer={
          <>
            <Button variant="outline" onClick={() => setModal(false)}>Batal</Button>
            <Button onClick={() => { setModal(false); toast.sukses("Tersimpan."); }}>Simpan</Button>
          </>
        }
      >
        <Field label="Nama perumahan">{(p) => <Input {...p} placeholder="Mis. Diamond Village" />}</Field>
      </Modal>

      <ConfirmDialog
        open={konfirmasi}
        onClose={() => setKonfirmasi(false)}
        berisiko
        judul="Nonaktifkan akun?"
        pesan="Marketing ini tidak akan bisa login sampai diaktifkan kembali."
        labelKonfirmasi="Ya, nonaktifkan"
        onConfirm={async () => {
          await new Promise((r) => setTimeout(r, 1000));
          toast.sukses("Akun dinonaktifkan.");
        }}
      />
    </main>
  );
}
