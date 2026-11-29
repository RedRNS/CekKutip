# DOAJ dan CORE sebagai sumber tambahan: rencana kerja

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Menambah DOAJ (artikel jurnal) dan CORE (skripsi, tesis, disertasi) sebagai sumber keempat dan kelima di tahap Retrieve, CORE mati secara bawaan.

**Architecture:** Dua klien baru mengikuti pola `garuda.ts` (penjadwal, cache, pemutus sirkuit 60 detik, kegagalan menjadi `ServiceUnavailableError`). `retrieve()` menanyakannya sesudah Garuda hanya bila belum ada kandidat berjudul `>= TAU_L`. `decide()`, ambang, dan teks penjelasan tidak disentuh.

**Tech Stack:** TypeScript, Express, zod, vitest, Playwright, React (i18n buatan sendiri).

**Spec:** `docs/superpowers/specs/2026-11-29-doaj-core-sources-design.md` (baca juga; angka dan alasan ada di sana). Pekerjaan di cabang `feature/doaj-core`, bukan `main`.

## Global Constraints

- Model bahasa tidak pernah memutuskan verdict. `decide()`, ambang (`config/thresholds.ts`), dan templat alasan **tidak berubah**.
- Layanan yang gagal **tidak pernah** menjadi `suspect`: timeout, 403, 429, 5xx, atau jawaban 200 yang bentuknya tidak dikenal menjadi `ServiceUnavailableError` (`check_failed`). Bentuk tak dikenal adalah kegagalan, bukan "tidak ada".
- Hanya **judul** yang dikirim ke DOAJ dan CORE. Teks referensi pengguna tidak masuk log. Pesan galat klien tidak memuat URL.
- Host keluar bertambah tepat dua: `doaj.org` dan `api.core.ac.uk`.
- Urutan: Crossref, OpenAlex, Garuda, DOAJ, CORE. DOAJ untuk `isCitedLikeAJournalArticle(parsed)`. CORE hanya untuk `parsed.type === 'thesis'`. Keduanya hanya bila `bestTitle(all) < thresholds.tauL`.
- Penjadwal DOAJ: `maxConcurrent: 1, minIntervalMs: 600`. CORE: `maxConcurrent: 1, minIntervalMs: 2000`. Pemutus sirkuit: `pauseMs` 60_000 (sama dengan Garuda).
- `DOAJ_ENABLED` bawaan **menyala** (`unlessOff`). `CORE_ENABLED` bawaan **mati** (`flag`). `CORE_API_KEY` opsional, rahasia server: tidak di URL, log, galat, atau respons.
- Rekaman CORE tidak membawa `venue` (`venue: null`). Rekaman DOAJ membawa `journal.title` sebagai `venue`.
- Tes tidak menyentuh jaringan. `.env` tidak dibuka atau dicetak. Alamat `CROSSREF_MAILTO` tidak masuk perintah.
- UI: tanpa emoji, gradien, atau warna di luar `tokens.css`. Kata terlarang: fake, fraud, plagiarism, cheating, liar, supercharge, seamless, unlock, revolutionize, magic, powerful, cutting-edge, "Welcome to". Tidak ada klaim angka atau "yang pertama".
- Commit di cabang `feature/doaj-core` saja, tidak ada push. Pesan commit berakhir dengan baris `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Review Focus

- `year` dan `month` DOAJ adalah **string** (`"2026"`): rekaman harus berisi angka, dan nilai bukan empat digit menjadi `null`. Tes di Task 3.
- Judul berisi `"`, `\`, atau operator Lucene (`AND`, `:`, `(`) tidak boleh mengubah struktur kueri DOAJ atau CORE. Tes di Task 3 dan 4.
- CORE mencari longgar dan sering mengembalikan karya berjudul lain: skripsi yang kandidat CORE-nya berjudul lain tetap `out_of_index` (`out_of_index_type`), bukan `verified` dan bukan `suspect`. Tes di Task 5.
- Jawaban 200 yang bukan JSON hasil (halaman pemeliharaan, `{}`) dari DOAJ atau CORE menjadi `check_failed`, bukan "tidak ada". Tes di Task 3, 4, dan 5.
- `CORE_API_KEY` tidak boleh bocor ke URL, pesan galat, atau log. Tes di Task 4.

