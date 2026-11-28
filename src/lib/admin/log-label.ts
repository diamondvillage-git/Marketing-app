import type { Json } from "@/types";

const LABEL: Record<string, string> = {
  akun_dibuat: "Akun dibuat",
  profil_diubah: "Profil diubah",
  password_direset: "Password direset admin",
  akun_diaktifkan: "Akun diaktifkan",
  akun_dinonaktifkan: "Akun dinonaktifkan",
  perumahan_ditambah: "Perumahan ditambah",
  perumahan_diubah: "Perumahan diubah",
  perumahan_diaktifkan: "Perumahan diaktifkan",
  perumahan_dinonaktifkan: "Perumahan dinonaktifkan",
  username_diubah: "Username diubah",
  password_diubah: "Password diubah",
  pengajuan_dibuat: "Pengajuan dibuat",
  pengajuan_diubah: "Pengajuan diubah",
  evaluasi_dibuat: "Evaluasi dibuat",
  evaluasi_diubah: "Evaluasi diubah",
};

export function labelAksi(aksi: string): string {
  return LABEL[aksi] ?? aksi;
}

function tampil(nilai: Json | undefined): string {
  if (nilai === null || nilai === undefined || nilai === "") return "-";
  if (typeof nilai === "string") return nilai;
  if (typeof nilai === "number" || typeof nilai === "boolean") return String(nilai);
  return JSON.stringify(nilai);
}

/** Ringkas kolom detail jsonb jadi teks: "kolom: lama → baru; kolom2: nilai". */
export function ringkasDetail(detail: Json | null): string {
  if (detail === null) return "";
  if (typeof detail !== "object" || Array.isArray(detail)) return tampil(detail);
  return Object.entries(detail)
    .map(([kolom, nilai]) => {
      if (nilai && typeof nilai === "object" && !Array.isArray(nilai) && ("lama" in nilai || "baru" in nilai)) {
        return `${kolom}: ${tampil(nilai.lama)} → ${tampil(nilai.baru)}`;
      }
      return `${kolom}: ${tampil(nilai)}`;
    })
    .join("; ");
}
