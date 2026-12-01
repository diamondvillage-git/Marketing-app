import { NextResponse } from "next/server";
import { z } from "zod";
import { gerbangApi } from "@/lib/auth/session";
import { MEDIA_LAINNYA_LABEL } from "@/lib/constants";
import { bacaJson, galatKolomServer, galatServer, galatValidasi, permintaanRusak } from "@/lib/marketing/api-server";
import { normalisasiPengajuan, namaPerumahanAktif, SELECT_PENGAJUAN } from "@/lib/marketing/data";
import { bandingkan } from "@/lib/marketing/diff";
import { catatLogMarketing } from "@/lib/marketing/log";
import { skemaPengajuan } from "@/lib/marketing/skema";
import { createClient } from "@/lib/supabase/server";
import { formatRupiah } from "@/lib/utils/format";
import { labelPeriode } from "@/lib/utils/periode";

const skemaBuat = z.object({ data: skemaPengajuan });
const skemaUbah = z.object({ id: z.uuid(), data: skemaPengajuan });

type Baris = Parameters<typeof normalisasiPengajuan>[0];

function sudahAda(baris: Baris): NextResponse {
  return NextResponse.json(
    { kode: "sudah_ada", pesan: "Data periode ini sudah ada. Form dibuka dalam mode edit.", data: normalisasiPengajuan(baris) },
    { status: 409 },
  );
}

/** Buat pengajuan. Satu per marketing per Tahun-Bulan-Periode (cek di sini + UNIQUE di database). */
export async function POST(request: Request) {
  const gerbang = await gerbangApi("marketing");
  if ("respons" in gerbang) return gerbang.respons;
  const { sesi } = gerbang;

  const body = await bacaJson(request);
  if (body === undefined) return permintaanRusak();
  const hasil = skemaBuat.safeParse(body);
  if (!hasil.success) return galatValidasi(hasil.error);
  const d = hasil.data.data;

  const supabase = await createClient();
  const aktif = await namaPerumahanAktif(supabase);
  const tidakSah = d.perumahan.filter((n) => !aktif.includes(n));
  if (tidakSah.length > 0) {
    return galatKolomServer("perumahan", `Perumahan tidak tersedia: ${tidakSah.join(", ")}. Muat ulang halaman.`);
  }

  const cari = () =>
    supabase
      .from("pengajuan_dana")
      .select(SELECT_PENGAJUAN)
      .eq("marketing_id", sesi.id)
      .eq("tahun", d.tahun)
      .eq("bulan", d.bulan)
      .eq("periode", d.periode)
      .maybeSingle();

  const { data: ada, error: galatCek } = await cari();
  if (galatCek) {
    console.error("Gagal cek pengajuan:", galatCek.code, galatCek.message);
    return galatServer();
  }
  if (ada) return sudahAda(ada);

  const mediaLainnya = d.media.includes(MEDIA_LAINNYA_LABEL) ? d.media_lainnya : null;
  const { data: baru, error } = await supabase
    .from("pengajuan_dana")
    .insert({
      marketing_id: sesi.id,
      tahun: d.tahun,
      bulan: d.bulan,
      periode: d.periode,
      dana_diajukan: d.dana_diajukan,
      perumahan: d.perumahan,
      media: d.media,
      media_lainnya: mediaLainnya,
    })
    .select(SELECT_PENGAJUAN)
    .single();

  if (error) {
    if (error.code === "23505") {
      // Balapan: data periode ini baru saja dibuat (tab lain / klik ganda).
      const { data: balapan } = await cari();
      if (balapan) return sudahAda(balapan);
    }
    console.error("Gagal menyimpan pengajuan:", error.code, error.message);
    return galatServer("Gagal menyimpan pengajuan. Coba lagi.");
  }

  await catatLogMarketing(supabase, sesi.id, "pengajuan_dibuat", `${sesi.username} · ${labelPeriode(d)}`, {
    dana_diajukan: d.dana_diajukan,
    perumahan: d.perumahan,
    media: d.media,
    media_lainnya: mediaLainnya,
  });
  return NextResponse.json({ pesan: "Pengajuan dana tersimpan.", data: normalisasiPengajuan(baru) }, { status: 201 });
}

