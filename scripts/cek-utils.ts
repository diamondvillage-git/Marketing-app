/* Uji cepat utilitas Tahap 1. Jalankan: npm run cek:utils */
import assert from "node:assert/strict";
import { formatRupiah, formatRupiahRingkas, parseRupiah, formatAngkaInput, formatTanggal, formatTanggalWaktu, formatPersen } from "../src/lib/utils/format";
import { namaBulan, labelBulanTahun } from "../src/lib/utils/bulan";
import { periodeBerjalan, periodeSebelumnya, periodeBerikutnya, periodeTerakhir, rentangTanggalPeriode, labelPeriode, labelPeriodeSingkat } from "../src/lib/utils/periode";
import { usernameKeEmail, usernameValid, emailKeUsername } from "../src/lib/utils/username";

// Rupiah (Intl id-ID memakai spasi biasa atau NBSP tergantung versi; samakan dulu)
const rp = (s: string) => s.replace(/\u00a0/g, " ");
assert.equal(rp(formatRupiah(1500000)), "Rp 1.500.000");
assert.equal(rp(formatRupiah(-25000)), "-Rp 25.000");
assert.equal(rp(formatRupiah(null)), "Rp 0");
assert.equal(rp(formatRupiahRingkas(12500000)), "Rp 12,5 jt");
assert.equal(rp(formatRupiahRingkas(12000000)), "Rp 12 jt");
assert.equal(rp(formatRupiahRingkas(850000)), "Rp 850 rb");
assert.equal(rp(formatRupiahRingkas(999960)), "Rp 1 jt");
assert.equal(rp(formatRupiahRingkas(2300000000)), "Rp 2,3 M");
assert.equal(rp(formatRupiahRingkas(500)), "Rp 500");
assert.equal(parseRupiah("Rp 1.500.000"), 1500000);
assert.equal(parseRupiah(""), null);
assert.equal(formatAngkaInput(1500000), "1.500.000");
assert.equal(formatPersen(3, 4), "75%");

// Bulan
assert.equal(namaBulan(1), "Januari");
assert.equal(namaBulan(12), "Desember");
assert.equal(labelBulanTahun(2026, 11), "November 2026");

// Tanggal Indonesia (waktu Jakarta): 27 Nov 2026 23:30 UTC sudah 28 Nov di Jakarta
assert.equal(formatTanggal("2026-11-27T10:00:00Z"), "27 November 2026");
assert.equal(formatTanggal("2026-11-27T23:30:00Z"), "28 November 2026");
assert.match(formatTanggalWaktu("2026-11-27T10:00:00Z"), /^27 November 2026, 17[.:]00 WIB$/);

// Periode berjalan
assert.deepEqual(periodeBerjalan(new Date("2026-11-15T12:00:00+07:00")), { tahun: 2026, bulan: 11, periode: 1 });
assert.deepEqual(periodeBerjalan(new Date("2026-11-16T00:00:00+07:00")), { tahun: 2026, bulan: 11, periode: 2 });
assert.deepEqual(periodeBerjalan(new Date("2026-11-30T23:59:00+07:00")), { tahun: 2026, bulan: 11, periode: 2 });
// 31 Des 17:00 UTC = 1 Jan 00:00 Jakarta -> sudah tahun baru
assert.deepEqual(periodeBerjalan(new Date("2026-12-31T17:00:00Z")), { tahun: 2027, bulan: 1, periode: 1 });
assert.deepEqual(periodeBerjalan(new Date("2026-11-15T16:59:00Z")), { tahun: 2026, bulan: 11, periode: 1 });
assert.deepEqual(periodeBerjalan(new Date("2026-11-15T17:00:00Z")), { tahun: 2026, bulan: 11, periode: 2 });

// Geser periode
assert.deepEqual(periodeSebelumnya({ tahun: 2026, bulan: 1, periode: 1 }), { tahun: 2025, bulan: 12, periode: 2 });
assert.deepEqual(periodeBerikutnya({ tahun: 2026, bulan: 12, periode: 2 }), { tahun: 2027, bulan: 1, periode: 1 });
const enam = periodeTerakhir(6, { tahun: 2026, bulan: 11, periode: 2 });
assert.equal(enam.length, 6);
assert.deepEqual(enam[0], { tahun: 2026, bulan: 9, periode: 1 });
assert.deepEqual(enam[5], { tahun: 2026, bulan: 11, periode: 2 });
assert.deepEqual(rentangTanggalPeriode({ tahun: 2026, bulan: 2, periode: 2 }), { mulai: "2026-02-16", selesai: "2026-02-28" });
assert.deepEqual(rentangTanggalPeriode({ tahun: 2028, bulan: 2, periode: 2 }), { mulai: "2028-02-16", selesai: "2028-02-29" });
assert.equal(labelPeriode({ tahun: 2026, bulan: 11, periode: 1 }), "Periode 1 November 2026");
assert.equal(labelPeriodeSingkat({ tahun: 2026, bulan: 11, periode: 1 }), "P1 Nov 26");

// Username
assert.equal(usernameKeEmail("  Budi.Santoso "), "budi.santoso@marketing.app");
assert.equal(emailKeUsername("budi@marketing.app"), "budi");
assert.equal(usernameValid("ab"), false);
assert.equal(usernameValid("Budi_01"), true);
assert.equal(usernameValid("budi santoso"), false);

console.log("Semua pengecekan utilitas lulus.");
