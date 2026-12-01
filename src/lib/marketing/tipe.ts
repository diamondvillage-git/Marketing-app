import type { EvaluasiDanaRow, PengajuanDanaRow, ProfilRow } from "@/types";

export type PengajuanItem = Pick<
  PengajuanDanaRow,
  "id" | "tahun" | "bulan" | "periode" | "dana_diajukan" | "perumahan" | "media" | "media_lainnya" | "created_at" | "updated_at"
>;

export type EvaluasiItem = Pick<
  EvaluasiDanaRow,
  | "id"
  | "pengajuan_id"
  | "tahun"
  | "bulan"
  | "periode"
  | "dana_tersisa"
  | "perumahan"
  | "media"
  | "media_lainnya"
  | "lampiran"
  | "created_at"
  | "updated_at"
>;

export type Galat = Record<string, string | undefined>;

/** Hasil pemanggilan API simpan, sudah diseragamkan untuk form. */
export type ResponsSimpan<T> =
  | { ok: true; pesan: string; data: T }
  | { ok: false; status: number; kode?: string; pesan: string; galat: Galat; data?: T };

export type ProfilItem = Pick<
  ProfilRow,
  "id" | "username" | "nama_marketing" | "pic" | "foto_url" | "facebook" | "instagram" | "tiktok" | "created_at"
>;
