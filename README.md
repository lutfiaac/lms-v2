# LMSKU Frontend

Prototipe HTML, CSS, dan JavaScript untuk Pasar Modal serta Keuangan Syariah, masing-masing Basic dan Intermediate.

## Menjalankan aplikasi

```powershell
node tools/serve.cjs
```

Buka http://localhost:8000. Hentikan server dengan Ctrl+C. Tidak memerlukan npm install atau proses build. Gunakan alamat server yang sama agar progres browser tetap tersedia.

## File aplikasi

- index.html: kerangka halaman dan pemuatan script.
- style.css: tampilan desktop dan mobile.
- app.js: dashboard, header, carousel, pencarian, dan navigasi umum.
- course-content.js: materi, soal, kunci jawaban, dan referensi aset empat paket.
- learning.js: progres, prasyarat, hasil kuis, dan localStorage.
- learning-ui.js: kategori, modul, aktivitas, video, kuis, dan sertifikat.
- assets/: gambar, font, video, subtitle, serta PDF.
- tools/serve.cjs: server lokal.

## Alur belajar

Setiap paket berisi Video ILM → Pre Test → Materi 1–9 → Post Test. Video selesai setelah seluruh pemutaran berakhir. Bacaan selesai setelah scroll manual minimal 30 piksel atau halaman materi terbuka selama 6 detik (waktu saat tab tersembunyi tidak dihitung). Kuis selesai setelah seluruh jawaban wajib dikirim dan dapat diulang tanpa menggandakan progres. Indikator video/bacaan diperbarui ketika aktivitas dibuka kembali, sedangkan progres tersimpan langsung.

Progres setiap paket terpisah dan tetap tersedia setelah refresh. Dua sertifikat Syariah lama merupakan riwayat profil; sertifikat Pasar Modal ditambahkan setelah paket terkait selesai. Klik sertifikat membuka PDF pada tab baru.

## Persiapan tugas penelitian

Gunakan sesi anonim baru untuk setiap peserta. Parameter task/session/reset berada sebelum hash:

- T1: http://localhost:8000/?task=T1&session=p001#/Dashboard
- T2: http://localhost:8000/?task=T2&session=p001#/Dashboard
- T3: http://localhost:8000/?task=T3&session=p001#/Dashboard

T1 dimulai kosong. T2 dimulai dengan Video, Pre Test, dan Materi 1–3 Pasar Modal Basic selesai. T3 dimulai dengan seluruh paket Pasar Modal Basic selesai. Paket lain tetap memiliki progres terpisah.

Untuk mengulang kondisi awal tugas, tambahkan &reset=1 sebelum hash. Reset hanya berlaku bagi paket, sesi, dan tugas yang dipilih; navigasi dan refresh biasa tidak menghapus progres.

Contoh reset paket Syariah Basic:
http://localhost:8000/?session=p001&reset=1#/Activity/show/27?course=syariah-basic

Laporan QA, skrip pengujian, dan folder kerja sementara telah dihapus. Aplikasi tidak bergantung pada berkas tersebut.
