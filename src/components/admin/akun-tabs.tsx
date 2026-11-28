"use client";

import { useState } from "react";
import { cn } from "@/lib/utils/cn";
import type { AkunItem, LogItem, PerumahanItem } from "@/lib/admin/tipe";
import { TabAkun } from "./tab-akun";
import { TabPerumahan } from "./tab-perumahan";
import { TabRiwayat } from "./tab-riwayat";

const TAB = [
  { id: "akun", label: "Akun" },
  { id: "riwayat", label: "Riwayat Perubahan" },
  { id: "perumahan", label: "Data Master Perumahan" },
] as const;
type IdTab = (typeof TAB)[number]["id"];

type Props = { akun: AkunItem[]; perumahan: PerumahanItem[]; riwayat: LogItem[]; aktorId: string };

export function AkunTabs({ akun, perumahan, riwayat, aktorId }: Props) {
  const [aktif, setAktif] = useState<IdTab>("akun");

  return (
    <div className="space-y-5">
      <div role="tablist" aria-label="Bagian akun marketing" className="flex gap-1 overflow-x-auto border-b border-navy/10">
        {TAB.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={aktif === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setAktif(t.id)}
            className={cn(
              "min-h-11 shrink-0 border-b-2 px-4 text-sm font-semibold transition",
              aktif === t.id ? "border-gold-dark text-navy" : "border-transparent text-muted hover:text-navy",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${aktif}`} aria-labelledby={`tab-${aktif}`}>
        {aktif === "akun" ? <TabAkun akun={akun} /> : null}
        {aktif === "riwayat" ? <TabRiwayat riwayat={riwayat} /> : null}
        {aktif === "perumahan" ? <TabPerumahan perumahan={perumahan} aktorId={aktorId} /> : null}
      </div>
    </div>
  );
}
