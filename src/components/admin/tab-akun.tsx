"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Pencil, Power, PowerOff, UserPlus } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/modal";
import { Table, TableEmpty, TBody, Td, THead, Th, Tr } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { kirimApi } from "@/lib/admin/api-client";
import type { AkunItem } from "@/lib/admin/tipe";
import { formatTanggal } from "@/lib/utils/format";
import { ModalEditAkun, ModalResetPassword, ModalTambahAkun } from "./modal-akun";

export function TabAkun({ akun }: { akun: AkunItem[] }) {
  const router = useRouter();
  const toast = useToast();
  const [tambah, setTambah] = useState(false);
  const [diedit, setDiedit] = useState<AkunItem | null>(null);
  const [direset, setDireset] = useState<AkunItem | null>(null);
  const [diubahStatus, setDiubahStatus] = useState<AkunItem | null>(null);

  const jumlahAktif = akun.filter((a) => a.aktif).length;

  async function ubahStatus(target: AkunItem) {
    const hasil = await kirimApi(`/api/admin/akun/${target.id}`, "PATCH", { aksi: "set_aktif", aktif: !target.aktif });
    if (hasil.ok) {
      toast.sukses(hasil.pesan ?? "Status akun diubah.");
      router.refresh();
    } else {
      toast.gagal(hasil.pesan ?? "Gagal mengubah status akun.");
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total akun" nilai={akun.length} />
        <StatCard label="Aktif" nilai={jumlahAktif} />
        <StatCard label="Nonaktif" nilai={akun.length - jumlahAktif} />
      </div>

      <div className="flex justify-end">
        <Button onClick={() => setTambah(true)}>
          <UserPlus className="h-4 w-4" aria-hidden />
          Tambah akun
        </Button>
      </div>

      <Table>
        <THead>
          <tr>
            <Th>Marketing</Th>
            <Th>Username</Th>
            <Th>PIC</Th>
            <Th>Status</Th>
            <Th>Bergabung sejak</Th>
            <Th className="text-right">Aksi</Th>
          </tr>
        </THead>
        <TBody>
          {akun.length === 0 ? (
            <TableEmpty
              colSpan={6}
              judul="Belum ada akun marketing"
              pesan="Tambahkan akun pertama, lalu kirim username dan password awal ke marketing."
              aksi={<Button onClick={() => setTambah(true)}>Tambah akun</Button>}
            />
          ) : (
            akun.map((a) => (
              <Tr key={a.id}>
                <Td>
                  <div className="flex items-center gap-3">
                    <Avatar nama={a.nama_marketing} url={a.foto_url} />
                    <span className="font-semibold">{a.nama_marketing}</span>
                  </div>
                </Td>
                <Td className="text-muted">@{a.username}</Td>
                <Td>{a.pic ?? "-"}</Td>
                <Td>
                  <Badge variant={a.aktif ? "sukses" : "netral"}>{a.aktif ? "Aktif" : "Nonaktif"}</Badge>
                </Td>
                <Td>{formatTanggal(a.created_at)}</Td>
                <Td>
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="icon" onClick={() => setDiedit(a)} aria-label={`Edit ${a.nama_marketing}`} title="Edit nama dan PIC">
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDireset(a)} aria-label={`Reset password ${a.nama_marketing}`} title="Reset password">
                      <KeyRound className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDiubahStatus(a)}
                      aria-label={`${a.aktif ? "Nonaktifkan" : "Aktifkan"} ${a.nama_marketing}`}
                      title={a.aktif ? "Nonaktifkan" : "Aktifkan"}
                    >
                      {a.aktif ? <PowerOff className="h-4 w-4 text-crimson" /> : <Power className="h-4 w-4 text-success" />}
                    </Button>
                  </div>
                </Td>
              </Tr>
            ))
          )}
        </TBody>
      </Table>

      {tambah ? <ModalTambahAkun onTutup={() => setTambah(false)} /> : null}
      {diedit ? <ModalEditAkun key={diedit.id} akun={diedit} onTutup={() => setDiedit(null)} /> : null}
      {direset ? <ModalResetPassword key={direset.id} akun={direset} onTutup={() => setDireset(null)} /> : null}
      <ConfirmDialog
        open={diubahStatus !== null}
        onClose={() => setDiubahStatus(null)}
        berisiko={diubahStatus?.aktif ?? false}
        judul={diubahStatus?.aktif ? "Nonaktifkan akun?" : "Aktifkan akun?"}
        pesan={
          diubahStatus?.aktif
            ? `${diubahStatus.nama_marketing} tidak akan bisa login dan langsung dikeluarkan jika sedang login. Data lama tetap tersimpan.`
            : `${diubahStatus?.nama_marketing ?? "Akun"} akan bisa login kembali.`
        }
        labelKonfirmasi={diubahStatus?.aktif ? "Ya, nonaktifkan" : "Ya, aktifkan"}
        onConfirm={() => (diubahStatus ? ubahStatus(diubahStatus) : undefined)}
      />
    </div>
  );
}
