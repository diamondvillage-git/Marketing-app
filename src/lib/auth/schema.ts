import { z } from "zod";

/**
 * Validasi form login. Sengaja longgar (hanya wajib isi dan batas panjang):
 * aturan format username tidak dibocorkan lewat pesan error login.
 */
export const skemaLogin = z.object({
  username: z.string().trim().min(1, "Username wajib diisi").max(50, "Username terlalu panjang"),
  password: z.string().min(1, "Password wajib diisi").max(200, "Password terlalu panjang"),
});

export type InputLogin = z.infer<typeof skemaLogin>;
