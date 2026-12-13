# Program Remedial ASTS Matematika

Web app remedial ASTS (Kelas X: bentuk pangkat & akar, Kelas XI: barisan & deret) yang terhubung ke Google Sheet lewat Google Apps Script. Sistemnya mengikuti kuis bunga, tanpa kalkulator.

- `remedial.html` — halaman siswa (GitHub Pages). Tidak memuat soal; soal diterima dari server setelah siswa masuk, tanpa kunci.
- `Code remedial.gs` — server Apps Script: penilaian, undian paket per nomor, rekap, analisis butir, dan generator soal setara.
- `src/` — sumber `Code remedial.gs` (header + generator + server), digabung dengan `cat`.

Angka paket soal (`Bank Soal.gs`) dan data siswa **tidak** disimpan di repositori ini; keduanya hanya ada di Google Sheet guru. Paket baru ditambah di sheet *Parameter* dengan mengubah angka, lalu menu *Remedial ASTS → Bangun soal dari Parameter*.

Fitur tambahan:

- **Rumus LaTeX.** Teks soal memakai LaTeX di antara `$…$` (mis. `$\frac{a^{2}}{\sqrt{3}}$`) dan ditampilkan dengan KaTeX dari cdnjs. Bila KaTeX gagal dimuat, halaman memakai penampil sederhana bawaan.
- **Kunci otomatis.** Bila `KUNCI_OTOMATIS = YA` (sheet *Pengaturan*), layar siswa terkunci saat pindah tab, minimize, keluar jendela, atau mengubah ukuran jendela. Status terkunci disimpan di server dan hanya dibuka dengan `KODE_BUKA` dari sheet *Pengaturan* (diperiksa server, maks. 5 kali salah per 10 menit).
- **Wajib layar penuh.** Bila `WAJIB_LAYAR_PENUH = YA`, siswa hanya bisa masuk bila halaman dalam layar penuh (tombol *Mulai* membukanya), dan keluar dari layar penuh saat mengerjakan mengunci layar. Dilewati di Safe Exam Browser.

Petunjuk pemasangan ada di bagian atas `Code remedial.gs`.

Kompatibilitas iPad dan Mac (Safari):

- Layar penuh berjalan di **iPad (Safari, iPadOS 12+)** dan **Mac (Safari)**. **iPhone tidak bisa** (Safari iPhone tidak mendukung layar penuh untuk halaman web).
- Layar dijaga tetap menyala selama mengerjakan (Safari 16.4+), karena iPad yang mati layar dianggap keluar halaman dan langsung terkunci. Untuk iPad lama, atur *Pengaturan → Layar & Kecerahan → Kunci Otomatis → Tidak Pernah*.
- Geser dari tepi kiri (iPad) atau geser dua jari (trackpad Mac) tidak lagi keluar dari halaman.
- Perbesar dengan dua jari di iPad tidak lagi dianggap mengubah ukuran jendela.
- Uji perangkat tanpa server: buka `remedial.html?pratinjau=1`, tekan *Lihat pratinjau tampilan soal* (kode pembuka contoh: `0000`).

## Susulan ASAS (Kelas XI)

Sistem terpisah dengan Google Sheet dan penerapan Apps Script sendiri, tampilan dan pengamanan sama dengan remedial.

- `susulan ASAS.html` — halaman siswa. Tidak memuat soal. Mendukung pilihan ganda kompleks, menjodohkan (sampai 10 pilihan), benar/salah, **uraian** (kotak jawaban per bagian a, b, c, … dengan tombol simbol), **dalil** (teks Arab + terjemah), tabel, dan **kalkulator bawaan** (agar siswa tidak membuka aplikasi lain yang mengunci layar).
- `Code susulan ASAS.gs` — server. Penskoran sesuai ASAS: PGK = ((benar dipilih ÷ jumlah kunci) − (salah dipilih ÷ jumlah bukan kunci)) × bobot, min 0; menjodohkan = pasangan benar ÷ jumlah pasangan × bobot; uraian dinilai guru di sheet *Nilai Uraian* (skor rubrik ÷ skor maks × bobot).
- Soal (`Soal Susulan ASAS.gs`) **tidak** disimpan di repositori ini.

Petunjuk pemasangan ada di bagian atas `Code susulan ASAS.gs`. Uji tanpa server: `susulan%20ASAS.html?pratinjau=1`.

## Perbaikan ASAS Kelas IX (ulang nomor yang salah)

Sistem terpisah (Google Sheet dan penerapan Apps Script sendiri). Setiap siswa hanya mengerjakan ulang **nomor yang belum benar** pada ASAS, dengan soal setara (angka berbeda, 3 paket per nomor; soal rujukan TKA 1 paket).

- `perbaikan ASAS IX.html` — halaman siswa. Masuk dengan memilih kelas + nama dari daftar (dimuat dari sheet *Siswa* setelah token benar) lalu PIN. Tidak memuat soal maupun data siswa; nilai pilihan nama hanyalah kode acak dari server, bukan NIS.
- `Code perbaikan ASAS IX.gs` — server. Membaca sheet *Siswa* (skor ASAS per nomor), menentukan nomor yang diulang, memilih paket yang belum pernah dikerjakan siswa itu, menilai, dan menulis *Rekap* (skor terbaik per nomor, nilai perbaikan, nomor yang masih belum benar).
- **Gambar otomatis**: kolom `gambar` di sheet *Soal* berisi jenis + angka (mis. `tabungKerucut d=14 t=12 T=36`); server menggambar SVG-nya. Angka diubah → gambar ikut berubah. Menu *Lihat gambar soal* untuk memeriksa.
- Tipe soal: PG, PGK, BS, JODOH, ISIAN (angka gaya Indonesia atau bentuk akar). Tanpa kalkulator.
- Soal, kunci, dan data siswa **hanya** ada di Google Sheet guru, tidak di repositori ini.

Petunjuk pemasangan ada di bagian atas `Code perbaikan ASAS IX.gs`. Uji tanpa server: `perbaikan%20ASAS%20IX.html?pratinjau=1`.
