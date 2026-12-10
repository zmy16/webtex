# Development notes WebTex

Editor LaTeX self-hosted super ringan — pengganti Overleaf untuk pemakaian pribadi.
Satu proses Node, satu folder project, tanpa database, tanpa Docker, tanpa Redis.

## Footprint terukur

| | Overleaf CE | WebTex |
|---|---|---|
| Proses | ~10 container | 1 proses Node |
| Disk (aplikasi) | ~6–8 GB | **~3,7 MB** (termasuk `node_modules`) |
| RAM idle | ~1–1,5 GB | **59 MB** |
| Database | MongoDB + Redis | tidak ada (file `.tex` biasa) |
| Kode | ~ratusan ribu baris | beberapa ribu baris |

## Prasyarat

Hanya **Node.js 18+** dan **distribusi TeX yang punya `latexmk`**.

Windows — pilih salah satu:

```powershell
# Opsi A (paling ramping, ~200-400 MB, paket didownload on-demand)
# Download dan jalankan installer resmi:
#   https://yihui.org/tinytex/install-bin-windows.bat

# Opsi B (GUI + auto-install paket saat dipakai)
winget install MiKTeX.MiKTeX
```

Verifikasi:

```powershell
latexmk -v
pdflatex -v
```

> Tanpa `latexmk`, server tetap jalan memakai `pdflatex` 2x, tetapi bibliography /
> daftar isi bertingkat mungkin belum stabil. Pakai TinyTeX/TeX Live agar `latexmk`
> tersedia.

## Jalankan (user biasa)

Klik dua kali `start.bat`. Setup Node.js, TinyTeX, dan package LaTeX berjalan otomatis saat pertama kali (lihat `PANDUAN.md`). Untuk membagikan ke orang lain, jalankan `npm run paket` dan kirim file zip di folder `dist`. Di macOS dan Linux jalankan `sh start.sh`.

## Run (development)

```powershell
cd D:\Raid\Coding\Project\webtex
npm install      # hanya express
npm start        # http://127.0.0.1:3000
```

Buka `http://127.0.0.1:3000`, klik **Project baru** di Home, tulis, tekan **Compile**
(atau `Ctrl+S`).

## Template

Template tersedia: IEEE Conference, IEEE Journal, Elsevier, Springer LNCS, ACM, MDPI, Taylor & Francis (`lib/templates.mjs`). Template IEEE Conference mengikuti
`IEEE-conference-template-062824.tex` resmi dari IEEE.

| Isi | Keterangan |
| --- | --- |
| Kelas | `\documentclass[conference]{IEEEtran}` + `\IEEEoverridecommandlockouts` |
| Paket | `cite`, `amsmath`, `amssymb`, `amsfonts`, `algorithmic`, `graphicx`, `textcomp`, `xcolor` |
| Bab | 4 bab dari template resmi: Introduction, Prepare Your Paper Before Styling, Acknowledgment, References |
| Sub-bab | 9 sub-bab (`\subsection`) di dalam babnya, termasuk tabel & gambar contoh |
| Daftar pustaka | `thebibliography` inline 11 entri (`b1`–`b11`), bukan BibTeX |
| Gambar contoh | `fig1.png` ikut disalin ke folder project |

Template didefinisikan di `lib/templates.mjs`; isi babnya di
`lib/assets/ieee-conference-sections.tex` (diparse oleh
`lib/ieee-conference-content.mjs`).

Template hanya menulis file yang **belum ada** — project lama tidak akan tertimpa.

## Project

- **Home**: halaman awal berisi kartu semua project (thumbnail PDF dimuat lazy lewat `IntersectionObserver`, hanya yang terlihat). Klik logo untuk kembali. Menu kartu: buka, ganti nama, duplikat, backup, hapus. Tombol **Restore backup** mengimpor zip.
- **Pilih project**: dropdown di kiri atas (berisi semua project di `projects/`).
- **+ Project**: dialog nama project → dibuat dengan template pilihan (IEEE Conference, IEEE Journal, Elsevier, Springer LNCS, ACM, MDPI, atau Taylor & Francis).
- **Hapus**: tombol merah di kanan `+ Project`. Meminta konfirmasi, lalu menghapus
  folder project beserta seluruh isinya secara permanen.

