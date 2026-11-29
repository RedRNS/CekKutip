# Catatan penarikan (retraksi) di samping hasil: desain

Tanggal: 29 Nov 2026. Status: **disetujui pemilik produk pada 30 Nov 2026** (keputusan pada bagian "Keputusan yang
saya ambil" ikut disetujui tanpa koreksi). Dikerjakan setelah tenggat versi online (29 Nov 2026) lewat.

## Maksud

Mahasiswa kadang mengutip karya yang sudah ditarik penerbitnya. Verdict CekKutip menjawab "apakah referensi ini
ada dan cocok", bukan "apakah karyanya masih layak dikutip". Fitur ini menambahkan satu **catatan** di samping
hasil bila Crossref atau OpenAlex mencatat bahwa karya yang ditemukan sudah ditarik. Catatan itu ajakan memeriksa,
bukan verdict baru dan bukan tuduhan.

Alasan memilih catatan, bukan verdict: butir 145 sudah menetapkan tempat untuk hal yang "tidak dikatakan verdict"
(`packages/shared/src/notes.ts`): fungsi murni, templat tetap, dihitung di browser, tidak pernah mengubah verdict,
kode alasan, atau hitungan. Retraksi cocok persis di sana.

## Yang diperiksa (29 Nov 2026, langsung ke layanan, tanpa alamat surel, DOI publik)

- **Crossref**: karya yang ditarik membawa `updated-by`, daftar entri `{ DOI, type, label, source, updated }`.
  Pada artikel Lancet 1998 (DOI `10.1016/S0140-6736(97)11096-0`) ada dua entri: `type: "correction"` (2004) dan
  `type: "retraction"` (2010), keduanya `source: "retraction-watch"`, dengan `DOI` pemberitahuannya dan
  `updated.date-time`. Karya yang tidak ditarik (artikel Scientific Reports di smoke test) tidak punya `updated-by`.
- **`/works/{doi}` memberi rekaman penuh** (klien `getByDoi` tidak memakai `select`), jadi `updated-by` sudah ikut.
  **Pencarian `/works?query.bibliographic=` menerima `select=...,updated-by`** dan mengembalikannya per butir.
  Hanya daftar `SELECT` pencarian di `crossref.ts` yang perlu ditambah.
- **OpenAlex**: `is_retracted` (boolean) ikut bila diminta lewat `select`. Karya Lancet: `true`. Artikel kontrol:
  `false`. Hanya konstanta `SELECT` di `openalex.ts` yang perlu ditambah.
- Judul rekaman karya yang ditarik sering diawali "RETRACTED:" (terjadi di Crossref dan OpenAlex untuk karya Lancet).
  Dengan fungsi `titleSimilarity` yang dipakai pencocok, awalan itu menurunkan skor judul asli yang dikutip dengan
  judul tanpa awalan: judul 14 kata **0,912**, judul 11 kata **0,881**, judul 5 kata **0,714** (`TAU_T` 0,9,
  `TAU_L` 0,6). Ini percobaan dengan awalan yang saya tambahkan sendiri pada tiga judul nyata, bukan data uji.
  Lihat "Dua keputusan sebelum pembekuan" di bawah.
- Ukuran contoh kecil: satu karya ditarik dan satu kontrol per layanan. Cukup untuk memastikan bentuk data, belum
  untuk menilai kelengkapan kedua layanan.

## Tujuan

- Rekaman dari Crossref atau OpenAlex membawa bidang opsional `retraction` bila layanan itu mencatat penarikan.
- `resultNotes` menghasilkan catatan baru `retracted` untuk hasil `verified` dan `mismatch` (rekamannya memang karya
  yang dikutip), dan tidak untuk status lain.
- Teks catatan dari templat tetap dua bahasa, menyebut layanan yang mencatat dan, bila ada, tanggal dan DOI
  pemberitahuannya, supaya pengguna bisa memeriksa sendiri.
- CSV dan cetak membawa catatan itu dengan cara yang sama seperti catatan lain (`apps/web/src/lib/report.ts`).
- Halaman About menyebut dari mana data ini berasal dan bahwa data itu tidak lengkap.

## Bukan tujuan

- Bukan verdict baru, bukan kode alasan baru, tidak mengubah hitungan, tidak menjadi masukan `decide()`.
- Tidak ada tampilan "bersih" atau "tidak ditarik": tanpa catatan berarti tidak ada yang bisa dikatakan.
- Tidak ada penyaring, penghitung ("3 referensi ditarik"), atau peringatan di kepala daftar hasil.
- Koreksi (`correction`), ungkapan keprihatinan, dan jenis pembaruan lain di `updated-by` tidak dibaca.
- Tidak mengambil data Retraction Watch langsung, tidak ada host baru, tidak ada permintaan tambahan per referensi.
- Tidak menandai referensi di dalam karya yang dikutip (daftar pustaka karya itu).
- Tidak mengubah normalisasi judul atau aturan pencocokan (lihat di bawah).
- Garuda, DOAJ, CORE, dan DataCite tidak punya data ini. Rekaman dari sana tidak pernah membawa catatan.

## Larangan (dari CLAUDE.md)

Model bahasa tidak menulis atau memutuskan apa pun di sini. Teks hanya dari templat. Tanpa emoji dan kata terlarang
(termasuk fake, fraud, plagiarism, cheating, liar). Layanan yang gagal tidak pernah menjadi `suspect`: bidang
tambahan yang bentuknya tidak dikenal **diabaikan** dan tidak pernah menggagalkan pencarian, karena catatan tidak
boleh mengubah pemeriksaan yang berhasil menjadi `check_failed`. Tidak ada teks pengguna di log. Tidak ada angka
karangan. Nama pihak ketiga (misalnya Retraction Watch) tidak disebut di halaman publik: hanya layanan yang
dipanggil CekKutip sendiri (Crossref, OpenAlex).

## Pendekatan

Satu jalan yang masuk akal: data sudah ada di jawaban yang kita ambil, jadi cukup dibaca.

- **Alternatif ditolak: pencarian tambahan per DOI** ke layanan lain. Menambah permintaan, menambah kegagalan, dan
  tidak ada yang tidak sudah ada di jawaban Crossref dan OpenAlex.
- **Alternatif ditolak: data Retraction Watch langsung.** Host atau berkas data baru, lisensi lain, dan
  CLAUDE.md membatasi host keluar.

## Rancangan

1. **Skema** (`packages/shared/src/index.ts`): `MatchedRecordSchema` mendapat
   `retraction: z.object({ source: z.enum(['crossref', 'openalex']), date: z.string().nullable(), noticeDoi: z.string().nullable() }).optional()`.
   Opsional supaya rekaman lama (cache, fixture) tetap terbaca. Tidak ada bidang sama dengan "tidak ada yang bisa
   dikatakan", bukan "tidak ditarik".
2. **Crossref** (`mapCrossrefItem`, `SELECT` pencarian): baca `updated-by`, ambil entri `type === 'retraction'`
   (bila ada beberapa, yang `updated.timestamp` paling baru), isi `date` (YYYY-MM-DD dari `date-time`) dan
   `noticeDoi`. Entri yang bentuknya tidak dikenal dilewati.
3. **OpenAlex** (`mapOpenAlexWork`, `SELECT`): `is_retracted === true` mengisi
   `{ source: 'openalex', date: null, noticeDoi: null }`. Nilai lain, termasuk bukan boolean, tidak mengisi apa pun.
4. **Catatan** (`notes.ts`): `ResultNote` mendapat `{ code: 'retracted'; source; date; noticeDoi }`. Dihasilkan untuk
   `verified` dan `mismatch` dengan `record.retraction`, ditaruh paling depan di daftar catatan hasil itu. Kunci
   rekaman untuk catatan `same_record` tidak berubah.
5. **Tampilan**: `i18n/id.ts` dan `en.ts` mendapat `notes.retracted` (dua bahasa, tanpa kata terlarang),
   `report.ts` mendapat kasus `retracted` (sakelar itu menuntut kasus baru, TypeScript yang memaksa), dan
   `ResultsLedger` memakai jalur catatan yang sudah ada. Contoh arah kalimat: "Crossref mencatat bahwa karya ini
   ditarik (tanggal pencatatan 2010-02-06; pemberitahuan 10.1016/s0140-6736(10)60175-4). Mengutipnya bisa sah, tetapi
   periksa apakah kutipanmu menyebutkan penarikannya." Cara menulis tanggal dan apakah DOI pemberitahuan ditampilkan
   diserahkan ke pelaksana; bila tanggal tidak ada, bagian itu dihilangkan.
6. **About**: kalimat pada entri Crossref dan OpenAlex bahwa catatan penarikan memakai data kedua layanan itu dan
   tidak lengkap. Privacy tidak berubah (tidak ada data baru yang dikirim).
7. **Tes**:
   - `notes.test.ts`: `verified` dan `mismatch` dengan `retraction` mendapat catatan; `suspect`, `out_of_index`,
     `check_failed`, tanpa rekaman, dan rekaman tanpa bidang tidak; urutan dengan catatan lain; `same_record` tetap.
   - Klien: Crossref dengan `updated-by` berisi penarikan, hanya koreksi, entri rusak, beberapa penarikan, dan tanpa
     bidang; OpenAlex `true`, `false`, tidak ada, dan bukan boolean.
   - **Verdict tidak berubah**: satu tes server menjalankan pipeline dengan rekaman yang sama, dengan dan tanpa
     `retraction`, dan menegaskan status, kode alasan, dan skor sama persis.
   - Web: templat ada di dua bahasa, daftar kata terlarang di `copy.test.ts` tetap lulus, `report.ts` memuat catatan.
   - Fixture: **rekam satu fixture baru** untuk karya yang ditarik per layanan lewat `fixtures:record`, tanpa
     suntikan tangan.
8. **Dokumen**: butir DECISIONS baru (nomor berikutnya setelah 150; pelaksana memeriksa), satu kalimat di bagian
   "Catatan di samping hasil" pada ARCHITECTURE, dan (atas izin pemilik produk) satu klausa di paragraf catatan pada
   CLAUDE.md.

## Risiko yang diterima atau diketahui

- **Karya ditarik tetapi tidak muncul catatan**: lihat awalan "RETRACTED:" di bawah, kelengkapan data kedua
  layanan yang belum diukur, dan cache lama tanpa bidangnya. Tidak adanya catatan tidak boleh dibaca sebagai "aman",
  dan halaman About mengatakannya.
- **Rekaman yang dipakai hasil** hanya satu. Bila T2 mengganti rekaman Crossref dengan rekaman OpenAlex, catatan
  mengikuti rekaman yang dipilih, bukan gabungan keduanya. Diterima: menggabungkan berarti mengubah pipeline.
- **Cache pengambilan**: entri lama tidak punya bidang `retraction`, jadi DOI yang sudah ada di cache tidak
  menampilkan catatan sampai entrinya diambil ulang. Pelaksana memeriksa umur cache (`RetrievalCache`) dan mencatat
  hasilnya di DECISIONS; menaikkan versi kunci cache hanya bila umurnya panjang dan pemilik produk setuju.
- **Fixture yang ada**: menambah `select` mengubah URL permintaan klien. Bila ada tes yang mencocokkan URL persis,
  pelaksana menyesuaikan pencocokannya, bukan merekam ulang semua fixture lama (data hidup bisa bergeser).
- **Data pihak ketiga bisa terlambat atau keliru.** Kalimat catatan menyebut layanan yang mencatat, bukan
  menyatakannya sebagai fakta CekKutip.
- **Nama pihak ketiga**: tidak disebut di halaman publik (pelajaran dari nama dagang DOAJ).

## Dua keputusan sebelum pembekuan (di luar fitur ini, hanya dicatat di sini)

Keduanya mengubah aturan pencocokan atau keputusan, jadi **hanya boleh dinilai di dev set lalu dibekukan dengan
hash commit** (CLAUDE.md, `docs/DECISIONS.md` butir 146):

1. **T4**: venue server pracetak tidak dibandingkan sebagai venue (kasus Vaswani 2017, butir 145 dan 146).
2. **Awalan penarikan pada judul rekaman** ("RETRACTED:" dan sejenisnya): pada judul 11 kata ke bawah skor jatuh
   di bawah `TAU_T` seperti diukur di atas. Rekaman yang diambil lewat DOI tertolong aturan celah B; hasil
   pencarian judul tidak. Fitur catatan ini **tidak menyentuh** normalisasi: bila awalan menggagalkan kecocokan,
   catatannya tidak muncul. Kasus seperti itu menjadi calon kasus dev. **Koreksi (30 Nov 2026, tinjauan akhir
   implementasi):** hasilnya tidak selalu abstain. Surat berjudul sama bisa menang dan menjadi `mismatch`, dan
   satu kandidat di antara `TAU_L` dan `TAU_T` pada referensi bergaya artikel jurnal menjadi `suspect`
   (DECISIONS 151 memuat rinciannya).

## Keputusan yang saya ambil (pemilik produk boleh mengoreksi)

- Catatan juga tampil untuk `mismatch`, bukan hanya `verified`: rekamannya adalah karya yang dikutip, dan
  penarikan lebih penting daripada selisih tahun.
- Hanya `type: "retraction"` yang dibaca; koreksi dan jenis lain tidak.
- Bidang tambahan yang rusak diabaikan, tidak pernah menggagalkan pencarian.
- DOI pemberitahuan ditampilkan sebagai teks bila ada, supaya klaim bisa diperiksa; bukan tautan baru.
- Nama Retraction Watch tidak muncul di halaman publik.
- Tidak menaikkan versi cache dan tidak merekam ulang fixture lama.
- Tidak mengubah CLAUDE.md tanpa izin pemilik produk (aturan file itu miliknya).

## Diserahkan ke pelaksana

Nama dan bentuk persis templat dua bahasa; format tanggal; apakah DOI pemberitahuan masuk teks atau hanya CSV;
penyesuaian pencocokan URL pada tes lama; nomor butir DECISIONS; satu probe langsung per layanan bila perlu
(`select` Crossref pada pencarian dan `is_retracted` OpenAlex sudah diperiksa di atas, tetapi dokumentasi terbaru
tetap dibaca sebelum menulis klien, sesuai CLAUDE.md).
