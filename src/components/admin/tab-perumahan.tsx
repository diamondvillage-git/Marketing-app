"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Power, PowerOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Table, TableEmpty, TBody, Td, THead, Th, Tr } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { skemaPerumahan } from "@/lib/admin/skema";
import type { PerumahanItem } from "@/lib/admin/tipe";
import { createClient } from "@/lib/supabase/client";
import type { Json } from "@/types";

export function TabPerumahan({ perumahan, aktorId }: { perumahan: PerumahanItem[]; aktorId: string }) {
  const router = useRouter();
  const toast = useToast();
  const supabase = useMemo(() => createClient(), []);
  const [namaBaru, setNamaBaru] = useState("");
  const [galatBaru, setGalatBaru] = useState<string>();
  const [proses, setProses] = useState(false);
  const [diedit, setDiedit] = useState<PerumahanItem | null>(null);

  async function catat(aksi: string, target: string, detail: Json) {
    const { error } = await supabase.from("log_perubahan").insert({ aktor_id: aktorId, aksi, target, detail });
    if (error) console.error("Gagal mencatat log:", error.code, error.message);
  }

  async function tambah(e: FormEvent) {
    e.preventDefault();
    if (proses) return;
    const cek = skemaPerumahan.safeParse(namaBaru);
    if (!cek.success) return setGalatBaru(cek.error.issues[0]?.message);

    setProses(true);
    const { error } = await supabase.from("perumahan").insert({ nama: cek.data });
    setProses(false);
    if (error) {
      setGalatBaru(error.code === "23505" ? "Nama perumahan sudah ada." : "Gagal menyimpan. Coba lagi.");
      return;
    }
    await catat("perumahan_ditambah", cek.data, null);
    setNamaBaru("");
    setGalatBaru(undefined);
    toast.sukses("Perumahan ditambahkan.");
    router.refresh();
  }

  async function ubahStatus(item: PerumahanItem) {
    const { error } = await supabase.from("perumahan").update({ aktif: !item.aktif }).eq("id", item.id);
    if (error) return toast.gagal("Gagal mengubah status perumahan.");
    await catat(item.aktif ? "perumahan_dinonaktifkan" : "perumahan_diaktifkan", item.nama, null);
    toast.sukses(item.aktif ? "Perumahan dinonaktifkan." : "Perumahan diaktifkan.");
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <form onSubmit={tambah} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="flex-1">
          <Field label="Tambah perumahan" error={galatBaru}>
            {(p) => (
              <Input {...p} value={namaBaru} onChange={(e) => setNamaBaru(e.target.value)} placeholder="Nama perumahan" error={galatBaru} />
            )}
          </Field>
        </div>
        <Button type="submit" loading={proses} className="sm:mt-[1.65rem]">
          <Plus className="h-4 w-4" aria-hidden />
          Tambah
        </Button>
      </form>

      <Table>
        <THead>
          <tr>
            <Th>Nama perumahan</Th>
            <Th>Status</Th>
            <Th className="text-right">Aksi</Th>
          </tr>
        </THead>
        <TBody>
          {perumahan.length === 0 ? (
            <TableEmpty colSpan={3} judul="Belum ada perumahan" pesan="Tambahkan perumahan agar muncul sebagai pilihan di form marketing." />
          ) : (
            perumahan.map((p) => (
              <Tr key={p.id}>
                <Td className="font-semibold">{p.nama}</Td>
                <Td>
                  <Badge variant={p.aktif ? "sukses" : "netral"}>{p.aktif ? "Aktif" : "Nonaktif"}</Badge>
                </Td>
                <Td>
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="icon" onClick={() => setDiedit(p)} aria-label={`Ubah nama ${p.nama}`} title="Ubah nama">
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => ubahStatus(p)}
                      aria-label={`${p.aktif ? "Nonaktifkan" : "Aktifkan"} ${p.nama}`}
                      title={p.aktif ? "Nonaktifkan" : "Aktifkan"}
                    >
                      {p.aktif ? <PowerOff className="h-4 w-4 text-crimson" /> : <Power className="h-4 w-4 text-success" />}
                    </Button>
                  </div>
                </Td>
              </Tr>
            ))
          )}
        </TBody>
      </Table>

      {diedit ? (
        <ModalUbahNama
          key={diedit.id}
          item={diedit}
          onTutup={() => setDiedit(null)}
          onSimpan={async (nama) => {
            const { error } = await supabase.from("perumahan").update({ nama }).eq("id", diedit.id);
            if (error) return error.code === "23505" ? "Nama perumahan sudah ada." : "Gagal menyimpan. Coba lagi.";
            await catat("perumahan_diubah", nama, { nama: { lama: diedit.nama, baru: nama } });
            toast.sukses("Nama perumahan diubah.");
            router.refresh();
            return null;
          }}
        />
      ) : null}
    </div>
  );
}

function ModalUbahNama({
  item,
  onTutup,
  onSimpan,
}: {
  item: PerumahanItem;
  onTutup: () => void;
  /** Mengembalikan pesan galat, atau null bila berhasil. */
  onSimpan: (nama: string) => Promise<string | null>;
}) {
  const [nama, setNama] = useState(item.nama);
  const [galat, setGalat] = useState<string>();
  const [proses, setProses] = useState(false);

  async function kirim(e: FormEvent) {
    e.preventDefault();
    if (proses) return;
    const cek = skemaPerumahan.safeParse(nama);
    if (!cek.success) return setGalat(cek.error.issues[0]?.message);
    if (cek.data === item.nama) return onTutup();

    setProses(true);
    const pesan = await onSimpan(cek.data);
    setProses(false);
    if (pesan) return setGalat(pesan);
    onTutup();
  }

  return (
    <Modal
      open
      onClose={onTutup}
      title="Ubah nama perumahan"
      tutupDisabled={proses}
      footer={
        <>
          <Button variant="outline" onClick={onTutup} disabled={proses}>
            Batal
          </Button>
          <Button type="submit" form="form-ubah-perumahan" loading={proses}>
            Simpan
          </Button>
        </>
      }
    >
      <form id="form-ubah-perumahan" onSubmit={kirim} noValidate className="space-y-4">
        <Field label="Nama perumahan" wajib error={galat}>
          {(p) => <Input {...p} value={nama} onChange={(e) => setNama(e.target.value)} error={galat} />}
        </Field>
        <p className="rounded-xl bg-gold/15 p-3 text-xs text-navy">
          Perhatian: pengajuan dan evaluasi yang sudah tersimpan tetap memakai nama lama. Rekap bisa menampilkan dua nama
          berbeda untuk perumahan yang sama. Jika perumahannya hanya berhenti dipakai, lebih baik nonaktifkan.
        </p>
      </form>
    </Modal>
  );
}
