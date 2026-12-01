import { LAMPIRAN_MAKS_UKURAN, LAMPIRAN_TIPE_DIIZINKAN } from "@/lib/constants";
import { formatUkuranFile } from "@/lib/utils/format";
import type { TahunBulanPeriode } from "@/types";

/** Bagian yang aman dipakai di browser dan server. */
export const EKSTENSI_LAMPIRAN = ".jpg,.jpeg,.png,.pdf,.docx,.xlsx";

const TIPE_DARI_EKSTENSI: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

/** Folder lampiran satu periode: "<id-user>/2026-11-P1". Folder pertama = id user (syarat kebijakan storage). */
export function folderLampiran(uid: string, p: TahunBulanPeriode): string {
  return `${uid}/${p.tahun}-${String(p.bulan).padStart(2, "0")}-P${p.periode}`;
}

export function namaFileAman(nama: string): string {
  const titik = nama.lastIndexOf(".");
  const ekstensi = titik > 0 ? nama.slice(titik).toLowerCase().replace(/[^a-z0-9.]/g, "").slice(0, 8) : "";
  const dasar = (titik > 0 ? nama.slice(0, titik) : nama)
    .normalize("NFKD")
    .replace(/[^A-Za-z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 60);
  return `${dasar || "file"}${ekstensi}`;
}

export function pathLampiranBaru(folder: string, namaAsli: string): string {
  return `${folder}/${crypto.randomUUID().slice(0, 8)}-${namaFileAman(namaAsli)}`;
}

/** Tipe MIME file; memakai ekstensi bila browser tidak mengisi file.type. Null = tidak diizinkan. */
export function tipeFile(file: File): string | null {
  if (file.type in LAMPIRAN_TIPE_DIIZINKAN) return file.type;
  const ekstensi = file.name.split(".").pop()?.toLowerCase() ?? "";
  return TIPE_DARI_EKSTENSI[ekstensi] ?? null;
}

/** Pesan galat untuk satu file, atau null bila boleh diunggah. */
export function cekFileLampiran(file: File): string | null {
  if (!tipeFile(file)) return "jenis file tidak diizinkan (hanya JPG, PNG, PDF, DOCX, XLSX)";
  if (file.size <= 0) return "file kosong";
  if (file.size > LAMPIRAN_MAKS_UKURAN) return `ukuran ${formatUkuranFile(file.size)} melebihi 5 MB`;
  return null;
}
