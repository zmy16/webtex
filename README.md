<p align="center">
  <img src="docs/images/logo.svg" width="96" alt="Logo WebTex">
</p>

<h1 align="center">WebTex</h1>

<p align="center">Tulis paper ilmiah tanpa hafal LaTeX. Isi formulir, PDF langsung jadi.</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-server-339933?logo=nodedotjs&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/Express-API-6e6e6e?logo=express&logoColor=white" alt="Express">
  <img src="https://img.shields.io/badge/JavaScript-tampilan-F7DF1E?logo=javascript&logoColor=white" alt="JavaScript">
  <img src="https://img.shields.io/badge/HTML5-halaman-E34F26?logo=html5&logoColor=white" alt="HTML5">
  <img src="https://img.shields.io/badge/CSS-tema%20gelap-1572B6?logo=css&logoColor=white" alt="CSS">
  <img src="https://img.shields.io/badge/LaTeX-TinyTeX-008080?logo=latex&logoColor=white" alt="LaTeX">
  <img src="https://img.shields.io/badge/Chrome-preview%20PDF-4285F4?logo=googlechrome&logoColor=white" alt="Chrome">
  <img src="https://img.shields.io/badge/license-GPL--3.0-blue" alt="Lisensi GPL-3.0">
</p>

![WebTex: tulis paper ilmiah tanpa hafal LaTeX](docs/images/hero.png)

## Apa itu WebTex

WebTex adalah editor paper ilmiah yang berjalan di laptop atau PC kamu sendiri. Kamu pilih template jurnal atau konferensi, lalu mengisi judul, penulis, abstrak, dan bab di formulir. WebTex menyusunnya menjadi PDF sesuai template, lalu memperbaruinya setiap kali kamu mengetik.

Hasilnya bisa didownload sebagai PDF atau Word.

## Kenapa WebTex

- **Tanpa kode.** Judul, penulis, abstrak, dan bab diisi lewat formulir. Tabel, gambar, rumus, dan sitasi disisipkan lewat tombol di atas kotak isi bab. Bab apa saja juga bisa diatur tanpa nomor untuk bagian seperti Acknowledgment, Author Contributions, Funding, atau Lampiran.
- **Hasil langsung terlihat.** PDF di sebelah kanan diperbarui otomatis. Kamu bisa memperbesar, mengecilkan, dan menggulirnya dengan mulus.
- **Tujuh template.** IEEE Conference, IEEE Journal, Elsevier, Springer LNCS, ACM, MDPI, dan Taylor & Francis. Pilih saat membuat project. Isi bawaannya diambil dari contoh resmi penerbit.
- **Home untuk semua project.** Lihat semua project dengan thumbnail PDF, lalu buka, ganti nama, duplikat, backup, atau hapus. Klik logo WebTex untuk kembali ke Home.
- **Daftar pustaka dari formulir.** Tambah, ubah, dan urutkan referensi di bagian Referensi. Tombol Sitasi menyisipkan kutipan ke bab.
- **Word ikut rapi.** File Word memuat judul, penulis, abstrak, bab, rumus asli Word, tabel, gambar, dan daftar pustaka. Gaya huruf, judul, dan jumlah kolomnya mengikuti template.
- **Tulisan tetap di laptopmu.** Semua project disimpan sebagai file di folder `projects`. Tidak perlu akun.
- **Windows, macOS, dan Linux.** Setup pertama berjalan otomatis.

## Teknologi

| Bagian | Yang dipakai |
|---|---|
| Server | Node.js dengan Express dan Multer |
| Tampilan | HTML, CSS, dan JavaScript biasa, tanpa framework dan tanpa build |
| PDF | TinyTeX (`latexmk`, `pdflatex`, `xelatex`) |
| Preview | Penampil PDF bawaan Chrome |
| Word | Pembuat file `.docx` buatan sendiri, tanpa Pandoc atau LibreOffice |
| Penyimpanan | File biasa di folder `projects`, tanpa database |
| Template | IEEEtran, elsarticle, llncs, acmart, mdpi, interact |

## Tampilan

![Tampilan WebTex: formulir di kiri, preview PDF di kanan](docs/images/app.png)

## Cara pakai

![Tiga langkah: isi formulir, lihat hasilnya, download](docs/images/langkah.png)

1. Di Home, klik kartu **Project baru**, beri nama project, lalu pilih template.
2. Isi formulir. Pilih bagian di panel kiri: Info Artikel, Penulis, Referensi, atau bab.
3. Lihat PDF di sebelah kanan. Kalau ada pesan merah, baca keterangannya di atas preview.
4. Klik ikon download di kanan atas, lalu pilih PDF, Word, atau backup project.

