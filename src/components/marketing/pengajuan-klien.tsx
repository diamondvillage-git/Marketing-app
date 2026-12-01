"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Info, Pencil, RefreshCcw, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, RupiahInput } from "@/components/ui/input";
import { Table, TBody, Td, THead, Th, Tr } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { kirimSimpan } from "@/lib/marketing/api-client";
import { cariPeriode } from "@/lib/marketing/periode-cari";
import { galatKolom, skemaPengajuan } from "@/lib/marketing/skema";
import type { Galat, PengajuanItem } from "@/lib/marketing/tipe";
import { labelBulanTahun } from "@/lib/utils/bulan";
import { formatRupiah, formatRupiahRingkas, formatTanggalWaktu } from "@/lib/utils/format";
import { bandingkanPeriode, kunciPeriode, labelPeriode, samaPeriode } from "@/lib/utils/periode";
import type { TahunBulanPeriode } from "@/types";
import { PemilihPeriodeForm } from "./pemilih-periode-form";
import { PilihMedia, PilihPerumahan } from "./pilihan-dana";

type Props = {
  perumahanAktif: string[];
  riwayat: PengajuanItem[];
  /** Kunci periode (mis. "2026-11-P1") yang sudah punya evaluasi. */
  kunciEvaluasi: string[];
  awal: TahunBulanPeriode;
  opsiTahun: number[];
};

