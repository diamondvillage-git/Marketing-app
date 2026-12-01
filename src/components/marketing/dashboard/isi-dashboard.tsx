import Link from "next/link";
import { CheckCircle2, CircleDashed, Percent, PiggyBank, Wallet } from "lucide-react";
import { GrafikDonat, GrafikTren } from "@/components/admin/dashboard/grafik";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, StatCard } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { DataDashboardMarketing } from "@/lib/marketing/dashboard";
import { alamatPeriode } from "@/lib/marketing/param";
import { formatPersen, formatRupiah } from "@/lib/utils/format";
import { labelPeriode } from "@/lib/utils/periode";

const tombol =
  "inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-semibold transition";

function KartuStatus({
  judul,
  sudah,
  keterangan,
  href,
  labelIsi,
  labelEdit,
  tertahan,
}: {
  judul: string;
  sudah: boolean;
  keterangan: string;
  href: string;
  labelIsi: string;
  labelEdit: string;
  /** Pesan bila belum bisa diisi (mis. evaluasi tanpa pengajuan). */
  tertahan?: string;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-semibold text-navy">{judul}</p>
        <Badge variant={sudah ? "sukses" : "peringatan"}>{sudah ? "Sudah" : "Belum"}</Badge>
      </div>
      <p className="mt-2 flex items-center gap-2 text-sm text-muted">
        {sudah ? <CheckCircle2 className="h-4 w-4 text-success" aria-hidden /> : <CircleDashed className="h-4 w-4" aria-hidden />}
        {tertahan && !sudah ? tertahan : keterangan}
      </p>
      <div className="mt-4">
        {sudah ? (
          <Link href={href} className={`${tombol} border border-navy/25 bg-surface text-navy hover:bg-navy/5`}>
            {labelEdit}
          </Link>
        ) : (
          <Link href={href} className={`${tombol} bg-gold-gradient text-navy shadow-card hover:brightness-105`}>
            {labelIsi}
          </Link>
        )}
      </div>
    </Card>
  );
}

export function IsiDashboardMarketing({ data }: { data: DataDashboardMarketing }) {
  const { periode, pengajuan, evaluasi } = data;
  const alamatPengajuan = alamatPeriode("/marketing/pengajuan", periode);
  const alamatEvaluasi = alamatPeriode("/marketing/evaluasi", periode);
  const ikon = "h-5 w-5";

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <KartuStatus
          judul={`Pengajuan ${labelPeriode(periode)}`}
          sudah={pengajuan !== null}
          keterangan={pengajuan ? `Diajukan ${formatRupiah(pengajuan.diajukan)}` : "Belum ada pengajuan dana untuk periode ini."}
          href={alamatPengajuan}
          labelIsi="Isi pengajuan"
          labelEdit="Edit pengajuan"
        />
        <KartuStatus
          judul={`Evaluasi ${labelPeriode(periode)}`}
          sudah={evaluasi !== null}
          keterangan={evaluasi ? `Tersisa ${formatRupiah(evaluasi.tersisa)}` : "Belum ada laporan evaluasi untuk periode ini."}
          tertahan={pengajuan === null ? "Isi pengajuan dulu sebelum membuat evaluasi." : undefined}
          href={pengajuan === null ? alamatPengajuan : alamatEvaluasi}
          labelIsi={pengajuan === null ? "Isi pengajuan dulu" : "Isi evaluasi"}
          labelEdit="Edit evaluasi"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Dana diajukan" rupiah={pengajuan?.diajukan ?? 0} keterangan={labelPeriode(periode)} ikon={<Wallet className={ikon} />} />
        <StatCard label="Dana tersisa" rupiah={evaluasi?.tersisa ?? 0} keterangan={evaluasi ? "dari evaluasi Anda" : "menunggu evaluasi"} ikon={<PiggyBank className={ikon} />} />
        <StatCard label="Dana terpakai" rupiah={evaluasi?.terpakai ?? 0} keterangan={evaluasi ? "diajukan dikurangi tersisa" : "menunggu evaluasi"} ikon={<Wallet className={ikon} />} />
        <StatCard
          label="Serapan"
          nilai={evaluasi && pengajuan ? formatPersen(evaluasi.terpakai, pengajuan.diajukan) : "-"}
          keterangan="terpakai dibanding diajukan"
          ikon={<Percent className={ikon} />}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Tren dana 6 periode terakhir</CardTitle>
          </CardHeader>
          <CardContent>
            {data.tren.some((t) => t.diajukan > 0 || t.terpakai > 0) ? (
              <GrafikTren data={data.tren} />
            ) : (
              <EmptyState judul="Belum ada riwayat dana" pesan="Grafik muncul setelah Anda mengisi pengajuan." />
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
              <EmptyState judul="Belum ada data media" pesan="Komposisi dihitung dari pengajuan 6 periode terakhir." />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