---

### Task 1: Saklar, kunci, dan daftar host

**Files:**
- Modify: `apps/server/src/config/env.ts`, `apps/server/src/lib/http.ts:8-14`, `.env.example`
- Test: `apps/server/test/config.test.ts`, `apps/server/test/http.test.ts`

**Interfaces:**
- Produces: `Env.doajEnabled: boolean`, `Env.coreEnabled: boolean`, `Env.coreApiKey: string | undefined`. `ALLOWED_HOSTS` memuat `'doaj.org'` dan `'api.core.ac.uk'`.

- [ ] **Step 1: Write the failing tests.** Di `config.test.ts`, `describe('DOAJ and CORE switches')`: `loadEnv({}).doajEnabled === true`; `DOAJ_ENABLED` `'false'|'0'|'no'|'off'` menjadi `false`, `'maybe'` tetap `true`; `loadEnv({}).coreEnabled === false`, `CORE_ENABLED: 'maybe'` tetap `false`, `'true'|'1'|'yes'` menjadi `true`; `coreApiKey` `undefined` untuk kosong atau spasi, nilai ter-`trim` untuk isi. Di `http.test.ts` (blok `host allow-list`): `assertAllowedUrl('https://doaj.org/api/search/articles/x')` dan `'https://api.core.ac.uk/v3/search/works/?q=x'` tidak melempar; `'https://doaj.org.evil.test/'` dan `'http://doaj.org/'` melempar `DisallowedHostError`.
- [ ] **Step 2: Run** `npx vitest run apps/server/test/config.test.ts apps/server/test/http.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** ketiga field di `env.ts` (pola `garudaEnabled` dan `openalexApiKey`), dua host di `ALLOWED_HOSTS` (perbarui komentar di atasnya: atas permintaan pemilik produk, butir 148), dan tiga baris di `.env.example` (`DOAJ_ENABLED=true`, `CORE_ENABLED=false` dengan komentar "baca syarat CORE dan pastikan lisensi sebelum menyalakan", `CORE_API_KEY=`).
- [ ] **Step 4: Run** perintah Step 2. Expected: PASS.
- [ ] **Step 5: Commit** `git add apps/server/src/config/env.ts apps/server/src/lib/http.ts .env.example apps/server/test/config.test.ts apps/server/test/http.test.ts` lalu `git commit -m "Add DOAJ and CORE switches, CORE key, and the two hosts"`.

### Task 2: Jenis sumber baru di skema, label, dan APA

**Files:**
- Modify: `packages/shared/src/index.ts:70`, `packages/shared/src/apa.ts`, `apps/web/src/i18n/en.ts:443`, `apps/web/src/i18n/id.ts:445`, `apps/web/src/components/EvidencePanel.tsx` (`showCorrected`, sekitar baris 28-33)
- Test: `packages/shared/src/apa.test.ts`, `packages/shared/src/index.test.ts`

**Interfaces:**
- Produces: `MatchedRecord['source']` mencakup `'doaj' | 'core'`. `t.sources.doaj = 'DOAJ'`, `t.sources.core = 'CORE'` (en dan id). `canWriteApaReference(record: MatchedRecord): boolean` di `apa.ts`, diekspor lewat `packages/shared/src/index.ts`.

- [ ] **Step 1: Write the failing tests.** `index.test.ts`: `MatchedRecordSchema.parse` menerima `source: 'doaj'` dan `'core'`, menolak `'dblp'`. `apa.test.ts`: `apaReference` untuk rekaman `source: 'core'` tanpa DOI **tidak memuat URL** (seperti Garuda, tautan CORE bukan tautan referensi), dan dengan DOI memuat `https://doi.org/<doi>`; rekaman `doaj` dengan `url` memuat url itu; `canWriteApaReference` bernilai `false` untuk `core` dan `true` untuk keempat sumber lain.
- [ ] **Step 2: Run** `npx vitest run packages/shared`. Expected: FAIL.
- [ ] **Step 3: Implement.** Perluas enum. Di `apa.ts` perlakukan `core` seperti `garuda` pada `link` dan ekspor `canWriteApaReference` (alasan di komentar: APA dari rekaman bergaya artikel jurnal, salah untuk skripsi). Tambah label di kedua berkas i18n. Di `EvidencePanel.tsx`, `showCorrected` juga mensyaratkan `canWriteApaReference(record)`.
- [ ] **Step 4: Run** `npx vitest run packages/shared apps/web && npm run typecheck`. Expected: PASS, tanpa galat tipe. Dua berkas i18n harus tetap sejajar (`copy.test.ts` memeriksanya).
- [ ] **Step 5: Commit** berkas Task 2 dengan pesan `Record sources DOAJ and CORE; no corrected reference for a CORE record`.