Urutan bab bisa diubah dengan menyeretnya di panel kiri, dan tiap bab punya pilihan **Tanpa nomor bab** untuk bagian tanpa penomoran. Pintasan **Ctrl+S** (di Mac **Cmd+S**) memaksa compile.

## Download PDF dan Word

![PDF dan Word dengan tampilan yang sama rapi](docs/images/pdf-word.png)

File Word dibuat langsung dari isi formulirmu, jadi bisa diedit lagi di Microsoft Word. Tiap template punya gaya Word sendiri: jenis huruf, judul, nomor bab, dan jumlah kolom. Hasilnya menyerupai PDF, tapi tidak sama persis. Catatan footnote halaman pertama dan gambar berformat PDF atau EPS belum ikut ke Word.

## Install

Download file `webtex-x.y.z.zip` terbaru dari [halaman Releases](../../releases/latest), lalu ekstrak ke folder biasa. Setup pertama butuh internet dan memakan waktu 5 sampai 15 menit. Ruang kosong yang dibutuhkan sekitar 1 GB.

### Windows

1. Klik dua kali `start.bat`.
2. Tunggu sampai browser terbuka di `http://127.0.0.1:3000`.

Kalau Windows menampilkan peringatan "Windows protected your PC", klik **More info**, lalu **Run anyway**. Untuk membuka lagi nanti, klik dua kali `start.bat`.

### macOS dan Linux

1. Buka Terminal di folder WebTex.
2. Jalankan:

```
sh start.sh
```

Di Linux, pastikan `curl`, `perl`, dan `xz-utils` sudah ada. Misalnya di Ubuntu: `sudo apt install curl perl xz-utils`. Tekan Ctrl+C di Terminal untuk mematikan WebTex.

Panduan lengkap ada di [PANDUAN.md](PANDUAN.md).

## Pertanyaan umum

### Apakah tulisanku dikirim ke internet?

Tidak. Semua tulisan disimpan di folder `projects` di komputermu. Internet hanya dipakai saat setup. Font tampilan sudah ikut di dalam WebTex.

### Template apa yang tersedia?

IEEE Conference dan IEEE Journal (`IEEEtran`), Elsevier (`elsarticle`), Springer LNCS (`llncs`), ACM (`acmart`), MDPI (`mdpi`), dan Taylor & Francis (`interact`). Pilih saat membuat project baru. Isi bawaan tiap template diambil dari contoh resmi penerbitnya. Template untuk jurnal lain, misalnya Springer `svjour3`, belum ada.

### Bisa dibuka di HP?

Tidak. WebTex hanya untuk laptop atau PC.

### Bagaimana cara membuat backup?

Pilih **Backup project (.zip)** di menu download, atau salin folder `projects`. Untuk memulihkan, klik **Restore backup** di Home dan pilih file zip itu.

### Bagaimana cara memperbarui?

Download zip yang baru, ekstrak, lalu salin folder `projects` lamamu ke dalamnya.

## Masalah umum

| Masalah | Jalan keluar |
|---|---|
| Muncul tulisan kuning "LaTeX belum terinstall" | Windows: klik dua kali `setup.bat`. macOS dan Linux: jalankan `sh setup.sh` |
| "Port 3000 sudah dipakai" | WebTex sudah terbuka. Buka `http://127.0.0.1:3000` di browser |
| PDF tidak berubah | Lihat pesan merah di atas preview. Biasanya ada tanda `&`, `%`, atau `_` yang salah tempat |
| Setup gagal | Periksa koneksi internet, lalu jalankan lagi `setup.bat` atau `sh setup.sh` |

## Lisensi

WebTex memakai lisensi [GPL-3.0](LICENSE). Hak cipta (c) 2026 Raid.

Kamu boleh memakai, mengubah, dan membagikan WebTex. Kalau kamu membagikan versi ubahanmu, kodenya harus tetap terbuka dengan lisensi yang sama, dan nama pembuat asli serta pemberitahuan hak cipta harus tetap ada.

Lisensi ini hanya mengatur kode WebTex. File template dari penerbit tetap milik penerbitnya.

## Development

Catatan teknis ada di [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md). Perintah yang sering dipakai:

```
npm start        # jalankan server
npm run smoke    # uji PDF, Word, dan blokir HP
npm run paket    # buat zip di folder dist
```
