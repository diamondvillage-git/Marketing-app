"use client";

import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { PasswordInput } from "@/components/ui/password-input";
import { useToast } from "@/components/ui/toast";
import { kirimApi } from "@/lib/admin/api-client";
import { galatPerKolom, skemaBuatAkun, skemaPasswordBaru } from "@/lib/admin/skema";
import type { AkunItem } from "@/lib/admin/tipe";

type Galat = Record<string, string | undefined>;

function PesanUmum({ pesan }: { pesan?: string }) {
  if (!pesan) return null;
  return (
    <p role="alert" className="rounded-xl border border-crimson/30 bg-crimson/5 p-3 text-sm text-navy">
      {pesan}
    </p>
  );
}

/** Ambil galat kolom dari respons server (bentuk: { kolom: [pesan] }). */
function galatDariServer(galat?: Record<string, string[] | undefined>): Galat {
  return Object.fromEntries(Object.entries(galat ?? {}).map(([k, v]) => [k, v?.[0]]));
}

/* ---------- Tambah akun ---------- */
export function ModalTambahAkun({ onTutup }: { onTutup: () => void }) {
  const idForm = useId();
  const router = useRouter();
  const toast = useToast();
  const [nilai, setNilai] = useState({ username: "", password: "", nama_marketing: "", pic: "" });
  const [galat, setGalat] = useState<Galat>({});
  const [proses, setProses] = useState(false);

  function ubah(kolom: keyof typeof nilai, isi: string) {
    setNilai((v) => ({ ...v, [kolom]: isi }));
  }

  async function kirim(e: FormEvent) {
    e.preventDefault();
    if (proses) return;
    const cek = skemaBuatAkun.safeParse(nilai);
    if (!cek.success) return setGalat(galatPerKolom(cek.error));

    setProses(true);
    const hasil = await kirimApi("/api/admin/akun", "POST", cek.data);
    setProses(false);

    if (!hasil.ok) {
      setGalat({ ...galatDariServer(hasil.galat), umum: hasil.pesan });
      return;
    }
    toast.sukses("Akun marketing dibuat. Kirim username dan password awal ke marketing.");
    router.refresh();
    onTutup();
  }

  return (
    <Modal
      open
      onClose={onTutup}
      title="Tambah akun"
      description="Password awal minimal 8 karakter. Minta marketing menggantinya di Profil."
      tutupDisabled={proses}
      footer={
        <>
          <Button variant="outline" onClick={onTutup} disabled={proses}>
            Batal
          </Button>
          <Button type="submit" form={idForm} loading={proses}>
            Buat akun
          </Button>
        </>
      }
    >
      <form id={idForm} onSubmit={kirim} noValidate className="space-y-4">
        <PesanUmum pesan={galat.umum} />
        <Field label="Username" wajib error={galat.username} hint="Huruf kecil, angka, titik, strip, garis bawah (3-30 karakter).">
          {(p) => (
            <Input {...p} value={nilai.username} onChange={(e) => ubah("username", e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} error={galat.username} />
          )}
        </Field>
        <Field label="Password awal" wajib error={galat.password}>
          {(p) => <PasswordInput {...p} value={nilai.password} onChange={(e) => ubah("password", e.target.value)} autoComplete="new-password" error={galat.password} />}
        </Field>
        <Field label="Nama marketing" wajib error={galat.nama_marketing}>
          {(p) => <Input {...p} value={nilai.nama_marketing} onChange={(e) => ubah("nama_marketing", e.target.value)} error={galat.nama_marketing} />}
        </Field>
        <Field label="PIC" error={galat.pic}>
          {(p) => <Input {...p} value={nilai.pic} onChange={(e) => ubah("pic", e.target.value)} error={galat.pic} />}
        </Field>
      </form>
    </Modal>
  );
}

/* ---------- Edit nama dan PIC ---------- */
export function ModalEditAkun({ akun, onTutup }: { akun: AkunItem; onTutup: () => void }) {
  const idForm = useId();
  const router = useRouter();
  const toast = useToast();
  const [nama, setNama] = useState(akun.nama_marketing);
  const [pic, setPic] = useState(akun.pic ?? "");
  const [galat, setGalat] = useState<Galat>({});
  const [proses, setProses] = useState(false);

  async function kirim(e: FormEvent) {
    e.preventDefault();
    if (proses) return;
    if (!nama.trim()) return setGalat({ nama_marketing: "Nama marketing wajib diisi" });

    setProses(true);
    const hasil = await kirimApi(`/api/admin/akun/${akun.id}`, "PATCH", {
      aksi: "ubah_profil",
      nama_marketing: nama,
      pic,
    });
    setProses(false);

    if (!hasil.ok) return setGalat({ ...galatDariServer(hasil.galat), umum: hasil.pesan });
    toast.sukses(hasil.pesan ?? "Profil diperbarui.");
    router.refresh();
    onTutup();
  }

  return (
    <Modal
      open
      onClose={onTutup}
      title="Edit akun"
      description={`Username @${akun.username} tidak dapat diubah dari sini.`}
      tutupDisabled={proses}
      footer={
        <>
          <Button variant="outline" onClick={onTutup} disabled={proses}>
            Batal
          </Button>
          <Button type="submit" form={idForm} loading={proses}>
            Simpan perubahan
          </Button>
        </>
      }
    >
      <form id={idForm} onSubmit={kirim} noValidate className="space-y-4">
        <PesanUmum pesan={galat.umum} />
        <Field label="Nama marketing" wajib error={galat.nama_marketing}>
          {(p) => <Input {...p} value={nama} onChange={(e) => setNama(e.target.value)} error={galat.nama_marketing} />}
        </Field>
        <Field label="PIC" error={galat.pic}>
          {(p) => <Input {...p} value={pic} onChange={(e) => setPic(e.target.value)} error={galat.pic} />}
        </Field>
      </form>
    </Modal>
  );
}

/* ---------- Reset password ---------- */
export function ModalResetPassword({ akun, onTutup }: { akun: AkunItem; onTutup: () => void }) {
  const idForm = useId();
  const router = useRouter();
  const toast = useToast();
  const [password, setPassword] = useState("");
  const [konfirmasi, setKonfirmasi] = useState("");
  const [galat, setGalat] = useState<Galat>({});
  const [proses, setProses] = useState(false);

  async function kirim(e: FormEvent) {
    e.preventDefault();
    if (proses) return;
    const cek = skemaPasswordBaru.safeParse(password);
    if (!cek.success) return setGalat({ password: cek.error.issues[0]?.message });
    if (password !== konfirmasi) return setGalat({ konfirmasi: "Konfirmasi password tidak sama" });

    setProses(true);
    const hasil = await kirimApi(`/api/admin/akun/${akun.id}`, "PATCH", { aksi: "reset_password", password });
    setProses(false);

    if (!hasil.ok) return setGalat({ ...galatDariServer(hasil.galat), umum: hasil.pesan });
    toast.sukses("Password direset. Kirim password baru ke marketing.");
    router.refresh();
    onTutup();
  }

  return (
    <Modal
      open
      onClose={onTutup}
      title="Reset password"
      description={`Password baru untuk ${akun.nama_marketing} (@${akun.username}).`}
      tutupDisabled={proses}
      footer={
        <>
          <Button variant="outline" onClick={onTutup} disabled={proses}>
            Batal
          </Button>
          <Button type="submit" form={idForm} loading={proses}>
            Reset password
          </Button>
        </>
      }
    >
      <form id={idForm} onSubmit={kirim} noValidate className="space-y-4">
        <PesanUmum pesan={galat.umum} />
        <Field label="Password baru" wajib error={galat.password} hint="Minimal 8 karakter.">
          {(p) => <PasswordInput {...p} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" error={galat.password} />}
        </Field>
        <Field label="Ulangi password baru" wajib error={galat.konfirmasi}>
          {(p) => <PasswordInput {...p} value={konfirmasi} onChange={(e) => setKonfirmasi(e.target.value)} autoComplete="new-password" error={galat.konfirmasi} />}
        </Field>
      </form>
    </Modal>
  );
}
