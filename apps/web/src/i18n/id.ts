import type { Dict } from './en'

/** Bahasa Indonesia. Nama verdict tidak diterjemahkan. Penjelasannya diterjemahkan. */
export const id: Dict = {
  meta: {
    siteName: 'CekKutip',
    description:
      'Tempel referensimu. CekKutip mencari tiap referensi di Crossref, OpenAlex, Garuda, dan DOAJ, lalu memberi tahu apakah referensi itu ada dan apakah detailnya cocok.',
    titles: {
      home: 'Periksa daftar pustaka',
      how: 'Cara kerja',
      evaluation: 'Evaluasi',
      format: 'Perbaiki penulisan referensi',
      about: 'Tentang',
      extension: 'Ekstensi browser',
      privacy: 'Privasi',
      notFound: 'Halaman tidak ditemukan',
    },
  },
  nav: {
    label: 'Utama',
    check: 'Periksa',
    how: 'Cara kerja',
    evaluation: 'Evaluasi',
    format: 'Format',
    about: 'Tentang',
    extension: 'Ekstensi',
    getExtension: 'Pasang ekstensi',
    language: 'Bahasa',
    skip: 'Langsung ke isi',
    switchTo: { en: 'Ganti ke English', id: 'Ganti ke Bahasa Indonesia' },
    theme: { toDark: 'Ganti ke mode gelap', toLight: 'Ganti ke mode terang' },
  },
  footer: {
    privacy: 'Privasi',
    statement: 'Verdict adalah ajakan untuk memeriksa ulang, bukan temuan pelanggaran.',
    builtBy: 'Dibuat oleh {team}',
  },
  ui: {
    toc: 'Di halaman ini',
    sectionLink: 'Tautan ke bagian',
    tldrTitle: 'Singkatnya',
    tldr: [
      'Model bahasa hanya membaca tiap referensi menjadi field. Ia tidak pernah memutuskan verdict.',
      'Verdict datang dari aturan tetap atas catatan publik, jadi masukan yang sama selalu memberi jawaban yang sama.',
      'Kalau buktinya kurang, jawabannya Out-of-index atau Could not check, bukan tebakan.',
    ],
    rulesHint: (n: number) => `${n} aturan, dievaluasi berurutan`,
    rulesToggle: 'Lihat semua aturan keputusan',
    sourcesHint: (n: number) => `${n} sumber`,
    sourcesToggle: 'Lihat sumber data',
  },
  verdict: {
    verified: 'Verified',
    mismatch: 'Mismatch',
    suspect: 'Suspect',
    out_of_index: 'Out-of-index',
    check_failed: 'Tidak bisa diperiksa',
  },
  verdictDefinitions: {
    verified: 'Karyanya ditemukan. Judul, penulis, dan tahun sesuai.',
    mismatch: 'Karyanya ditemukan, tetapi beberapa detail yang kamu tulis tidak cocok.',
    suspect: 'Tidak ditemukan, padahal cara penulisannya seharusnya mudah dicari. Periksa manual.',
    out_of_index:
      'Sumber seperti ini sering tidak ada di indeks, jadi kami tidak bisa memastikan. Periksa manual.',
  },
  reasons: {
    verified_all_match: 'Ditemukan di {source}. Judul, penulis, dan tahun sesuai.',
    mismatch_authors: 'Karya ini ada, tetapi penulisnya tidak cocok dengan recordnya.',
    mismatch_year: 'Karya ini ada, tetapi tahunnya berbeda {n} tahun.',
    mismatch_venue: 'Karya ini ada, tetapi terbit di jurnal yang berbeda.',
    mismatch_doi_other_work: 'DOI ini mengarah ke karya yang berbeda.',
    suspect_doi_not_found: 'DOI ini tidak terdaftar. Periksa sumbernya secara manual.',
    suspect_no_record_journal:
      'Tidak ditemukan, padahal ditulis seperti artikel jurnal. Periksa sumbernya secara manual.',
    out_of_index_type:
      'Ini tampaknya berupa {type}. Crossref dan OpenAlex sering tidak memuat jenis ini. Periksa secara manual.',
    out_of_index_insufficient_data:
      'Detailnya terlalu sedikit untuk dicari. Tambahkan judul dan penulis.',
    out_of_index_other_registry: 'DOI ini milik registri yang belum kami cari.',
    check_failed_network: 'Layanan pencarian tidak merespons. Ini bukan verdict. Coba lagi.',
  },
  notes: {
    year_differs:
      'Tahun berbeda satu: tertulis {cited}, record mencatat {found}. Record bisa memakai tanggal terbit daring, sedangkan referensi memakai tahun edisi cetak. Cek tahun yang benar di halaman jurnalnya.',
    authors_partial:
      'Tertulis {cited} penulis, sedangkan record mencatat {found}, dan tidak ada "dkk." atau "et al.". Periksa apakah daftar penulisnya lengkap.',
    initials_only:
      'Hanya ditulis dengan inisial, jadi tidak dibandingkan dengan record: {names}. Periksa terhadap sumbernya.',
    seminar_paper:
      'Ini tampak seperti makalah seminar atau konferensi. Prosiding sering tidak ada di indeks yang kami cari, jadi makalah bisa ada walau tidak ditemukan. Periksa prosidingnya atau situs acaranya.',
    same_record:
      'Referensi ini mengarah ke record yang sama dengan {others}. Periksa apakah ditulis dua kali.',
    retracted:
      '{source} mencatat karya ini sebagai karya yang ditarik{detail}. Mengutip karya yang ditarik bisa sah, tetapi periksa apakah tulisanmu menyebutkan penarikannya.',
    details_differ:
      'Ada rincian yang berbeda dari record: {details}. Record juga bisa keliru, jadi periksa halaman jurnalnya.',
  },
  home: {
    h1: 'Periksa referensi dengan percaya diri',
    intro:
      'Pemeriksa referensi yang dibuat mahasiswa, untuk mahasiswa. Lihat referensi mana yang cocok dengan recordnya, mana yang tidak, dan mana yang tidak bisa diperiksa.',
    heroCta: 'Periksa referensi',
    heroSources: 'Mencari tiap referensi di Crossref, OpenAlex, Garuda, dan DOAJ',
    inputLabel: 'Referensi',
    found: (n: number) => `${n} terdeteksi`,
    placeholderHint: 'Satu referensi per paragraf, atau diberi nomor.',
    noAi: 'Jangan kirim teksku ke layanan AI (kurang akurat)',
    notice:
      'Teksmu dikirim ke Google Gemini untuk membaca field-nya, lalu ke Crossref dan OpenAlex untuk dicari. Judul yang tidak ditemukan keduanya dapat dikirim juga, hanya judulnya, ke Garuda (jurnal Indonesia), DOAJ (jurnal akses terbuka), atau CORE (repositori, untuk skripsi, tesis, dan disertasi, bila pengelola situs mengaktifkannya). Kami tidak menyimpannya.',
    noticeLink: 'Rincian privasi',
    check: 'Periksa referensi',
    example: 'Coba contoh',
    clear: 'Hapus',
    resultsTitle: 'Hasil',
    emptyHint: 'Tempel referensimu lalu tekan Periksa referensi. Hasilnya muncul di sini.',
    emptyLegend: 'Arti keempat verdict',
    statement: 'Verdict adalah ajakan untuk memeriksa ulang, bukan temuan pelanggaran.',
    howTitle: 'Cara kerja pemeriksaan',
    howMore: 'Lihat contoh lengkap',
    steps: [
      {
        name: 'Parse',
        text: 'Model bahasa membaca field-nya. Model tidak pernah memutuskan hasilnya.',
      },
      {
        name: 'Retrieve',
        text: 'Kami mencari karyanya di Crossref, lalu OpenAlex. Bila keduanya tidak menemukannya, kami bertanya ke Garuda dan DOAJ (jurnal), dan ke CORE (skripsi, tesis, dan disertasi, bila pengelola situs mengaktifkannya).',
      },
      { name: 'Match', text: 'Kami membandingkan judul, penulis, tahun, dan venue.' },
      { name: 'Decide', text: 'Aturan tetap memberi satu dari empat verdict.' },
    ],
    extTitle: 'Periksa dari halaman web mana pun',
    extText: 'Ekstensi browser gratis membuka CekKutip di panel samping di sebelah halaman.',
    extLink: 'Ambil ekstensi browser',
    notTitle: 'Yang tidak dilakukan CekKutip',
    notItems: [
      'CekKutip tidak memeriksa apakah sebuah sumber mendukung klaimmu.',
      'CekKutip tidak mendeteksi plagiarisme.',
      'CekKutip tidak bisa melihat banyak buku, skripsi, dan laporan. Untuk itu kami bilang terus terang, bukan menebak.',
      'Verdict bukan bukti pelanggaran.',
    ],
  },
  how: {
    h1: 'Cara kerja pemeriksaan',
    lede: 'Empat langkah. Hanya yang pertama memakai model bahasa, dan model itu tidak pernah memutuskan hasilnya.',
    diagramTitle: 'Empat langkah',
    diagramDesc:
      'Empat langkah berurutan: Parse, Retrieve, Match, Decide. Hanya Parse yang memakai model bahasa. Tiga langkah lainnya adalah kode dengan aturan tetap.',
    diagramSteps: [
      { name: 'Parse', note: 'Membaca field', tag: 'Model bahasa' },
      { name: 'Retrieve', note: 'Indeks ilmiah publik', tag: 'Tanpa model' },
      { name: 'Match', note: 'Membandingkan empat field', tag: 'Tanpa model' },
      { name: 'Decide', note: 'Aturan tetap, satu verdict', tag: 'Tanpa model' },
    ],
    diagramNote:
      'Model hanya mengubah teks menjadi field. Model tidak mencari apa pun dan tidak memilih verdict. Retrieve bertanya ke Crossref lebih dulu. Bila Crossref tidak punya judul yang cukup dekat, ia lanjut ke OpenAlex, lalu Garuda, lalu DOAJ (keduanya untuk artikel jurnal), lalu CORE (skripsi, tesis, dan disertasi, bila pengelola situs mengaktifkannya).',
    exampleTitle: 'Satu referensi, langkah demi langkah',
    exampleIntro:
      'Referensi nyata dengan dua detail yang diubah, yaitu tahun dan jurnal, untuk menunjukkan seperti apa Mismatch.',
    exampleCitedLabel: 'Referensi seperti yang ditempel',
    exampleSteps: [
      {
        name: 'Parse',
        text: 'Model mengembalikan field: dua penulis, tahun 2021, judul, dan nama jurnal.',
      },
      {
        name: 'Retrieve',
        text: 'Tidak ada DOI, jadi kami mencari di Crossref dengan judul, penulis pertama, dan tahun. Yang kembali adalah record dengan judul yang sama.',
      },
      {
        name: 'Match',
        text: 'Judul dan penulis sesuai. Tahunnya berbeda dua tahun dan jurnalnya tidak sama.',
      },
      {
        name: 'Decide',
        text: 'Judulnya cocok, tetapi tahun dan jurnalnya tidak. Aturannya memberi Mismatch.',
      },
    ],
    tableCaption: 'Referensi dibandingkan dengan record',
    colField: 'Field',
    colCited: 'Seperti ditulis',
    colFound: 'Record ditemukan (Crossref)',
    colStatus: 'Status',
    fields: { title: 'Judul', authors: 'Penulis', year: 'Tahun', venue: 'Venue', doi: 'DOI' },
    states: {
      agree: 'sesuai',
      differs: 'berbeda',
      not_cited: 'tidak ditulis',
      not_found: 'tidak ditemukan',
    },
    yearDiffers: 'berbeda {n}',
    exampleResult: 'Hasil',
    exampleResultText: 'Karya ini ada, tetapi tahun dan jurnalnya berbeda dari record.',
    rulesTitle: 'Aturannya, berurutan',
    rulesIntro:
      'Aturan pertama yang cocok menentukan hasilnya. Ambang untuk judul atau penulis yang dianggap cocok disetel hanya pada data latihan, lalu dibekukan sebelum pengujian akhir.',
    rulesColIf: 'Jika',
    rulesColResult: 'Hasil',
    rules: [
      { if: 'Layanan pencarian tidak merespons setelah dicoba ulang.', result: 'check_failed' },
      { if: 'DOI tidak terdaftar di mana pun.', result: 'suspect' },
      { if: 'DOI mengarah ke record dengan judul yang sangat berbeda.', result: 'mismatch' },
      { if: 'Sebuah record cocok pada judul, penulis, tahun, dan jurnal.', result: 'verified' },
      {
        if: 'Sebuah record cocok pada judul, tetapi penulis, tahun, atau jurnalnya berbeda.',
        result: 'mismatch',
      },
      {
        if: 'Ditulis seperti artikel jurnal, dan tidak ada record yang cukup dekat.',
        result: 'suspect',
      },
      {
        if: 'Buku, bab buku, skripsi, laporan, halaman web, atau sumber lain, dan tidak ada record yang cukup dekat.',
        result: 'out_of_index',
      },
      { if: 'Detailnya terlalu sedikit untuk dicari.', result: 'out_of_index' },
      { if: 'DOI milik registri yang belum kami cari.', result: 'out_of_index' },
    ],
    checkFailedNote:
      'Tidak bisa diperiksa adalah status, bukan verdict. Status ini tidak pernah merugikan sebuah referensi.',
    limitsTitle: 'Keterbatasan',
    limits: [
      'Crossref, OpenAlex, Garuda, DOAJ, dan CORE tidak lengkap. Sumber yang nyata bisa saja tidak ada di semuanya. Karena itu ada Out-of-index.',
      'Verified berarti karyanya ada dan detailnya sesuai, bukan bahwa sumbermu mendukung klaimmu.',
      'Model bisa salah membaca format yang tidak lazim. Bila gagal, pembaca tanpa AI mengambil alih untuk referensi itu.',
    ],
  },
  evaluation: {
    h1: 'Evaluasi',
    lede: 'Kami menguji CekKutip pada sekumpulan referensi berlabel dan bersama mahasiswa.',
    loading: 'Memuat hasil',
    emptyTitle: 'Belum ada hasil',
    empty: 'Hasil akan dipublikasikan setelah data dikunci pada 9 Desember 2026.',
    emptyNote:
      'Sampai saat itu halaman ini tidak menampilkan angka, karena belum ada yang terukur.',
    technicalTitle: 'Evaluasi teknis',
    technical:
      'Dua orang melabeli sekumpulan referensi secara manual. CekKutip dan tiga pembanding sederhana dijalankan pada referensi yang disimpan sampai akhir. Kami juga mematikan bagian CekKutip satu per satu untuk melihat apa yang ditambahkan tiap bagian.',
    userTitle: 'Studi pengguna',
    user: 'Studi singkat bersama mahasiswa: apakah alat ini membantu mereka menemukan masalah dalam daftar pustaka, dan bagaimana mereka menilai penjelasannya?',
    results: {
      loading: 'Memuat hasil',
      factsTitle: 'Bagaimana hasil ini dibuat',
      version: 'Versi CekKutip',
      commit: 'Commit',
      uncommitted: 'dengan perubahan yang belum di-commit',
      model: 'Model bahasa',
      noModel: 'tidak dipakai',
      date: 'Tanggal',
      cutoffs: 'Ambang',
      cutoffsSource: 'dipilih hanya pada set pengembangan',
      intervals: 'Interval',
      intervalsText: (resamples: number, seed: number) =>
        `Interval kepercayaan 95% dengan bootstrap persentil: ${resamples} resampel, seed tetap ${seed}.`,
      dataset: 'Data',
      datasetText: (n: number) => `${n} referensi, dilabeli oleh dua orang.`,
      splits: {
        dev: 'Set pengembangan (dipakai memilih ambang)',
        test: 'Set uji (dijalankan sekali, setelah ambang dibekukan)',
        all: 'Semua referensi',
      } as Record<string, string>,
      mainTitle: 'Perbandingan utama',
      timeTitle: 'Waktu dan biaya',
      timeCaption: (split: string) => `Waktu dan biaya, ${split}`,
      mainCaption: (split: string) => `Perbandingan utama, ${split}`,
      run: 'Sistem',
      n: 'Referensi',
      macroF1: 'Macro-F1 (interval 95%)',
      falseAccusation: 'False accusation rate (interval 95%)',
      falseAccusationOf: (n: number) => `dari ${n} yang nyata atau tidak terindeks`,
      abstain: 'Tingkat abstain (interval 95%)',
      latency: 'Waktu median (ms)',
      cost: 'Biaya per 1.000 (USD)',
      couldNotCheck: 'Tidak bisa diperiksa',
      latencyNote:
        'Waktu hanya bermakna untuk jalan yang membuat permintaannya sendiri. Jalan yang memutar ulang pencarian tersimpan tampak jauh lebih cepat. Jumlah token dan biaya ikut diputar ulang, dan tetap valid.',
      f1Title: 'F1 untuk tiap verdict',
      f1Caption: (split: string) => `F1 untuk tiap verdict, ${split}`,
      binaryTitle: 'Verified melawan bukan Verified',
      binaryText:
        'Baseline B2 dan B3 hanya menjawab Verified atau Suspect, jadi semua sistem juga dibandingkan pada satu pertanyaan ini.',
      binaryCaption: (split: string) => `Verified melawan bukan Verified, ${split}`,
      precision: 'Precision',
      recall: 'Recall',
      f1: 'F1',
      accuracy: 'Akurasi',
      ablationTitle: 'Apa yang ditambahkan tiap bagian',
      ablationText:
        'Tiap baris mematikan satu bagian. Perubahannya diukur terhadap pipeline penuh pada referensi yang sama.',
      ablationCaption: (split: string) => `Ablation, ${split}`,
      change: 'Perubahan',
      syntheticTitle: 'Dengan dan tanpa referensi yang diubah',
      syntheticText:
        'Sebagian referensi sengaja diubah untuk pengujian. Berikut perbandingan yang sama dengan dan tanpa referensi itu.',
      syntheticCaption: (split: string) => `Dengan dan tanpa referensi yang diubah, ${split}`,
      altered: 'Referensi yang diubah',
      withAll: 'Semua referensi',
      withoutAltered: 'Tanpa yang diubah',
      kappaTitle: 'Kesepakatan antara dua orang yang melabeli referensi',
      kappaText: (kappa: string, n: number, observed: string, expected: string) =>
        `Kappa Cohen ${kappa} pada ${n} referensi (kesepakatan ${observed}, diharapkan karena kebetulan ${expected}).`,
      kappaSkipped: (n: number) => `${n} referensi tanpa dua label tidak diikutkan.`,
      kappaCaption: 'Pelabel 1 (baris) melawan pelabel 2 (kolom)',
      labeler1: 'Pelabel 1',
      notAvailable: 'n/a',
      systems: {
        cekkutip: 'CekKutip, pipeline penuh',
        b1_llm_only: 'B1: hanya model bahasa',
        b2_crossref_top1: 'B2: hasil teratas Crossref',
        b3_doi_check: 'B3: cek DOI',
      } as Record<string, string>,
      ablations: {
        a1: 'A1: tanpa abstain',
        a2: 'A2: tanpa OpenAlex',
        a3: 'A3: pembaca pola, bukan model',
        a4: 'A4: tanpa pengecekan penulis',
        a5: 'A5: tanpa Garuda',
        a6: 'A6: tanpa DOAJ',
        a7: 'A7: tanpa CORE',
      } as Record<string, string>,
    },
    metricsTitle: 'Yang akan kami laporkan',
    metricsTitleDone: 'Yang kami laporkan',
    metrics: [
      'Macro-F1 untuk empat verdict, dengan interval kepercayaan 95%.',
      'Precision, recall, dan F1 untuk tiap verdict.',
      'False accusation rate: seberapa sering sumber yang nyata atau tidak terindeks diberi Suspect atau Mismatch.',
      'Tingkat abstain: seberapa sering jawabannya Out-of-index.',
      'Waktu median per referensi, dan biaya per 1.000 referensi.',
      'Kesepakatan antara dua orang yang melabeli referensi (kappa Cohen).',
      'Hasil dengan dan tanpa referensi yang sengaja diubah untuk pengujian.',
    ],
  },
  about: {
    h1: 'Tentang CekKutip',
    lede: 'Pemeriksa referensi yang dibuat mahasiswa, untuk mahasiswa.',
    storyTitle: 'Mengapa kami membuatnya',
    story:
      'Asisten AI bisa menulis referensi yang tampak lengkap tetapi tidak mengarah ke mana pun, atau memuat penulis, tahun, atau jurnal yang salah. Kebanyakan pemeriksa hanya mengembalikan kecocokan atau skor. CekKutip menambahkan Mismatch, untuk karya nyata yang dikutip keliru, dan Out-of-index, untuk sumber yang tidak bisa dilihatnya.',
    teamTitle: 'Tim',
    supervisorTitle: 'Pembimbing',
    universityTitle: 'Kampus',
    competitionTitle: 'Lomba',
    competition:
      'Dibuat untuk Global Youth Invention and Innovation Fair (GYIIF) 2027 yang diselenggarakan IPB University. Engineering and Technology, jalur daring.',
    limitsTitle: 'Keterbatasan',
    limits: 'CekKutip tidak bisa melihat semuanya.',
    limitsLink: 'Lihat keterbatasan',
    contactTitle: 'Kontak dan kode',
    contactEmail: 'Email',
    github: 'Kode sumber di GitHub',
    demo: 'Demo langsung',
    servicesTitle: 'Layanan yang kami pakai',
    services: [
      {
        name: 'Crossref',
        url: 'https://www.crossref.org/',
        text: 'Metadata karya ilmiah, lewat DOI atau judul. Bila karya yang ditemukan tercatat di sana sebagai karya yang ditarik, sebuah catatan menyebutkannya. Datanya tidak lengkap, jadi tanpa catatan bukan berarti karya itu tidak ditarik.',
      },
      {
        name: 'doi.org',
        url: 'https://www.doi.org/',
        text: 'Ditanya hanya bila Crossref tidak punya record untuk sebuah DOI: lembaga mana yang mendaftarkan DOI itu. Yang dikirim hanya DOI-nya.',
      },
      {
        name: 'DataCite',
        url: 'https://datacite.org/',
        text: 'Metadata untuk DOI yang didaftarkan di DataCite, seperti arXiv dan Zenodo. Yang dikirim hanya DOI, atau DOI yang dibentuk dari ID arXiv.',
      },
      {
        name: 'OpenAlex',
        url: 'https://openalex.org/',
        text: 'Indeks kedua, dipakai bila Crossref tidak punya record yang cukup dekat. Sebuah catatan juga bisa menunjukkan bahwa OpenAlex mencatat karya itu sebagai karya yang ditarik. Datanya juga tidak lengkap.',
      },
      {
        name: 'Garuda',
        url: 'https://garuda.kemdiktisaintek.go.id/',
        text: 'Indeks nasional jurnal Indonesia. Ditanya sesudah Crossref dan OpenAlex, dan hanya untuk artikel jurnal yang tidak ada di keduanya. Yang dikirim hanya judulnya.',
      },
      {
        name: 'DOAJ',
        url: 'https://doaj.org/',
        text: 'Direktori jurnal akses terbuka. Ditanya sesudah Garuda, dan hanya untuk artikel jurnal yang tidak ada di Crossref, OpenAlex, dan Garuda. Yang dikirim hanya judulnya.',
      },
      {
        name: 'CORE',
        url: 'https://core.ac.uk/',
        text: 'Menghimpun isi repositori akses terbuka, termasuk repositori kampus. Ditanya hanya untuk skripsi, tesis, atau disertasi yang tidak ada di Crossref dan OpenAlex, dan hanya bila pengelola situs mengaktifkannya. Yang dikirim hanya judulnya. Data dari CORE berasal dari https://core.ac.uk/.',
      },
      {
        name: 'Google Gemini',
        url: 'https://ai.google.dev/',
        text: 'Membaca tiap referensi menjadi field. Tidak pernah memutuskan verdict.',
      },
    ],
  },
  privacy: {
    h1: 'Privasi',
    lede: 'Apa yang terjadi pada teks yang kamu tempel.',
    items: [
      'Secara bawaan, teks referensimu dikirim ke Google Gemini, hanya untuk membaca field: penulis, tahun, judul. Pilih "Jangan kirim teksku ke layanan AI" untuk menghindarinya. Hasilnya jadi kurang akurat.',
      'Google menyatakan bahwa konten yang dikirim lewat tier gratisnya dapat dipakai untuk meningkatkan produknya dan dibaca peninjau manusia.',
      'Judul, penulis, dan DOI yang dibaca dari referensimu dikirim ke Crossref dan OpenAlex, serta ke DataCite bila perlu (untuk sebuah DOI, atau DOI yang dibentuk dari ID arXiv), untuk mencari karyanya. Judul yang tidak ditemukan cukup dekat oleh kedua layanan pertama dikirim juga, sendirian, ke Garuda, indeks nasional jurnal Indonesia. Untuk artikel jurnal yang masih belum ditemukan, judulnya dikirim juga, sendirian, ke DOAJ, direktori jurnal akses terbuka. Untuk skripsi, tesis, atau disertasi yang tidak ditemukan kedua layanan pertama, judulnya dikirim, sendirian, ke CORE, yang menghimpun repositori akses terbuka. CORE hanya ditanya bila pengelola situs mengaktifkannya.',
      'Kalau kamu menambahkan kunci Gemini sendiri, kunci itu tetap di browsermu. Kunci dikirim pada setiap pemeriksaan, hanya dipakai untuk meminta Google membaca referensimu, dan tidak pernah disimpan atau dicatat di log. Ekstensi browser membaginya dengan situs di perangkatmu.',
      'Berkas .txt atau .bib yang kamu pilih atau lepas di halaman dibaca di browsermu, seperti teks yang ditempel. Tidak ada yang dikirim sampai kamu memilih Periksa referensi.',
      'Server kami tidak menyimpan teksmu. Log kami hanya berisi id permintaan, jumlah referensi, waktu proses, dan kode galat.',
      'Kami mengikuti prinsip Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi: mengumpulkan seperlunya, memakainya untuk satu tujuan, dan tidak menyimpan yang tidak dibutuhkan. Ini gambaran cara kami bekerja, bukan pernyataan kepatuhan hukum.',
      'Jangan menempelkan informasi sensitif atau data pribadi. Daftar pustaka tidak membutuhkannya.',
    ],
    formatItem:
      'Halaman Format menulis ulang referensimu di browsermu dengan aturan tetap. Tidak ada model bahasa yang membacanya, dan tidak ada yang kamu tempel di sana dikirim ke kami atau ke layanan mana pun.',
    googleTerms: 'Baca ketentuan Google untuk Gemini API',
  },
  results: {
    progress: (n: number, total: number) => `${n} dari ${total} diperiksa`,
    checking: 'Memeriksa',
    filterLabel: 'Tampilkan hasil',
    all: 'Semua',
    showDetails: (n: number) => `Tampilkan rincian referensi ${n}`,
    hideDetails: (n: number) => `Sembunyikan rincian referensi ${n}`,
    exportCsv: 'Ekspor CSV',
    copyReport: 'Salin laporan',
    copied: 'Tersalin',
    copyFailed: 'Tidak bisa menyalin. Pilih teksnya lalu salin secara manual.',
    noneInFilter: 'Tidak ada referensi dengan hasil ini.',
    finished: (total: number) => `Pemeriksaan selesai. ${total} referensi diperiksa.`,
    barLabel: 'Hasil menurut verdict',
    notesLabel: 'Catatan',
    numbers: (nums: number[]) =>
      nums.length === 1
        ? `no. ${nums[0]}`
        : `no. ${nums.slice(0, -1).join(', ')} dan ${nums[nums.length - 1]}`,
    detailPart: (field: 'volume' | 'issue' | 'pages', cited: string, found: string) =>
      `${{ volume: 'volume', issue: 'nomor', pages: 'halaman' }[field]}: tertulis ${cited}, record mencatat ${found}`,
    retractionDetail: (date: string | null, noticeDoi: string | null) => {
      const parts = [
        date !== null ? `dicatat ${date}` : null,
        noticeDoi !== null ? `pemberitahuan ${noticeDoi}` : null,
      ].filter((p): p is string => p !== null)
      return parts.length === 0 ? '' : ` (${parts.join('; ')})`
    },
    printFiltered: 'Hanya menampilkan hasil {verdict}: {shown} dari {total}.',
    aiIssue: {
      rejectedOwn:
        'Google tidak menerima kunci Gemini-mu, jadi pembaca tanpa AI yang dipakai. Periksa kuncinya.',
      quotaOwn:
        'Kunci Gemini-mu mencapai batas pemakaian, jadi pembaca tanpa AI membaca sebagian referensi.',
      rejectedShared:
        'Pembaca AI bersama sedang tidak tersedia, jadi pembaca tanpa AI yang dipakai. Kamu bisa menambahkan kunci Gemini gratismu sendiri.',
      quotaShared:
        'Pembaca AI bersama mencapai batas hariannya, jadi pembaca tanpa AI membaca sebagian referensi. Tambahkan kunci Gemini gratismu sendiri untuk tetap memakai AI.',
    },
  },
  evidence: {
    caption: (n: number) => `Referensi ${n} dibandingkan dengan record`,
    asCited: 'Seperti ditulis',
    recordFound: 'Record ditemukan ({source})',
    recordNone: 'Record ditemukan',
    status: 'Status',
    field: 'Field',
    noRecord: 'Tidak ada record yang ditampilkan, karena tidak ada yang cukup dekat.',
    openRecord: 'Buka record',
    scholar: 'Cari di Google Scholar',
    opensNewTab: 'terbuka di tab baru',
    nextStep: 'Langkah berikutnya',
    next: {
      verified:
        'Tidak ada yang perlu diperbaiki. Tetap baca sumbernya sebelum kamu mengandalkannya.',
      mismatch: 'Buka record-nya lalu perbaiki detail yang kamu tulis.',
      suspect: 'Cari secara manual. Kalau tidak ketemu, jangan pertahankan di daftar pustakamu.',
      out_of_index:
        'Periksa manual: cari judulnya, atau tanya perpustakaan atau repositori kampusmu.',
      check_failed: 'Periksa lagi referensi ini sebentar lagi.',
    },
    details: 'Rincian',
    titleScore: 'Kemiripan judul',
    authorsScore: 'Penulis yang ditemukan',
    yearDiff: 'Selisih tahun',
    venueScore: 'Kemiripan venue',
    notCompared: 'tidak dibandingkan',
    readBy: 'Field dibaca oleh',
    readers: { llm: 'model bahasa', regex: 'pembaca pola, tanpa AI' },
    reasonCodes: 'Kode alasan',
    sourceType: 'Dibaca sebagai',
  },
  corrected: {
    title: 'Referensi yang dikoreksi (APA 7)',
    note: 'Ditulis dari record dengan aturan tetap, bukan oleh model bahasa. Cocokkan dengan sumbernya, lalu miringkan nama jurnal dan volume, dan tulis judul artikel dengan huruf kapital hanya di awal kalimat (sentence case).',
    copy: 'Salin referensi',
    copied: 'Tersalin',
    copyFailed: 'Tidak bisa menyalin. Pilih teksnya lalu salin secara manual.',
  },
  sources: {
    crossref: 'Crossref',
    openalex: 'OpenAlex',
    datacite: 'DataCite',
    garuda: 'Garuda',
    doaj: 'DOAJ',
    core: 'CORE',
  },
  types: {
    journal_article: 'artikel jurnal',
    book: 'buku',
    book_chapter: 'bab buku',
    conference_paper: 'makalah konferensi',
    thesis: 'skripsi atau tesis',
    report: 'laporan',
    web_page: 'halaman web',
    other: 'sumber jenis lain',
  },
  errors: {
    title: 'Pemeriksaan tidak selesai',
    generic: 'Ada masalah di sisi kami. Teksmu tidak disimpan. Coba lagi sebentar lagi.',
    network:
      'Kami tidak bisa menghubungi server. Teksmu tidak disimpan. Periksa koneksimu lalu coba lagi.',
    incomplete: 'Pemeriksaan berhenti sebelum selesai. Hasil yang tampil belum lengkap. Coba lagi.',
    rate_limited:
      'Kamu sudah mencapai batas pemeriksaan untuk saat ini. Tunggu beberapa menit lalu coba lagi.',
    too_many_references:
      'Kamu bisa memeriksa paling banyak {max} referensi sekaligus. Bagi daftarmu lalu periksa per bagian.',
    reference_too_long:
      'Referensi {n} lebih panjang dari {max} karakter. Pendekkan, atau pastikan itu memang satu referensi.',
    no_references: 'Tempel paling sedikit satu referensi untuk diperiksa.',
    invalid_api_key:
      'Kunci Gemini tampak tidak benar. Buka "Pakai kunci API Gemini milikmu" untuk memeriksa atau menghapusnya.',
    tryAgain: 'Coba lagi',
  },
  workbench: {
    aiUnavailable:
      'Pembaca AI belum dipasang di server ini. Pembaca tanpa AI di server kami dipakai sebagai gantinya. Kami tidak menyimpan teksmu.',
    shortcut: 'Ctrl+Enter',
    checkingButton: 'Memeriksa',
  },
  apiKey: {
    summary: 'Pakai kunci API Gemini milikmu (opsional)',
    intro:
      'Pembaca AI memakai kunci Gemini bersama milik situs ini, yang punya batas harian. Tambahkan kunci gratismu sendiri untuk memakai batasmu sendiri.',
    label: 'Kunci API Gemini',
    show: 'Tampilkan kunci',
    save: 'Simpan kunci',
    remove: 'Hapus kunci',
    getKey: 'Dapatkan kunci gratis dari Google AI Studio',
    statusNone: 'Belum ada kunci tersimpan. Pembaca bersama dipakai.',
    statusSet: 'Memakai kuncimu: {masked}',
    saved: 'Kunci disimpan di browser ini.',
    removed: 'Kunci dihapus. Pembaca bersama dipakai.',
    invalid: 'Itu tidak tampak seperti kunci API Gemini. Periksa lalu coba lagi.',
    privacy:
      'Kunci tetap di browsermu. Kunci dikirim pada setiap pemeriksaan, hanya dipakai untuk meminta Google membaca referensimu, dan tidak pernah disimpan atau dicatat di log.',
    linked:
      'Ekstensi browser CekKutip terhubung. Kunci yang disimpan di sini juga muncul di ekstensi.',
  },
  extension: {
    openSite: 'Buka situs CekKutip',
    keyNote: 'Situs CekKutip memakai kunci ini juga, setelah dibuka di browser ini.',
    menuTitle: 'Periksa teks terpilih dengan CekKutip',
    autoFillLabel: 'Isi kotak saat aku memilih teks di halaman',
    autoFillHint:
      'Browser akan meminta izin untuk membaca teks yang kamu pilih di situs web. Tidak ada yang dikirim sampai kamu menekan Periksa referensi.',
    autoFillOn: 'Nyala. Pilih kalimat di sebuah halaman dan teksnya muncul di kotak.',
    autoFillDenied: 'Izin tidak diberikan, jadi pengaturan ini tetap mati.',
    liveOffer: 'Dipilih di halaman. Ada teksmu sendiri di kotak, jadi tetap dipertahankan:',
    liveAdd: 'Tambahkan ke kotak',
    liveReplace: 'Ganti isi kotak',
    liveIgnore: 'Abaikan',
  },
  extensionPage: {
    h1: 'Ekstensi browser',
    lede: 'Periksa referensi dari halaman web mana pun, di panel samping di sebelahnya. Pemeriksaannya sama dengan situs ini.',
    getTitle: 'Ambil ekstensinya',
    download: 'Unduh ekstensi (.zip)',
    getNote:
      'Gratis, tanpa akun. Berjalan di Chrome dan Edge versi 127 atau lebih baru. Belum ada di toko ekstensi, jadi dipasang dari berkas ini.',
    installTitle: 'Cara memasang',
    installSteps: [
      {
        name: 'Unduh dan ekstrak',
        text: 'Ekstrak berkasnya ke folder yang akan kamu simpan. Browser membaca ekstensi dari folder itu, jadi jangan dihapus.',
      },
      {
        name: 'Buka halaman ekstensi',
        text: 'Buka `chrome://extensions` (di Edge, `edge://extensions`) lalu nyalakan Developer mode.',
      },
      {
        name: 'Muat foldernya',
        text: 'Tekan Load unpacked lalu pilih folder yang langsung berisi `manifest.json`.',
      },
      {
        name: 'Sematkan',
        text: 'Klik ikon kepingan puzzle di samping bilah alamat, lalu pin di samping CekKutip.',
      },
    ],
    installNote: 'Chrome mungkin memperingatkan soal ekstensi mode pengembang. Boleh ditutup.',
    useTitle: 'Cara memakai',
    useItems: [
      'Klik ikon CekKutip. Panel samping terbuka dan tetap terbuka saat kamu menjelajah. Tempel referensimu lalu tekan Periksa referensi.',
      'Atau pilih teks di halaman, klik kanan, lalu pilih "{menu}".',
      'Supaya kotak terisi sendiri, nyalakan "{autofill}" di bagian atas panel. Teksmu sendiri tidak pernah diganti.',
      'Kunci Gemini yang kamu tambahkan di sini atau di situs dibagi antara keduanya, di browser yang sama.',
    ],
    accessTitle: 'Apa yang bisa diakses',
    accessItems: [
      'Hanya situs ini, sampai kamu menyalakan "{autofill}". Ekstensi tidak bisa membaca halaman lain, tab, riwayat, atau cookie.',
      'Saat pengaturan itu nyala, ekstensi hanya membaca teks yang kamu pilih, tidak pernah kolom formulir, lalu memasukkannya ke kotak. Kalau dimatikan, izinnya dicabut.',
      'Kunci Gemini-mu tetap di perangkatmu. Referensi yang kamu periksa dikirim ke server kami, yang tidak menyimpan atau mencatatnya di log.',
    ],
    privacyLink: 'Baca rincian privasi',
    sourceLink: 'Baca kode sumber ekstensi di GitHub',
    updateTitle: 'Memperbarui atau menghapus',
    updateItems: [
      'Untuk memperbarui, unduh berkas barunya, ekstrak ke folder yang sama, lalu tekan ikon muat ulang di kartu CekKutip.',
      'Untuk menghapus, tekan Remove (Hapus) di kartu CekKutip, lalu hapus foldernya.',
    ],
  },
  upload: {
    button: 'Unggah .txt atau .bib',
    hint: 'Dibaca di browsermu, tidak diunggah. Sampai {max} KB. Kamu juga bisa menjatuhkan berkas ke halaman ini.',
    dropTitle: 'Lepas untuk menambahkan ke daftarmu',
    dropHint: 'Berkas .txt atau .bib, dibaca di browsermu',
    failed: (name: string, reason: string) => `${name}: ${reason}`,
    ignored: (n: number, max: number) =>
      `Hanya ${max} berkas pertama yang dibaca. ${n} berkas lain tidak diikutkan.`,
    added: (n: number, name: string) => `${n} referensi ditambahkan dari ${name}.`,
    skipped: (n: number) => `${n} entri tanpa judul tidak diikutkan.`,
    errors: {
      too_large: 'Berkas itu lebih besar dari {max} KB. Pecah dulu, lalu unggah sebagian-sebagian.',
      unsupported: 'Hanya berkas .txt dan .bib yang didukung.',
      empty: 'Tidak ada referensi yang ditemukan di berkas itu.',
      unreadable: 'Berkas itu tidak bisa dibaca sebagai teks.',
    },
  },
  format: {
    h1: 'Perbaiki penulisan referensi',
    lede: 'Tempel referensimu, pilih gaya, lalu tiap artikel jurnal ditulis seperti yang diminta gaya itu. Semuanya jalan di browsermu: tidak ada yang dikirim.',
    inputLabel: 'Referensi',
    styleLegend: 'Gaya',
    styles: { apa: 'APA 7', ieee: 'IEEE', harvard: 'Harvard' },
    styleNote: {
      apa: 'APA edisi ke-7, seperti yang ditulis situs APA Style. Nama jurnal dan volume dicetak miring.',
      ieee: 'IEEE, bernomor menurut urutan yang kamu berikan. Inisial ditulis sebelum nama keluarga.',
      harvard:
        'Harvard dengan pola Cite Them Right, seperti di panduan universitas, misalnya panduan Open University. Harvard berbeda dari satu universitas ke universitas lain: periksa panduan kampusmu.',
    },
    sortLabel: 'Urutkan menurut penulis pertama (A sampai Z)',
    sortHint: 'Daftar APA dan Harvard disusun menurut abjad.',
    ieeeOrder: 'Daftar IEEE diberi nomor menurut urutan yang kamu berikan.',
    sentenceLabel: 'Ubah judul menjadi huruf kecil (sentence case)',
    sentenceHint:
      'Huruf kapital hanya untuk kata pertama dan singkatan. Nama orang dan tempat ikut dikecilkan, jadi periksa lagi sesudahnya.',
    example: 'Coba contoh',
    clear: 'Hapus',
    privacy:
      'Referensimu ditulis ulang di browser ini dengan aturan tetap. Tidak ada model bahasa yang membacanya dan tidak ada yang dikirim ke server kami.',
    resultsTitle: 'Hasil',
    empty: 'Tempel referensi di sebelah kiri. Daftar yang sudah ditulis ulang muncul di sini.',
    summary: (n: number, changed: number, same: number, kept: number) =>
      `${n} referensi: ${changed} ditulis ulang, ${same} sudah sesuai, ${kept} dibiarkan seperti yang ditulis.`,
    copyAll: 'Salin semua, dengan huruf miring',
    copyAllPlain: 'Salin semua, teks biasa',
    copyOne: 'Salin',
    copyOneLabel: (n: number) => `Salin referensi ${n}`,
    copied: 'Tersalin',
    copyFailed: 'Tidak bisa menyalin. Pilih teksnya lalu salin sendiri.',
    reference: (n: number) => `Referensi ${n}`,
    asWritten: 'Seperti yang ditulis',
    inStyle: (style: string) => `Dalam ${style}`,
    status: {
      changed: 'Ditulis ulang',
      same: (style: string) => `Sudah sesuai ${style}`,
      not_rewritten: 'Dibiarkan seperti yang ditulis',
    },
    whatChanged: 'Yang berubah',
    fields: {
      authors: 'Penulis',
      year: 'Tahun',
      title: 'Judul',
      source: 'Jurnal dan halaman',
      doi: 'DOI atau tautan',
    },
    nothing: 'kosong',
    noPart: 'bukan bagian tersendiri',
    arrow: 'menjadi',
    reasons: {
      not_journal_article:
        'Ini bukan artikel jurnal yang bisa dibaca (mungkin buku, skripsi, laman web, atau makalah konferensi), jadi dibiarkan seperti yang ditulis. Hanya nomor daftar dan bentuk DOI yang dirapikan. Periksa dengan pedoman gayamu.',
      unreadable:
        'Penulis, tahun, judul, atau jurnalnya tidak bisa dibaca, jadi dibiarkan seperti yang ditulis. Periksa secara manual.',
    },
    notesTitle: 'Periksa secara manual',
    notes: {
      names_uncertain:
        'Urutan beberapa nama ditebak: kata terakhir dianggap nama keluarga. Periksa nama-namanya.',
      et_al_kept:
        'Teksnya menulis "et al." dan penulis lain tidak ada di dalamnya. Tambahkan dari sumbernya bila gayamu menuliskan semua penulis.',
      authors_shortened: (style: string): string =>
        style === 'IEEE'
          ? 'IEEE menulis penulis pertama dan "et al." bila penulisnya lebih dari enam, jadi nama lainnya tidak ditulis.'
          : style === 'APA 7'
            ? 'APA 7 menulis 19 penulis pertama, lalu "...", lalu penulis terakhir, bila penulisnya 21 atau lebih.'
            : 'Sebagian penulis tidak ditulis.',
      article_number_assumed:
        'Satu nomor halaman dengan lima angka atau lebih, atau yang diawali huruf, dibaca sebagai nomor artikel. Periksa lagi.',
      title_case: (style: string) =>
        `Judulnya memakai huruf kapital di hampir setiap kata. ${style} meminta huruf kapital hanya untuk kata pertama, nama diri, dan singkatan. Judul dibiarkan seperti yang ditulis, karena nama diri tidak bisa dibedakan dari kata lain. Nyalakan "Ubah judul menjadi huruf kecil" untuk mengubahnya, lalu periksa nama diri.`,
      sentence_case_applied:
        'Judul diubah menjadi huruf kecil (sentence case). Nama orang dan tempat ikut dikecilkan: tulis lagi dengan huruf kapital bila perlu.',
      ieee_journal_abbreviation:
        'IEEE menyingkat nama jurnal (misalnya "Sci. Rep."). Di sini nama jurnal ditulis lengkap. Singkat dengan daftar IEEE bila jurnalmu memintanya.',
    },
    bib: {
      title: 'BibTeX',
      fileTitle: (name: string, n: number) => `${name}: ${n} entri`,
      summary: (fixed: number, flagged: number) =>
        `${fixed} perbaikan dibuat, ${flagged} perlu diperiksa secara manual.`,
      nothingToFix: 'Tidak ada yang perlu diperbaiki. Berkasnya tetap seperti semula.',
      keepsNote:
        'Kunci sitasi, komentar, urutan, dan jarak di berkasmu dipertahankan. Hanya perbaikan yang tercantum di bawah yang dibuat, di dalam teks berkasmu.',
      switchesTitle: 'Kebiasaan yang diandalkan sebagian gaya',
      switchesNote: 'Keduanya mati, jadi berkas tetap seperti yang kamu tulis.',
      monthLabel: 'Tulis bulan di field tersendiri',
      monthHint: (n: number) =>
        n === 0
          ? 'Tidak ada entri yang menulis bulan di dalam year.'
          : `${n} entri menulis bulan di dalam year, seperti "Sep. 2025". Gaya ieeetr hanya menampilkan bulan bila ditulis di sana. Nyalakan ini untuk memberinya field month.`,
      copiesLabel: 'Hapus url dan note yang hanya mengulang DOI',
      copiesHint: (n: number) =>
        n === 0
          ? 'Tidak ada entri yang mengulang DOI-nya di url atau note.'
          : `${n} entri mengulang DOI di url atau note. Sebagian gaya mencetak DOI dari sana. Nyalakan ini untuk menghapus salinannya.`,
      download: 'Unduh .bib yang sudah dibersihkan',
      fixesTitle: (n: number) => `Yang diperbaiki (${n})`,
      flagsTitle: (n: number) => `Perlu diperiksa secara manual (${n})`,
      removed: 'dihapus',
      becomes: 'menjadi',
      rules: {
        journal_period: 'Titik setelah tanda kurung tutup pada nama jurnal dihapus.',
        doi_prefix: 'DOI ditulis tanpa tautan di depannya.',
        pages_dash: 'Rentang halaman ditulis dengan dua tanda hubung.',
        et_al: '"et al." ditulis sebagai "and others".',
        year_period: 'Tahun ditulis sebagai angka.',
        month_from_year: 'Bulan dipindahkan dari year ke field tersendiri.',
        drop_url_copy: 'url dihapus: isinya hanya mengulang DOI.',
        drop_note_copy: 'note dihapus: isinya hanya mengulang DOI.',
      },
      flags: {
        no_key: (_detail: string): string => 'Entri ini tidak punya kunci sitasi.',
        duplicate_key: (_detail: string): string => 'Kunci sitasi ini dipakai oleh entri sebelumnya.',
        author_one_name: (_detail: string): string =>
          'Penulisnya ditulis sebagai satu nama (kurung kurawal ganda), jadi BibTeX mencetaknya sebagai satu penulis. Tulis tiap penulis sendiri-sendiri, dipisah "and".',
        duplicate_work: (other: string): string => `Tampaknya karya yang sama dengan ${other}.`,
        looks_like_preprint: (journal: string): string =>
          `Ini @article, tetapi jurnalnya "${journal}", sebuah server preprint. Entri @misc mungkin lebih cocok.`,
        looks_like_proceedings: (journal: string): string =>
          `Ini @article, tetapi jurnalnya "${journal}", yang terbaca sebagai konferensi. Entri @inproceedings mungkin lebih cocok.`,
        number_zero: (_detail: string): string => 'Nomor terbitannya 0.',
        future_date: (date: string): string => `Tanggal ${date} belum terjadi.`,
        missing_field: (fields: string): string => `Yang belum ada untuk jenis entri ini: ${fields}.`,
      },
      newTitle: '.bib baru dari referensi ini',
      newSummary: (entries: number, kept: number) =>
        `${entries} entri untuk artikel jurnal yang bisa dibaca${kept > 0 ? `. ${kept} referensi yang tidak bisa dijadikan entri tetap ada di berkas sebagai komentar` : ''}.`,
      newNote:
        'Kunci dibuat dari penulis pertama dan tahun. Periksa dulu sebelum berkasnya dipakai di dokumen.',
      nothingToWrite:
        'Tidak ada referensi yang bisa dibaca sebagai artikel jurnal, jadi tidak ada entri yang ditulis.',
      downloadNew: 'Unduh sebagai .bib',
      preview: 'Pratinjau',
      previewLabel: 'Berkas .bib yang akan diunduh',
      loadedNote:
        'Daftarnya berasal dari berkas yang kamu muat. Untuk membuat .bib dari referensi yang ditempel, hapus berkasnya dulu.',
      header:
        '% Dibuat oleh CekKutip dari referensi yang ditempel sebagai teks. Kuncinya dibuat otomatis: periksa dulu sebelum berkas ini dipakai.',
      keptHeader: '% Referensi ini tidak bisa dijadikan entri:',
    },
  },
  split: {
    summary: (n: number) => `Periksa cara daftarmu dipecah (${n})`,
    hint: 'Tiap butir diperiksa sebagai satu referensi. Gabungkan atau ubah yang terpotong di tempat yang salah.',
    item: (n: number) => `Referensi ${n}`,
    merge: 'Gabung dengan sebelumnya',
    mergeLabel: (n: number) => `Gabungkan referensi ${n} dengan referensi ${n - 1}`,
    edit: 'Ubah',
    editLabel: (n: number) => `Ubah referensi ${n}`,
    editHint: 'Beri satu baris kosong di antara referensi. Kosongkan teks untuk menghapusnya.',
    apply: 'Terapkan',
    cancel: 'Batal',
    merged: (n: number, total: number) =>
      `Referensi ${n} digabung ke referensi ${n - 1}. ${total} terdeteksi.`,
    updated: (total: number) => `Referensi diubah. ${total} terdeteksi.`,
  },
  report: {
    title: 'Pemeriksaan referensi CekKutip',
    record: 'Record',
    totals:
      'Total {total}. Verified {verified}. Mismatch {mismatch}. Suspect {suspect}. Out-of-index {outOfIndex}. Tidak bisa diperiksa {checkFailed}.',
    tool: 'CekKutip {version}. Ambang: judul {tauT}, penulis {tauA}, judul rendah {tauL}, venue {tauV}.',
    filename: 'laporan-cekkutip',
  },
  notFound: {
    h1: 'Halaman tidak ditemukan',
    text: 'Halaman ini tidak ada. Kembali ke pemeriksa.',
    link: 'Ke pemeriksa',
  },
  dev: {
    todoBanner:
      'Masih ada placeholder di site.config.ts. Build produksi akan gagal sampai semuanya diisi:',
  },
}
