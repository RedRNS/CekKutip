# Desain CekKutip

**Redesain 8 Des 2026 (atas permintaan pemilik produk, DECISIONS butir 158).** Konsep lama "meja referensi pustakawan" (hairline, radius 2 px, tanpa ilustrasi) diganti: halaman putih yang tenang, tinta biru tua, dan tiga belas ilustrasi cat gouache buatan pemilik produk sebagai satu-satunya gambar. Rujukannya sebuah mockup hero dari pemilik produk. Yang **tidak** berubah: isi dan urutan layar, aturan verdict, teks dua bahasa, aturan kata terlarang, dan semua uji kontras. Riwayat desain lama ada di bagian "Daftar periksa 9.9" di bawah, yang diperiksa pada desain itu.

Sumber kebenaran token: [apps/web/src/styles/tokens.css](../apps/web/src/styles/tokens.css). Jangan menambah warna di luar berkas itu.

## Token

| Token             | Nilai     | Pemakaian                                                  |
| ----------------- | --------- | ---------------------------------------------------------- |
| `--paper`         | `#FFFFFF` | latar halaman                                              |
| `--surface`       | `#FFFFFF` | panel, input, baris hasil                                  |
| `--surface-muted` | `#F6F4EE` | pita ekstensi, kaki halaman, pengalih bahasa (krem kertas) |
| `--ink`           | `#151F2E` | teks utama                                                 |
| `--ink-muted`     | `#4A5668` | teks sekunder                                              |
| `--rule`          | `#E3DFD5` | garis hairline dekoratif                                   |
| `--rule-strong`   | `#7A8496` | batas input dan kontrol                                    |
| `--brand`         | `#19345A` | wordmark, tombol utama (biru tua logo)                     |
| `--brand-hover`   | `#10264A` | hover tombol utama (turunan brand)                         |
| `--accent`        | `#0B6F7C` | tautan, fokus (teal kain sampul buku pada ilustrasi)       |
| `--accent-tint`   | `#E4F2F4` | latar sorotan lembut (tautan navigasi aktif, hover)        |
| `--dev-warn`      | `#FEF3C7` | banner placeholder, hanya build pengembangan               |

Verdict (solid untuk grafis, ink untuk teks, tint untuk latar). Tiap verdict berpasangan dengan ilustrasinya (centang hijau, tanda sama dengan jingga, kaca pembesar merah, buku dan tanda tanya abu-abu biru):

| Verdict      | Solid                   | Ink       | Tint      |
| ------------ | ----------------------- | --------- | --------- |
| Verified     | `#1E8E6E`               | `#14684F` | `#E6F5EF` |
| Mismatch     | `#CF7410` (grafis saja) | `#8F4A00` | `#FDF0DF` |
| Suspect      | `#E4573F`               | `#B3341F` | `#FDEAE6` |
| Out-of-index | `#5F7490`               | `#43556E` | `#E9EEF4` |

### Kontras (dihitung oleh `npx tsx scripts/contrast.ts`, 8 Des 2026)

Semua pasangan lolos, dan `tokens.test.ts` memeriksanya pada tiap tes. Angka terukur:

- ink pada paper 16,57:1. ink-muted pada putih 7,44:1.
- accent pada putih 5,87:1, pada accent-tint 5,11:1.
- putih pada brand 12,50:1. rule-strong pada putih 3,77:1 (minimal 3:1).
- Teks ink pada putih: Verified 6,72, Mismatch 6,67, Suspect 6,13, Out-of-index 7,60. Pada tint: 5,98, 5,94, 5,28, 6,51.
- Solid untuk grafis pada putih: Verified 4,08, Mismatch 3,41, Suspect 3,66, Out-of-index 4,79 (minimal 3:1). Solid Mismatch tidak dipakai untuk teks.

## Tema gelap (23 Nov 2026, palet diganti 8 Des 2026)

Nama token yang sama dengan nilai lain, di `tokens.css`. **Tidak ada aturan CSS khusus tema** di tempat lain: komponen hanya membaca token, jadi tema gelap tidak bisa menyimpang dari yang terang. Tiap pasangan warna diperiksa pada setiap tes oleh `apps/web/src/styles/tokens.test.ts` (teks 4,5:1, garis dan grafis 3:1), dan `npx tsx scripts/contrast.ts` mencetak angkanya untuk kedua tema dari berkas yang sama. Ilustrasi berlatar transparan, jadi di tema gelap ia duduk langsung di atas biru malam tanpa kotak putih.

