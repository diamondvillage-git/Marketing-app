"use client";

import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, FileText, Info, Paperclip, Pencil, RefreshCcw, Trash2, TriangleAlert, Undo2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, RupiahInput } from "@/components/ui/input";
import { Table, TBody, Td, THead, Th, Tr } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { LAMPIRAN_MAKS_JUMLAH } from "@/lib/constants";
import { bukaLampiranSaya, kirimSimpan } from "@/lib/marketing/api-client";
import { EKSTENSI_LAMPIRAN, cekFileLampiran, folderLampiran } from "@/lib/marketing/lampiran";
import { alamatPeriode } from "@/lib/marketing/param";
import { cariPeriode } from "@/lib/marketing/periode-cari";
import { galatKolom, skemaEvaluasi } from "@/lib/marketing/skema";
import type { EvaluasiItem, Galat, PengajuanItem } from "@/lib/marketing/tipe";
import { hapusUnggahan, unggahLampiran } from "@/lib/marketing/unggah";
import { labelBulanTahun } from "@/lib/utils/bulan";
import { formatRupiah, formatRupiahRingkas, formatTanggalWaktu, formatUkuranFile } from "@/lib/utils/format";
import { bandingkanPeriode, kunciPeriode, labelPeriode, samaPeriode } from "@/lib/utils/periode";
import type { TahunBulanPeriode } from "@/types";
import { PemilihPeriodeForm } from "./pemilih-periode-form";
import { PilihMedia, PilihPerumahan } from "./pilihan-dana";

type Props = {
  uid: string;
  perumahanAktif: string[];
  pengajuan: PengajuanItem[];
  evaluasi: EvaluasiItem[];
  awal: TahunBulanPeriode;
  opsiTahun: number[];
};

const teksMedia = (media: string[], lainnya: string | null): string =>
  media.map((m) => (m === "Lainnya" && lainnya ? `Lainnya (${lainnya})` : m)).join(", ");

