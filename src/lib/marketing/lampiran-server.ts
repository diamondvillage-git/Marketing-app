import "server-only";
import { BUCKET_LAMPIRAN, LAMPIRAN_MAKS_UKURAN, LAMPIRAN_TIPE_DIIZINKAN } from "@/lib/constants";
import type { LampiranItem } from "@/types";
import type { KlienServer } from "./log";

const POLA_NAMA = /^[A-Za-z0-9._-]{1,130}$/;

type Hasil = { ok: true; items: LampiranItem[] } | { ok: false; pesan: string };

/**
 * File baru diunggah browser langsung ke Storage (RLS membatasi ke folder sendiri). Di sini server
 * memastikan path berada di folder periode yang benar, file benar-benar ada, dan ukuran/tipe aslinya
 * (dari metadata storage, bukan kiriman client) sesuai aturan. File yang melanggar dihapus.
 */
export async function verifikasiLampiranBaru(
  supabase: KlienServer,
  folder: string,
  baru: { path: string; nama: string }[],
): Promise<Hasil> {
  if (baru.length === 0) return { ok: true, items: [] };
  if (new Set(baru.map((b) => b.path)).size !== baru.length) return { ok: false, pesan: "Daftar lampiran tidak valid." };

  const nama = (path: string): string | null => {
    if (!path.startsWith(`${folder}/`)) return null;
    const sisa = path.slice(folder.length + 1);
    return POLA_NAMA.test(sisa) ? sisa : null;
  };
  if (baru.some((b) => nama(b.path) === null)) return { ok: false, pesan: "Lokasi lampiran tidak valid." };

  const { data, error } = await supabase.storage.from(BUCKET_LAMPIRAN).list(folder, { limit: 200 });
  if (error) {
    console.error("Gagal memeriksa lampiran:", error.message);
    return { ok: false, pesan: "Gagal memeriksa file yang diunggah. Coba lagi." };
  }
  const peta = new Map(data.map((f) => [f.name, f]));

  const items: LampiranItem[] = [];
  const bermasalah: string[] = [];
  let hilang = false;
  for (const b of baru) {
    const f = peta.get(nama(b.path) ?? "");
    if (!f) {
      hilang = true;
      continue;
    }
    const ukuran = Number(f.metadata?.size);
    const tipe = String(f.metadata?.mimetype ?? "");
    if (!Number.isFinite(ukuran) || ukuran <= 0 || ukuran > LAMPIRAN_MAKS_UKURAN || !(tipe in LAMPIRAN_TIPE_DIIZINKAN)) {
      bermasalah.push(b.path);
      continue;
    }
    items.push({ nama: b.nama, path: b.path, tipe, ukuran });
  }

  if (bermasalah.length > 0) {
    await hapusFile(supabase, bermasalah);
    return { ok: false, pesan: "Ada file yang tidak memenuhi aturan (JPG, PNG, PDF, DOCX, XLSX; maksimal 5 MB)." };
  }
  if (hilang) return { ok: false, pesan: "Ada file yang belum selesai diunggah. Coba simpan lagi." };
  return { ok: true, items };
}

/** Hapus file dari storage; kegagalan hanya dicatat (data utama sudah tersimpan). */
export async function hapusFile(supabase: KlienServer, paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  const { error } = await supabase.storage.from(BUCKET_LAMPIRAN).remove(paths);
  if (error) console.error("Gagal menghapus file lampiran:", error.message);
}