| Token         | Terang    | Gelap     |
| ------------- | --------- | --------- |
| paper         | `#FFFFFF` | `#0D1626` |
| surface       | `#FFFFFF` | `#142034` |
| surface-muted | `#F6F4EE` | `#1A2940` |
| ink           | `#151F2E` | `#EDF1F7` |
| ink-muted     | `#4A5668` | `#A8B5C7` |
| rule          | `#E3DFD5` | `#2A3B55` |
| rule-strong   | `#7A8496` | `#7387A3` |
| brand         | `#19345A` | `#9CC1F2` |
| brand-hover   | `#10264A` | `#BAD4F7` |
| on-brand      | `#FFFFFF` | `#0B1424` |
| accent        | `#0B6F7C` | `#5CC4D2` |
| accent-tint   | `#E4F2F4` | `#12363F` |

Verdict (solid / ink / tint), gelap: Verified `#3FBF95` / `#7FDDB9` / `#11302A`. Mismatch `#E8943A` (grafis saja) / `#F5B96B` / `#35250F`. Suspect `#F2705A` / `#FF9C8A` / `#3A1A15`. Out-of-index `#8DA0BB` / `#B7C5D8` / `#1E293A`.

- **Satu token dari tema gelap yang tetap:** `--on-brand`, warna teks di atas latar brand. Di tema terang putih, di tema gelap hampir hitam, karena `--brand` di tema gelap menjadi biru langit terang.
- **Kontras terukur (gelap):** ink pada paper 15,97:1, ink-muted pada paper 8,71:1, accent pada paper 8,86:1, on-brand pada brand 9,94:1, rule-strong pada paper 4,93:1 dan pada surface 4,45:1. Teks verdict pada surface: Verified 10,07, Mismatch 9,36, Suspect 8,07, Out-of-index 9,33. Pada tint: 8,75, 8,46, 7,75, 8,37. Solid untuk grafis pada surface: Verified 7,07, Mismatch 6,79, Suspect 5,63, Out-of-index 6,13.
- **Verdict tetap terbaca tanpa warna:** glif, bingkai putus-putus untuk Out-of-index, pola bilah, dan teks tidak berubah. Warna hanya mengikuti latar.
- **Cara memilih tema:** mengikuti pengaturan sistem (`prefers-color-scheme`) sampai orang itu memakai tombol bulan atau matahari di header. Pilihannya disimpan di browser itu (`localStorage`, hanya kemudahan) dan menang atas sistem. `public/theme.js` kecil dan berhenti-dulu di `<head>` memasang pilihan itu sebelum halaman digambar, supaya tidak ada kilatan tema yang salah. Tanpa penyimpanan, sistem yang menentukan. Dua blok gelap di `tokens.css` (mengikuti sistem, dan pilihan sendiri) harus sama persis, dan dites.
- **Cetak selalu terang:** kedua blok gelap berada di dalam `@media screen`, jadi cetak tetap hitam di atas putih. Hero, ilustrasi, dan pita di halaman diberi `print-hide`.
- **Kontrol bawaan** (kotak centang, bilah gulir, kolom isian) mengikuti tema lewat `color-scheme`. Warna bilah alamat ponsel mengikuti latar header tiap tema (`#FFFFFF` dan `#0D1626`).
- **Ekstensi browser:** panel samping memakai token yang sama, jadi mengikuti pengaturan sistem. Ia tidak punya tombol. Panel **tidak memuat gambar**: ilustrasi verdict di Legend masuk lewat `VerdictArtContext` yang hanya dipasang oleh `App.tsx` situs.
- Bukan tujuan: tema ketiga, jadwal otomatis, atau pilihan warna oleh pengguna.

## Tipografi

- Newsreader 500 dan 600 (judul, wordmark), Manrope variabel (UI), Geist Mono variabel (DOI, kode, nomor). Self-host lewat `@fontsource`, `font-display: swap`. **Font selalu berkas, tidak pernah `data:`**: `assetsInlineLimit` di `vite.config.ts` mematikan inline untuk `.woff` dan `.woff2`, karena CSP server hanya mengizinkan `font-src 'self'`.
- Newsreader dipasang statis (bukan varian `opsz`) karena varian optik 132 KB per gaya, sedangkan statis sekitar 24 KB.
- Skala: 14, 16, 18, 22, 30, 44 px, dan satu ukuran hero yang mengalir (`--fs-hero`, 38 sampai 68 px). Judul halaman dalam 44 px (30 px di ponsel). Tinggi baris isi 1,6. Lebar baca 66 karakter.