### Task 3: Klien DOAJ

**Files:**
- Create: `apps/server/src/clients/doaj.ts`, `apps/server/src/lib/author-name.ts`, `apps/server/src/lib/lead-words.ts`, `apps/server/test/doaj.test.ts`, fixture `apps/server/test/fixtures/doaj-search-jitsi.json`, `doaj-search-nomatch.json`
- Modify: `apps/server/src/clients/garuda.ts` (pakai `parseAuthorName`), `scripts/record-fixtures.ts` (grup `doaj`)

**Interfaces:**
- Produces: `parseAuthorName(name: string): { family: string; full: string } | null` di `lib/author-name.ts` (dipindah **tanpa perubahan perilaku** dari `parseGarudaAuthor`; `garuda.ts` tetap mengekspor `parseGarudaAuthor` sebagai alias agar `garuda.test.ts` tidak berubah). `leadingWords(title: string, n: number): string | null` di `lib/lead-words.ts`: `n` kata pertama apa adanya, `null` bila judul tidak lebih panjang dari `n` kata.
- Produces: `interface DoajClient { searchTitle(title: string): Promise<MatchedRecord[]> }`, `createDoajClient(opts: { http: HttpClient; cache?: RetrievalCache; scheduler?: Scheduler; now?: () => number; pauseMs?: number }): DoajClient`, `doajPhraseQuery(title: string): string`, `mapDoajArticle(item: unknown): MatchedRecord | null`.

- [ ] **Step 1: Rekam fixture.** Tambah grup `doaj` di `record-fixtures.ts` (klien jujur `CekKutip-fixture-recorder/0.1`, jeda 600 ms): satu kueri `bibjson.title:"Model Klasifikasi Diabetes Menggunakan XGBoost Dengan Optimasi Seleksi Fitur Dan Hyperparameter Berbasis PSO"` dan satu kueri judul fiktif (nol hasil), pageSize 5, disimpan cantik. Jalankan `npx tsx scripts/record-fixtures.ts doaj` (tanpa `--env-file`). Periksa bahwa fixture pertama memuat `bibjson.year` bertipe string dan `identifier` bertipe `doi`.
- [ ] **Step 2: Write the failing tests** di `doaj.test.ts` (pola `garuda.test.ts`, `instant()` scheduler, `testHttp`, `stubFetch`):
  - `mapDoajArticle(fixture hit)` menghasilkan `{ source: 'doaj', doi: '10.62527/jitsi.7.2.620', year: 2026, venue: 'Jurnal Ilmiah Teknologi Sistem Informasi', volume: '7', issue: '2', pages: '203-210', url: 'https://jurnal-itsi.org/index.php/jitsi/article/view/620', authors: <kata terakhir tiap nama>, authorsFull: <nama utuh> }`. `year: "20x6"` atau tanpa `year` menjadi `year: null`. Tanpa DOI dan tanpa tautan `fulltext`, `url` adalah `null`. Item tanpa judul menjadi `null`.
  - `doajPhraseQuery('He said "hi" \\ AND x:(y)')` menghasilkan `bibjson.title:"He said hi AND x:(y)"` (tanda kutip dan garis miring terbalik diganti spasi, spasi dirapikan, panjang dipotong 300).
  - `searchTitle` mengambil `https://doaj.org/api/search/articles/<kueri ter-encode>?pageSize=5`, mengembalikan rekaman, dan **hanya judul** ada di URL.
  - Hasil nol pada judul penuh memicu satu kueri kedua dengan `leadingWords(title, 6)`; tanpa kata tambahan tidak ada kueri kedua.
  - Jawaban 200 berupa `<html>Maintenance</html>` atau `{}` (tanpa `results` bertipe array) melempar `ServiceUnavailableError` `{ service: 'doaj', code: 'bad_response' }`. 404 juga `bad_response`. 429 dan 503 melempar tanpa memuat URL di pesan.
  - Pemutus sirkuit: setelah satu kegagalan, permintaan berikutnya dalam 60 detik melempar tanpa memanggil jaringan; setelah `pauseMs` jaringan dipanggil lagi. Cache: judul sama dua kali, satu permintaan.
