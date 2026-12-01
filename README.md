# Marketing-app

Webapp rekap **Pengajuan Dana** dan **Laporan Evaluasi** promosi marketing perumahan (Diamond Group). Menggantikan Google Form: marketing login, mengisi data periodenya sendiri; admin melihat rekap semua marketing dalam grafik dan tabel.

- **Stack:** Next.js (App Router, TypeScript, Tailwind CSS v4), Supabase (Postgres, Auth, Storage, RLS), Recharts, Zod, React Hook Form. Deploy di Vercel.
- **Peran:** `admin` (`/admin`) dan `marketing` (`/marketing`). Tidak ada pendaftaran publik; akun dibuat admin.
- **Periode:** pilihan Tahun-Bulan + Periode 1 (tanggal 1–15) atau 2 (tanggal 16–akhir bulan), zona waktu Asia/Jakarta.

## Prasyarat

- Node.js LTS (cek `node -v`) dan Git
- Akun Supabase, GitHub, dan Vercel

## Setup lokal

1. Pasang dependensi:

   ```bash
   npm install
   ```

   Paket `xlsx` diambil dari `cdn.sheetjs.com` (bukan registry npm), jadi koneksi ke domain itu harus terbuka saat `npm install`.

2. Buat project Supabase (region Singapore). Di **Authentication**: matikan *Confirm email* dan matikan *Allow new users to sign up*.

3. Jalankan SQL di **SQL Editor** secara berurutan: Blok 1 (tabel), Blok 2 (RLS), Blok 3 (storage + view `v_rekap`), Blok 4 (penguncian periode) dari Panduan Lengkap, lalu **`supabase/05-penguatan-keamanan.sql`** dari repositori ini.

4. Buat akun admin pertama (Authentication → Users → Add user, centang *Auto Confirm User*, email `admin@marketing.app`), lalu jalankan:

   ```sql
   insert into public.profiles (id, username, nama_marketing, role)
   select id, 'admin', 'Administrator', 'admin'
   from auth.users where email = 'admin@marketing.app';
   ```

5. Salin `.env.example` menjadi `.env.local`, lalu isi dari **Project Settings → API**:

   | Variabel | Isi | Boleh tampil di browser? |
   | --- | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL | Ya |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon / publishable key | Ya (dibatasi RLS) |
   | `SUPABASE_SERVICE_ROLE_KEY` | service role / secret key | **Tidak. Rahasia, hanya server** |

6. Jalankan:

   ```bash
   npm run dev
   ```

   Buka <http://localhost:3000>, login sebagai `admin`, lalu buat akun marketing dari menu **Akun**.

## Perintah

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Server pengembangan |
| `npm run build` / `npm start` | Build dan jalankan produksi |
| `npm run typecheck` | Pemeriksaan tipe TypeScript |
| `npm run lint` | ESLint |
| `npm run cek:utils` | Uji cepat fungsi utilitas (format Rupiah, periode, username) |

## Struktur singkat

```
src/proxy.ts            Proteksi rute: login, role, akun nonaktif (Next.js 16 memakai nama "proxy")
src/app/admin           Halaman admin: Dashboard, Summary, Akun
src/app/marketing       Halaman marketing: Dashboard, Pengajuan, Evaluasi, Summary, Profil
src/app/api             API route (semua memanggil gerbangApi() untuk cek role di server)
src/lib/supabase        Klien browser, server (RLS berlaku), dan admin (service role, server-only)
src/lib/auth            Login, sesi, pembatas percobaan login
supabase/               SQL tambahan (Blok 5)
```

## Deploy ke Vercel

1. Push ke GitHub (branch `main`).
2. Vercel → **Add New → Project** → import repositori. Framework terdeteksi Next.js.
3. Isi **Environment Variables** (Production dan Preview) dengan tiga variabel di atas.
4. **Deploy**, lalu buka domain `.vercel.app` dan uji login admin.
5. Setiap push ke `main` memperbarui situs otomatis. Domain sendiri: **Settings → Domains**.

Setelah live, di Supabase **Authentication → URL Configuration** isi *Site URL* dengan domain produksi.

## Keamanan (ringkas)

- Keamanan data bertumpu pada **RLS di database**, bukan filter di client. Marketing hanya membaca dan menulis barisnya sendiri; admin boleh semua.
- `SUPABASE_SERVICE_ROLE_KEY` hanya dipakai di `src/lib/supabase/admin.ts` (berlabel `server-only`, build gagal bila terbawa ke client) dan dipanggil hanya dari API route yang sudah memeriksa role admin atau pemilik akun.
- `/api` tidak dilindungi `proxy.ts`; setiap route wajib memanggil `gerbangApi(role)`. Saat menambah route baru, jangan lupa.
- Lampiran evaluasi bersifat privat dan dibuka lewat signed URL berumur 1 jam.
- Pembatas login di `src/lib/auth/rate-limit.ts` tersimpan di memori instance, jadi di Vercel hanya lapisan tambahan. Pembatas utamanya adalah rate limit bawaan Supabase Auth (cek di **Authentication → Rate Limits**).
- Header keamanan dipasang di `next.config.ts`. CSP penuh belum dipasang karena butuh pengujian dengan nonce Next.js; tambahkan bila diperlukan.
- Bila service role key pernah terlanjur ter-commit atau terkirim, putar (rotate) key di Supabase lalu perbarui di Vercel.

## Pemakaian rutin

- **Marketing baru:** admin → Akun → Tambah akun, kirim username dan password awal; minta marketing menggantinya di Profil.
- **Ganti periode:** tidak ada yang dibuat; marketing memilih Tahun-Bulan dan Periode di form.
- **Perumahan baru:** admin → Akun → tab Data Master Perumahan.
- **Backup:** paket gratis Supabase tidak punya backup harian; ekspor Summary ke Excel secara berkala.

## Masalah umum

- **Login gagal padahal password benar:** pastikan *Confirm email* mati dan akun dibuat dengan Auto Confirm.
- **Data kosong padahal sudah diisi:** biasanya ditolak RLS. Pastikan baris `profiles` untuk user itu ada dan `marketing_id` sama dengan `auth.uid()`.
- **Build di Vercel gagal:** baca log build; penyebab tersering variabel lingkungan belum diisi atau koneksi ke `cdn.sheetjs.com` gagal.
- **Unggah file gagal:** periksa batas bucket (5 MB, JPG/PNG/PDF/DOCX/XLSX), aturan folder id pengguna, dan Blok 5 yang sudah dijalankan.
- **Error "SUPABASE_SERVICE_ROLE_KEY belum diisi":** variabel belum ada di `.env.local` (lokal) atau Environment Variables Vercel; setelah menambah di Vercel lakukan *Redeploy*.