## Tata letak

- Lebar maksimum 1200 px, gutter 24 px (16 px di ponsel). Header menempel di atas, berlatar padat (tanpa blur), tinggi 72 px (60 px di ponsel).
- **Home:** hero satu kolom di tengah (judul, satu kalimat, satu tombol), pita ilustrasi selebar jendela dengan tepi sobekan (**tingginya mengikuti rasio lukisan**, 2400 x 479, jadi tidak terpotong di layar lebar; di jendela sempit sisi kiri dan kanannya yang terpotong, bukan atasnya), lalu workbench tepat di bawahnya sehingga panel input tampak di layar pertama. Tombol hero menggulir ke alat dan menaruh kursor di kotak teks (tautan `#check`, jadi tanpa JavaScript pun ia tetap sampai). Di bawahnya: empat langkah dengan satu lukisan tiap langkah, pita ekstensi di atas latar krem, dan pita "What CekKutip does not do".
- **Halaman dalam:** kepala halaman dua kolom (teks di kiri, satu lukisan di kanan) mulai 860 px, bertumpuk di bawahnya. Komponennya `PageHead`.
- Workbench: dua panel 5:7 dari 900 px ke atas. Di bawah itu bertumpuk. Pada layar kecil tombol Check melekat di bawah panel input selama ada teks.
- Radius: 12 px kontrol, 18 px panel, 24 px kartu, penuh (pil) untuk tombol, label verdict, dan pengalih. Tanpa gradien, tanpa blur kaca, tanpa bayangan dekoratif (bayangan kecil hanya pada pilihan yang aktif di pengalih bahasa).
- Header: logo gelembung-centang dan wordmark `CekKutip`, navigasi dengan pil aksen yang bergeser ke tautan aktif, pengalih bahasa, tombol tema, dan tombol "Get extension" (disembunyikan di halaman Extension sendiri). **Titik pindah diukur, bukan ditebak:** semua tautan satu baris dengan logo mulai **960 px** (butuh sekitar 911 px), dan tombol "Get extension" ikut mulai **1160 px** (butuh sekitar 1102 px, versi Inggris yang terlebar). Di bawah itu navigasi turun ke baris kedua, seperti di ponsel, dan tombol bahasa dan tema tetap di kanan atas sejajar logo (tanpa menu hamburger). `layout.spec.ts` menjaga ini di 12 lebar, dua bahasa. Bila teks navigasi atau tombol berubah, ukur ulang angka itu.

## Ilustrasi

- Tiga belas lukisan milik pemilik produk di `apps/web/src/assets/illustrations/` (WebP, latar **transparan**, `manifest.json` mencatat ukurannya). Bukan ilustrasi stok.
- Latar putihnya dibuang secara lokal: piksel latar dicari dari tepi gambar dengan ambang jarak warna (inti keras plus pinggiran 7 px yang dihaluskan), supaya kertas krem dan bayangan di dalam lukisan tidak ikut menjadi transparan. Dicek pada latar putih, krem, dan biru malam.
- Semuanya **hiasan**: `alt=""`, `aria-hidden`, komponen `Art`. Makna selalu ada di teks di sampingnya (nama verdict, judul langkah). Di bawah layar pertama ia `loading="lazy"`; pita hero `eager`.
- **Dimuat lebih dulu:** setelah halaman pertama selesai dimuat, browser mengambil lukisan lain satu per satu saat menganggur, berprioritas rendah (`apps/web/src/lib/warm-art.ts`), dahulukan lukisan kepala halaman lain. Tidak aktif bila pengguna meminta hemat data atau koneksinya 2G. Lukisan di puncak halaman didekode sinkron supaya muncul bersama teks. Diukur dengan tiap berkas gambar ditunda 800 ms: sebelum ada pemanasan gambar halaman baru muncul 700 sampai 800 ms setelah klik, sesudahnya 0 ms.
- Aturan: satu lukisan per ide, tidak untuk mengisi kekosongan, tidak di dalam alat (workbench) kecuali Legend verdict. Halaman Evaluation memakai lukisan tanpa angka dan tanpa grafik, dan tes memeriksa bahwa tidak ada `svg`, `canvas`, atau `img` lain di sana.

## Komponen

