"use client";

import { useEffect, useState } from "react";
import { ExternalLink, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Spinner } from "@/components/ui/spinner";
import type { BarisSummary } from "@/lib/admin/summary-hitung";
import { formatUkuranFile } from "@/lib/utils/format";

type Tautan = Record<string, string | null>;

/** Lampiran evaluasi: gambar tampil sebagai pratinjau, dokumen dibuka atau diunduh lewat signed URL sementara. */
export function ModalLampiran({
  baris,
  onTutup,
  endpoint = "/api/admin/lampiran",
}: {
  baris: BarisSummary;
  onTutup: () => void;
  /** Alamat API signed URL: milik admin (bawaan) atau milik marketing. */
  endpoint?: string;
}) {
  const [tautan, setTautan] = useState<Tautan | null>(null);
  const [galat, setGalat] = useState<string>();

  useEffect(() => {
    const batal = new AbortController();
    const paths = baris.lampiran.map((l) => l.path);
    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paths }),
      signal: batal.signal,
    })
      .then(async (res) => {
        const data = (await res.json().catch(() => null)) as { urls?: Tautan; pesan?: string } | null;
        if (!res.ok || !data?.urls) throw new Error(data?.pesan ?? "Gagal menyiapkan tautan file.");
        setTautan(data.urls);
      })
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === "AbortError") return;
        setGalat(e instanceof Error ? e.message : "Gagal menyiapkan tautan file.");
      });
    return () => batal.abort();
  }, [baris, endpoint]);

  return (
    <Modal
      open
      onClose={onTutup}
      size="lg"
      title="Lampiran evaluasi"
      description={`${baris.marketing}, ${baris.periode === 1 ? "Periode 1" : "Periode 2"} ${baris.bulan}/${baris.tahun}`}
      footer={<Button variant="outline" onClick={onTutup}>Tutup</Button>}
    >
      {galat ? (
        <p role="alert" className="rounded-xl border border-crimson/30 bg-crimson/5 p-3 text-sm text-navy">
          {galat}
        </p>
      ) : !tautan ? (
        <div className="flex items-center gap-3 py-6 text-sm text-muted">
          <Spinner className="h-5 w-5 text-navy" /> Menyiapkan file…
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {baris.lampiran.map((l) => {
            const url = tautan[l.path] ?? null;
            const gambar = l.tipe.startsWith("image/");
            return (
              <li key={l.path} className="overflow-hidden rounded-xl border border-navy/10">
                {gambar && url ? (
                  <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`Buka ${l.nama}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- signed URL sementara, tidak cocok untuk next/image */}
                    <img src={url} alt={l.nama} className="h-40 w-full bg-cream object-contain" loading="lazy" />
                  </a>
                ) : (
                  <div className="flex h-40 items-center justify-center bg-cream text-navy-300" aria-hidden>
                    <FileText className="h-12 w-12" />
                  </div>
                )}
                <div className="space-y-2 p-3">
                  <p className="break-words text-sm font-semibold text-navy">{l.nama}</p>
                  <p className="text-xs text-muted">{formatUkuranFile(l.ukuran)}</p>
                  {url ? (
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-gold-text hover:underline"
                    >
                      <ExternalLink className="h-4 w-4" aria-hidden />
                      {gambar ? "Buka ukuran penuh" : "Buka / unduh"}
                    </a>
                  ) : (
                    <p className="text-xs text-crimson">File tidak ditemukan di penyimpanan.</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}
