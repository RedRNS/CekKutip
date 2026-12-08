# CekKutip: panduan untuk sesi Claude

CekKutip memeriksa daftar pustaka mahasiswa Indonesia. Pengguna menempelkan referensi. Server mencari tiap referensi di Crossref dan OpenAlex (juga DataCite, dan untuk jenis tertentu yang belum ditemukan Garuda, DOAJ, dan CORE bila dinyalakan, butir 140 dan 148 sampai 150), lalu memberi satu verdict: `Verified`, `Mismatch`, `Suspect`, atau `Out-of-index`. Untuk lomba GYIIF 2027. Tenggat versi online: 29 November 2026. Rencana lengkap: `docs/PLAN.md`. Keputusan teknis: `docs/DECISIONS.md`.

## Prinsip produk (tidak boleh dilanggar)

1. **Model bahasa tidak pernah memutuskan verdict, memilih kandidat, atau menulis penjelasan.** Gemini hanya mengekstrak field di tahap Parse. Verdict datang dari `decide()` (fungsi murni). Teks penjelasan dari templat per kode alasan.
2. **Abstain itu fitur.** Bukti kurang menghasilkan `out_of_index` atau `check_failed`. Layanan yang gagal **tidak pernah** menjadi `suspect`.
3. **Verdict adalah ajakan memeriksa, bukan tuduhan.** Dilarang di UI: fake, fraud, plagiarism, cheating, liar. Pakai: could not be found, does not match, cannot be checked.
4. **Tidak ada angka karangan.** Tidak ada akurasi, jumlah pengguna, testimoni, atau logo mitra. Halaman Evaluation kosong sampai ada `eval/results/summary.json` dari harness sungguhan.
5. **Privasi:** teks pengguna tidak disimpan dan tidak masuk log (bukti: tes). Pengguna boleh memilih mode tanpa AI (parser regex).
6. **Jelas lebih penting daripada mengesankan.** Setiap layar menjawab: apa yang bisa kulakukan, apa hasilnya, apa langkah berikutnya.

## Larangan

