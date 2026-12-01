"use client";

import { useId } from "react";
import { Checkbox, Input } from "@/components/ui/input";
import { MEDIA_LAINNYA_LABEL } from "@/lib/constants";
import { MEDIA_SEMUA } from "@/lib/marketing/skema";

function Pesan({ id, pesan }: { id: string; pesan?: string }) {
  if (!pesan) return null;
  return (
    <p id={id} role="alert" className="text-xs text-crimson">
      {pesan}
    </p>
  );
}

const alih = (daftar: string[], nilai: string): string[] =>
  daftar.includes(nilai) ? daftar.filter((n) => n !== nilai) : [...daftar, nilai];

/** Pilih beberapa perumahan dari daftar. */
export function PilihPerumahan({
  opsi,
  nilai,
  onUbah,
  error,
  judul = "Perumahan yang akan dipromosikan",
}: {
  opsi: string[];
  nilai: string[];
  onUbah: (baru: string[]) => void;
  error?: string;
  judul?: string;
}) {
  const idPesan = useId();
  return (
    <fieldset className="space-y-2" aria-describedby={error ? idPesan : undefined}>
      <legend className="text-sm font-semibold text-navy">
        {judul}
        <span className="ml-0.5 text-crimson" aria-hidden>
          *
        </span>
      </legend>
      {opsi.length === 0 ? (
        <p className="rounded-xl border border-dashed border-navy/20 p-4 text-sm text-muted">
          Belum ada perumahan aktif. Minta admin menambahkannya di Data Master Perumahan.
        </p>
      ) : (
        <div className="grid gap-x-4 sm:grid-cols-2">
          {opsi.map((nama) => (
            <Checkbox key={nama} label={nama} checked={nilai.includes(nama)} onChange={() => onUbah(alih(nilai, nama))} />
          ))}
        </div>
      )}
      <Pesan id={idPesan} pesan={error} />
    </fieldset>
  );
}

/** Pilih media; "Lainnya" memunculkan kolom isian bebas yang wajib terisi. */
export function PilihMedia({
  nilai,
  onUbah,
  lainnya,
  onUbahLainnya,
  error,
  errorLainnya,
}: {
  nilai: string[];
  onUbah: (baru: string[]) => void;
  lainnya: string;
  onUbahLainnya: (teks: string) => void;
  error?: string;
  errorLainnya?: string;
}) {
  const idPesan = useId();
  const idLainnya = useId();
  const pakaiLainnya = nilai.includes(MEDIA_LAINNYA_LABEL);
  return (
    <fieldset className="space-y-2" aria-describedby={error ? idPesan : undefined}>
      <legend className="text-sm font-semibold text-navy">
        Media
        <span className="ml-0.5 text-crimson" aria-hidden>
          *
        </span>
      </legend>
      <div className="grid gap-x-4 sm:grid-cols-2">
        {MEDIA_SEMUA.map((nama) => (
          <Checkbox key={nama} label={nama} checked={nilai.includes(nama)} onChange={() => onUbah(alih(nilai, nama))} />
        ))}
      </div>
      {pakaiLainnya ? (
        <div className="space-y-1.5">
          <label htmlFor={idLainnya} className="block text-sm font-semibold text-navy">
            Media lainnya (sebutkan)
          </label>
          <Input
            id={idLainnya}
            value={lainnya}
            maxLength={100}
            placeholder="Contoh: Brosur, Spanduk, Influencer"
            onChange={(e) => onUbahLainnya(e.target.value)}
            error={errorLainnya}
          />
          <Pesan id={`${idLainnya}-pesan`} pesan={errorLainnya} />
        </div>
      ) : null}
      <Pesan id={idPesan} pesan={error} />
    </fieldset>
  );
}
