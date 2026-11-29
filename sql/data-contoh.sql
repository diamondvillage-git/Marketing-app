-- DATA CONTOH untuk menguji Dashboard sebelum form marketing (Tahap 4) dibuat.
-- Jalankan di Supabase SQL Editor. Aman diulang: baris yang sudah ada dilewati.
-- Membuat pengajuan (6 periode terakhir) untuk SEMUA marketing aktif, dan evaluasi untuk sebagian.
-- Semua baris contoh ditandai media_lainnya = 'DATA-CONTOH' agar bisa dihapus bersih
-- dengan sql/hapus-data-contoh.sql. Data asli tidak tersentuh.

with sekarang as (
  select now() at time zone 'Asia/Jakarta' as t
),
p0 as (
  select
    extract(year from t)::int * 24
      + (extract(month from t)::int - 1) * 2
      + (case when extract(day from t) <= 15 then 0 else 1 end) as idx
  from sekarang
),
daftar as (
  select
    (idx - n) / 24            as tahun,
    ((idx - n) % 24) / 2 + 1  as bulan,
    (idx - n) % 2 + 1         as periode,
    n
  from p0, generate_series(0, 5) as n
),
baru as (
  insert into public.pengajuan_dana
    (marketing_id, tahun, bulan, periode, dana_diajukan, perumahan, media, media_lainnya)
  select
    m.id, d.tahun, d.bulan, d.periode,
    2000000 + (abs(hashtext(m.id::text || d.n::text)::bigint) % 9) * 500000,
    coalesce(
      nullif(array(select nama from public.perumahan where aktif order by nama limit 2), '{}'::text[]),
      array['Perumahan Contoh']
    ),
    case abs(hashtext(m.id::text || 'm' || d.n::text)::bigint) % 3
      when 0 then array['Meta Ads']
      when 1 then array['Meta Ads', 'TikTok Ads']
      else array['Google Ads', 'Meta Ads']
    end,
    'DATA-CONTOH'
  from public.profiles m
  cross join daftar d
  where m.role = 'marketing' and m.aktif
  on conflict (marketing_id, tahun, bulan, periode) do nothing
  returning id, marketing_id, tahun, bulan, periode, dana_diajukan, perumahan, media
)
insert into public.evaluasi_dana
  (marketing_id, pengajuan_id, tahun, bulan, periode, dana_tersisa, perumahan, media, media_lainnya)
select
  b.marketing_id, b.id, b.tahun, b.bulan, b.periode,
  round(b.dana_diajukan * (10 + abs(hashtext(b.id::text || 'e')::bigint) % 40) / 100.0),
  b.perumahan, b.media, 'DATA-CONTOH'
from baru b
-- periode lama selalu dievaluasi; periode berjalan hanya sebagian marketing
where abs(hashtext(b.id::text || 'v')::bigint) % 2 = 0
   or (b.tahun * 24 + (b.bulan - 1) * 2 + (b.periode - 1)) <
      (select idx from p0)
on conflict (marketing_id, tahun, bulan, periode) do nothing;
