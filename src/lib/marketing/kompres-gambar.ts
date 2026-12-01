import { AVATAR_MAKS_UKURAN } from "@/lib/constants";

const SISI_MAKS = 800;
const TIPE_GAMBAR = ["image/jpeg", "image/png", "image/webp"];
const ASAL_MAKS = 15 * 1024 * 1024; // batas file asli sebelum dikompres

/** Kompres foto profil di browser menjadi JPEG maksimal 1 MB. Melempar Error berpesan Indonesia bila gagal. */
export async function kompresAvatar(file: File): Promise<Blob> {
  if (!TIPE_GAMBAR.includes(file.type)) throw new Error("Foto harus berformat JPG, PNG, atau WebP.");
  if (file.size > ASAL_MAKS) throw new Error("Foto terlalu besar (maksimal 15 MB sebelum dikompres).");

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("Foto tidak dapat dibaca. Coba foto lain.");
  }

  const skala = Math.min(1, SISI_MAKS / Math.max(bitmap.width, bitmap.height));
  const kanvas = document.createElement("canvas");
  kanvas.width = Math.max(1, Math.round(bitmap.width * skala));
  kanvas.height = Math.max(1, Math.round(bitmap.height * skala));
  const ctx = kanvas.getContext("2d");
  if (!ctx) throw new Error("Browser tidak mendukung pengolahan foto.");
  ctx.fillStyle = "#ffffff"; // latar putih untuk PNG transparan
  ctx.fillRect(0, 0, kanvas.width, kanvas.height);
  ctx.drawImage(bitmap, 0, 0, kanvas.width, kanvas.height);
  bitmap.close();

  for (const mutu of [0.85, 0.7, 0.55, 0.4]) {
    const blob = await new Promise<Blob | null>((selesai) => kanvas.toBlob(selesai, "image/jpeg", mutu));
    if (blob && blob.size <= AVATAR_MAKS_UKURAN) return blob;
  }
  throw new Error("Foto tetap lebih dari 1 MB setelah dikompres. Pilih foto lain.");
}
