/** Pemanggil API untuk komponen client: menyeragamkan pesan error berbahasa Indonesia. */
export type HasilApi = {
  ok: boolean;
  pesan?: string;
  galat?: Record<string, string[] | undefined>;
};

export async function kirimApi(url: string, method: "POST" | "PATCH", body: unknown): Promise<HasilApi> {
  try {
    const respons = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await respons.json().catch(() => null)) as Omit<HasilApi, "ok"> | null;
    if (respons.ok) return { ok: true, pesan: data?.pesan };
    if (respons.status === 401) return { ok: false, pesan: "Sesi berakhir. Silakan login ulang." };
    return { ok: false, pesan: data?.pesan ?? "Terjadi kesalahan. Coba lagi.", galat: data?.galat };
  } catch {
    return { ok: false, pesan: "Tidak dapat terhubung ke server. Periksa koneksi Anda." };
  }
}
