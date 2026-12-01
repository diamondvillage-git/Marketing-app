import { NextResponse } from "next/server";
import { z } from "zod";
import { gerbangApi } from "@/lib/auth/session";
import { LAMPIRAN_MAKS_JUMLAH, MEDIA_LAINNYA_LABEL } from "@/lib/constants";
import { bacaJson, galatKolomServer, galatServer, galatValidasi, permintaanRusak } from "@/lib/marketing/api-server";
import {
  namaPerumahanAktif,
  normalisasiEvaluasi,
  normalisasiPengajuan,
  SELECT_EVALUASI,
  SELECT_PENGAJUAN,
} from "@/lib/marketing/data";
import { bandingkan } from "@/lib/marketing/diff";
import { folderLampiran } from "@/lib/marketing/lampiran";
import { hapusFile, verifikasiLampiranBaru } from "@/lib/marketing/lampiran-server";
import { catatLogMarketing } from "@/lib/marketing/log";
import { skemaEvaluasi } from "@/lib/marketing/skema";
import { createClient } from "@/lib/supabase/server";
import { formatRupiah } from "@/lib/utils/format";
import { labelPeriode } from "@/lib/utils/periode";
import type { LampiranItem } from "@/types";

const skemaBuat = z.object({ data: skemaEvaluasi });
const skemaUbah = z.object({ id: z.uuid(), data: skemaEvaluasi });

type BarisEvaluasi = Parameters<typeof normalisasiEvaluasi>[0];

function sudahAda(baris: BarisEvaluasi): NextResponse {
  return NextResponse.json(
    { kode: "sudah_ada", pesan: "Evaluasi periode ini sudah ada. Form dibuka dalam mode edit.", data: normalisasiEvaluasi(baris) },
    { status: 409 },
  );
}

/** Buat evaluasi. Wajib ada pengajuan pada periode yang sama. */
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
  const kriteria = { tahun: d.tahun, bulan: d.bulan, periode: d.periode };

  const [pengajuan, aktif] = await Promise.all([
    supabase.from("pengajuan_dana").select(SELECT_PENGAJUAN).eq("marketing_id", sesi.id).match(kriteria).maybeSingle(),
    namaPerumahanAktif(supabase),
  ]);
  if (pengajuan.error) {
    console.error("Gagal membaca pengajuan:", pengajuan.error.code, pengajuan.error.message);
    return galatServer();
  }
  if (!pengajuan.data) {
    return NextResponse.json(
      { kode: "tanpa_pengajuan", pesan: "Pengajuan untuk periode ini belum ada. Isi Pengajuan Dana dulu." },
      { status: 422 },
    );
  }
  const peng = normalisasiPengajuan(pengajuan.data);

  const cari = () => supabase.from("evaluasi_dana").select(SELECT_EVALUASI).eq("marketing_id", sesi.id).match(kriteria).maybeSingle();
  const { data: ada, error: galatCek } = await cari();
  if (galatCek) {
    console.error("Gagal cek evaluasi:", galatCek.code, galatCek.message);
    return galatServer();
  }
  if (ada) return sudahAda(ada);

  const diizinkan = new Set([...aktif, ...peng.perumahan]);
  const tidakSah = d.perumahan.filter((n) => !diizinkan.has(n));
  if (tidakSah.length > 0) return galatKolomServer("perumahan", `Perumahan tidak tersedia: ${tidakSah.join(", ")}. Muat ulang halaman.`);
  if (d.dana_tersisa > peng.dana_diajukan) {
    return galatKolomServer("dana_tersisa", `Dana tersisa tidak boleh melebihi dana yang diajukan (${formatRupiah(peng.dana_diajukan)}).`);
  }

  const lampiran = await verifikasiLampiranBaru(supabase, folderLampiran(sesi.id, d), d.lampiran_baru);
  if (!lampiran.ok) return galatKolomServer("lampiran", lampiran.pesan);

  const mediaLainnya = d.media.includes(MEDIA_LAINNYA_LABEL) ? d.media_lainnya : null;
  const { data: baru, error } = await supabase
    .from("evaluasi_dana")
    .insert({
      marketing_id: sesi.id,
      pengajuan_id: peng.id,
      tahun: d.tahun,
      bulan: d.bulan,
      periode: d.periode,
      dana_tersisa: d.dana_tersisa,
      perumahan: d.perumahan,
      media: d.media,
      media_lainnya: mediaLainnya,
      lampiran: lampiran.items,
    })
    .select(SELECT_EVALUASI)
    .single();

  if (error) {
    if (error.code === "23505") {
      const { data: balapan } = await cari();
      if (balapan) return sudahAda(balapan);
    }
    console.error("Gagal menyimpan evaluasi:", error.code, error.message);
    return galatServer("Gagal menyimpan evaluasi. Coba lagi.");
  }

  await catatLogMarketing(supabase, sesi.id, "evaluasi_dibuat", `${sesi.username} · ${labelPeriode(d)}`, {
    dana_tersisa: d.dana_tersisa,
    perumahan: d.perumahan,
    media: d.media,
    media_lainnya: mediaLainnya,
    lampiran: lampiran.items.map((l) => l.nama),
  });
  return NextResponse.json({ pesan: "Laporan evaluasi tersimpan.", data: normalisasiEvaluasi(baru) }, { status: 201 });
}