- [ ] **Step 3: Run** `npx vitest run apps/server/test/doaj.test.ts`. Expected: FAIL.
- [ ] **Step 4: Implement** `doaj.ts` mengikuti `createGarudaClient` (`cache.wrap` dengan `hashKey('doaj', 'title', title)`, `scheduler.run`, jeda dicek saat giliran tiba, `http.getJson` dengan `service: 'doaj'`). Satu fungsi `query(q)` yang memanggil `http.getJson`, memeriksa `results` berupa array, dan memetakan lewat `mapDoajArticle`. `year` dibaca dari `bibjson.year` bila cocok `/^\d{4}$/`. `url`: tautan `type === 'fulltext'` ber-`https:`, bila tidak ada `https://doi.org/<doi>`, bila tidak `null`. `pages`: `start_page-end_page` bila beda, `start_page` bila sama atau akhir kosong. Pindahkan `parseGarudaAuthor` ke `lib/author-name.ts` dan `garuda.ts` mengimpornya.
- [ ] **Step 5: Run** `npx vitest run apps/server/test/doaj.test.ts apps/server/test/garuda.test.ts`. Expected: PASS (tes Garuda tidak berubah).
- [ ] **Step 6: Commit** `git add apps/server/src/clients apps/server/src/lib/author-name.ts apps/server/src/lib/lead-words.ts apps/server/test/doaj.test.ts apps/server/test/fixtures/doaj-*.json scripts/record-fixtures.ts` dengan pesan `DOAJ client, read through the same strict rules as Garuda`.

### Task 4: Klien CORE

**Files:**
- Create: `apps/server/src/clients/core.ts`, `apps/server/test/core.test.ts`, fixture `apps/server/test/fixtures/core-search-jember.json`, `core-search-nomatch.json`
- Modify: `scripts/record-fixtures.ts` (grup `core`)

**Interfaces:**
- Consumes: `parseAuthorName`, `leadingWords` (Task 3), `Scheduler`, `RetrievalCache`, `HttpClient`.
- Produces: `interface CoreClient { searchTitle(title: string): Promise<MatchedRecord[]> }`, `createCoreClient(opts: { http: HttpClient; apiKey?: string; cache?: RetrievalCache; scheduler?: Scheduler; now?: () => number; pauseMs?: number }): CoreClient`, `corePhraseQuery(title: string): string`, `mapCoreWork(item: unknown): MatchedRecord | null`.