- Jangan mengubah aturan keputusan atau ambang agar hasil terlihat bagus. Ambang dituning **hanya di dev set**, lalu dibekukan di DECISIONS.md dengan hash commit.
- Jangan menambah fitur di luar daftar, layanan berbayar, atau rahasia di klien atau repo. `.env` tidak di-commit.
- Jangan klaim CekKutip yang pertama atau satu-satunya.
- UI: tanpa emoji, gradien, blur kaca, ilustrasi stok, bayangan dekoratif, Tailwind, atau pustaka komponen. Satu-satunya gambar adalah tiga belas lukisan milik pemilik produk di `apps/web/src/assets/illustrations/` (latar transparan, hiasan: `alt=""`, `aria-hidden`; jangan menambah gambar lain, jangan memasangnya di ekstensi, dan jangan memuat angka atau grafik di dalamnya). Tombol pil dan radius besar **diizinkan** sejak redesain 8 Des 2026 (butir 158). Kata terlarang di teks: supercharge, seamless, unlock, revolutionize, magic, powerful, cutting-edge, "Welcome to".
- Jangan menulis teks referensi pengguna ke log.
- Host keluar hanya: `api.crossref.org`, `api.openalex.org`, `api.datacite.org`, `doi.org`, `garuda.kemdiktisaintek.go.id` (ditambahkan atas permintaan pemilik produk, butir 140), `doaj.org`, dan `api.core.ac.uk` (keduanya atas permintaan pemilik produk, butir 148 sampai 150). Garuda tidak punya API, jadi halaman pencariannya dibaca sebagai HTML: halaman yang tidak dikenali adalah kegagalan (`check_failed`), **tidak pernah** "tidak ada", dan `GARUDA_ENABLED=false` mematikannya. DOAJ (artikel jurnal yang belum ditemukan) menyala secara bawaan dan `DOAJ_ENABLED=false` mematikannya. CORE hanya ditanya untuk referensi berjenis `thesis`, **mati secara bawaan**, dan hanya `CORE_ENABLED=true` yang menyalakannya (pemilik produk harus lebih dulu memastikan lisensi dan penyebutan CORE). Ketiganya hanya menerima judul, dan jawaban yang gagal atau bentuknya tidak dikenal adalah `check_failed`, **tidak pernah** "tidak ada". `CORE_API_KEY` adalah rahasia server, sama terlarangnya dengan kunci Gemini untuk disimpan, dicatat, atau dikirim ke klien, dan hanya dikirim lewat header `Authorization`, yang dibuang bila redirect pindah origin (butir 152). SINTA tidak dipakai (menjawab 403 untuk program) dan jangan ditembus.
- Kunci Gemini milik pengguna dan ekstensi browser (DECISIONS butir 112 sampai 119, atas permintaan pemilik produk): kunci dikirim hanya lewat header `x-gemini-key`, **tidak boleh disimpan, masuk log, atau muncul di respons** (ada tes). Ekstensi **tidak boleh meminta akses ke semua situs saat dipasang**: membaca teks yang dipilih di situs lain adalah izin **opsional** yang diminta hanya saat pengguna menyalakan pengaturannya, dan dikembalikan saat dimatikan (butir 129 sampai 135). Folder `extension/` **bukan** workspace npm (jangan jadikan workspace: `npm ci` di Dockerfile gagal). Sinkronisasi kunci situs dan ekstensi ada di `packages/shared/src/apikey.ts`. Halaman `/extension` menawarkan zip yang dibangun pada setiap build situs (DECISIONS butir 120 sampai 123): build web gagal bila build ekstensi gagal, dan `/downloads/*` yang tidak ada dijawab 404.
- Kunci Gemini cadangan di server (DECISIONS butir 138): `GEMINI_API_KEY`, `_2`, `_3` dipakai berurutan, pindah hanya karena 429 atau kunci ditolak (`createGeminiPool`, `apps/server/src/clients/gemini-pool.ts`). Kunci server sama terlarangnya dengan kunci pengguna untuk disimpan, dicatat, atau dikirim ke klien. Kunci pengunjung tidak pernah jatuh ke kunci server. Satu kunci saja berarti klien biasa tanpa pembungkus. `.env` jangan dibuka atau dicetak.
- Halaman `/format` (DECISIONS butir 141, atas permintaan pemilik produk). **Disembunyikan sejak 29 Nov 2026 (butir 147):** tidak ada tautan di header, tidak ada rute (alamatnya menjawab halaman tidak ditemukan), dan kalimatnya di halaman Privacy ikut hilang. Satu saklar, `FORMAT_PAGE_ENABLED` di `apps/web/src/features.ts`, menyalakannya lagi bersama tes e2e dan skrip Lighthouse dan tangkapan layar. Kodenya, tesnya, dan aturan di bawah ini tetap berlaku bila dinyalakan. menulis ulang artikel jurnal dalam APA 7, IEEE, atau Harvard dengan aturan tetap di `packages/shared/src/refformat/`. **Semuanya di browser: tidak ada permintaan jaringan, tidak ada model bahasa, dan teksnya tidak boleh dikirim ke server atau dicatat** (ada tes). Jenis selain artikel jurnal (buku, skripsi, laman web, prosiding) dan teks yang tidak terbaca **tidak ditulis ulang**: dibiarkan dengan alasan. Huruf kapital judul tidak diubah otomatis (nama diri tidak bisa ditebak); hanya bila pengguna menyalakan pilihannya. Jangan menebak jurnal dari sesuatu yang bukan artikel jurnal, dan jangan mengubah isi referensi (tahun, penulis, judul). Modul ini terpisah dari pipeline pemeriksaan dan tidak memakai `Parse`. Unduh `.bib` (butir 144): berkas `.bib` yang dimuat dibersihkan **di dalam teksnya sendiri** (`bib-scan.ts`, `bib-clean.ts`): hanya kesalahan yang jelas diperbaiki, kunci sitasi, komentar, urutan, dan jarak tidak berubah, dan hal yang butuh keputusan manusia (penulis satu nama, karya ganda, jenis entri yang meragukan, tanggal masa depan) **ditandai, tidak diubah**. Siasat pengguna (bulan di dalam `year`, `note` yang menggandakan DOI) **tidak disentuh kecuali pengguna menyalakan saklarnya**. Jangan mengisi atau menebak data dan jangan mengganti kunci. `.bib` baru dari teks (`bib-write.ts`) hanya ditawarkan bila tidak ada `.bib` yang dimuat, dan referensi yang tidak bisa dijadikan entri tetap ada sebagai komentar.
- P1 selesai (DECISIONS butir 99 sampai 108): DataCite, pratinjau pemisahan, unggah `.txt`/`.bib`, APA 7 dari record, cetak. Berkas dibaca di browser dan tidak diunggah. Referensi APA dan BibTeX dibuat deterministik di `packages/shared` (`apa.ts`, `bibtex.ts`), tanpa model.