/** Ubah pengajuan milik sendiri. Pemilik, tahun, bulan, dan periode terkunci. */
export async function PATCH(request: Request) {
  const gerbang = await gerbangApi("marketing");
  if ("respons" in gerbang) return gerbang.respons;
  const { sesi } = gerbang;

  const body = await bacaJson(request);
  if (body === undefined) return permintaanRusak();
  const hasil = skemaUbah.safeParse(body);
  if (!hasil.success) return galatValidasi(hasil.error);
  const { id, data: d } = hasil.data;

  const supabase = await createClient();
  const { data: lama, error: galatBaca } = await supabase
    .from("pengajuan_dana")
    .select(SELECT_PENGAJUAN)
    .eq("id", id)
    .eq("marketing_id", sesi.id)
    .maybeSingle();
  if (galatBaca) {
    console.error("Gagal membaca pengajuan:", galatBaca.code, galatBaca.message);
    return galatServer();
  }
  if (!lama) return NextResponse.json({ pesan: "Data pengajuan tidak ditemukan." }, { status: 404 });
  if (lama.tahun !== d.tahun || lama.bulan !== d.bulan || lama.periode !== d.periode) {
    return NextResponse.json({ pesan: "Tahun, bulan, dan periode tidak bisa dipindahkan. Isi periode lain lewat pilihan periode." }, { status: 422 });
  }

  const [aktif, evaluasi] = await Promise.all([
    namaPerumahanAktif(supabase),
    supabase
      .from("evaluasi_dana")
      .select("dana_tersisa")
      .eq("marketing_id", sesi.id)
      .eq("tahun", lama.tahun)
      .eq("bulan", lama.bulan)
      .eq("periode", lama.periode)
      .maybeSingle(),
  ]);
  if (evaluasi.error) {
    console.error("Gagal membaca evaluasi:", evaluasi.error.code, evaluasi.error.message);
    return galatServer();
  }

  // Nama perumahan yang sudah tersimpan tetap boleh dipertahankan walau kini dinonaktifkan.
  const diizinkan = new Set([...aktif, ...lama.perumahan]);
  const tidakSah = d.perumahan.filter((n) => !diizinkan.has(n));
  if (tidakSah.length > 0) {
    return galatKolomServer("perumahan", `Perumahan tidak tersedia: ${tidakSah.join(", ")}. Muat ulang halaman.`);
  }
  if (evaluasi.data && d.dana_diajukan < Number(evaluasi.data.dana_tersisa)) {
    return galatKolomServer(
      "dana_diajukan",
      `Dana diajukan tidak boleh lebih kecil dari Dana Tersisa pada evaluasi periode ini (${formatRupiah(Number(evaluasi.data.dana_tersisa))}). Perbaiki evaluasinya lebih dulu.`,
    );
  }

  const mediaLainnya = d.media.includes(MEDIA_LAINNYA_LABEL) ? d.media_lainnya : null;
  const perubahan = bandingkan(
    { dana_diajukan: Number(lama.dana_diajukan), perumahan: lama.perumahan, media: lama.media, media_lainnya: lama.media_lainnya },
    { dana_diajukan: d.dana_diajukan, perumahan: d.perumahan, media: d.media, media_lainnya: mediaLainnya },
  );
  if (Object.keys(perubahan).length === 0) {
    return NextResponse.json({ pesan: "Tidak ada perubahan.", data: normalisasiPengajuan(lama) });
  }

  const { data: baru, error } = await supabase
    .from("pengajuan_dana")
    .update({ dana_diajukan: d.dana_diajukan, perumahan: d.perumahan, media: d.media, media_lainnya: mediaLainnya })
    .eq("id", id)
    .eq("marketing_id", sesi.id)
    .select(SELECT_PENGAJUAN)
    .single();
  if (error) {
    console.error("Gagal mengubah pengajuan:", error.code, error.message);
    return galatServer("Gagal menyimpan perubahan. Coba lagi.");
  }

  await catatLogMarketing(supabase, sesi.id, "pengajuan_diubah", `${sesi.username} · ${labelPeriode(lama)}`, perubahan);
  return NextResponse.json({ pesan: "Perubahan tersimpan.", data: normalisasiPengajuan(baru) });
}