- [ ] **Step 1: Baca dokumentasi CORE dengan klien jujur** (`curl -A "CekKutip"`, bukan alat pembaca halaman, yang ditolak 403): `https://api.core.ac.uk/docs/v3` dan `https://core.ac.uk/terms`. Catat di komentar `core.ts`: bentuk header kunci (dugaan awal: `authorization: Bearer <key>`), dan teks penyebutan CORE yang diminta Terms (dipakai Task 6).
- [ ] **Step 2: Rekam fixture.** Grup `core` di `record-fixtures.ts`: kueri `title:"Klasifikasi penyakit diabetes menggunakan algoritma naivebayes"` (limit 5, jeda 2000 ms) dan satu judul fiktif. Buang `fullText`, `abstract`, `references`, `outputs`, `sourceFulltextUrls` dari tiap hasil agar fixture kecil. Jalankan `npx tsx scripts/record-fixtures.ts core`.
- [ ] **Step 3: Write the failing tests** di `core.test.ts`:
  - `mapCoreWork` pada hasil Jember: `source: 'core'`, `venue: null`, `volume/issue/pages: null`, `year: 2024`, `doi: null`, `authors` dan `authorsFull` dari `parseAuthorName` ("Mandalika, Edwin Arizal" menjadi keluarga `Mandalika`), `url` ke halaman karya di `https://core.ac.uk/` bila `id` ada. Tahun diambil dari `yearPublished`, cadangan empat digit pertama `publishedDate`, bila tidak ada `null`. `doi` dengan awalan `https://doi.org/` dibersihkan. Item tanpa judul menjadi `null`. `documentType` **tidak** dipakai.
  - `corePhraseQuery` mengganti `"` dan `\` dengan spasi dan menghasilkan `title:"..."` (dipotong 300).
  - `searchTitle` memanggil `https://api.core.ac.uk/v3/search/works/?q=...&limit=5` (garis miring penutup wajib), tanpa `apiKey` tidak ada header `authorization`, dengan `apiKey: 'sekret-123'` kunci ada **hanya** di header, tidak di URL. Galat apa pun (`.message`) tidak memuat `sekret-123` maupun URL.
  - `{}` atau halaman HTML pada 200 melempar `bad_response` (`service: 'core'`); 401, 403, 429, 5xx melempar; hasil nol memicu satu kueri kedua dengan `leadingWords(title, 6)`; pemutus sirkuit dan cache seperti Task 3.
- [ ] **Step 4: Run** `npx vitest run apps/server/test/core.test.ts`. Expected: FAIL.
- [ ] **Step 5: Implement** `core.ts` dengan pola `doaj.ts`. `hashKey('core', 'title', title)`. Kunci masuk lewat `headers` pada `http.getJson`, tidak pernah ke `URLSearchParams`.
- [ ] **Step 6: Run** perintah Step 4. Expected: PASS.
- [ ] **Step 7: Commit** `CORE client for theses, off unless switched on`.

### Task 5: Menyambung ke pipeline, evaluasi, dan tes terpadu

**Files:**
- Modify: `apps/server/src/pipeline/retrieve.ts`, `apps/server/src/pipeline/types.ts`, `apps/server/src/wiring.ts`, `apps/server/test/world.ts`, `eval/scripts/run.ts:9`, `eval/README.md:20,41`
- Test: `apps/server/test/run.test.ts`, `apps/server/test/config.test.ts`

**Interfaces:**
- Consumes: `DoajClient`, `CoreClient`, `Env.doajEnabled/coreEnabled/coreApiKey`.
- Produces: `RetrieveDeps.doaj?: DoajClient`, `RetrieveDeps.core?: CoreClient`. `PipelineOptions.useDoaj: boolean`, `useCore: boolean` (keduanya `true` di `DEFAULT_OPTIONS`). `AblationName` mencakup `'a6'` (`useDoaj: false`) dan `'a7'` (`useCore: false`), `ABLATIONS` ikut. `world(rules, gemini, extra: { garuda?: boolean; doaj?: boolean; core?: boolean })`: `doaj` bawaan menyala, `core` bawaan **mati**. Konstanta uji baru di `world.ts`: `DOAJ_NOTHING: Rule`, `DOAJ_HAS_JITSI: Rule`, `CORE_NOTHING: Rule`, `CORE_HAS_JEMBER: Rule`, `CORE_OTHER_TITLE: Rule`, dan `REF_JITSI`, `THESIS_JEMBER` (teks referensi untuk fixture Task 3 dan 4).