## Perintah

```
npm install
npm test               # vitest, semua workspace
npm run typecheck
npm run lint
npm run build
npm run dev               # server API di :8787 (tsx watch, membaca .env)
npm run dev:web           # Vite di :5173, /api diteruskan ke :8787
npx tsx scripts/smoke-check.ts   # kirim 12 referensi ke server yang sedang jalan, cetak verdict
npx tsx --env-file=.env scripts/smoke-gemini.ts   # uji tahap Parse terhadap Gemini nyata
npm run build && npx tsx scripts/verify-production.ts   # artefak produksi di folder bersih, tanpa Docker
docker build --build-arg ALLOW_TODO=1 -t cekkutip:test .  # mencoba image (tanpa ALLOW_TODO build gagal sampai site.config terisi)
npm run test:e2e          # Playwright, server putar-ulang tanpa jaringan (membangun web dulu)
npm run e2e:server        # server putar-ulang di :8799 (untuk tangkapan layar)
npm run lighthouse        # Lighthouse (ponsel) untuk semua halaman; argumen: baseUrl, --default (butuh e2e:server)
npm run screenshots       # tangkapan layar 375/768/1280 + axe (butuh e2e:server); argumen: baseUrl en|id
npx tsx scripts/check-examples.ts <baseUrl> llm|regex   # verdict daftar contoh
npm run smoke:live        # klien nyata terhadap Crossref, OpenAlex, DataCite, Garuda, DOAJ, CORE, doi.org (membaca .env; langkah CORE tanpa kunci dan lambat)
npm run build:extension   # ekstensi browser ke extension/dist (CEKKUTIP_URL untuk server lain)
npm run package:extension # zip berversi di extension/ untuk dibagikan (Drive). Zip untuk halaman /extension dibuat otomatis tiap build web (apps/web/dist/downloads/), jangan di-commit
npm run test:extension    # Playwright, Chromium sungguhan memuat ekstensi (server putar-ulang)
npm run fixtures:record   # rekam ulang fixture tes dari layanan nyata; argumen opsional: crossref|doira|openalex|datacite
npm run eval -- --split test --system cekkutip --out eval/results   # lihat eval/README.md
npm run eval:tune | eval:kappa | eval:report
```

Catatan alat: di alat Bash, heredoc besar berisi kutip bisa gagal diparse, jadi untuk berkas panjang pakai alat Write. Di Write dan Bash, escape Unicode (garis miring terbalik, huruf u, empat digit heksadesimal) diubah menjadi karakter aslinya sebelum sampai ke berkas, dan karakter tak terlihat lolos ke kode sumber. Untuk escape semacam itu di kode, bangun lewat skrip yang memakai `String.fromCharCode(92)`, lalu pastikan tidak ada karakter tak terlihat yang tersisa di sumber (ESLint `no-irregular-whitespace` menangkapnya).

