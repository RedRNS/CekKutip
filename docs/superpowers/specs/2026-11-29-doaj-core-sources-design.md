# DOAJ dan CORE sebagai sumber tambahan (rancangan)

Diminta pemilik produk pada 29 Nov 2026 ("Tolong DOAJ dan CORE", lalu "A saja"). Ukuran: perubahan
menengah, dua sumber baru di tahap Retrieve, mengikuti pola Garuda (DECISIONS butir 140). Dikerjakan di
cabang `feature/doaj-core`, tidak di `main`, karena 29 Nov 2026 adalah tenggat versi online.

## Maksud

Garuda menutup artikel jurnal Indonesia yang tidak ada di Crossref dan OpenAlex, tetapi dua jenis karya
lokal masih jatuh ke `Out-of-index` atau `Suspect`: artikel di jurnal akses terbuka yang tidak terdaftar
DOI-nya, dan skripsi, tesis, serta disertasi di repositori kampus. DOAJ memuat artikel dari jurnal akses
terbuka (termasuk banyak jurnal Indonesia). CORE mengumpulkan repositori kampus di seluruh dunia,
termasuk repositori Indonesia (contoh yang terlihat saat riset: Repository Universitas Muhammadiyah
Jember).

Pilihan sumber lain yang diperiksa dan **tidak dipakai**: DBLP (API menjawab halaman penantang bot
Anubis untuk program), Semantic Scholar (satu permintaan langsung dijawab 429 dari kolam bersama tanpa
kunci, syarat lisensinya menyulitkan), ACL Anthology (tanpa API pencarian; jalurnya modul Python dan
repositori GitHub), Neliti (403), Indonesia OneSearch (timeout dari komputer pemilik, belum bisa
disimpulkan), ISJD (host tidak ditemukan). Tidak ada penembusan blokir, seperti SINTA.

## Yang diperiksa sebelum merancang (29 Nov 2026)

DOAJ (`doaj.org`, dokumentasi resmi dan satu permintaan nyata):
- Batas laju resmi: 2 permintaan per detik di semua rute, lonjakan sampai 5 permintaan diantre. Status saat
  terlampaui tidak tertulis. Pencarian berjalan tanpa kunci (kunci untuk penerbit yang mengirim data).
- Sintaks: query string Lucene. Pencarian frasa judul `bibjson.title:"..."` bekerja. `.exact` tersedia
  untuk bidang string. Wildcard, regex, fuzzy, dan proximity dimatikan. Rute artikel
  `/api/search/articles/{query}`, `pageSize` dikenali.
- Respons (terverifikasi langsung): `total`, `page`, `pageSize`, `results[]`, `next`, `last`. Tiap hasil:
  `bibjson.title`, `bibjson.author[].name` (nama utuh), `year` dan `month` (**string**),
  `journal.title`, `journal.country`, `journal.volume`, `journal.number`, `start_page`, `end_page`,
  `identifier[]` (`type: "doi"`, huruf kecil), `link[]` (`type: "fulltext"`).
- Lisensi: metadata tingkat artikel dan jurnal CC0, tanpa kewajiban atribusi. **Nama "Directory of Open
  Access Journals" dan singkatan "DOAJ" dilindungi sebagai nama dagang.** Label sumber "DOAJ" pada hasil
  dipakai sebagai penyebutan fakta, bukan merek. Itu risiko kecil yang diterima pemilik produk dengan
  menyetujui rancangan ini.

CORE (`api.core.ac.uk`, halaman layanan dan Terms; alat pembaca halaman ditolak 403, klien CekKutip
jujur diterima 200):
- Terms: API dan sebagian dataset **membutuhkan lisensi**. Lisensi gratis tersedia untuk perorangan yang
  bekerja atas nama pribadi dan lembaga riset publik dengan syarat tertentu, dengan **kewajiban menyebut
  CORE**, dan CORE dapat mencabut persetujuan dengan pemberitahuan 30 hari. CORE menyatakan sedang
  meninjau kerangka lisensinya.
- Halaman layanan: API gratis tanpa registrasi dengan batas "satu permintaan batch atau lima permintaan
  tunggal per 10 detik"; terdaftar mendapat laju lebih cepat yang "biasanya tidak gratis". Kedua halaman
  tidak sepenuhnya sejalan, dan belum jelas apakah layanan publik untuk lomba termasuk yang gratis.
  **Pemilik produk perlu memastikannya ke CORE sebelum menyalakan CORE di produksi.**