- [ ] **Step 1: Write the failing tests** di `run.test.ts` (blok baru `describe('DOAJ, the fourth source')` dan `describe('CORE, the fifth source, for theses')`, mengikuti blok Garuda yang ada):
  - DOAJ: artikel hanya di DOAJ menjadi `verified` dengan `record.source === 'doaj'`, dan hostnya ditanya sesudah Crossref, OpenAlex, dan Garuda; DOAJ tidak ditanya bila Crossref sudah punya kandidat, bila referensi bergelar DOI, atau untuk `THESIS`; ablation `a6` dan server `doaj: false` tidak menanyainya dan hasilnya `suspect` (`suspect_no_record_journal`); DOAJ 503, 403, dan halaman `<html>Maintenance</html>` pada 200 menjadi `check_failed` (bukan `suspect`); tahun salah menjadi `mismatch`; URL DOAJ hanya memuat judul.
  - CORE: dengan `core: true`, `THESIS_JEMBER` menjadi `verified` dengan `record.source === 'core'` dan tanpa `mismatch_venue`; dengan `CORE_OTHER_TITLE` skripsi tetap `out_of_index` (`out_of_index_type`); tanpa `core: true` (bawaan) CORE tidak pernah dipanggil; `a7` tidak memanggilnya; artikel jurnal tidak pernah ke CORE; CORE 429 dan `{}` pada 200 menjadi `check_failed`.
  - `config.test.ts`: `buildPipelineDeps(loadEnv({}), loadLimits({})).retrieve.doaj` terdefinisi dan `.core` tidak; dengan `CORE_ENABLED: 'true'` keduanya terdefinisi; dengan `DOAJ_ENABLED: 'false'` `doaj` tidak.
- [ ] **Step 2: Run** `npx vitest run apps/server/test/run.test.ts apps/server/test/config.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** gerbang di `retrieve()` sesudah blok Garuda: `opts.useDoaj && deps.doaj !== undefined && isCitedLikeAJournalArticle(parsed) && bestTitle(all) < opts.thresholds.tauL` lalu `merge(all, await deps.doaj.searchTitle(title))`; blok CORE yang sama dengan syarat `parsed.type === 'thesis'`. Perbarui komentar dokumentasi `retrieve()` dan tipe `Pick<PipelineOptions, ...>`. Di `wiring.ts` bangun `HttpClient` terpisah untuk keduanya (`timeoutMs: Math.min(limits.requestTimeoutMs, 6000)`, `maxRetries: 1`, `userAgent: CekKutip/${TOOL_VERSION}`) dan klien hanya bila saklar menyala (`core` dengan `apiKey: env.coreApiKey`). Di `world.ts` tambahkan klien sesuai `extra` dan **tambahkan `DOAJ_NOTHING` sebagai aturan penutup pada setiap daftar aturan** (kecuali `extra.doaj === false`), karena `stubFetch` menggagalkan permintaan tak dikenal dan DOAJ kini ikut ditanya; tes lama yang menghitung seluruh panggilan disesuaikan.
- [ ] **Step 4: Run** `npm run typecheck && npm test`. Expected: seluruh tes lulus, termasuk 1348 tes sebelumnya (jumlahnya naik). Perbarui komentar di `eval/scripts/run.ts` dan tabel ablation di `eval/README.md` (`a6`: tanpa DOAJ, `a7`: tanpa CORE; sistem lain memakai keduanya bila tersedia).
- [ ] **Step 5: Commit** `Ask DOAJ for journal articles and CORE for theses after Garuda`.

### Task 6: Halaman, dokumen, dan keputusan

**Files:**
- Modify: `apps/web/src/i18n/en.ts`, `apps/web/src/i18n/id.ts` (entri `about.services`, butir `privacy.items`, teks Retrieve di `how` dan lede beranda, daftar `a1..a5` ablation, `evaluation` yang menyebut sumber, sekitar baris 8, 85, 101, 124, 196, 282-290, 324-346, 354), `README.md` (tabel layanan baris Garuda, tabel env), `docs/ARCHITECTURE.md`, `CLAUDE.md` (butir host keluar), `docs/DECISIONS.md` (butir baru mulai 148)
- Test: `apps/web/src/i18n/copy.test.ts`

- [ ] **Step 1: Write the failing test** di `copy.test.ts` (ikuti gayanya; berkas dibaca dulu): di kedua bahasa `about.services` memuat entri `DOAJ` (url `https://doaj.org/`) dan `CORE` (url `https://core.ac.uk/`); teks CORE memuat kalimat bersyarat ("bila pengelola situs mengaktifkannya" dan padanan Inggrisnya) dan penyebutan yang diminta Terms CORE (dari Task 4 Step 1); teks keduanya menyatakan "hanya judul"; `a6` dan `a7` ada di label ablation; tidak ada kata terlarang.
- [ ] **Step 2: Run** `npx vitest run apps/web/src/i18n`. Expected: FAIL.
- [ ] **Step 3: Implement teks** dua bahasa. DOAJ: jurnal akses terbuka, ditanya hanya untuk artikel jurnal yang tidak ketemu di tiga sumber lain, hanya judul dikirim. CORE: repositori kampus, hanya untuk skripsi, tesis, dan disertasi, hanya bila pengelola situs mengaktifkannya, hanya judul dikirim, disebut sesuai Terms. Perbarui kalimat Privacy ("Judul yang tidak ditemukan ... dikirim juga, sendirian, ke Garuda") agar menyebut DOAJ dan CORE tanpa merusak teks yang dicari `garuda.spec.ts` (`dikirim juga, sendirian, ke Garuda` dan `is also sent, alone, to Garuda` harus tetap ada utuh). Perbarui README, ARCHITECTURE, daftar host di CLAUDE.md, dan tambahkan di DECISIONS butir 148 (dua host atas permintaan pemilik produk, CORE mati secara bawaan, alasan tidak dipakainya DBLP, Semantic Scholar, ACL Anthology, Neliti, OneSearch), 149 (aturan sumber: DOAJ untuk artikel jurnal, CORE hanya `thesis`, tanpa `venue`, tanpa saran referensi terkoreksi), 150 (saklar dan kunci).
- [ ] **Step 4: Run** `npx vitest run apps/web && npm run lint`. Expected: PASS.
- [ ] **Step 5: Commit** `Describe DOAJ and CORE on the About, Privacy, and How it works pages; DECISIONS 148 to 150`.