- **VerdictLabel**: tinggi 28 px, huruf kapital 12 px, jarak huruf 0,06em, bobot 600, bingkai 1,5 px warna solid, latar tint, teks ink, bentuk pil. Glif 16 px buatan tangan dengan siluet berbeda: lingkaran + centang, belah ketupat + dua garis bergeser, segitiga + seru, persegi putus-putus + garis. Out-of-index berbingkai putus-putus (abstain). Status `check_failed` memakai bingkai titik-titik netral dan teks "Could not check"; ia bukan verdict.
- **Legend**: daftar definisi empat verdict, tiap butir dengan lukisan kecilnya di situs. Dipakai di panel hasil yang kosong dan di bawah workbench.
- **FieldTable**: perbandingan dua kolom. Kata yang berbeda digarisbawahi 2 px warna solid verdict, dan kolom status selalu menulis keadaannya dengan teks (agree, differs, not cited, not found). Di bawah 640 px tabel menjadi kartu bertumpuk.
- **PipelineDiagram**: SVG buatan tangan, dua tata letak (lebar dan sempit). Langkah Parse memakai aksen dan label "Language model"; tiga lainnya "No model".
- **Tombol**: utama (brand, teks putih, pil, tinggi 44), garis tepi (`btn--outline`), besar (`btn--lg`). Fokus: cincin 2 px accent, offset 2 px.
- **Pengalih bahasa**: dua tombol (EN, ID) dalam satu pil dengan `aria-pressed`. **Tombol tema**: lingkaran 44 px (`--target`).
- **Target sentuh:** tombol dan tombol tema 44 px; tautan navigasi 40 px (di atas minimum WCAG 2.5.8).

## Gerak

`prefers-reduced-motion` mematikan semua animasi dan transisi di `base.css`. Gerak yang ada: pil navigasi yang bergeser (`layoutId` motion), gerak baris hasil (opasitas dan geser 4 px, 150 ms), dan perubahan keadaan fokus.

## Daftar periksa 9.9 (M1, diperiksa 16 Nov 2026 pada tangkapan layar 375/768/1280, EN dan ID)

> Diperiksa pada desain **sebelum** redesain 8 Des 2026. Butir 2, 3, 4, dan 8 menggambarkan desain itu (tanpa ilustrasi, tombol persegi, rata kiri). Butir 8 tidak lagi berlaku: tombol pil dan radius besar kini disengaja. Butir lain tetap berlaku. Daftar untuk desain baru ada di bawah.

1. Layar pertama menampilkan alat: ya.
2. Tanpa gradien, blur, gumpalan, ikon percikan atau robot, emoji: ya (diuji juga oleh `copy.test.ts` untuk emoji).
3. Tanpa tiga kartu fitur dengan ikon: ya. Bagian "How a check works" berupa empat langkah pada garis tipis.
4. Rata kiri dan asimetris: ya.
5. Warna selain netral hanya untuk verdict, tautan, fokus: ya. Pengecualian yang disengaja: accent-tint pada node Parse di diagram, untuk menandai satu-satunya langkah yang memakai model.
6. Verdict dapat dibedakan tanpa warna (glif, bingkai putus-putus, teks): ya.
7. Semua angka dan klaim berasal dari data atau kode: ya. Halaman Evaluation tidak memuat angka. Contoh di How it works memakai referensi nyata yang dua detailnya diubah dan dinyatakan begitu di halaman. Catatan: pencocokan dengan record Crossref belum dijalankan lewat pipeline (dijadwalkan M4).
8. Tanpa bayangan besar, radius besar, tombol pil: ya.
9. Kontras: ya (tabel di atas).
10. Alur utama dengan keyboard: elemen interaktif semuanya `button`, `a`, `input`, `textarea` bawaan dengan fokus terlihat. Uji alur keyboard penuh di M4 (E2E).
11. Lebar 375 px tanpa guliran horizontal dan tombol Check mudah dijangkau: ya (skrip tangkapan layar memeriksa overflow pada tiap halaman).
12. Teks dapat dipahami mahasiswa tingkat satu: penilaian saya, ya. Perlu dikonfirmasi pada uji pengguna.

## Tangkapan layar

`docs/screenshots/<state>-<lebar>[-id].png`. Dibuat oleh `npx tsx scripts/screenshots.ts [baseUrl] [en|id]`. Skrip yang sama menjalankan axe (WCAG 2.2 AA) dan memeriksa guliran horizontal pada tiap state. Hasil M1: nol pelanggaran, nol overflow, enam state, tiga lebar, dua bahasa.

## Workbench (M4)