/** Ubah evaluasi milik sendiri. Periode terkunci; lampiran bisa ditambah atau dihapus (file ikut dihapus dari storage). */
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
  const { data: baris, error: galatBaca } = await supabase
    .from("evaluasi_dana")
    .select(SELECT_EVALUASI)
    .eq("id", id)
    .eq("marketing_id", sesi.id)
    .maybeSingle();
  if (galatBaca) {
    console.error("Gagal membaca evaluasi:", galatBaca.code, galatBaca.message);
    return galatServer();
  }
  if (!baris) return NextResponse.json({ pesan: "Data evaluasi tidak ditemukan." }, { status: 404 });
  const lama = normalisasiEvaluasi(baris);
  if (lama.tahun !== d.tahun || lama.bulan !== d.bulan || lama.periode !== d.periode) {
    return NextResponse.json({ pesan: "Tahun, bulan, dan periode tidak bisa dipindahkan. Isi periode lain lewat pilihan periode." }, { status: 422 });
  }

  const [pengajuan, aktif] = await Promise.all([
    supabase
      .from("pengajuan_dana")
      .select(SELECT_PENGAJUAN)
      .eq("marketing_id", sesi.id)
      .match({ tahun: lama.tahun, bulan: lama.bulan, periode: lama.periode })
      .maybeSingle(),
    namaPerumahanAktif(supabase),
  ]);
  if (pengajuan.error) {
    console.error("Gagal membaca pengajuan:", pengajuan.error.code, pengajuan.error.message);
    return galatServer();
  }
  if (!pengajuan.data) {
    return NextResponse.json({ kode: "tanpa_pengajuan", pesan: "Pengajuan untuk periode ini tidak ditemukan." }, { status: 422 });
  }
  const peng = normalisasiPengajuan(pengajuan.data);

  const diizinkan = new Set([...aktif, ...peng.perumahan, ...lama.perumahan]);
  const tidakSah = d.perumahan.filter((n) => !diizinkan.has(n));
  if (tidakSah.length > 0) return galatKolomServer("perumahan", `Perumahan tidak tersedia: ${tidakSah.join(", ")}. Muat ulang halaman.`);
  if (d.dana_tersisa > peng.dana_diajukan) {
    return galatKolomServer("dana_tersisa", `Dana tersisa tidak boleh melebihi dana yang diajukan (${formatRupiah(peng.dana_diajukan)}).`);
  }

  // Lampiran lama yang dipertahankan hanya boleh berasal dari daftar yang tersimpan (kiriman client tidak dipercaya).
  const pertahankan = new Set(d.lampiran_dipertahankan);
  const tetap: LampiranItem[] = lama.lampiran.filter((l) => pertahankan.has(l.path));
  const dihapus: LampiranItem[] = lama.lampiran.filter((l) => !pertahankan.has(l.path));
  if (tetap.length + d.lampiran_baru.length > LAMPIRAN_MAKS_JUMLAH) {
    return galatKolomServer("lampiran", `Maksimal ${LAMPIRAN_MAKS_JUMLAH} file lampiran.`);
  }

  const baru = await verifikasiLampiranBaru(supabase, folderLampiran(sesi.id, lama), d.lampiran_baru);
  if (!baru.ok) return galatKolomServer("lampiran", baru.pesan);
  const lampiranAkhir = [...tetap, ...baru.items];

  const mediaLainnya = d.media.includes(MEDIA_LAINNYA_LABEL) ? d.media_lainnya : null;
  const perubahan = bandingkan(
    {
      dana_tersisa: lama.dana_tersisa,
      perumahan: lama.perumahan,
      media: lama.media,
      media_lainnya: lama.media_lainnya,
      lampiran: lama.lampiran.map((l) => l.nama),
    },
    {
      dana_tersisa: d.dana_tersisa,
      perumahan: d.perumahan,
      media: d.media,
      media_lainnya: mediaLainnya,
      lampiran: lampiranAkhir.map((l) => l.nama),
    },
  );
  if (Object.keys(perubahan).length === 0 && lama.pengajuan_id === peng.id) {
    return NextResponse.json({ pesan: "Tidak ada perubahan.", data: lama });
  }

  const { data: tersimpan, error } = await supabase
    .from("evaluasi_dana")
    .update({
      pengajuan_id: peng.id,
      dana_tersisa: d.dana_tersisa,
      perumahan: d.perumahan,
      media: d.media,
      media_lainnya: mediaLainnya,
      lampiran: lampiranAkhir,
    })
    .eq("id", id)
    .eq("marketing_id", sesi.id)
    .select(SELECT_EVALUASI)
    .single();
  if (error) {
    console.error("Gagal mengubah evaluasi:", error.code, error.message);
    return galatServer("Gagal menyimpan perubahan. Coba lagi.");
  }

  // Data sudah aman tersimpan; baru sekarang file yang dilepas dihapus dari storage.
  await hapusFile(supabase, dihapus.map((l) => l.path));
  await catatLogMarketing(supabase, sesi.id, "evaluasi_diubah", `${sesi.username} · ${labelPeriode(lama)}`, perubahan);
  return NextResponse.json({ pesan: "Perubahan tersimpan.", data: normalisasiEvaluasi(tersimpan) });
}
