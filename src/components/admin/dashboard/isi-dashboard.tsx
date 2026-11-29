import { CheckCircle2, CircleDashed, Percent, PiggyBank, Users, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, StatCard } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TBody, Td, THead, Th, Tr } from "@/components/ui/table";
import type { DataDashboard } from "@/lib/admin/dashboard";
import { formatPersen, formatRupiah, formatRupiahRingkas } from "@/lib/utils/format";
import { labelPeriode } from "@/lib/utils/periode";
import { GrafikBatang, GrafikDonat, GrafikTren } from "./grafik";

function Uang({ nilai }: { nilai: number | null }) {
  if (nilai === null) return <span className="text-muted">-</span>;
  return <span title={formatRupiah(nilai)}>{formatRupiahRingkas(nilai)}</span>;
}

export function IsiDashboard({ data }: { data: DataDashboard }) {
  const { ringkasan: r } = data;
  const adaPengajuan = data.batang.length > 0;
  const ikon = "h-5 w-5";

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="Marketing aktif" nilai={r.marketingAktif} ikon={<Users className={ikon} />} />
        <StatCard label="Sudah mengajukan" nilai={r.sudahMengajukan} keterangan={`dari ${r.marketingAktif} marketing aktif`} ikon={<CheckCircle2 className={ikon} />} />
        <StatCard label="Belum mengajukan" nilai={r.belumMengajukan} ikon={<CircleDashed className={ikon} />} />
        <StatCard label="Sudah evaluasi" nilai={r.sudahEvaluasi} keterangan={`dari ${r.marketingAktif} marketing aktif`} ikon={<CheckCircle2 className={ikon} />} />
        <StatCard label="Belum evaluasi" nilai={r.belumEvaluasi} ikon={<CircleDashed className={ikon} />} />
        <StatCard
          label="Persentase serapan"
          nilai={formatPersen(r.totalTerpakai, r.diajukanTerevaluasi)}
          keterangan="dari dana pengajuan yang sudah dievaluasi"
          ikon={<Percent className={ikon} />}
        />
        <StatCard label="Total dana diajukan" rupiah={r.totalDiajukan} ikon={<Wallet className={ikon} />} />
        <StatCard label="Total dana tersisa" rupiah={r.totalTersisa} keterangan="dari evaluasi yang sudah masuk" ikon={<PiggyBank className={ikon} />} />
        <StatCard label="Total dana terpakai" rupiah={r.totalTerpakai} keterangan="dari evaluasi yang sudah masuk" ikon={<Wallet className={ikon} />} />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Dana diajukan vs terpakai per marketing</CardTitle>
          </CardHeader>
          <CardContent>
            {adaPengajuan ? (
              <GrafikBatang data={data.batang} />
            ) : (
              <EmptyState judul="Belum ada pengajuan" pesan={`Belum ada marketing yang mengajukan dana untuk ${labelPeriode(data.periode)}.`} />
            )}
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Komposisi media</CardTitle>
          </CardHeader>
          <CardContent>
            {data.media.length > 0 ? (
              <GrafikDonat data={data.media} />
            ) : (
              <EmptyState judul="Belum ada data media" pesan="Komposisi muncul setelah ada pengajuan pada periode ini." />
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tren dana 6 periode terakhir</CardTitle>
        </CardHeader>
        <CardContent>
          {data.tren.some((t) => t.diajukan > 0 || t.terpakai > 0) ? (
            <GrafikTren data={data.tren} />
          ) : (
            <EmptyState judul="Belum ada riwayat dana" pesan="Tren muncul setelah ada pengajuan pada salah satu dari 6 periode terakhir." />
          )}
        </CardContent>
      </Card>

      <section className="space-y-3" aria-labelledby="judul-status">
        <h2 id="judul-status" className="text-base font-semibold text-navy">
          Status pengisian per marketing
        </h2>
        <Table>
          <THead>
            <tr>
              <Th>Marketing</Th>
              <Th>Pengajuan</Th>
              <Th>Evaluasi</Th>
              <Th className="text-right">Diajukan</Th>
              <Th className="text-right">Terpakai</Th>
            </tr>
          </THead>
          <TBody>
            {data.status.length === 0 ? (
              <Tr>
                <Td colSpan={5} className="py-10 text-center text-muted">
                  Belum ada marketing aktif. Tambahkan akun di menu Akun Marketing.
                </Td>
              </Tr>
            ) : (
              data.status.map((s) => (
                <Tr key={s.id}>
                  <Td className="font-semibold">{s.nama}</Td>
                  <Td>
                    <Badge variant={s.sudahMengajukan ? "sukses" : "peringatan"}>{s.sudahMengajukan ? "Sudah" : "Belum"}</Badge>
                  </Td>
                  <Td>
                    <Badge variant={s.sudahEvaluasi ? "sukses" : "peringatan"}>{s.sudahEvaluasi ? "Sudah" : "Belum"}</Badge>
                  </Td>
                  <Td className="text-right tabular">
                    <Uang nilai={s.diajukan} />
                  </Td>
                  <Td className="text-right tabular">
                    <Uang nilai={s.terpakai} />
                  </Td>
                </Tr>
              ))
            )}
          </TBody>
        </Table>
      </section>
    </div>
  );
}