- Teknis (terverifikasi langsung): `GET https://api.core.ac.uk/v3/search/works/?q=...&limit=N`. Alamat
  tanpa garis miring penutup dijawab 301. Jawaban tanpa kunci: 200 JSON. Kolom hasil: `title`,
  `authors[].name`, `yearPublished`, `publishedDate`, `documentType`, `doi`, `publisher`,
  `dataProviders[].name`, `journals`, `downloadUrl`, `links`, `id`.
- **`documentType` tidak bisa dipercaya**: satu skripsi repositori kampus tercatat `review`, dan banyak
  nilai `null`. Penyaringan tesis di sisi CORE tidak dipakai.
- **Pencarian longgar**: frasa dua kata menghasilkan 647 ribu hasil, dan kandidat teratas bisa berjudul
  lain. Penentu kecocokan hanyalah pencocokan judul dan ambang yang sudah ada.
- Nama penulis campur: `"Nama keluarga, Nama depan"` dan `"Nama Depan Nama Keluarga"`.

## Tujuan

- DOAJ dan CORE menjadi sumber keempat dan kelima dalam urutan Crossref, OpenAlex, Garuda, DOAJ, CORE.
  Keduanya hanya ditanya bila tidak ada kandidat yang judulnya mencapai `TAU_L`, dan hanya dengan judul
  (tidak ada teks lain yang dikirim).
- **DOAJ** hanya untuk referensi yang dikutip seperti artikel jurnal (`isCitedLikeAJournalArticle`, syarat
  yang sama dengan Garuda dan baris 6 `decide()`). **CORE** hanya untuk referensi berjenis `thesis`.
  Jenis lain tidak ditanyakan ke CORE.
- Rekaman memakai `MatchedRecord` yang sama (`source: 'doaj'` atau `'core'`). Pencocokan, `decide()`,
  ambang, dan teks penjelasan **tidak berubah**. Rekaman CORE tidak membawa `venue` (nama repositori
  bukan venue yang dikutip), supaya tidak memicu `mismatch_venue` palsu. Rekaman DOAJ membawa judul
  jurnal sebagai `venue`.
- **Gagal tidak pernah menjadi `suspect`.** Timeout, 403, 429, 5xx, atau bentuk jawaban yang tidak dikenal
  menjadi `check_failed`. Bentuk jawaban yang tidak dikenal dianggap kegagalan, bukan "tidak ada".
- Dibatasi sopan: satu permintaan pada satu waktu, jeda minimal 600 ms untuk DOAJ (batas resmi 2 per detik)
  dan 2000 ms untuk CORE (5 per 10 detik), cache, `User-Agent` generik, dan pemutus sirkuit 60 detik
  setelah satu kegagalan, seperti Garuda.
- Saklar: `DOAJ_ENABLED` (bawaan **menyala**) dan `CORE_ENABLED` (bawaan **mati**, hanya menyala bila
  nilainya jelas ya). `CORE_API_KEY` opsional, rahasia server, dikirim lewat header, tidak disimpan,
  tidak dicatat, dan tidak muncul di respons (sama seperti `OPENALEX_API_KEY`).
- Halaman bukti menampilkan nama sumber dan tautan ke karya itu. Halaman About, Privacy, dan Cara Kerja
  menyebut kedua sumber dan data yang dikirim (hanya judul). CORE disebut sesuai kewajiban penyebutan di
  Terms. Daftar host di CLAUDE.md, `http.ts`, README, dan ARCHITECTURE diperbarui, dan DECISIONS mendapat
  butir baru (mulai 148).
- Evaluasi: saklar `useDoaj` dan `useCore` di `PipelineOptions`, ablation `a6` (tanpa DOAJ) dan `a7`
  (tanpa CORE).

## Bukan tujuan

- Bukan DBLP, Semantic Scholar, ACL Anthology, Neliti, OneSearch, SINTA.
- CORE bukan untuk artikel jurnal, buku, atau laporan. Cakupannya sengaja sempit: skripsi, tesis,
  disertasi.
