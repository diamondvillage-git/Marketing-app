import type { LogPerubahanRow, PerumahanRow, ProfilRow } from "@/types";

export type AkunItem = Pick<
  ProfilRow,
  "id" | "username" | "nama_marketing" | "pic" | "foto_url" | "aktif" | "created_at"
>;
export type LogItem = LogPerubahanRow & { aktor_nama: string };
export type PerumahanItem = PerumahanRow;
