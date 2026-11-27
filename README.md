<img src="docs/images/logo.svg" width="72" alt="Logo WebTex">

# WebTex

Tulis paper IEEE tanpa hafal LaTeX. Isi formulir, PDF langsung jadi.

![WebTex: tulis paper IEEE tanpa hafal LaTeX](docs/images/hero.png)

## Apa itu WebTex

WebTex adalah editor paper IEEE yang berjalan di laptop atau PC kamu sendiri. Kamu cukup mengisi judul, penulis, abstrak, dan bab di formulir. WebTex menyusunnya menjadi PDF berformat IEEE dua kolom, lalu memperbaruinya setiap kali kamu mengetik.

Hasilnya bisa diunduh sebagai PDF atau Word.

## Kenapa WebTex

- **Tanpa kode.** Judul, penulis, abstrak, dan bab diisi lewat formulir. Tabel, gambar, rumus, dan sitasi disisipkan lewat tombol di atas kotak isi bab.
- **Hasil langsung terlihat.** PDF di sebelah kanan diperbarui otomatis. Kamu bisa memperbesar, mengecilkan, dan menggulirnya dengan mulus.
- **Word sama rapi.** File Word memakai tata letak IEEE yang sama dengan PDF: dua kolom, judul dan penulis di atas, rumus asli Word, dan daftar pustaka.
- **Tulisan tetap di laptopmu.** Semua project disimpan sebagai file di folder `projects`. Tidak perlu akun.
- **Windows, macOS, dan Linux.** Pemasangan pertama berjalan otomatis.

## Tampilan

![Tampilan WebTex: formulir di kiri, pratinjau PDF di kanan](docs/images/app.png)

## Cara pakai

![Tiga langkah: isi formulir, lihat hasilnya, unduh](docs/images/langkah.png)

1. Klik tanda **+** di kiri atas, lalu beri nama project.
2. Isi formulir. Pilih bagian di panel kiri: Info Artikel, Penulis, atau bab.
3. Lihat PDF di sebelah kanan. Kalau ada pesan merah, baca keterangannya di atas pratinjau.
4. Klik ikon unduh di kanan atas, lalu pilih PDF atau Word.

Urutan bab bisa diubah dengan menyeretnya di panel kiri. Pintasan **Ctrl+S** (di Mac **Cmd+S**) memaksa compile.

## Unduh PDF dan Word

![PDF dan Word dengan tampilan yang sama rapi](docs/images/pdf-word.png)

File Word dibuat langsung dari isi formulirmu, jadi bisa diedit lagi di Microsoft Word. Catatan footnote halaman pertama dan gambar berformat PDF atau EPS belum ikut ke Word.

## Pasang

Unduh file `webtex-x.y.z.zip` terbaru dari [halaman Releases](../../releases/latest), lalu ekstrak ke folder biasa. Pemasangan pertama butuh internet dan memakan waktu 5 sampai 15 menit. Ruang kosong yang dibutuhkan sekitar 1 GB.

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

**Apakah tulisanku dikirim ke internet?**
Tidak. Semua tulisan disimpan di folder `projects` di komputermu. Internet hanya dipakai saat pemasangan, dan untuk memuat font tampilan dari Google Fonts.

**Template apa yang tersedia?**
Saat ini IEEE Conference.

**Bisa dibuka di HP?**
Tidak. WebTex hanya untuk laptop atau PC.

**Bagaimana cara membuat cadangan?**
Salin folder `projects`.

**Bagaimana cara memperbarui?**
Unduh zip yang baru, ekstrak, lalu salin folder `projects` lamamu ke dalamnya.

## Masalah umum

| Masalah | Jalan keluar |
|---|---|
| Muncul tulisan kuning "LaTeX belum terpasang" | Windows: klik dua kali `setup.bat`. macOS dan Linux: jalankan `sh setup.sh` |
| "Port 3000 sudah dipakai" | WebTex sudah terbuka. Buka `http://127.0.0.1:3000` di browser |
| PDF tidak berubah | Lihat pesan merah di atas pratinjau. Biasanya ada tanda `&`, `%`, atau `_` yang salah tempat |
| Pemasangan gagal | Periksa koneksi internet, lalu jalankan lagi `setup.bat` atau `sh setup.sh` |

## Untuk pengembang

Catatan teknis ada di [docs/PENGEMBANG.md](docs/PENGEMBANG.md). Perintah yang sering dipakai:

```
npm start        # jalankan server
npm run smoke    # uji PDF, Word, dan blokir HP
npm run paket    # buat zip di folder dist
```