export function EvaluasiKlien({ uid, perumahanAktif, pengajuan, evaluasi, awal, opsiTahun }: Props) {
  const router = useRouter();
  const [pilih, setPilih] = useState<TahunBulanPeriode>(awal);
  const [sisipan, setSisipan] = useState<EvaluasiItem | null>(null);

  const daftarEvaluasi = useMemo(() => {
    const peta = new Map(evaluasi.map((e) => [e.id, e]));
    if (sisipan) {
      const lama = peta.get(sisipan.id);
      if (!lama || Date.parse(sisipan.updated_at) >= Date.parse(lama.updated_at)) peta.set(sisipan.id, sisipan);
    }
    return Array.from(peta.values()).sort((a, b) => bandingkanPeriode(b, a));
  }, [evaluasi, sisipan]);

  const peng = pengajuan.find((p) => samaPeriode(p, pilih)) ?? null;
  const ada = daftarEvaluasi.find((e) => samaPeriode(e, pilih)) ?? null;

  // Satu baris per periode yang punya pengajuan atau evaluasi.
  const baris = useMemo(() => {
    const peta = new Map<string, { periode: TahunBulanPeriode; p: PengajuanItem | null; e: EvaluasiItem | null }>();
    for (const p of pengajuan) peta.set(kunciPeriode(p), { periode: p, p, e: null });
    for (const e of daftarEvaluasi) {
      const lama = peta.get(kunciPeriode(e));
      peta.set(kunciPeriode(e), { periode: e, p: lama?.p ?? null, e });
    }
    return Array.from(peta.values()).sort((a, b) => bandingkanPeriode(b.periode, a.periode));
  }, [pengajuan, daftarEvaluasi]);

  function tersimpan(data: EvaluasiItem) {
    setSisipan(data);
    router.refresh();
  }

  function periodeLain() {
    const butuh = (p: TahunBulanPeriode) =>
      pengajuan.some((x) => samaPeriode(x, p)) && !daftarEvaluasi.some((x) => samaPeriode(x, p));
    setPilih(cariPeriode(butuh));
  }

  function mulai(p: TahunBulanPeriode) {
    setPilih({ tahun: p.tahun, bulan: p.bulan, periode: p.periode });
    document.getElementById("form-evaluasi")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="space-y-8">
      <Card id="form-evaluasi" className="scroll-mt-4">
        <CardHeader>
          <CardTitle>{ada ? "Ubah laporan evaluasi" : "Laporan evaluasi dana"}</CardTitle>
          {ada ? (
            <Button variant="outline" size="sm" onClick={periodeLain}>
              <RefreshCcw className="h-4 w-4" aria-hidden />
              Pilih periode lain
            </Button>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-5">
          <PemilihPeriodeForm nilai={pilih} onUbah={setPilih} opsiTahun={opsiTahun} terkunci={ada !== null} />
          {!peng ? (
            <div className="flex gap-3 rounded-xl border border-gold-dark/40 bg-gold/15 p-4 text-sm text-navy">
              <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-gold-dark" aria-hidden />
              <div className="space-y-3">
                <p>
                  Pengajuan dana untuk <span className="font-semibold">{labelPeriode(pilih)}</span> belum ada. Isi Pengajuan Dana dulu agar evaluasi bisa dibuat.
                </p>
                <Link
                  href={alamatPeriode("/marketing/pengajuan", pilih)}
                  className="inline-flex min-h-11 items-center rounded-full bg-gold-gradient px-6 text-sm font-semibold text-navy shadow-card"
                >
                  Isi pengajuan periode ini
                </Link>
              </div>
            </div>
          ) : (
            <FormEvaluasi
              key={`${kunciPeriode(pilih)}|${ada?.id ?? "baru"}|${ada?.updated_at ?? ""}|${peng.updated_at}`}
              uid={uid}
              pilih={pilih}
              peng={peng}
              ada={ada}
              opsiPerumahan={Array.from(new Set([...perumahanAktif, ...peng.perumahan, ...(ada?.perumahan ?? [])])).sort((a, b) =>
                a.localeCompare(b, "id"),
              )}
              onTersimpan={tersimpan}
            />
          )}
        </CardContent>
      </Card>

      <section className="space-y-3" aria-labelledby="judul-riwayat-evaluasi">
        <h2 id="judul-riwayat-evaluasi" className="text-base font-semibold text-navy">
          Riwayat evaluasi saya
        </h2>
        {baris.length === 0 ? (
          <EmptyState judul="Belum ada pengajuan atau evaluasi" pesan="Isi Pengajuan Dana lebih dulu. Setelah itu periodenya muncul di sini untuk dievaluasi." />
        ) : (
          <Table>
            <THead>
              <tr>
                <Th>Periode</Th>
                <Th className="text-right">Diajukan</Th>
                <Th className="text-right">Tersisa</Th>
                <Th className="text-right">Terpakai</Th>
                <Th>Lampiran</Th>
                <Th>Diperbarui</Th>
                <Th className="text-right">Aksi</Th>
              </tr>
            </THead>
            <TBody>
              {baris.map(({ periode, p, e }) => (
                <Tr key={kunciPeriode(periode)}>
                  <Td className="whitespace-nowrap font-semibold">
                    {labelBulanTahun(periode.tahun, periode.bulan)} · P{periode.periode}
                  </Td>
                  <Td className="text-right tabular">{p ? <span title={formatRupiah(p.dana_diajukan)}>{formatRupiahRingkas(p.dana_diajukan)}</span> : "-"}</Td>
                  <Td className="text-right tabular">{e ? <span title={formatRupiah(e.dana_tersisa)}>{formatRupiahRingkas(e.dana_tersisa)}</span> : <Badge variant="peringatan">Belum dievaluasi</Badge>}</Td>
                  <Td className="text-right tabular">
                    {e && p ? <span title={formatRupiah(p.dana_diajukan - e.dana_tersisa)}>{formatRupiahRingkas(p.dana_diajukan - e.dana_tersisa)}</span> : "-"}
                  </Td>
                  <Td>{e ? `${e.lampiran.length} file` : "-"}</Td>
                  <Td>
                    {e ? (
                      <span className="flex items-center gap-2 whitespace-nowrap">
                        {formatTanggalWaktu(e.updated_at)}
                        {Math.abs(Date.parse(e.updated_at) - Date.parse(e.created_at)) >= 1000 ? <Badge variant="info">Diedit</Badge> : null}
                      </span>
                    ) : (
                      "-"
                    )}
                  </Td>
                  <Td className="text-right">
                    {p ? (
                      <Button variant={e ? "outline" : "primary"} size="sm" onClick={() => mulai(periode)} aria-label={`${e ? "Edit" : "Isi"} evaluasi ${labelPeriode(periode)}`}>
                        {e ? <Pencil className="h-4 w-4" aria-hidden /> : null}
                        {e ? "Edit" : "Isi evaluasi"}
                      </Button>
                    ) : (
                      <span className="text-xs text-muted">Pengajuan tidak ada</span>
                    )}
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

function FormEvaluasi({
  uid,
  pilih,
  peng,
  ada,
  opsiPerumahan,
  onTersimpan,
}: {
  uid: string;
  pilih: TahunBulanPeriode;
  peng: PengajuanItem;
  ada: EvaluasiItem | null;
  opsiPerumahan: string[];
  onTersimpan: (data: EvaluasiItem) => void;
}) {
  const toast = useToast();
  const [tersisa, setTersisa] = useState<number | null>(ada ? ada.dana_tersisa : null);
  const [perumahan, setPerumahan] = useState<string[]>(ada?.perumahan ?? peng.perumahan);
  const [media, setMedia] = useState<string[]>(ada?.media ?? peng.media);
  const [lainnya, setLainnya] = useState(ada ? (ada.media_lainnya ?? "") : (peng.media_lainnya ?? ""));
  const [dipertahankan, setDipertahankan] = useState<string[]>(ada?.lampiran.map((l) => l.path) ?? []);
  const [baru, setBaru] = useState<File[]>([]);
  const [galat, setGalat] = useState<Galat>({});
  const [proses, setProses] = useState(false);
  const [teksProses, setTeksProses] = useState("");
  const sedangKirim = useRef(false);

  const terpakai = tersisa !== null && tersisa <= peng.dana_diajukan ? peng.dana_diajukan - tersisa : null;
  const jumlahFile = dipertahankan.length + baru.length;

  function pilihFile(e: ChangeEvent<HTMLInputElement>) {
    const dipilih = Array.from(e.target.files ?? []);
    e.target.value = ""; // supaya file yang sama bisa dipilih lagi
    const diterima: File[] = [];
    const masalah: string[] = [];
    for (const f of dipilih) {
      const salah = cekFileLampiran(f);
      if (salah) {
        masalah.push(`${f.name}: ${salah}.`);
        continue;
      }
      if (jumlahFile + diterima.length >= LAMPIRAN_MAKS_JUMLAH) {
        masalah.push(`Maksimal ${LAMPIRAN_MAKS_JUMLAH} file lampiran.`);
        break;
      }
      diterima.push(f);
    }
    setBaru((b) => [...b, ...diterima]);
    setGalat((g) => ({ ...g, lampiran: masalah.join(" ") || undefined }));
  }

  async function lihat(path: string) {
    const jendela = window.open("", "_blank"); // dibuka dulu agar tidak diblokir popup
    if (jendela) jendela.opener = null; // tab baru tidak boleh mengakses halaman ini
    const url = await bukaLampiranSaya(path);
    if (url && jendela) jendela.location.href = url;
    else {
      jendela?.close();
      toast.gagal("File tidak dapat dibuka saat ini.");
    }
  }

  async function kirim(e: FormEvent) {
    e.preventDefault();
    if (sedangKirim.current) return;

    const cek = skemaEvaluasi.safeParse({
      tahun: pilih.tahun,
      bulan: pilih.bulan,
      periode: pilih.periode,
      dana_tersisa: tersisa ?? Number.NaN,
      perumahan,
      media,
      media_lainnya: lainnya,
      lampiran_dipertahankan: dipertahankan,
      lampiran_baru: baru.map((f) => ({ path: "x", nama: f.name })), // hanya untuk cek jumlah; path asli dibuat saat unggah
    });
    if (!cek.success) return setGalat(galatKolom(cek.error));
    if (cek.data.dana_tersisa > peng.dana_diajukan) {
      return setGalat({ dana_tersisa: `Tidak boleh melebihi dana yang diajukan (${formatRupiah(peng.dana_diajukan)}).` });
    }

    setGalat({});
    sedangKirim.current = true;
    setProses(true);

    let terunggah: { path: string; nama: string }[] = [];
    if (baru.length > 0) {
      setTeksProses(`Mengunggah file 0 dari ${baru.length}…`);
      const unggah = await unggahLampiran(folderLampiran(uid, pilih), baru, (selesai, total) =>
        setTeksProses(`Mengunggah file ${selesai} dari ${total}…`),
      );
      if (!unggah.ok) {
        sedangKirim.current = false;
        setProses(false);
        setTeksProses("");
        return setGalat({ umum: unggah.pesan });
      }
      terunggah = unggah.items;
    }

    setTeksProses("Menyimpan…");
    const hasil = await kirimSimpan<EvaluasiItem>(
      "/api/marketing/evaluasi",
      ada ? "PATCH" : "POST",
      { ...(ada ? { id: ada.id } : {}), data: { ...cek.data, lampiran_baru: terunggah } },
    );
    sedangKirim.current = false;
    setProses(false);
    setTeksProses("");

    if (hasil.ok) {
      toast.sukses(hasil.pesan);
      onTersimpan(hasil.data);
      return;
    }
    await hapusUnggahan(terunggah.map((t) => t.path)); // simpan gagal: jangan tinggalkan file yatim
    if (hasil.kode === "sudah_ada" && hasil.data) {
      toast.info("Evaluasi periode ini sudah ada. Form dibuka dalam mode edit; pilih ulang file lampiran bila perlu.");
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
            <p>Anda sedang mengubah evaluasi {labelPeriode(pilih)}. Diperbarui pada {formatTanggalWaktu(ada.updated_at)}.</p>
          </div>
        </div>
      ) : null}

      <div className="space-y-2 rounded-xl bg-navy/5 p-4 text-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Dari pengajuan (hanya baca)</p>
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-3">
          <div>
            <dt className="text-xs text-muted">Dana diajukan</dt>
            <dd className="tabular font-semibold">{formatRupiah(peng.dana_diajukan)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Perumahan</dt>
            <dd className="font-semibold">{peng.perumahan.join(", ")}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Media</dt>
            <dd className="font-semibold">{teksMedia(peng.media, peng.media_lainnya)}</dd>
          </div>
        </dl>
      </div>

      <Field label="Dana yang tersisa" wajib error={galat.dana_tersisa} hint="Isi 0 bila dana habis terpakai.">
        {(p) => <RupiahInput {...p} value={tersisa} onChange={setTersisa} placeholder="0" error={galat.dana_tersisa} />}
      </Field>
      <div className="flex items-center justify-between gap-3 rounded-xl border border-navy/10 px-4 py-3 text-sm" aria-live="polite">
        <span className="font-semibold text-navy">Dana terpakai</span>
        <span className="tabular text-base font-bold text-navy">{terpakai === null ? "-" : formatRupiah(terpakai)}</span>
      </div>

      <p className="text-xs text-muted">Jika realisasi berbeda dari pengajuan, sesuaikan perumahan dan media di bawah.</p>
      <PilihPerumahan opsi={opsiPerumahan} nilai={perumahan} onUbah={setPerumahan} error={galat.perumahan} judul="Perumahan yang dipromosikan (realisasi)" />
      <PilihMedia
        nilai={media}
        onUbah={setMedia}
        lainnya={lainnya}
        onUbahLainnya={setLainnya}
        error={galat.media}
        errorLainnya={galat.media_lainnya}
      />

      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-navy">Lampiran bukti</legend>
        <p className="text-xs text-muted">
          JPG, PNG, PDF, DOCX, atau XLSX. Maksimal 5 MB per file dan {LAMPIRAN_MAKS_JUMLAH} file ({jumlahFile} dipakai).
        </p>

        {ada && ada.lampiran.length > 0 ? (
          <ul className="space-y-2">
            {ada.lampiran.map((l) => {
              const dipakai = dipertahankan.includes(l.path);
              return (
                <li key={l.path} className="flex items-center gap-3 rounded-xl border border-navy/10 p-3">
                  <FileText className="h-5 w-5 shrink-0 text-navy-300" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className={`break-words text-sm font-semibold ${dipakai ? "text-navy" : "text-muted line-through"}`}>{l.nama}</p>
                    <p className="text-xs text-muted">
                      {formatUkuranFile(l.ukuran)}
                      {dipakai ? null : " · akan dihapus saat disimpan"}
                    </p>
                  </div>
                  {dipakai ? (
                    <Button variant="ghost" size="icon" onClick={() => lihat(l.path)} aria-label={`Buka ${l.nama}`}>
                      <ExternalLink className="h-4 w-4" aria-hidden />
                    </Button>
                  ) : null}
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setDipertahankan((d) => (dipakai ? d.filter((x) => x !== l.path) : [...d, l.path]))}
                    aria-label={dipakai ? `Hapus ${l.nama}` : `Batalkan penghapusan ${l.nama}`}
                  >
                    {dipakai ? <Trash2 className="h-4 w-4 text-crimson" aria-hidden /> : <Undo2 className="h-4 w-4" aria-hidden />}
                  </Button>
                </li>
              );
            })}
          </ul>
        ) : null}

        {baru.length > 0 ? (
          <ul className="space-y-2">
            {baru.map((f, i) => (
              <li key={`${f.name}-${f.size}-${i}`} className="flex items-center gap-3 rounded-xl border border-dashed border-gold-dark/50 bg-gold/10 p-3">
                <Paperclip className="h-5 w-5 shrink-0 text-gold-dark" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-semibold text-navy">{f.name}</p>
                  <p className="text-xs text-muted">{formatUkuranFile(f.size)} · baru, diunggah saat disimpan</p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setBaru((b) => b.filter((_, j) => j !== i))} aria-label={`Batalkan ${f.name}`} disabled={proses}>
                  <X className="h-4 w-4" aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        ) : null}

        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-navy/25 bg-surface px-5 text-sm font-semibold text-navy transition hover:bg-navy/5 focus-within:outline-2 focus-within:outline-gold-dark">
          <Paperclip className="h-4 w-4" aria-hidden />
          Pilih file
          <input type="file" multiple accept={EKSTENSI_LAMPIRAN} onChange={pilihFile} disabled={proses || jumlahFile >= LAMPIRAN_MAKS_JUMLAH} className="sr-only" />
        </label>
        {galat.lampiran ? (
          <p role="alert" className="text-xs text-crimson">
            {galat.lampiran}
          </p>
        ) : null}
      </fieldset>

      {galat.umum ? (
        <p role="alert" className="rounded-xl border border-crimson/30 bg-crimson/5 p-3 text-sm text-navy">
          {galat.umum}
        </p>
      ) : null}

      <Button type="submit" loading={proses} className="w-full sm:w-auto">
        {proses && teksProses ? teksProses : ada ? "Simpan Perubahan" : "Kirim Laporan Evaluasi"}
      </Button>
    </form>
  );
}
