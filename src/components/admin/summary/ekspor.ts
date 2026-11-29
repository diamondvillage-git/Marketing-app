import type { TabelEkspor } from "@/lib/admin/summary-hitung";

function unduhBlob(blob: Blob, namaFile: string): void {
  const alamat = URL.createObjectURL(blob);
  const tautan = document.createElement("a");
  tautan.href = alamat;
  tautan.download = namaFile;
  document.body.appendChild(tautan);
  tautan.click();
  tautan.remove();
  URL.revokeObjectURL(alamat);
}

/** Excel (.xlsx); library dimuat hanya saat tombol ditekan agar halaman tetap ringan. */
export async function unduhExcel(tabel: TabelEkspor, nama: string): Promise<void> {
  const XLSX = await import("xlsx");
  const lembar = XLSX.utils.aoa_to_sheet([tabel.header, ...tabel.baris]);

  const rentang = XLSX.utils.decode_range(lembar["!ref"] ?? "A1");
  for (let kol = rentang.s.c; kol <= rentang.e.c; kol++) {
    const judul = tabel.header[kol] ?? "";
    const format = judul.startsWith("Dana") ? "#,##0" : judul.startsWith("Serapan") ? "0.0" : null;
    if (!format) continue;
    for (let baris = 1; baris <= rentang.e.r; baris++) {
      const sel = lembar[XLSX.utils.encode_cell({ r: baris, c: kol })];
      if (sel && sel.t === "n") sel.z = format;
    }
  }
  lembar["!cols"] = tabel.header.map((judul, kol) => {
    const terpanjang = tabel.baris.reduce((maks, b) => Math.max(maks, String(b[kol] ?? "").length), judul.length);
    return { wch: Math.min(Math.max(terpanjang + 2, 10), 48) };
  });

  const buku = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(buku, lembar, "Summary");
  XLSX.writeFile(buku, `${nama}.xlsx`);
}

/** CSV UTF-8 dengan BOM supaya Excel membaca huruf Indonesia dengan benar. */
export function unduhCsv(tabel: TabelEkspor, nama: string): void {
  const sel = (nilai: string | number | null): string =>
    nilai === null ? "" : typeof nilai === "number" ? String(nilai) : `"${nilai.replace(/"/g, '""')}"`;
  const isi = [tabel.header, ...tabel.baris].map((baris) => baris.map(sel).join(",")).join("\r\n");
  unduhBlob(new Blob([`\uFEFF${isi}`], { type: "text/csv;charset=utf-8" }), `${nama}.csv`);
}
