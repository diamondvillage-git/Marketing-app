import { BUCKET_LAMPIRAN } from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import { pathLampiranBaru, tipeFile } from "./lampiran";

export type FileTerunggah = { path: string; nama: string };

/** Hapus unggahan yang batal dipakai (mis. simpan gagal). Kegagalan di sini diabaikan. */
export async function hapusUnggahan(paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  await createClient().storage.from(BUCKET_LAMPIRAN).remove(paths);
}

/** Unggah file satu per satu ke folder sendiri. Jika ada yang gagal, yang sudah terunggah dibatalkan. */
export async function unggahLampiran(
  folder: string,
  files: File[],
  progres?: (selesai: number, total: number) => void,
): Promise<{ ok: true; items: FileTerunggah[] } | { ok: false; pesan: string }> {
  const supabase = createClient();
  const items: FileTerunggah[] = [];
  for (const file of files) {
    const path = pathLampiranBaru(folder, file.name);
    const { error } = await supabase.storage
      .from(BUCKET_LAMPIRAN)
      .upload(path, file, { contentType: tipeFile(file) ?? file.type, upsert: false });
    if (error) {
      await hapusUnggahan(items.map((i) => i.path));
      return { ok: false, pesan: `Gagal mengunggah ${file.name}. Periksa koneksi lalu coba lagi.` };
    }
    items.push({ path, nama: file.name.slice(0, 200) });
    progres?.(items.length, files.length);
  }
  return { ok: true, items };
}
