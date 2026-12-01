import type { ResponsSimpan } from "./tipe";

type Badan<T> = { pesan?: string; kode?: string; galat?: Record<string, string[] | undefined>; data?: T } | null;

/** Pemanggil API simpan untuk komponen client. Pesan galat selalu berbahasa Indonesia. */
export async function kirimSimpan<T>(url: string, method: "POST" | "PATCH", body: unknown): Promise<ResponsSimpan<T>> {
  try {
    const respons = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const json = (await respons.json().catch(() => null)) as Badan<T>;
    if (respons.ok && json?.data) return { ok: true, pesan: json.pesan ?? "Tersimpan.", data: json.data };
    if (respons.status === 401) {
      return { ok: false, status: 401, pesan: "Sesi berakhir. Silakan login ulang.", galat: {} };
    }
    return {
      ok: false,
      status: respons.status,
      kode: json?.kode,
      pesan: json?.pesan ?? "Terjadi kesalahan. Coba lagi.",
      galat: Object.fromEntries(Object.entries(json?.galat ?? {}).map(([k, v]) => [k, v?.[0]])),
      data: json?.data,
    };
  } catch {
    return { ok: false, status: 0, pesan: "Tidak dapat terhubung ke server. Periksa koneksi Anda.", galat: {} };
  }
}

/** Buka lampiran milik sendiri lewat signed URL sementara. */
export async function bukaLampiranSaya(path: string): Promise<string | null> {
  try {
    const respons = await fetch("/api/marketing/lampiran", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paths: [path] }),
    });
    const json = (await respons.json().catch(() => null)) as { urls?: Record<string, string | null> } | null;
    return respons.ok ? (json?.urls?.[path] ?? null) : null;
  } catch {
    return null;
  }
}