- **Baris ledger:** nomor (mono, dua digit), referensi sebagaimana ditulis (dua baris, terbuka penuh saat rincian dibuka), label verdict, kalimat alasan dari templat, tombol buka rincian 44 px. Tinggi minimum 56 px. Baris muncul dengan opasitas dan geser 4 px selama 150 ms.
- **Baris menunggu:** teks referensi berwarna redup dan kata "CHECKING". Tanpa kerangka abu-abu berkedip.
- **Bilah ringkasan:** 12 px, pola per verdict (Verified solid, Mismatch garis diagonal, Suspect titik rapat, Out-of-index kotak berbingkai putus-putus, Could not check bingkai titik-titik). Bagian yang belum selesai dibiarkan kosong. Di bawahnya tombol filter dengan glif, nama, dan hitungan.
- **Panel bukti:** tabel perbandingan, langkah berikutnya, tombol "Open record" atau "Search on Google Scholar", dan bagian Details (skor, tipe yang terbaca, pembaca field, kode alasan).
- **Galat:** banner netral dengan garis kiri tebal warna ink, judul, kalimat, dan tombol "Try again". Galat batas muncul di bawah kotak teks dengan `role="alert"`.
- **Ponsel:** panel bertumpuk. Tombol Check melekat di bawah layar selama kotak teks berisi. Setelah Check ditekan, halaman bergulir ke hasil.

### Daftar periksa 9.9 untuk M4 (16 Nov 2026, tangkapan layar 375/768/1280, EN dan ID)

Semua dijawab ya. Buktinya: 32 tes E2E (alur contoh, filter, panel bukti, ekspor, bahasa, mode tanpa AI, batas, galat jaringan, alur keyboard penuh, 375 px tanpa guliran horizontal), axe WCAG 2.2 AA tanpa pelanggaran pada 7 state di 3 lebar dan 2 bahasa, dan tanpa galat konsol di bawah CSP ketat. Butir 12 (teks dipahami mahasiswa tingkat satu) tetap penilaian saya dan perlu uji pengguna.

## Halaman Evaluation dengan hasil (M6)

- Urutan: fakta cara hasil dibuat (versi, commit, model, tanggal, ambang, interval, ukuran data), lalu satu bagian per split (pengembangan, lalu uji), lalu kesepakatan pelabel, lalu penjelasan metrik.
- Tiap split: perbandingan utama (akurasi), waktu dan biaya, F1 per verdict, verdict melawan bukan verdict, ablation sebagai perubahan terhadap pipeline penuh, dan dengan lawan tanpa referensi yang diubah.
- Semua tabel adalah `table` sungguhan dengan `caption`, `th scope`, angka rata kanan dengan `tabular-nums`. Nama verdict tidak diterjemahkan. Angka mengikuti bahasa (titik desimal di Inggris, koma di Indonesia).
- Tabel yang lebih lebar dari layar menggulir di dalam kotaknya sendiri (`role="region"`, `tabindex="0"`, nama dari caption), tidak pernah membuat halaman bergulir ke samping.
- Tanpa grafik. Tidak ada angka yang dihitung di browser.
- Keadaan kosong tetap: judul, "Results will be published after data lock on 9 December 2026.", dan catatan bahwa halaman tidak menampilkan angka sampai ada hasil terukur.

## Daftar periksa 9.9 untuk redesain (8 Des 2026, tangkapan layar 375/768/1280, terang dan gelap)

1. Layar pertama menampilkan alat: ya. Hero kompak, lalu panel input di bawah pita (terlihat pada 1280 x 800).
2. Tanpa gradien, blur kaca, emoji, ilustrasi stok: ya. Ilustrasi milik pemilik produk.
3. Tombol pil dan radius besar: **disengaja** pada desain ini (menggantikan butir 8 lama).
4. Warna selain netral hanya untuk verdict, tautan, fokus, dan ilustrasi: ya.
5. Verdict dapat dibedakan tanpa warna (glif, bingkai putus-putus, teks): ya, tidak berubah.
6. Semua angka dan klaim berasal dari data atau kode: ya. Teks hero tidak memuat angka, dan kata "fabricated" dari mockup diganti "cocok, tidak cocok, tidak bisa diperiksa" (prinsip 3).
7. Kontras dua tema: ya, `tokens.test.ts` dan `scripts/contrast.ts`.
8. 375 px tanpa guliran horizontal: ya (e2e `expectNoHorizontalScroll` pada tiap halaman).
9. Ilustrasi hiasan tidak menjadi bagian dari pohon aksesibilitas dan tidak memuat angka atau grafik: ya (tes e2e halaman Evaluation).