## Blok penulis

Struktur yang dipakai di preset IEEE: **nama → afiliasi satu baris per bagian → email**.

```latex
\author{Ada~Lovelace\\[0.5ex]
\textit{Department of Computing}\\
\textit{Example University}\\
London, United Kingdom\\
ada@example.edu}
```

Dua hal yang perlu diingat:

- `\IEEEauthorblockN` / `\IEEEauthorblockA` **tidak** memberi baris baru di mode
  `journal` — spacing-nya hanya aktif di mode `conference` (lihat `IEEEtran.cls`
  baris 4570–4584). Di mode journal, pakai `\\` eksplisit seperti di atas.
- Jangan pakai `\texttt{...}` untuk email di `IEEEtran` dengan TinyTeX: font `pcr`
  (Courier) tidak ikut terinstall, compile gagal dengan
  `Font OT1/pcr/m/n ... Metric (TFM) file not found`. Pakai teks biasa, atau
  `tlmgr install courier` kalau memang butuh monospace.

Kalau jurnal tujuanmu mensyaratkan format resmi IEEE Transactions (afiliasi jadi
catatan kaki), ganti blok di atas dengan:

```latex
\author{Ada~Lovelace\thanks{Ada Lovelace is with the Department of Computing,
Example University, London, United Kingdom (e-mail: ada@example.edu).}}
```

## Paket LaTeX tambahan

TinyTeX hanya membawa paket dasar. `IEEEtran.cls` dan `IEEEtran.bst` **tidak**
termasuk, jadi diinstall manual sekali:

```powershell
# kalau tlmgr mengeluh "tlmgr itself needs to be updated":
tlmgr update --self
tlmgr install ieeetran
```

Nama paket TeX Live huruf kecil — `IEEEtran` gagal, `ieeetran` berhasil.
Cek keberadaan file dengan `kpsewhich IEEEtran.cls`.

## Download PDF dan Word

Tombol download di topbar punya dua pilihan. Word (.docx) dibuat langsung dari data formulir: judul, penulis, abstrak, bab, sub-bab, daftar, rumus (rumus native Word), tabel, gambar, sitasi `[n]`, referensi silang (`\ref`, `\eqref`), dan daftar pustaka. Tata letak memakai gaya IEEE (Times New Roman 10 pt, letter). Tiap template punya `docx.theme` (lihat `THEMES` di `lib/docx-parts.mjs`) untuk huruf, judul, nomor bab, dan daftar pustaka, serta `docx.columns` untuk jumlah kolom isi. Judul dan penulis selalu satu kolom.

Batas export Word: catatan kaki pertama (`\thanks`), float yang naik ke atas kolom, dan package LaTeX khusus tidak ikut. Perintah yang tidak dikenal dibuang atau ditampilkan isinya saja.

## Mode formulir — untuk yang tidak mau menulis sintaks

Semua penulisan lewat formulir di panel kiri: isi kolom, tidak perlu tahu LaTeX. Tidak ada editor kode.

Field formulir: judul, nama, departemen, institusi, kota & negara, email, abstrak,
kata kunci, running head, judul pendek.

Cara kerjanya:

```
formulir  →  meta.json  →  meta.tex (digenerate)  →  main.tex memakai \WEBTEXtitle dst
```

- `meta.tex` **dibuat otomatis** setiap compile; jangan diedit manual (akan tertimpa).
- Karakter khusus (`& % $ # _ { } \ ^`) di-escape otomatis — tulis apa adanya.
- Baris kosong di abstrak jadi paragraf baru (`\par`).
- Afiliasi otomatis jadi baris terpisah: departemen → institusi → kota/negara → email.
- Tilde (`~`) tidak di-escape supaya bisa dipakai untuk spasi tak-terputus.
- Project lama yang `main.tex`-nya ditulis manual tetap bisa dibuka; formulirnya
  dinonaktifkan dengan keterangan.

## Struktur