`CROSSREF_MAILTO` ada di `.env` lokal (diabaikan git). Jangan menaruh alamat itu di perintah, URL, atau berkas yang di-commit. Probe langsung ke layanan dilakukan tanpa alamat itu (pool publik), kecuali pengguna menjalankannya sendiri (`npm run smoke:live`).

## Struktur

- `packages/shared`: skema zod dan tipe (dipakai server dan klien), dan `src/refformat/` (halaman `/format`, butir 141; disembunyikan, butir 147).
- `apps/server`: Express + pipeline (`split`, `parse`, `retrieve`, `match`, `decide`, `format`, `run`), klien API, konfigurasi (`config/thresholds.ts`, `config/limits.ts`).
- `apps/web`: Vite + React + CSS biasa. Token di `styles/tokens.css`. i18n buatan sendiri di `i18n/`.
- `eval/`: harness evaluasi memanggil `runPipeline` langsung dengan konfigurasi sistem dan ablation (`lib/`, `scripts/`, `test/`, `data/`). `eval/results/` hanya boleh berisi hasil dari data sungguhan; data templat masuk `eval/results-sample/` (diabaikan git). Aturan lengkap di `eval/README.md`.

## Pipeline

split, Parse (satu-satunya yang memakai model), Retrieve, Match, Decide. Streaming NDJSON: `started`, `result` (tidak berurutan), `done`. Aturan Decide: tabel 6.5 brief, dengan dua penutup celah yang disetujui:

- **Celah A:** baris 4 (`verified`) juga mensyaratkan venue tidak jelas berbeda (venue dikutip dan ditemukan, skor `< TAU_V` berarti berbeda). Jika berbeda, jatuh ke baris 5 (`mismatch_venue`).
- **Celah B:** record yang diambil lewat DOI dengan skor judul di antara `TAU_L` dan `TAU_T` diperlakukan seolah melewati `TAU_T` untuk baris 4 dan 5.

Tiga penyempurnaan yang disetujui pengguna pada 16 Nov 2026 (DECISIONS butir 55 sampai 57), dengan T1' pada butir 109:

- **T1:** kandidat pencarian berjudul cocok tetapi tanpa satu pun penulis yang dikutip adalah karya lain, bukan `mismatch`. **T1' (19 Nov 2026, butir 109):** hanya untuk judul pendek atau umum (kurang dari 6 kata); judul yang lebih panjang dengan semua penulis keliru tetap `mismatch_authors`.
- **T2:** bila Crossref punya judul yang cocok tetapi hasilnya bukan `verified`, cari juga di OpenAlex dan pakai hasilnya hanya bila `verified`.
- **T3:** venue pada skripsi, buku, bab buku, laporan, dan halaman web bukan "nama jurnal" untuk baris 6.

Juga: `verified` butuh minimal dua dari judul, penulis, tahun yang tertulis (butir 35).

ID arXiv tanpa DOI (butir 146, `packages/shared/src/arxiv.ts`): bila referensi menulis `arXiv:<id>` atau alamat arxiv.org dan belum ada judul yang cocok, DOI `10.48550/arXiv.<id>` dicari di DataCite sebagai **kandidat tambahan** (host yang sudah diizinkan, tanpa host baru). ID itu bukan DOI yang dikutip: ID yang salah atau tidak dikenal tidak menambah kandidat, dan DataCite yang gagal menjadi `check_failed`. API arXiv sendiri (`export.arxiv.org`) sengaja tidak dipakai; menambahnya butuh permintaan pemilik produk.

Kegagalan layanan (butir 154 dan 155, `run.ts`, `retrieve.ts`): pencarian yang gagal ditahan dan ditanyakan sekali lagi di akhir (`RETRY_PAUSE_MS`, bawaan 3000, 0 mematikan; harness eval tidak menyalakannya; berhenti setelah dua percobaan kedua berturut-turut gagal). Bila hanya pencarian judul Crossref yang gagal, OpenAlex ditanya dan **hanya `verified` penuh yang dipakai**; `mismatch`, `suspect`, dan `out_of_index` dari jalan itu menjadi `check_failed`. Jangan melonggarkan ini: layanan yang gagal tidak pernah menjadi `suspect` (prinsip 2). Kandidat pra-pembekuan yang **tidak boleh diubah sebelum dev set**: T4 (venue server preprint), awalan "RETRACTED:" pada judul, dan T5 (`conference_paper` tanpa record menjadi `out_of_index`, yang membalik butir 57); butir 151 dan 157.

