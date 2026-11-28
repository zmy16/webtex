# Panduan WebTex

WebTex membantu menulis paper ilmiah tanpa perlu hafal LaTeX. Template yang ada: IEEE Conference, IEEE Journal, Elsevier, Springer LNCS, ACM, MDPI, dan Taylor & Francis. Semua berjalan di laptop atau PC kamu sendiri. Tulisanmu tidak dikirim ke internet.

## Syarat

- Windows 10 atau 11, macOS, atau Linux (Ubuntu, Debian, Fedora, dan sejenisnya)
- Koneksi internet, hanya untuk setup pertama
- Ruang kosong sekitar 1 GB

## Install dan jalankan di Windows

1. Ekstrak file zip WebTex ke folder biasa, misalnya `Documents\webtex`.
2. Klik dua kali `start.bat`.
3. Setup pertama berjalan sendiri dan memakan waktu 5 sampai 15 menit. Jangan tutup jendelanya.
4. Setelah selesai, browser terbuka di `http://127.0.0.1:3000`.

Kalau Windows menampilkan peringatan biru "Windows protected your PC", klik **More info**, lalu **Run anyway**.

Untuk membuka lagi nanti, klik dua kali `start.bat`. Tutup jendela hitamnya untuk mematikan WebTex. Kalau setup gagal, klik dua kali `setup.bat` untuk mengulang.

## Install dan jalankan di macOS atau Linux

1. Ekstrak zip WebTex ke folder biasa.
2. Buka Terminal di folder itu.
3. Jalankan:

```
sh start.sh
```

4. Setup pertama berjalan sendiri (5 sampai 15 menit). Setelah selesai, browser terbuka di `http://127.0.0.1:3000`.

Kebutuhan dasar yang biasanya sudah ada: `curl`, `perl`, dan `tar`. Kalau belum, install dulu, misalnya `sudo apt install curl perl xz-utils` di Ubuntu atau Debian.

Untuk mematikan WebTex, tekan Ctrl+C di Terminal. Kalau setup gagal, jalankan `sh setup.sh` untuk mengulang.

Di macOS, file `start.command` bisa diklik dua kali setelah dijalankan sekali: `chmod +x start.command`.

## Cara pakai

1. Di Home, klik kartu **Project baru**, beri nama project, lalu pilih template.
2. Isi judul, penulis, abstrak, dan bab di formulir.
3. PDF di kanan diperbarui sendiri.
4. Klik ikon download di kanan atas untuk menyimpan PDF atau Word.

Pintasan: **Ctrl+S** (di Mac: **Cmd+S**) memaksa compile.

## Tempat data

Semua tulisanmu ada di folder `projects` di dalam folder WebTex. Salin folder itu untuk membuat backup, atau pilih **Backup project (.zip)** di menu download. Untuk memulihkan, klik **Restore backup** di Home.

## Masalah umum

| Masalah | Jalan keluar |
|---|---|
| Muncul tulisan kuning "LaTeX belum terinstall" | Windows: klik dua kali `setup.bat`. macOS dan Linux: jalankan `sh setup.sh` |
| "Port 3000 sudah dipakai" | WebTex sudah terbuka. Buka `http://127.0.0.1:3000` di browser |
| PDF tidak berubah | Lihat pesan merah di atas preview. Biasanya ada tanda `&`, `%`, atau `_` yang salah tempat |
| Dibuka di HP tidak bisa | WebTex hanya untuk laptop atau PC |
| Windows menanyakan izin firewall | Pilih Batal. WebTex hanya perlu jalan di komputer ini |
| Linux: "xz is required" | Install xz: `sudo apt install xz-utils` |