```
webtex/
├── server.mjs          # express: /api/*, /pdf
├── lib/compile.mjs     # latexmk (+ fallback pdflatex), retry setelah state error, timeout
├── lib/metadata.mjs    # formulir → meta.json → meta.tex (escape LaTeX)
├── lib/projects.mjs    # daftar project/file, createProject dari template, meta
├── lib/templates.mjs   # template: ieee-conference, ieee-journal, elsevier, springer, acm, mdpi, taylor-francis
├── lib/template-defaults.mjs  # isi bawaan dari contoh resmi penerbit
├── lib/docx*.mjs       # export Word (.docx), latex-math.mjs untuk rumus
├── lib/sanitize.mjs    # escape karakter LaTeX dari isi bab
├── lib/zip.mjs         # zip untuk Backup dan npm run paket; unzip.mjs untuk restore
├── lib/paths.mjs       # proteksi path traversal
├── lib/assets/         # mdpi.cls, interact.cls, gambar contoh
├── public/             # HTML/CSS/JS vanilla, tanpa bundler: Home, formulir, Preview PDF
├── scripts/            # smoke-test.mjs, buat-paket.mjs
└── projects/
    └── <nama>/
        ├── main.tex    # file .tex biasa — bisa dibuka di editor apa pun
        ├── meta.json   # isi formulir; meta.tex, sections.tex, bib.tex dibuat dari sini
        └── out/main.pdf
```

Project disimpan sebagai file `.tex` di disk. Tidak ada format proprietary:
kamu bisa `git init`, sync Dropbox, atau buka dengan VS Code kapan saja.

## Endpoint

| Method | Path | Fungsi |
|---|---|---|
| GET | `/api/projects` | daftar project |
| POST | `/api/projects` | buat project (`{name}`) |
| GET | `/api/templates` | daftar template preset + definisi field formulir |
| GET | `/api/meta?project=` | data artikel (`exists:false` untuk project lama) |
| PUT | `/api/meta` | simpan formulir (`{project, meta}`) → regenerate `meta.tex` |
| DELETE | `/api/projects/:name` | hapus project (permanen) |
| POST | `/api/projects/:name/rename` | ganti nama project (`{to}`) |
| POST | `/api/projects/:name/duplicate` | duplikat project tanpa folder `out` |
| POST | `/api/restore` | pulihkan project dari zip backup (multipart `file`) |
| POST | `/api/compile` | compile (`{project,main}`) |
| GET | `/pdf?project=` | ambil PDF hasil compile (`&download=1` untuk download) |
| GET | `/api/docx?project=` | download Word (.docx) dari formulir, tanpa perlu compile |
| POST | `/api/upload` | unggah gambar ke `images/` project |
| GET | `/api/pdf-status?project=` | ada PDF atau tidak, jumlah halaman, `pdfStamp` |
| GET | `/api/backup?project=` | download Backup project (.zip, tanpa folder `out`) |
| GET | `/api/asset?project=&path=` | ambil file di folder project (Preview gambar yang baru di-upload) |
| GET | `/api/health` | cek latexmk/pdflatex dan IEEEtran |

Semua path divalidasi terhadap direktori project (`lib/paths.mjs`); permintaan
`../` dan path absolut ditolak.

## Keamanan

- Server **sengaja** listen di `127.0.0.1` saja (tanpa autentikasi).
- Compile dijalankan dengan `openin_any=p` dan `openout_any=p` supaya TeX tidak
  membaca/menulis di luar direktori project, plus timeout 60 detik.
- **Jangan expose ke jaringan** tanpa menambah auth + isolasi container:
  LaTeX adalah bahasa pemrograman dan dokumen `.tex` yang tidak dipercaya bisa
  mencoba membaca file, menyisipkan gambar dari URL, atau (jika `shell-escape`
  diaktifkan) menjalankan perintah. Repo ini tidak pernah mengaktifkan
  `-shell-escape`.

## Belum ada (sengaja)

- Kolaborasi real-time (butuh CRDT/Yjs — bukan kebutuhan single-user)
- Riwayat versi di UI (pakai `git` di folder project)
- SyncTeX jump-to-line (mudah ditambah: aktifkan `-synctex=1` di compile)
- Gambar PDF/EPS di export Word (hanya PNG/JPG/GIF yang disematkan)