Catatan di samping hasil (butir 145, 151, dan 157, `packages/shared/src/notes.ts`): tahun selisih satu, penulis lebih sedikit dari record, penulis yang hanya inisial (tidak ikut dibandingkan), volume, nomor, atau halaman yang berbeda (hanya bila kedua sisi bilangan polos), petunjuk di samping `Suspect` bahwa makalah seminar sering tidak terindeks, dua referensi ke record yang sama, dan karya yang dicatat Crossref atau OpenAlex sebagai ditarik (bidang opsional `MatchedRecord.retraction`: `updated-by` berjenis `retraction` di Crossref, `is_retracted` di OpenAlex). Fungsi murni, teks dari templat tetap, dihitung di browser. **Catatan tidak pernah mengubah verdict, kode alasan, atau hitungan**; jangan menjadikannya masukan Decide, termasuk `retraction`. Catatan penarikan tampil hanya untuk `verified` dan `mismatch` selain `mismatch_doi_other_work`, dan **tidak ada catatan bukan berarti karyanya tidak ditarik**: jangan menulis "tidak ditarik" atau memasang tanda aman. Pencarian judul OpenAlex tidak mengembalikan karya yang ditarik (diamati 30 Nov 2026, lima karya), jadi hampir semua catatan datang dari Crossref. Judul berawalan "RETRACTED:" dan jenis server preprint (T4) menunggu dev set sebelum ambang dibekukan. Skor CSV kosong bila bidangnya tidak dibandingkan.

## Token desain (ringkas; lengkap di docs/DESIGN.md)

Warna netral: paper `#FFFFFF`, surface `#FFFFFF`, surface-muted `#F6F4EE`, ink `#151F2E`, ink-muted `#4A5668`, rule `#E3DFD5`, rule-strong `#7A8496`, brand `#19345A`, accent `#0B6F7C`, accent-tint `#E4F2F4`.

Verdict (solid / ink / tint): Verified `#1E8E6E` `#14684F` `#E6F5EF`; Mismatch `#CF7410` `#8F4A00` `#FDF0DF` (solid hanya untuk grafis); Suspect `#E4573F` `#B3341F` `#FDEAE6`; Out-of-index `#5F7490` `#43556E` `#E9EEF4`.

Font (self-host `@fontsource`, selalu berkas dan tidak pernah `data:` karena CSP `font-src 'self'`): Newsreader (judul), Manrope variabel (UI), Geist Mono variabel (DOI, kode). Radius 12 px kontrol, 18 px panel, 24 px kartu, pil untuk tombol dan label verdict. Jarak: 4, 8, 12, 16, 24, 32, 48, 72. Lebar maksimum 1200 px. Target sentuh tombol 44 px. Verdict harus terbaca tanpa warna: bentuk glif, pola bilah, dan teks. Tema gelap (DECISIONS butir 142): token yang sama dengan nilai lain di `tokens.css` (mengikuti sistem, atau pilihan lewat tombol header yang memasang `data-theme`), diperiksa kontrasnya oleh `tokens.test.ts`. **Jangan menulis warna di luar `tokens.css`** dan jangan membuat aturan CSS khusus tema; komponen hanya membaca token. Cetak selalu terang (blok gelap di dalam `@media screen`).

## Alur kerja per tahap

Tes lulus, build bersih, tangkapan layar 375/768/1280 diperiksa (untuk UI), daftar periksa 9.9 dijawab ya, lalu commit tersendiri. Periksa dokumentasi terbaru sebelum menulis klien Gemini, Crossref, OpenAlex, DataCite.
