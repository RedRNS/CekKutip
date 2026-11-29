# Catatan penarikan (retraksi) di samping hasil: rencana kerja

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bila Crossref atau OpenAlex mencatat bahwa karya yang ditemukan sudah ditarik, hasil `verified` atau `mismatch` mendapat satu catatan di sampingnya. Bukan verdict baru.

**Architecture:** Bidang opsional `retraction` pada `MatchedRecord`, diisi pemeta Crossref dan OpenAlex dari jawaban yang sudah diambil (tanpa permintaan tambahan). `resultNotes` (butir 145) menghasilkan catatan `retracted`; teksnya dari templat tetap dua bahasa. `decide()`, ambang, dan kode alasan tidak disentuh.

**Tech Stack:** TypeScript, zod, vitest, React (i18n buatan sendiri).

**Spec:** `docs/superpowers/specs/2026-11-29-retraction-note-design.md` (disetujui 30 Nov 2026; baca juga, angka dan alasan ada di sana). Pekerjaan di cabang `feature/retraction-note` dari `main`.

## Global Constraints

- Model bahasa tidak menulis atau memutuskan apa pun di sini. `decide()`, `config/thresholds.ts`, kode alasan, dan hitungan **tidak berubah**. Catatan tidak pernah menjadi masukan `decide()`.
- Bidang tambahan yang bentuknya tidak dikenal **diabaikan** dan tidak pernah menggagalkan pencarian (`check_failed` hanya untuk kegagalan layanan, tidak pernah karena catatan). Pemeta tidak melempar.
- Tanpa bidang `retraction` berarti "tidak ada yang bisa dikatakan", bukan "tidak ditarik". Kuncinya **dihilangkan** (bukan `undefined`) bila tidak ada.
- Hanya `type === 'retraction'` di `updated-by` Crossref dibaca; koreksi dan jenis lain tidak. OpenAlex: hanya `is_retracted === true` (boolean tepat).
- Catatan untuk `verified` dan `mismatch`, **kecuali** hasil dengan alasan `mismatch_doi_other_work` (rekamannya karya lain, bukan yang dikutip; sama dengan butir 105).
- Tanpa host baru, tanpa permintaan tambahan, tanpa Retraction Watch langsung. Nama Retraction Watch tidak muncul di halaman publik. Tidak mengubah normalisasi judul atau aturan pencocokan.
- Teks: tanpa emoji dan kata terlarang (fake, fraud, plagiarism, cheating, liar, supercharge, seamless, unlock, revolutionize, magic, powerful, cutting-edge, "Welcome to"). Nada ajakan memeriksa, bukan tuduhan. Tanggal ditulis ISO (`2010-02-06`), tidak diformat per bahasa.
- Tes tidak menyentuh jaringan. `.env` tidak dibuka atau dicetak; `CROSSREF_MAILTO` tidak masuk perintah (merekam fixture tanpa `--env-file`). `npm run smoke:live` tidak dijalankan (milik pemilik produk).
- `CLAUDE.md` **tidak diubah** (aturan file itu milik pemilik produk).
- Commit di cabang `feature/retraction-note`, tanpa push. Pesan commit berakhir dengan `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Review Focus

- Crossref `updated-by` yang hanya berisi koreksi (artikel Lancet 1998 punya koreksi dan penarikan): koreksi saja tidak menghasilkan catatan. Tes di Task 1.
- `updated-by` bukan larik, entri `null` atau angka, `is_retracted: "true"` atau `1`: diabaikan, rekaman sama persis dengan yang tanpa bidang, pencarian tetap berhasil. Tes di Task 1.
- Rekaman ditarik tidak mengubah status, alasan, skor, atau perbandingan (jalur DOI, jalur pencarian dengan `mismatch`, dan jalur OpenAlex). Tes di Task 2.
- DOI yang mengarah ke karya lain yang kebetulan ditarik: tidak ada catatan (akan menuduh referensi yang salah). Tes di Task 3.
- Dua referensi ke karya ditarik yang sama: masing-masing mendapat `retracted` lalu `same_record`; tanggal atau DOI pemberitahuan kosong tidak meninggalkan tanda kurung kosong atau `{}` di kalimat. Tes di Task 3.

---

### Task 1: Skema dan pemeta Crossref dan OpenAlex, dengan fixture rekaman

**Files:**
- Modify: `packages/shared/src/index.ts:70-85`, `apps/server/src/clients/crossref.ts:9-10,52-90`, `apps/server/src/clients/openalex.ts:8,38-74`, `scripts/record-fixtures.ts:20-22` (tambah grup `retraction`)
- Create: `apps/server/test/fixtures/crossref-search-retracted.json`, `apps/server/test/fixtures/openalex-search-retracted.json` (direkam), `apps/server/test/openalex.test.ts`
- Test: `packages/shared/src/index.test.ts`, `apps/server/test/crossref.test.ts`

**Interfaces:**
- Produces: `RetractionSchema` dan `type Retraction = { source: 'crossref' | 'openalex'; date: string | null; noticeDoi: string | null }` diekspor dari `@cekkutip/shared`. `MatchedRecord.retraction?: Retraction`. `mapCrossrefItem` dan `mapOpenAlexWork` mengisinya.

- [ ] **Step 1: Rekam fixture.** Samakan konstanta `SELECT` dan `OA_SELECT` di `record-fixtures.ts` dengan klien (`updated-by` dan `is_retracted` ditambahkan di belakang). Tambah grup `retraction` yang merekam, untuk karya Lancet 1998 (DOI `10.1016/S0140-6736(97)11096-0`, judul "Ileal-lymphoid-nodular hyperplasia, non-specific colitis, and pervasive developmental disorder in children"): pencarian Crossref (kueri sama dengan klien: judul, penulis pertama, tahun) ke `crossref-search-retracted.json`, dan pencarian judul OpenAlex ke `openalex-search-retracted.json`, masing-masing disimpan apa adanya (OpenAlex: buang `meta.notice` seperti grup lain). Jalankan `npx tsx scripts/record-fixtures.ts retraction` (tanpa `--env-file`). Baca hasilnya: karya itu harus ada di lima teratas dengan entri `type: "retraction"` (Crossref) dan `is_retracted: true` (OpenAlex). Bila tidak, ubah kueri grup itu dan rekam lagi; **jangan menyunting fixture dengan tangan**. Grup lain tidak direkam ulang.
- [ ] **Step 2: Write the failing tests.**
  - `index.test.ts`: `MatchedRecordSchema` menerima `retraction` `{source:'crossref'|'openalex', date, noticeDoi}` (juga `date: null, noticeDoi: null`) dan menerima rekaman tanpa bidang itu; menolak `source: 'garuda'` dan bidang tanpa `source`.
  - `crossref.test.ts`, blok `mapCrossrefItem`: entri `{DOI:'10.1016/s0140-6736(10)60175-4', type:'retraction', source:'retraction-watch', updated:{'date-time':'2010-02-06T00:00:00Z', timestamp:1265414400000}}` menghasilkan `retraction: {source:'crossref', date:'2010-02-06', noticeDoi:'10.1016/s0140-6736(10)60175-4'}`; hanya `correction` tidak memberi kunci `retraction` (`not.toHaveProperty`); `correction` bersama `retraction` membaca penarikannya; dua penarikan memakai yang `updated.timestamp` lebih besar; `updated-by` berupa string, atau larik `[null, 7, 'x', {}]`, tidak memberi kunci dan sisa rekaman `toEqual` rekaman tanpa bidang itu; entri `{type:'retraction', DOI:42, updated:'x'}` memberi `{source:'crossref', date:null, noticeDoi:null}`; pemetaan `crossref-work-walters.json` yang ada tetap `toEqual` tanpa kunci baru. Blok klien: `search` pada `crossref-search-retracted.json` mengembalikan rekaman dengan `retraction.source === 'crossref'` dan `date` berbentuk `YYYY-MM-DD`, dan parameter `select` permintaan memuat `updated-by`.
  - `openalex.test.ts` (baru, `setup` meniru `crossref.test.ts`): `mapOpenAlexWork({title:'T', is_retracted:true})` memberi `{source:'openalex', date:null, noticeDoi:null}`; `false`, tidak ada, `'true'`, `1`, dan `null` tidak memberi kunci; `searchTitle` pada `openalex-search-retracted.json` mengembalikan rekaman ditarik, parameter `select` memuat `is_retracted`, dan `openalex-search-walters.json` tidak memberi kunci pada hasil mana pun.
- [ ] **Step 3: Run** `npx vitest run packages/shared/src/index.test.ts apps/server/test/crossref.test.ts apps/server/test/openalex.test.ts`. Expected: FAIL.
- [ ] **Step 4: Implement.** `index.ts`: `RetractionSchema` (`date` dan `noticeDoi` `nullable`), `retraction: RetractionSchema.optional()` di `MatchedRecordSchema`. `crossref.ts`: tambah `updated-by` ke `SELECT`; fungsi `retractionOf(item: Json): Retraction | undefined` (larik yang bukan larik, entri bukan objek, dan `type` selain `'retraction'` dilewati; entri tanpa `updated.timestamp` angka dianggap paling lama; `date` adalah 10 karakter pertama `updated['date-time']` bila berbentuk `YYYY-MM-DD`, selain itu `null`; `noticeDoi` adalah `normalizeDoi` dari `@cekkutip/shared` atas `asText(entry.DOI)`, atau `null`), dan `mapCrossrefItem` menambah kunci hanya bila hasilnya ada. `openalex.ts`: `is_retracted` di `SELECT`, kunci hanya bila `work.is_retracted === true`. Baca dokumentasi Crossref dan OpenAlex terbaru sebelum menulis (CLAUDE.md).
- [ ] **Step 5: Run** perintah Step 3, lalu `npm run typecheck`. Expected: PASS. Tes lain yang mencocokkan URL permintaan disesuaikan, bukan fixture lamanya direkam ulang (kunci cache tidak memuat `select`, jadi cache e2e di `apps/web/e2e/cache` tetap berlaku).
- [ ] **Step 6: Commit** `Read retraction records from Crossref and OpenAlex answers`.

### Task 2: Rekaman ditarik tidak mengubah verdict

**Files:**
- Test: `apps/server/test/run.test.ts` (blok baru `describe('a retraction record never changes a verdict')`, sesudah blok `T1 and T2`)

**Interfaces:**
- Consumes: `MatchedRecord.retraction` dari Task 1; `world`, `FIXTURE_RULES`, `REF_WITH_DOI`, `REF_WRONG`, `REF_OK`, `NOTHING_IN_CROSSREF_AND_OPENALEX` dari `world.ts`.

- [ ] **Step 1: Write the test** (tabel tiga kasus, tiap kasus dijalankan dua kali: dengan dan tanpa bidang). Variannya disusun di dalam tes dari fixture yang direkam: salin JSON, tambahkan entri `updated-by` bentuk Task 1 (atau `is_retracted: true`) ke butir Walters, dan taruh aturan variannya di depan `FIXTURE_RULES` (yang pertama cocok menang). Kasus: (a) `REF_WITH_DOI`, jalur DOI Crossref, hasil `verified`; (b) `REF_WRONG`, jalur pencarian Crossref, hasil `mismatch` (tegaskan statusnya, supaya kasus ini memang mencakup `mismatch`); (c) `REF_OK` dengan Crossref kosong (aturan `query.bibliographic` yang menjawab `{ message: { items: [] } }`, di depan aturan lain) dan fixture OpenAlex Walters ber-`is_retracted: true`, hasil `verified` dengan `record.source === 'openalex'`. Untuk tiap kasus: `status`, `reasons`, `scores`, dan `comparison` sama persis antara dua jalan; `record.retraction` ada (dengan `source` layanan yang benar) hanya pada jalan bervarian, dan kunci itu tidak ada pada yang lain.
- [ ] **Step 2: Run** `npx vitest run apps/server/test/run.test.ts`. Expected: PASS. Tes ini penjaga: bila gagal pada perbandingan verdict, hentikan dan laporkan; jangan mengubah `decide()` atau tes agar lulus.
- [ ] **Step 3: Commit** `Test that a retraction record never changes a verdict`.

### Task 3: Catatan `retracted`, teksnya, dan CSV serta laporan

**Files:**
- Modify: `packages/shared/src/notes.ts`, `apps/web/src/i18n/en.ts` (blok `notes` dan `results`), `apps/web/src/i18n/id.ts` (sama), `apps/web/src/lib/report.ts:23-34`
- Test: `packages/shared/src/notes.test.ts`, `apps/web/src/lib/client.test.ts` (blok `notes next to a result`)

**Interfaces:**
- Consumes: `Retraction` dari Task 1.
- Produces: `ResultNote` mendapat `{ code: 'retracted'; source: Retraction['source']; date: string | null; noticeDoi: string | null }`. `t.notes.retracted: string` dengan `{source}` dan `{detail}`. `t.results.retractionDetail(date: string | null, noticeDoi: string | null): string` (fungsi, seperti `results.numbers`): `''` bila keduanya `null`, selain itu ` (recorded 2010-02-06; notice 10.1016/...)` (id: ` (dicatat 2010-02-06; pemberitahuan 10.1016/...)`), dengan satu bagian saja bila hanya satu yang ada. `noteSentences` mengisi `{source}` dari `t.sources[note.source]`.

- [ ] **Step 1: Write the failing tests.**
  - `notes.test.ts`: `verified` dengan `record.retraction` mendapat `{code:'retracted', source:'crossref', date:'2010-02-06', noticeDoi:'10.1016/s0140-6736(10)60175-4'}`; `mismatch` dengan alasan `mismatch_authors` juga; `mismatch` dengan `mismatch_doi_other_work` tidak; `verified` tanpa bidang, `suspect`, `out_of_index`, dan `check_failed` (rekaman `null`) tidak; urutan satu hasil: `retracted`, `year_differs`, `authors_partial`, `same_record`; dua hasil ke rekaman ditarik yang sama masing-masing mendapat `retracted` lalu `same_record`; sumber `openalex` dengan `date` dan `noticeDoi` `null` terbawa.
  - `client.test.ts`: `noteSentences([retracted], dict)` di dua bahasa tanpa `{`, `}`, `()`, atau "Retraction Watch"; kalimat en untuk Crossref penuh: `Crossref lists this work as retracted (recorded 2010-02-06; notice 10.1016/s0140-6736(10)60175-4). Citing a retracted work can be right, but check that your text says it was retracted.`; id: `Crossref mencatat karya ini sebagai karya yang ditarik (dicatat 2010-02-06; pemberitahuan ...). Mengutip karya yang ditarik bisa sah, tetapi periksa apakah tulisanmu menyebutkan penarikannya.`; hanya tanggal, dan keduanya `null` (`OpenAlex lists this work as retracted.` tanpa tanda kurung); kolom `notes` CSV dan baris `Notes:` laporan memuat kalimatnya (ikuti bentuk tes yang ada di blok itu).
- [ ] **Step 2: Run** `npx vitest run packages/shared/src/notes.test.ts apps/web/src/lib/client.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** `notes.ts`: varian baru dan, di loop pertama `resultNotes`, `retracted` ditambahkan lebih dulu dari `year_differs` bagi hasil `verified` atau `mismatch` dengan `rec.retraction` (kecuali alasan `mismatch_doi_other_work`); loop itu kini tidak lagi `continue` untuk semua yang bukan `verified`. Teks `retracted` persis seperti di Step 1 (kalimat kedua juga templat, bagian dari `notes.retracted`). `report.ts`: kasus `retracted` di `noteSentences` (TypeScript memaksanya).
- [ ] **Step 4: Run** perintah Step 2, lalu `npm run typecheck && npx vitest run apps/web/src/i18n/copy.test.ts`. Expected: PASS, termasuk daftar kata terlarang.
- [ ] **Step 5: Commit** `Add a retraction note beside Verified and Mismatch results`.

