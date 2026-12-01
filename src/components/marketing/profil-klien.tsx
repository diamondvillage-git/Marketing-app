"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Camera, Trash2 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { useToast } from "@/components/ui/toast";
import { BUCKET_AVATAR } from "@/lib/constants";
import { kirimSimpan } from "@/lib/marketing/api-client";
import { kompresAvatar } from "@/lib/marketing/kompres-gambar";
import { galatKolom } from "@/lib/marketing/skema";
import { skemaProfil, skemaUbahAkun } from "@/lib/marketing/skema-profil";
import type { Galat, ProfilItem } from "@/lib/marketing/tipe";
import { createClient } from "@/lib/supabase/client";
import { formatTanggal, formatUkuranFile } from "@/lib/utils/format";

function PesanUmum({ pesan }: { pesan?: string }) {
  if (!pesan) return null;
  return (
    <p role="alert" className="rounded-xl border border-crimson/30 bg-crimson/5 p-3 text-sm text-navy">
      {pesan}
    </p>
  );
}

export function ProfilKlien({ profil }: { profil: ProfilItem }) {
  return (
    <div className="space-y-8">
      <FormProfil profil={profil} />
      <FormAkun username={profil.username} />
    </div>
  );
}

/* ---------------- Profil ---------------- */
function FormProfil({ profil }: { profil: ProfilItem }) {
  const router = useRouter();
  const toast = useToast();
  const [nilai, setNilai] = useState({
    nama_marketing: profil.nama_marketing,
    pic: profil.pic ?? "",
    facebook: profil.facebook ?? "",
    instagram: profil.instagram ?? "",
    tiktok: profil.tiktok ?? "",
  });
  // Foto baru (sudah dikompres) beserta URL pratinjaunya; diunggah saat simpan.
  const [fotoBaru, setFotoBaru] = useState<{ blob: Blob; url: string } | null>(null);
  const [hapusFoto, setHapusFoto] = useState(false);
  const urlTerakhir = useRef<string | null>(null);
  const [galat, setGalat] = useState<Galat>({});
  const [proses, setProses] = useState(false);
  const [mengompres, setMengompres] = useState(false);
  const sedangKirim = useRef(false);

  useEffect(
    () => () => {
      if (urlTerakhir.current) URL.revokeObjectURL(urlTerakhir.current);
    },
    [],
  );

  function gantiFoto(blob: Blob | null) {
    if (urlTerakhir.current) URL.revokeObjectURL(urlTerakhir.current);
    urlTerakhir.current = blob ? URL.createObjectURL(blob) : null;
    setFotoBaru(blob && urlTerakhir.current ? { blob, url: urlTerakhir.current } : null);
  }

  function ubah(kolom: keyof typeof nilai, isi: string) {
    setNilai((v) => ({ ...v, [kolom]: isi }));
  }

  async function pilihFoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setMengompres(true);
    try {
      gantiFoto(await kompresAvatar(file));
      setHapusFoto(false);
      setGalat((g) => ({ ...g, foto: undefined }));
    } catch (err) {
      setGalat((g) => ({ ...g, foto: err instanceof Error ? err.message : "Foto tidak dapat diproses." }));
    } finally {
      setMengompres(false);
    }
  }

  async function kirim(e: FormEvent) {
    e.preventDefault();
    if (sedangKirim.current) return;

    const fotoPath = hapusFoto ? null : undefined;
    const cek = skemaProfil.safeParse({ ...nilai, foto_path: fotoPath });
    if (!cek.success) return setGalat(galatKolom(cek.error));

    setGalat({});
    sedangKirim.current = true;
    setProses(true);

    let pathBaru: string | undefined;
    if (fotoBaru) {
      pathBaru = `${profil.id}/avatar-${Date.now()}.jpg`;
      const { error } = await createClient().storage.from(BUCKET_AVATAR).upload(pathBaru, fotoBaru.blob, { contentType: "image/jpeg", upsert: false });
      if (error) {
        sedangKirim.current = false;
        setProses(false);
        return setGalat({ umum: "Gagal mengunggah foto. Periksa koneksi lalu coba lagi." });
      }
    }

    const hasil = await kirimSimpan<ProfilItem>("/api/marketing/profil", "PATCH", {
      ...cek.data,
      foto_path: pathBaru ?? fotoPath,
    });
    sedangKirim.current = false;
    setProses(false);

    if (hasil.ok) {
      toast.sukses(hasil.pesan);
      gantiFoto(null);
      setHapusFoto(false);
      router.refresh();
      return;
    }
    if (pathBaru) await createClient().storage.from(BUCKET_AVATAR).remove([pathBaru]); // jangan tinggalkan file yatim
    setGalat({ ...hasil.galat, umum: hasil.pesan });
  }

  const urlTampil = hapusFoto ? null : (fotoBaru?.url ?? profil.foto_url);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profil</CardTitle>
        <p className="text-xs text-muted">Bergabung sejak {formatTanggal(profil.created_at)}</p>
      </CardHeader>
      <CardContent>
        <form onSubmit={kirim} noValidate className="space-y-5">
          <div className="flex flex-wrap items-center gap-4">
            <Avatar nama={nilai.nama_marketing || profil.username} url={urlTampil} className="h-24 w-24 text-lg" />
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-navy/25 bg-surface px-5 text-sm font-semibold text-navy transition hover:bg-navy/5 focus-within:outline-2 focus-within:outline-gold-dark">
                  <Camera className="h-4 w-4" aria-hidden />
                  {mengompres ? "Memproses…" : "Pilih foto"}
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pilihFoto} disabled={mengompres || proses} className="sr-only" />
                </label>
                {urlTampil ? (
                  <Button variant="ghost" onClick={() => (fotoBaru ? gantiFoto(null) : setHapusFoto(true))} disabled={proses}>
                    <Trash2 className="h-4 w-4" aria-hidden />
                    {fotoBaru ? "Batalkan foto baru" : "Hapus foto"}
                  </Button>
                ) : null}
              </div>
              <p className="text-xs text-muted">
                JPG, PNG, atau WebP. Otomatis dikompres maksimal 1 MB{fotoBaru ? ` (foto baru: ${formatUkuranFile(fotoBaru.blob.size)})` : ""}.
              </p>
              {galat.foto ? (
                <p role="alert" className="text-xs text-crimson">
                  {galat.foto}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nama marketing" wajib error={galat.nama_marketing}>
              {(p) => <Input {...p} value={nilai.nama_marketing} onChange={(e) => ubah("nama_marketing", e.target.value)} maxLength={100} error={galat.nama_marketing} />}
            </Field>
            <Field label="PIC" error={galat.pic}>
              {(p) => <Input {...p} value={nilai.pic} onChange={(e) => ubah("pic", e.target.value)} maxLength={100} error={galat.pic} />}
            </Field>
            <Field label="Facebook" error={galat.facebook} hint="Nama akun atau tautan profil.">
              {(p) => <Input {...p} value={nilai.facebook} onChange={(e) => ubah("facebook", e.target.value)} maxLength={200} error={galat.facebook} />}
            </Field>
            <Field label="Instagram" error={galat.instagram}>
              {(p) => <Input {...p} value={nilai.instagram} onChange={(e) => ubah("instagram", e.target.value)} maxLength={200} placeholder="@namaakun" error={galat.instagram} />}
            </Field>
            <Field label="TikTok" error={galat.tiktok}>
              {(p) => <Input {...p} value={nilai.tiktok} onChange={(e) => ubah("tiktok", e.target.value)} maxLength={200} placeholder="@namaakun" error={galat.tiktok} />}
            </Field>
          </div>

          <PesanUmum pesan={galat.umum} />
          <Button type="submit" loading={proses} className="w-full sm:w-auto">
            Simpan Profil
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

/* ---------------- Pengaturan akun ---------------- */
function FormAkun({ username }: { username: string }) {
  const router = useRouter();
  const toast = useToast();
  const awal = { username_baru: "", password_lama: "", password_baru: "", konfirmasi: "" };
  const [nilai, setNilai] = useState(awal);
  const [galat, setGalat] = useState<Galat>({});
  const [proses, setProses] = useState(false);
  const sedangKirim = useRef(false);

  function ubah(kolom: keyof typeof awal, isi: string) {
    setNilai((v) => ({ ...v, [kolom]: isi }));
  }

  async function kirim(e: FormEvent) {
    e.preventDefault();
    if (sedangKirim.current) return;
    const cek = skemaUbahAkun.safeParse({ username_lama: username, ...nilai });
    if (!cek.success) return setGalat(galatKolom(cek.error));

    setGalat({});
    sedangKirim.current = true;
    setProses(true);
    const hasil = await kirimSimpan<{ username: string; perluLogin: boolean }>("/api/marketing/akun", "PATCH", cek.data);
    sedangKirim.current = false;
    setProses(false);

    if (!hasil.ok) return setGalat({ ...hasil.galat, umum: hasil.pesan });

    setNilai(awal); // password tidak dibiarkan tersimpan di layar
    if (hasil.data.perluLogin) {
      toast.sukses("Akun diperbarui. Silakan login ulang dengan data baru.");
      // Muat ulang penuh dengan sengaja: membuang state lama dan cookie sesi yang sudah tidak berlaku.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/login");
      return;
    }
    toast.sukses("Akun diperbarui. Gunakan data baru saat login berikutnya.");
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Pengaturan akun</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={kirim} noValidate className="space-y-5" autoComplete="off">
          <p className="text-sm text-muted">
            Username saat ini: <span className="font-semibold text-navy">@{username}</span>. Kosongkan kolom baru yang tidak ingin diubah. Password lama
            wajib diisi untuk menyimpan perubahan apa pun.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Username lama">{(p) => <Input {...p} readOnly value={username} />}</Field>
            <Field label="Username baru" error={galat.username_baru} hint="3-30 karakter: huruf kecil, angka, titik, strip, garis bawah.">
              {(p) => (
                <Input
                  {...p}
                  value={nilai.username_baru}
                  onChange={(e) => ubah("username_baru", e.target.value)}
                  autoCapitalize="none"
                  autoCorrect="off"
                  maxLength={30}
                  error={galat.username_baru}
                />
              )}
            </Field>
            <Field label="Password lama" wajib error={galat.password_lama} className="sm:col-span-2">
              {(p) => <PasswordInput {...p} value={nilai.password_lama} onChange={(e) => ubah("password_lama", e.target.value)} autoComplete="current-password" error={galat.password_lama} />}
            </Field>
            <Field label="Password baru" error={galat.password_baru} hint="Minimal 8 karakter.">
              {(p) => <PasswordInput {...p} value={nilai.password_baru} onChange={(e) => ubah("password_baru", e.target.value)} autoComplete="new-password" error={galat.password_baru} />}
            </Field>
            <Field label="Konfirmasi password baru" error={galat.konfirmasi}>
              {(p) => <PasswordInput {...p} value={nilai.konfirmasi} onChange={(e) => ubah("konfirmasi", e.target.value)} autoComplete="new-password" error={galat.konfirmasi} />}
            </Field>
          </div>
          <PesanUmum pesan={galat.umum} />
          <Button type="submit" loading={proses} className="w-full sm:w-auto">
            Simpan Perubahan Akun
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
