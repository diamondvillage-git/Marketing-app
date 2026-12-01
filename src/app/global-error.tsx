"use client";

/**
 * Pengaman terakhir bila layout utama pun gagal. Sengaja tanpa Tailwind/komponen lain
 * (gaya sebaris) supaya tetap tampil walau CSS tidak termuat.
 */
export default function GalatGlobal({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="id">
      <body style={{ margin: 0, background: "#f4f0e6", color: "#0b1b36", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div style={{ maxWidth: 420, textAlign: "center" }}>
            <h1 style={{ fontSize: 20 }}>Aplikasi tidak dapat dimuat</h1>
            <p style={{ color: "#5b667a", fontSize: 14 }}>
              Terjadi gangguan. Coba muat ulang halaman.{error.digest ? ` Kode: ${error.digest}.` : ""}
            </p>
            <button
              type="button"
              onClick={reset}
              style={{ minHeight: 44, padding: "0 24px", borderRadius: 999, border: 0, background: "#c9a227", color: "#0b1b36", fontWeight: 600, cursor: "pointer" }}
            >
              Muat ulang
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
