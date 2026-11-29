"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { WARNA_GRAFIK } from "@/lib/constants";
import type { IrisanMedia, TitikBatang } from "@/lib/admin/dashboard-hitung";
import { formatRupiah, formatRupiahRingkas } from "@/lib/utils/format";

const TEKS_SUMBU = { fontSize: 12, fill: "var(--color-muted)" };
const tanpaRp = (nilai: number): string => formatRupiahRingkas(nilai).replace("Rp ", "");
const potong = (teks: string): string => (teks.length > 10 ? `${teks.slice(0, 9)}…` : teks);
const gayaTooltip = { borderRadius: 12, border: "1px solid var(--color-navy-100)", fontSize: 13 };

export function GrafikBatang({ data }: { data: TitikBatang[] }) {
  return (
    <div className="overflow-x-auto">
      <div
        className="h-72"
        style={{ minWidth: Math.max(300, data.length * 72) }}
        role="img"
        aria-label="Grafik batang dana diajukan dan dana terpakai per marketing"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-navy-100)" />
            <XAxis dataKey="nama" tick={TEKS_SUMBU} tickLine={false} axisLine={false} interval={0} tickFormatter={potong} />
            <YAxis tick={TEKS_SUMBU} tickLine={false} axisLine={false} width={52} tickFormatter={tanpaRp} />
            <Tooltip
              formatter={(nilai) => formatRupiah(Number(nilai))}
              contentStyle={gayaTooltip}
              cursor={{ fill: "var(--color-navy-100)", opacity: 0.4 }}
            />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 13 }} />
            <Bar dataKey="diajukan" name="Diajukan" fill="var(--color-navy)" radius={[6, 6, 0, 0]} />
            <Bar dataKey="terpakai" name="Terpakai" fill="var(--color-gold)" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function GrafikDonat({ data }: { data: IrisanMedia[] }) {
  return (
    <div className="h-72" role="img" aria-label="Grafik donat komposisi media pada pengajuan periode ini">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="jumlah" nameKey="nama" innerRadius="55%" outerRadius="85%" paddingAngle={2} stroke="none">
            {data.map((irisan, i) => (
              <Cell key={irisan.nama} fill={WARNA_GRAFIK[i % WARNA_GRAFIK.length]} />
            ))}
          </Pie>
          <Tooltip formatter={(nilai) => `${Number(nilai)} pengajuan`} contentStyle={gayaTooltip} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 13 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function GrafikTren({ data }: { data: { label: string; diajukan: number; terpakai: number }[] }) {
  return (
    <div className="overflow-x-auto">
      <div className="h-72 min-w-[320px]" role="img" aria-label="Grafik garis tren dana diajukan dan terpakai enam periode terakhir">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-navy-100)" />
            <XAxis dataKey="label" tick={TEKS_SUMBU} tickLine={false} axisLine={false} />
            <YAxis tick={TEKS_SUMBU} tickLine={false} axisLine={false} width={52} tickFormatter={tanpaRp} />
            <Tooltip formatter={(nilai) => formatRupiah(Number(nilai))} contentStyle={gayaTooltip} />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 13 }} />
            <Line type="monotone" dataKey="diajukan" name="Diajukan" stroke="var(--color-navy)" strokeWidth={2.5} dot={{ r: 3 }} />
            <Line type="monotone" dataKey="terpakai" name="Terpakai" stroke="var(--color-gold-dark)" strokeWidth={2.5} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