- Tidak ada pencarian berdasarkan penulis, abstrak, atau teks penuh. Tidak membaca halaman detail. Tidak
  ada filter tahun (karya dengan tahun salah harus tetap ditemukan agar hasilnya `mismatch`).
- Tidak mengubah ambang atau aturan Decide. Bila ambang perlu dituning karena sumber baru, itu hanya di
  dev set.
- Tidak ada angka akurasi baru. Halaman Evaluation tetap kosong sampai ada `eval/results/summary.json`.

## Larangan (dari CLAUDE.md dan DECISIONS)

- Tidak ada teks referensi pengguna di log. Pesan galat klien tidak memuat URL.
- Host keluar bertambah dua, atas permintaan pemilik produk: `doaj.org` dan `api.core.ac.uk`. Daftar di
  `http.ts`, CLAUDE.md, dan dokumen lain diperbarui bersama.
- Tes tidak menyentuh jaringan. Jawaban nyata direkam sebagai fixture (`scripts/record-fixtures.ts`,
  target `doaj` dan `core`).
- Kata dan gaya UI mengikuti CLAUDE.md. Teks tentang hasil tetap ajakan memeriksa.
- Tidak menyalakan CORE di produksi sebelum pemilik produk memastikan lisensi.

## Pendekatan yang dipertimbangkan

1. **A. Keduanya dibangun penuh, CORE mati secara bawaan** (dipilih pemilik produk). Pola sama dengan
   Garuda, perubahan `decide()` nol, beban ke layanan kecil karena hanya yang tidak ketemu di sumber
   lain. CORE selesai dan teruji, tetapi tidak aktif sampai lisensi jelas.
2. **B. DOAJ saja dulu, CORE kemudian.** Ditolak pemilik produk: skripsi dan tesis tidak tertutup, dan
   kerja CORE ditunda tanpa alasan teknis.
3. **C. Keduanya langsung menyala.** Ditolak: risiko melanggar syarat CORE.
4. Menurunkan `suspect` menjadi `out_of_index` untuk karya lokal. Ditolak: mengubah aturan keputusan agar
   hasil terlihat bagus, dilarang. Sumber data yang lebih lengkap adalah jawaban yang benar.

## Risiko yang diterima

- Syarat CORE belum pasti. Pengaman: mati secara bawaan, dan penyebutan CORE di situs.
- Pencarian CORE longgar. Pengaman: ambang judul dan aturan T1 yang sudah ada, dan CORE hanya untuk
  `thesis`. Skripsi yang tidak ada di CORE tetap `Out-of-index` (baris 7), bukan `suspect`.
- Dua halaman statis (About, Privacy) menyebut CORE sementara saklar server bisa mati. Kalimatnya ditulis
  agar benar di kedua keadaan ("bila pengelola situs mengaktifkannya").
- Nama dagang DOAJ (lihat di atas).
- Laju: bila beberapa pengguna memeriksa bersamaan, CORE (5 per 10 detik) bisa menjadi penghambat. Satu
  permintaan pada satu waktu dan pemutus sirkuit menjaganya, dan kegagalan menjadi `check_failed`.

## Keputusan yang saya ambil (pemilik produk boleh mengoreksi)

- Urutan Garuda, DOAJ, CORE sesuai yang disetujui. DOAJ sebelum Garuda akan mengurangi beban ke situs
  pemerintah, tetapi mengubah urutan yang sudah disetujui. Bila diinginkan, itu perubahan satu baris.
- CORE hanya untuk `thesis` dan tanpa saringan jenis dokumen di CORE.
- Rekaman CORE tanpa `venue`.
- Kalimat tentang CORE di halaman statis bersyarat.
- Satu percobaan ulang dengan enam kata pertama yang bermakna bila judul penuh menghasilkan nol, untuk
  DOAJ dan CORE, seperti Garuda.

## Diserahkan ke pelaksana

Bentuk header kunci CORE dan teks penyebutan yang diminta Terms (dibaca dari dokumentasi CORE dengan
klien CekKutip, bukan alat pembaca halaman), pemetaan nama penulis CORE ke nama keluarga, bentuk tautan
ke karya di halaman bukti, nama berkas fixture, urutan tes, dan perubahan `apa.ts` bila `source` memengaruhi
keluaran APA.
