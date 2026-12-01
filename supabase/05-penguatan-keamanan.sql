-- =====================================================================
-- BLOK 5. Penguatan keamanan dan performa (Tahap 5)
-- Jalankan di Supabase > SQL Editor SETELAH Blok 1 sampai 4.
-- Aman dijalankan ulang (memakai "if not exists" / "drop ... if exists").
-- Tidak mengubah struktur kolom, hanya menambah batas, pemeriksaan, dan indeks.
-- =====================================================================

-- A. Batas ukuran dan tipe file di level Storage -----------------------
-- Selama ini batas 5 MB / tipe file hanya dicek aplikasi. Akun marketing yang
-- memakai API Storage langsung (tanpa aplikasi) masih bisa mengunggah file apa saja
-- ke folder sendiri. Dengan batas ini, Storage sendiri yang menolaknya.
update storage.buckets
set file_size_limit = 5242880,  -- 5 MB
    allowed_mime_types = array[
      'image/jpeg',
      'image/png',
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ]
where id = 'lampiran-evaluasi';

update storage.buckets
set file_size_limit = 1048576,  -- 1 MB (foto sudah dikompres di client)
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id = 'avatar';

-- B. Integritas data evaluasi dan pengajuan di level database ---------
-- Policy RLS hanya memeriksa pemilik baris (marketing_id). Tanpa trigger di bawah,
-- marketing yang memanggil PostgREST langsung bisa:
--   1) mengisi evaluasi_dana.pengajuan_id dengan pengajuan MILIK MARKETING LAIN,
--      sehingga v_rekap (join lewat pengajuan_id) menampilkan angka yang salah di admin;
--   2) menyimpan dana_tersisa lebih besar dari dana_diajukan.
create or replace function public.jaga_integritas_evaluasi() returns trigger
language plpgsql set search_path = public as $$
declare
  v_pengajuan public.pengajuan_dana%rowtype;
begin
  select * into v_pengajuan
  from public.pengajuan_dana
  where marketing_id = new.marketing_id
    and tahun = new.tahun and bulan = new.bulan and periode = new.periode;

  if not found then
    raise exception 'Pengajuan untuk periode ini belum ada.' using errcode = '23514';
  end if;

  new.pengajuan_id := v_pengajuan.id;  -- selalu mengikuti pengajuan milik sendiri di periode yang sama

  if new.dana_tersisa > v_pengajuan.dana_diajukan then
    raise exception 'Dana tersisa tidak boleh melebihi dana yang diajukan.' using errcode = '23514';
  end if;
  return new;
end $$;

drop trigger if exists trg_evaluasi_integritas on public.evaluasi_dana;
create trigger trg_evaluasi_integritas
  before insert or update on public.evaluasi_dana
  for each row execute function public.jaga_integritas_evaluasi();

create or replace function public.jaga_integritas_pengajuan() returns trigger
language plpgsql set search_path = public as $$
begin
  if exists (
    select 1 from public.evaluasi_dana e
    where e.marketing_id = new.marketing_id
      and e.tahun = new.tahun and e.bulan = new.bulan and e.periode = new.periode
      and e.dana_tersisa > new.dana_diajukan
  ) then
    raise exception 'Dana diajukan tidak boleh lebih kecil dari dana tersisa pada evaluasi periode ini.'
      using errcode = '23514';
  end if;
  return new;
end $$;

drop trigger if exists trg_pengajuan_integritas on public.pengajuan_dana;
create trigger trg_pengajuan_integritas
  before update on public.pengajuan_dana
  for each row execute function public.jaga_integritas_pengajuan();

-- C. Indeks untuk kueri admin (filter per periode tanpa marketing_id) ----
-- Constraint UNIQUE (marketing_id, tahun, bulan, periode) tidak membantu filter
-- yang hanya memakai tahun/bulan/periode, dan kolom foreign key tidak diindeks otomatis.
create index if not exists idx_pengajuan_periode on public.pengajuan_dana (tahun, bulan, periode);
create index if not exists idx_evaluasi_periode on public.evaluasi_dana (tahun, bulan, periode);
create index if not exists idx_evaluasi_pengajuan on public.evaluasi_dana (pengajuan_id);
create index if not exists idx_log_waktu on public.log_perubahan (created_at desc);

-- D. Batasi jenis catatan yang boleh ditulis marketing ke log_perubahan ---
-- Sebelumnya setiap pengguna login boleh menulis catatan dengan aksi apa pun
-- (bisa dipakai memalsukan riwayat atau memenuhi tabel). Admin tetap bebas.
drop policy if exists log_insert on public.log_perubahan;
create policy log_insert on public.log_perubahan for insert to authenticated
  with check (
    aktor_id = auth.uid()
    and (
      public.is_admin()
      or aksi in ('pengajuan_dibuat', 'pengajuan_diubah', 'evaluasi_dibuat', 'evaluasi_diubah', 'profil_diubah')
    )
  );

-- E. foto_url hanya boleh menunjuk ke folder avatar milik sendiri -------
-- Mencegah marketing mengisi foto_url dengan alamat luar (mis. gambar pelacak)
-- yang akan dimuat di browser admin. NOT VALID: baris lama tidak diperiksa ulang.
alter table public.profiles drop constraint if exists profiles_foto_url_milik_sendiri;
alter table public.profiles
  add constraint profiles_foto_url_milik_sendiri
  check (foto_url is null or foto_url like '%/storage/v1/object/public/avatar/' || id::text || '/%')
  not valid;

-- =====================================================================
-- PEMERIKSAAN SETELAH DIJALANKAN (opsional)
--   select id, file_size_limit, allowed_mime_types from storage.buckets;
--   select tgname from pg_trigger where tgname like 'trg_%integritas';
--   select indexname from pg_indexes where schemaname = 'public' and indexname like 'idx_%';
-- =====================================================================
