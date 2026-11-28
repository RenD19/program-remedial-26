/* ==========================================================================
   SERVER REMEDIAL ASTS MATEMATIKA  (Google Apps Script + Google Sheets)
   Kelas X (bentuk pangkat & akar) dan Kelas XI (barisan & deret) · untuk remedial.html
   --------------------------------------------------------------------------
   Hanya soal ASTS yang memuat perhitungan. Setiap nomor punya 5 paket setara
   (A–E: struktur sama, angka berbeda). Setiap siswa mendapat paket yang diundi
   PER NOMOR, sehingga kombinasi soal antarsiswa berbeda
   (kelas X: 5^7 = 78.125 kombinasi, kelas XI: 5^6 = 15.625 kombinasi).
   Soal, kunci, dan data siswa hanya ada di Google Sheet ini (server);
   halaman siswa hanya menerima soal setelah siswa masuk, tanpa kunci.

   PASANG SEKALI SAJA
   1. Buat Google Sheet BARU (mis. "Remedial ASTS 2026").
   2. Ekstensi → Apps Script. Hapus isi Code.gs, tempel SELURUH isi file ini, Simpan.
      Lalu File → + → Skrip, beri nama "Bank Soal", tempel isi file  Bank Soal.gs  (Simpan).
      Bank Soal.gs hanya disimpan di komputer guru, TIDAK diunggah ke GitHub.
   3. Pilih fungsi  siapkan  → Jalankan → izinkan akses. Terbentuk sheet:
      Pengaturan, Parameter, Soal (65 soal = 13 nomor × 5 paket), Siswa, Sesi,
      Skor, Jawaban, Rekap, Analisis Butir, Panduan Template.
      Muat ulang Google Sheet: muncul menu "Remedial ASTS".
   4. Isi sheet "Siswa" dengan siswa yang ikut remedial:
        kelas | absen | nama | pin | ujian (X atau XI; boleh kosong bila nama kelas
        diawali X- atau XI-)
      Bila sheet Siswa kosong → MODE TERBUKA: siswa masuk dengan kelas + absen + nama,
      dan ujian ditentukan dari awalan kelas.
   5. Deploy → Penerapan baru → Aplikasi web:
        Jalankan sebagai : Saya      Yang memiliki akses : Siapa saja
      Salin URL yang berakhiran /exec.
   6. Di remedial.html isi  window.REMEDIAL_CONFIG={ENDPOINT:"URL /exec"}
   7. Uji: buka URL /exec → harus tampil {"ok":true,"layanan":"remedial-asts",...}
   8. Menu Remedial ASTS → "Aktifkan pembaruan otomatis".

   MENAMBAH PAKET SOAL SETARA (cukup mengubah angka)
   - Sheet "Parameter": satu baris = satu paket satu nomor. Salin baris, ganti huruf paket
     (mis. F), ubah angka p1, p2, …  → menu "Bangun soal dari Parameter".
     Teks soal, pilihan, KUNCI, dan pembahasan dihitung otomatis. Kolom status
     menunjukkan OK atau alasan bila angkanya tidak cocok (mis. hasil tidak bulat).
   - Arti setiap p1, p2, … ada di sheet "Panduan Template".
   - Soal yang diketik langsung di sheet Soal (sumber = MANUAL) tidak tertimpa.
   - Menonaktifkan satu paket: kolom aktif = TIDAK di sheet Soal (tetap setelah dibangun ulang).

   SEHARI-HARI
   - Pengaturan: STATUS, TOKEN, DURASI_MENIT, UJIAN_AKTIF, ACAK_SOAL, ACAK_OPSI,
     MAKS_PERCOBAAN, TAMPILKAN_NILAI, KKTP, NILAI_MAKS (batas nilai remedial), KELAS_ANALISIS.
   - Mengizinkan siswa mengulang: di sheet Sesi ubah statusnya menjadi  batal.
   - Hanya bila KODE ini diubah: Deploy → Kelola penerapan → pensil → Versi baru → Terapkan.

   PENILAIAN (di server)
   - PG benar 1 · PGK (benar − salah) ÷ jumlah kunci, min 0 · BS dan Menjodohkan:
     bagian yang tepat ÷ banyak bagian · Isian: 1 bila sama dengan kunci
     (bentuk akar dibandingkan sebagai koefisien dan bilangan di dalam akar).
   - Nilai = 100 × Σ(skor × bobot) ÷ Σ bobot. Nilai akhir = min(nilai, NILAI_MAKS).

   KUNCI OTOMATIS (Pengaturan KUNCI_OTOMATIS = YA)
   - Layar siswa terkunci bila siswa pindah tab, minimize, keluar dari jendela, atau mengubah
     ukuran jendela. Status terkunci disimpan di server (sheet Sesi), jadi memuat ulang
     halaman tidak membukanya. Guru memberikan KODE_BUKA (sheet Pengaturan) untuk membuka.
   - Jawaban yang diubah selama terkunci tidak disimpan. Riwayat penguncian tercatat di
     kolom catatan sheet Skor.
   - WAJIB_LAYAR_PENUH = YA: siswa hanya bisa masuk bila halaman dalam layar penuh (tombol Mulai
     membuka layar penuh). Keluar dari layar penuh saat mengerjakan → layar terkunci. Di Safe Exam
     Browser pemeriksaan ini dilewati karena SEB sudah layar penuh. iPhone (Safari) tidak mendukung
     layar penuh untuk halaman web; siswa ber-iPhone memakai perangkat lain atau guru mengisi TIDAK.
   - Memperbarui dari versi sebelumnya: tempel kode ini, jalankan  siapkan  sekali (menambah
     kolom & pengaturan baru), deploy versi baru, lalu menu "Bangun soal dari Parameter".

   SAFE EXAM BROWSER: sama seperti kuis bunga (jalur formulir; uji dengan ?kirim=form).
   Rumus ditampilkan dengan KaTeX dari cdnjs: di filter URL SEB izinkan juga cdnjs.cloudflare.com/*.
   ========================================================================== */
