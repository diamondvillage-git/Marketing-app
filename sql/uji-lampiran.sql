-- UJI LAMPIRAN (opsional). Form unggah lampiran baru dibuat di Tahap 4, jadi untuk menguji
-- tombol Lampiran di Summary sekarang, hubungkan satu file contoh secara manual:
--
-- 1) Jalankan query ini, salin nilai id milik uji1:
select id, username from public.profiles where username = 'uji1';
--
-- 2) Supabase > Storage > bucket "lampiran-evaluasi": buat folder bernama persis id tadi,
--    lalu unggah satu gambar bernama contoh.png ke dalam folder itu.
--
-- 3) Ganti kedua <ID_UJI1> di bawah dengan id tadi, lalu jalankan:
update public.evaluasi_dana
set lampiran = jsonb_build_array(
  jsonb_build_object('nama', 'contoh.png', 'path', '<ID_UJI1>/contoh.png', 'tipe', 'image/png', 'ukuran', 20480)
)
where id = (
  select id from public.evaluasi_dana
  where marketing_id = '<ID_UJI1>'
  order by tahun desc, bulan desc, periode desc
  limit 1
);
--
-- Untuk membatalkan: update public.evaluasi_dana set lampiran = '[]'::jsonb where marketing_id = '<ID_UJI1>';