### Task 7: Server e2e, smoke live, dan pemeriksaan akhir

**Files:**
- Modify: `scripts/e2e-server.ts:26-41`, `scripts/smoke-live.ts`

- [ ] **Step 1: Implement.** Di `e2e-server.ts` tambahkan `DOAJ_ENABLED: 'false'` dan `CORE_ENABLED: 'false'` pada `Object.assign(process.env, ...)` (cache e2e hanya merekam sumber yang lama, dan mode putar-ulang menggagalkan sumber baru; DOAJ dan CORE diuji lewat Task 3 sampai 5). Di `smoke-live.ts` tambahkan langkah DOAJ (judul XGBoost harus mengembalikan rekaman dengan `year` bertipe angka; judul fiktif harus daftar kosong) dan CORE (judul Jember mengembalikan rekaman; judul fiktif daftar kosong), memakai klien nyata tanpa kunci. Jangan menjalankan `smoke:live`: skrip itu membaca `.env`, jadi pemilik produk yang menjalankannya.
- [ ] **Step 2: Verify** `npm run typecheck && npm run lint && npm test && npm run build`. Expected: semuanya bersih, lalu `npm run test:e2e` lulus tanpa satu tes pun yang diubah. Tes yang dilewati oleh saklar Format (`FORMAT_PAGE_ENABLED`) tetap dilewati.
- [ ] **Step 3: Verify UI.** Dengan `npm run e2e:server` di latar, jalankan `npm run screenshots` dan periksa halaman About dan Privacy di 375, 768, dan 1280 px (teks sumber baru tidak meluap, tanpa gulir horizontal, axe bersih). Jawab daftar periksa 9.9 di `docs/PLAN.md`.
- [ ] **Step 4: Commit** `E2E server keeps the new sources off; live smoke checks for DOAJ and CORE`.
- [ ] **Step 5: Serahkan ke pemilik produk** daftar yang tidak bisa dilakukan sesi ini: menjalankan `npm run smoke:live`, memastikan lisensi CORE sebelum `CORE_ENABLED=true`, dan memutuskan penggabungan ke `main` setelah tenggat.