### Task 4: Halaman About, dokumen, dan pemeriksaan akhir

**Files:**
- Modify: `apps/web/src/i18n/en.ts` dan `id.ts` (entri `Crossref` dan `OpenAlex` di `about.services`, sekitar baris 331 dan 346), `docs/DECISIONS.md`, `docs/ARCHITECTURE.md:42`, dan kalimat lain di docs yang menyebut tiga catatan yang ada (grep `year_differs` dan "penulis lebih sedikit dari record")
- Test: `apps/web/src/i18n/copy.test.ts`

- [ ] **Step 1: Write the failing test** di `copy.test.ts` (kedua bahasa): entri Crossref dan OpenAlex di `about.services` menyebut penarikan dan bahwa datanya tidak lengkap (en: `/retract/i` dan `/incomplete/i`; id: `/ditarik/` dan `/tidak lengkap/`); `JSON.stringify` seluruh kamus tidak memuat `/retraction watch/i`; kalimat Privacy tidak berubah (jangan menyentuhnya).
- [ ] **Step 2: Run** `npx vitest run apps/web/src/i18n/copy.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** satu kalimat tambahan pada tiap entri, dua bahasa, tanpa nama pihak ketiga dan tanpa angka. Nada: catatan penarikan memakai data layanan itu, bisa terlambat atau kurang, dan tanpa catatan bukan berarti karyanya tidak ditarik. Tulis butir DECISIONS baru (nomor berikutnya setelah 150; periksa nomor terakhir sebelum menulis): fitur dan apa yang dibaca, catatan untuk `verified` dan `mismatch` kecuali `mismatch_doi_other_work` (dan alasannya), koreksi tidak dibaca, bidang rusak diabaikan, **cache** (memori 24 jam di produksi; berkas hanya untuk evaluasi dan e2e, dan kunci cache tidak memuat `select`, jadi entri lama tidak rusak tetapi tidak membawa bidang itu), dan dua keputusan sebelum pembekuan yang **tidak disentuh** di sini: T4 dan awalan "RETRACTED:" pada judul rekaman (ukuran 0,912, 0,881, 0,714 dari desain), keduanya hanya dinilai di dev set. Tambah satu kalimat di ARCHITECTURE dan perbarui daftar catatan di dokumen lain bila ada. **Jangan mengubah CLAUDE.md.**
- [ ] **Step 4: Run** `npm run typecheck && npm run lint && npm test && npm run build && npm run test:e2e`. Expected: semuanya lulus (jumlah tes naik dari 1604). Tidak ada elemen UI baru (catatan masuk daftar catatan yang ada), jadi tangkapan layar tidak diperbarui. Laporkan angka tes dan hasil e2e apa adanya.
- [ ] **Step 5: Commit** `Say on the About page where retraction notes come from, and record the decision`.