export function PengajuanKlien({ perumahanAktif, riwayat, kunciEvaluasi, awal, opsiTahun }: Props) {
  const router = useRouter();
  const [pilih, setPilih] = useState<TahunBulanPeriode>(awal);
  // Data yang baru saja disimpan/ditemukan server; dipakai sampai daftar dari server ikut segar.
  const [sisipan, setSisipan] = useState<PengajuanItem | null>(null);

  const daftar = useMemo(() => {
    const peta = new Map(riwayat.map((r) => [r.id, r]));
    if (sisipan) {
      const lama = peta.get(sisipan.id);
      if (!lama || Date.parse(sisipan.updated_at) >= Date.parse(lama.updated_at)) peta.set(sisipan.id, sisipan);
    }
    return Array.from(peta.values()).sort((a, b) => bandingkanPeriode(b, a));
  }, [riwayat, sisipan]);

  const ada = daftar.find((r) => samaPeriode(r, pilih)) ?? null;
  const setEvaluasi = useMemo(() => new Set(kunciEvaluasi), [kunciEvaluasi]);
  const evaluasiAda = setEvaluasi.has(kunciPeriode(pilih));

  function tersimpan(data: PengajuanItem) {
    setSisipan(data);
    router.refresh();
  }

  function periodeLain() {
    setPilih(cariPeriode((p) => !daftar.some((r) => samaPeriode(r, p))));
  }

  function mulaiEdit(p: TahunBulanPeriode) {
    setPilih({ tahun: p.tahun, bulan: p.bulan, periode: p.periode });
    document.getElementById("form-pengajuan")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="space-y-8">
      <Card id="form-pengajuan" className="scroll-mt-4">
        <CardHeader>
          <CardTitle>{ada ? "Ubah pengajuan dana" : "Ajukan dana promosi"}</CardTitle>
          {ada ? (
            <Button variant="outline" size="sm" onClick={periodeLain}>
              <RefreshCcw className="h-4 w-4" aria-hidden />
              Pilih periode lain
            </Button>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-5">
          <PemilihPeriodeForm nilai={pilih} onUbah={setPilih} opsiTahun={opsiTahun} terkunci={ada !== null} />
          <FormPengajuan
            key={`${kunciPeriode(pilih)}|${ada?.id ?? "baru"}|${ada?.updated_at ?? ""}`}
            pilih={pilih}
            ada={ada}
            opsiPerumahan={Array.from(new Set([...perumahanAktif, ...(ada?.perumahan ?? [])])).sort((a, b) => a.localeCompare(b, "id"))}
            evaluasiAda={evaluasiAda}
            onTersimpan={tersimpan}
          />
        </CardContent>
      </Card>

      <section className="space-y-3" aria-labelledby="judul-riwayat-pengajuan">
        <h2 id="judul-riwayat-pengajuan" className="text-base font-semibold text-navy">
          Riwayat pengajuan saya
        </h2>
        {daftar.length === 0 ? (
          <EmptyState judul="Belum ada pengajuan" pesan="Pengajuan yang Anda simpan akan muncul di sini dan bisa diedit kapan saja." />
        ) : (
          <Table>
            <THead>
              <tr>
                <Th>Periode</Th>
                <Th className="text-right">Dana diajukan</Th>
                <Th>Perumahan</Th>
                <Th>Media</Th>
                <Th>Evaluasi</Th>
                <Th>Diperbarui</Th>
                <Th className="text-right">Aksi</Th>
              </tr>
            </THead>
            <TBody>
              {daftar.map((r) => (
                <Tr key={r.id}>
                  <Td className="whitespace-nowrap font-semibold">
                    {labelBulanTahun(r.tahun, r.bulan)} · P{r.periode}
                  </Td>
                  <Td className="text-right tabular" >
                    <span title={formatRupiah(r.dana_diajukan)}>{formatRupiahRingkas(r.dana_diajukan)}</span>
                  </Td>
                  <Td>
                    <span className="block max-w-56 whitespace-normal">{r.perumahan.join(", ")}</span>
                  </Td>
                  <Td>
                    <span className="block max-w-48 whitespace-normal">
                      {r.media.map((m) => (m === "Lainnya" && r.media_lainnya ? `Lainnya (${r.media_lainnya})` : m)).join(", ")}
                    </span>
                  </Td>
                  <Td>
                    <Badge variant={setEvaluasi.has(kunciPeriode(r)) ? "sukses" : "peringatan"}>
                      {setEvaluasi.has(kunciPeriode(r)) ? "Sudah" : "Belum"}
                    </Badge>
                  </Td>
                  <Td>
                    <span className="flex items-center gap-2 whitespace-nowrap">
                      {formatTanggalWaktu(r.updated_at)}
                      {Math.abs(Date.parse(r.updated_at) - Date.parse(r.created_at)) >= 1000 ? <Badge variant="info">Diedit</Badge> : null}
                    </span>
                  </Td>
                  <Td className="text-right">
                    <Button variant="outline" size="sm" onClick={() => mulaiEdit(r)} aria-label={`Edit pengajuan ${labelPeriode(r)}`}>
                      <Pencil className="h-4 w-4" aria-hidden />
                      Edit
                    </Button>
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        )}
      </section>
    </div>
  );
}

function FormPengajuan({
  pilih,
  ada,
  opsiPerumahan,
  evaluasiAda,
  onTersimpan,
}: {
  pilih: TahunBulanPeriode;
  ada: PengajuanItem | null;
  opsiPerumahan: string[];
  evaluasiAda: boolean;
  onTersimpan: (data: PengajuanItem) => void;
}) {
  const toast = useToast();
  const [dana, setDana] = useState<number | null>(ada ? ada.dana_diajukan : null);
  const [perumahan, setPerumahan] = useState<string[]>(ada?.perumahan ?? []);
  const [media, setMedia] = useState<string[]>(ada?.media ?? []);
  const [lainnya, setLainnya] = useState(ada?.media_lainnya ?? "");
  const [galat, setGalat] = useState<Galat>({});
  const [proses, setProses] = useState(false);
  const sedangKirim = useRef(false); // penjaga klik ganda yang lebih cepat dari render ulang

  async function kirim(e: FormEvent) {
    e.preventDefault();
    if (sedangKirim.current) return;

    const cek = skemaPengajuan.safeParse({
      tahun: pilih.tahun,
      bulan: pilih.bulan,
      periode: pilih.periode,
      dana_diajukan: dana ?? Number.NaN,
      perumahan,
      media,
      media_lainnya: lainnya,
    });
    if (!cek.success) return setGalat(galatKolom(cek.error));

    setGalat({});
    sedangKirim.current = true;
    setProses(true);
    const hasil = await kirimSimpan<PengajuanItem>(
      "/api/marketing/pengajuan",
      ada ? "PATCH" : "POST",
      ada ? { id: ada.id, data: cek.data } : { data: cek.data },
    );
    sedangKirim.current = false;
    setProses(false);

    if (hasil.ok) {
      toast.sukses(hasil.pesan);
      onTersimpan(hasil.data);
      return;
    }
    if (hasil.kode === "sudah_ada" && hasil.data) {
      toast.info("Data periode ini sudah ada. Form dibuka dalam mode edit.");
      onTersimpan(hasil.data);
      return;
    }
    setGalat({ ...hasil.galat, umum: hasil.pesan });
    if (hasil.status === 401 || hasil.status === 0) toast.gagal(hasil.pesan);
  }

  return (
    <form onSubmit={kirim} noValidate className="space-y-5">
      {ada ? (
        <div className="flex gap-3 rounded-xl border border-gold-dark/40 bg-gold/15 p-3 text-sm text-navy">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-gold-dark" aria-hidden />
          <div>
            <p className="font-semibold">Data periode ini sudah diisi.</p>
            <p>
              Anda sedang mengubah data {labelPeriode(pilih)}. Diperbarui pada {formatTanggalWaktu(ada.updated_at)}.
            </p>
          </div>
        </div>
      ) : null}
      {ada && evaluasiAda ? (
        <div className="flex gap-3 rounded-xl border border-crimson/30 bg-crimson/5 p-3 text-sm text-navy">
          <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-crimson" aria-hidden />
          <p>Evaluasi periode ini sudah ada. Dana yang diajukan tidak boleh lebih kecil dari Dana Tersisa di evaluasi; jika perlu, perbaiki evaluasinya dulu.</p>
        </div>
      ) : null}

      <Field label="Dana yang diajukan" wajib error={galat.dana_diajukan}>
        {(p) => <RupiahInput {...p} value={dana} onChange={setDana} placeholder="0" error={galat.dana_diajukan} />}
      </Field>
      <PilihPerumahan opsi={opsiPerumahan} nilai={perumahan} onUbah={setPerumahan} error={galat.perumahan} />
      <PilihMedia
        nilai={media}
        onUbah={setMedia}
        lainnya={lainnya}
        onUbahLainnya={setLainnya}
        error={galat.media}
        errorLainnya={galat.media_lainnya}
      />

      {galat.umum ? (
        <p role="alert" className="rounded-xl border border-crimson/30 bg-crimson/5 p-3 text-sm text-navy">
          {galat.umum}
        </p>
      ) : null}

      <Button type="submit" loading={proses} className="w-full sm:w-auto">
        {ada ? "Simpan Perubahan" : "Ajukan Dana"}
      </Button>
    </form>
  );
}
