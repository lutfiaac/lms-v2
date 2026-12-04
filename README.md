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

## Kondisi awal pengujian

Mode normal memakai progres yang sudah tersimpan. Tautan `/?task=1`, `/?task=2`, dan `/?task=3` membuka Dasbor dengan kondisi Pasar Modal (Basic) masing-masing 0/12, 5/12, dan 12/12 aktivitas selesai. Kondisi T3 menyediakan sertifikat PDF Pasar Modal Basic melalui navigasi sertifikat yang sudah ada.

Data mode normal dan data pengujian disimpan pada ruang terpisah. Setiap tab mendapat identitas percobaan sementara yang bertahan saat reload. Untuk mengikat percobaan ke ID tertentu, tambahkan `&run=abc123`; ID run yang sama mempertahankan progres dan ID berbeda memulai kondisi baru. Contoh: `/?task=2&run=p001-t2`. Parameter task tidak menambah kontrol atau pintasan pada antarmuka.

## Mode usability testing T1–T3

Buka `https://lmsku-v2.vercel.app/?study=1` dengan undangan yang diterbitkan operator backend untuk varian `existing`. Fragmen undangan menerima `invite` saja atau `invite`, `participantCode`, dan `cohort`. Jika tautan hanya berisi token, peserta mengisi kode dan cohort pada dialog identifikasi. Gunakan undangan terpisah untuk tiap varian dalam studi komparatif.

Tugas dimulai dengan kondisi Pasar Modal Basic 0/12, 5/12, dan 12/12. Progres belajar tersimpan per percobaan. Tab yang sama dapat melanjutkan sesi dan halaman aktivitas setelah reload. Backend menetapkan deadline dan hasil tugas. Pada T3, kartu sertifikat melaporkan bukti setelah PDF Pasar Modal Basic berhasil dibuka di tab baru.

### Verifikasi lokal

Jalankan `node tools/check-study.cjs` dengan Node.js 24, Chrome, dan checkout `../lmsku-testing` yang sudah memiliki dependensi. Jika lokasinya berbeda, atur `CHROME_PATH` atau `STUDY_BACKEND_DIR`. Tes menjalankan handler backend dan migration dalam PGlite dengan peserta `internal` acak, serta membandingkan tangkapan layar terhadap commit awal `a8442d8`. Artefak visual disimpan di `tmp/`.
