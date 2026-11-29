-- Menghapus SEMUA data contoh (hanya yang bertanda 'DATA-CONTOH'). Data asli tidak tersentuh.
delete from public.evaluasi_dana where media_lainnya = 'DATA-CONTOH';
delete from public.pengajuan_dana where media_lainnya = 'DATA-CONTOH';
