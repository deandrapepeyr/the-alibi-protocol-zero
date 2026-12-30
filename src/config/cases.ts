export type WordCategory =
  | 'scene'
  | 'words'
  | 'food'
  | 'drink'
  | 'hangout'
  | 'entertainment'
  | 'activity'
  | 'transport'
  | 'gadget'
  | 'fashion'
  | 'all';

export type ConcreteWordCategory = Exclude<WordCategory, 'all' | 'words'>;

export interface WordPairCase {
  id: string;
  code: string;
  category: ConcreteWordCategory;
  crewWord: string;
  saboteurWord: string;
  prompts: string[];
  crewClues: string[];
  saboteurClues: string[];
  introText: string;
}

export const CATEGORY_LABELS: Record<WordCategory, string> = {
  scene: 'SCENE ALIBI',
  words: 'KATA CLUSTER',
  food: 'MAKANAN',
  drink: 'MINUMAN',
  hangout: 'TEMPAT HANGOUT',
  entertainment: 'TONTONAN',
  activity: 'AKTIVITAS',
  transport: 'TRANSPORTASI',
  gadget: 'GADGET',
  fashion: 'FASHION',
  all: 'SEMUA (ACAK)',
};

export function isSceneCase(wordPair: WordPairCase): boolean {
  return wordPair.category === 'scene';
}

const DEFAULT_INTRO_TEXT =
  'Satu kata rahasia telah dibagikan ke tiap kursi. Impostor hanya tahu kategorinya tanpa tahu kata aslinya. Uji alibi mereka sebelum malam berakhir.';

const SCENE_INTRO_TEXT =
  'Satu scene rahasia telah dibagikan ke tiap kursi. Impostor hanya tahu lokasinya tanpa tahu kejadiannya. Uji alibi mereka sebelum malam berakhir.';

const USED_CASES_STORAGE_KEY = 'alibi_used_case_ids_v2';
const USED_WORDS_STORAGE_KEY = 'alibi_used_words_v1';
const USED_EVENTS_STORAGE_KEY = 'alibi_used_events_v1';
const USED_LOCATIONS_STORAGE_KEY = 'alibi_used_locations_v1';

function loadStringListFromStorage(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

function saveStringListToStorage(key: string, items: string[], maxKeep = 500): void {
  try {
    localStorage.setItem(key, JSON.stringify(items.slice(-maxKeep)));
  } catch {
    // ignore storage errors
  }
}

export function loadPersistedUsedWords(): string[] {
  return loadStringListFromStorage(USED_WORDS_STORAGE_KEY);
}

export function savePersistedUsedWords(words: string[]): void {
  saveStringListToStorage(USED_WORDS_STORAGE_KEY, words, 300);
}

export function loadPersistedUsedEvents(): string[] {
  return loadStringListFromStorage(USED_EVENTS_STORAGE_KEY);
}

export function savePersistedUsedEvents(events: string[]): void {
  saveStringListToStorage(USED_EVENTS_STORAGE_KEY, events, 200);
}

export function loadPersistedUsedLocations(): string[] {
  return loadStringListFromStorage(USED_LOCATIONS_STORAGE_KEY);
}

export function savePersistedUsedLocations(locations: string[]): void {
  saveStringListToStorage(USED_LOCATIONS_STORAGE_KEY, locations, 200);
}

function clampIndex(n: number, max: number): number {
  if (!Number.isFinite(n) || max <= 0) return 0;
  return ((Math.floor(n) % max) + max) % max;
}

export function loadPersistedUsedCaseIds(): string[] {
  try {
    const raw = localStorage.getItem(USED_CASES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

export function persistUsedCaseId(caseId: string, maxKeep = 500): void {
  try {
    const current = loadPersistedUsedCaseIds().filter((id) => id !== caseId);
    const next = [...current, caseId].slice(-maxKeep);
    localStorage.setItem(USED_CASES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

/* ============================================================================
 * 1. WORD CLUSTER GENERATOR
 * Tambah kata baru kapan saja di array `words` — semua pasangan terakit otomatis!
 * ============================================================================ */

export interface WordCluster {
  id:
    | 'food'
    | 'drink'
    | 'hangout'
    | 'entertainment'
    | 'activity'
    | 'transport'
    | 'gadget'
    | 'fashion';
  label: string;
  words: string[];
  questions: string[];
}

export const WORD_CLUSTERS: WordCluster[] = [
  {
    id: 'food',
    label: 'Makanan',
    words: [
      'Nasi Goreng',
      'Mie Goreng',
      'Bakso',
      'Seblak',
      'Sate Ayam',
      'Martabak Manis',
      'Ayam Geprek',
      'Ramen',
      'Sushi',
      'Dimsum',
      'Nasi Padang',
      'Soto Ayam',
      'Pisang Goreng',
      'Bubur Ayam',
      'Indomie Rebus',
      'Rendang',
    ],
    questions: [
      'Paling pas dimakan jam berapa atau pas suasana gimana?',
      'Biasanya kamu beli atau pesan makanan ini di mana?',
      'Satu kata yang paling menggambarkan rasanya?',
      'Lebih sering dimakan sendirian atau rame-rame?',
      'Topping atau pelengkap wajib biar makin nikmat?',
      'Cara paling enak makan ini (pakai sendok, tangan, atau sumpit)?',
      'Kalau lagi tanggal tua, makanan ini masih masuk pilihan nggak?',
      'Paling enak dimakan pas masih panas atau biasa aja?',
    ],
  },
  {
    id: 'drink',
    label: 'Minuman',
    words: [
      'Kopi Susu',
      'Matcha Latte',
      'Thai Tea',
      'Cokelat Panas',
      'Es Teh Manis',
      'Boba Brown Sugar',
      'Jus Alpukat',
      'Es Jeruk',
      'Americano',
      'Air Kelapa',
      'Susu Stroberi',
      'Lemon Tea',
      'Es Cendol',
      'Wedang Jahe',
    ],
    questions: [
      'Paling pas diminum jam berapa atau pas cuaca gimana?',
      'Biasanya kamu pesan minuman ini pakai es atau hangat?',
      'Satu kata yang paling menggambarkan rasanya?',
      'Biasanya kamu beli minuman ini di mana?',
      'Level manis favorit kamu buat minuman ini gimana?',
      'Makanan paling cocok buat nemenin minuman ini apa?',
      'Hal yang paling bikin nagih dari minuman ini?',
      'Biasanya kamu minum ini pas lagi santai atau kerja/nugas?',
    ],
  },
  {
    id: 'hangout',
    label: 'Tempat Hangout',
    words: [
      'Bioskop',
      'Warkop',
      'Kafe 24 Jam',
      'Mal',
      'Rooftop',
      'Karaoke',
      'Bowling',
      'Billiard',
      'Pantai',
      'Pasar Malam',
      'Taman Kota',
      'Food Court',
      'Warnet',
      'Angkringan',
      'Museum',
      'Arcade',
    ],
    questions: [
      'Paling enak datang ke tempat ini jam berapa?',
      'Outfit apa yang paling nyaman dipakai ke sini?',
      'Hal yang paling bikin males kalau tempat ini lagi rame?',
      'Lebih asik ke sini bareng siapa?',
      'Suara atau suasana paling khas di tempat ini?',
      'Biasanya kamu betah berapa jam di sini?',
      'Hal pertama yang langsung kamu cari begitu sampai sini?',
      'Budget standar kalau main ke sini biasanya berapa?',
    ],
  },
  {
    id: 'entertainment',
    label: 'Tontonan',
    words: [
      'Anime',
      'K-Drama',
      'Film Horor',
      'Film Action',
      'Stand-Up Comedy',
      'Reality Show',
      'Sitkom',
      'Dokumenter',
      'Kartun',
      'Film Romantis',
      'Film Sci-Fi',
      'Serial Detektif',
      'Siaran Bola',
      'Live Streaming',
    ],
    questions: [
      'Biasanya kamu nonton ini pas lagi suasana gimana?',
      'Lebih seru ditonton sendirian atau rame-rame?',
      'Hal paling khas yang bikin orang betah nonton ini?',
      'Satu kata yang paling menggambarkan vibe tontonan ini?',
      'Kapan waktu paling sering kamu nonton ini?',
      'Reaksi spontan kamu pas lagi adegan seru-serunya?',
      'Camilan paling cocok buat nemenin nonton ini apa?',
      'Biasanya kamu nonton ini di HP, laptop, atau TV?',
    ],
  },
  {
    id: 'activity',
    label: 'Aktivitas',
    words: [
      'Gym',
      'Lari Pagi',
      'Main Game',
      'Nonton Maraton',
      'Tidur Siang',
      'Begadang',
      'Masak Sendiri',
      'Belanja Online',
      'Berenang',
      'Bersepeda',
      'Scroll Medsos',
      'Beres-beres Kamar',
      'Dengerin Musik',
      'Badminton',
      'Futsal',
      'Nugas Mepet Deadline',
    ],
    questions: [
      'Biasanya kamu lakuin aktivitas ini di jam berapa?',
      'Perlengkapan atau barang wajib sebelum mulai ini?',
      'Hal yang paling sering bikin rencana ini gagal?',
      'Perasaan kamu setelah selesai ngelakuin ini?',
      'Lebih sering dilakuin sendiri atau bareng orang lain?',
      'Biasanya ngabisin berapa jam sekali jalan?',
      'Seberapa sering kamu ngelakuin ini dalam seminggu?',
      'Alasan klasik kamu buat menunda aktivitas ini?',
    ],
  },
  {
    id: 'transport',
    label: 'Transportasi',
    words: [
      'Pesawat',
      'Kereta Api',
      'Ojek Online',
      'KRL Commuter',
      'Kapal Feri',
      'Bus Malam',
      'MRT',
      'Taksi',
      'Angkot',
      'Sepeda Motor',
      'Mobil Pribadi',
      'Becak',
    ],
    questions: [
      'Biasanya kamu naik transportasi ini buat perjalanan apa?',
      'Hal yang paling bikin bete pas lagi naik ini?',
      'Posisi duduk favorit kamu kalau naik ini di mana?',
      'Barang wajib yang biasa kamu siapin sebelum naik ini?',
      'Suasana paling khas di dalam atau saat naik transportasi ini?',
      'Lebih enak naik ini sendirian atau bareng teman?',
      'Seberapa sering kamu pakai transportasi ini?',
      'Hal pertama yang kamu lakuin begitu sampai tujuan?',
    ],
  },
  {
    id: 'gadget',
    label: 'Gadget',
    words: [
      'Smartphone',
      'Laptop',
      'Earphone',
      'Powerbank',
      'Smartwatch',
      'Kamera',
      'Tablet',
      'Konsol Game',
      'Speaker Bluetooth',
      'Keyboard',
      'Mouse',
      'Charger',
    ],
    questions: [
      'Seberapa panik kamu kalau gadget ini tiba-tiba hilang atau rusak?',
      'Biasanya gadget ini kamu simpan atau taruh di mana?',
      'Kapan waktu paling sering kamu pakai gadget ini?',
      'Hal paling nyebelin kalau gadget ini lagi lowbat atau error?',
      'Apakah gadget ini hampir selalu kamu bawa keluar rumah?',
      'Berapa jam sehari kira-kira kamu pakai gadget ini?',
      'Warna atau model favorit kamu buat gadget ini?',
      'Satu kata yang menggambarkan fungsi utamanya buat kamu?',
    ],
  },
  {
    id: 'fashion',
    label: 'Fashion',
    words: [
      'Hoodie',
      'Sepatu Sneakers',
      'Sandal Jepit',
      'Kacamata Hitam',
      'Jaket Denim',
      'Topi Baseball',
      'Jam Tangan',
      'Tas Ransel',
      'Kaos Polos',
      'Celana Jeans',
      'Kemeja Flanel',
      'Tote Bag',
    ],
    questions: [
      'Paling cocok dipakai ke acara atau tempat mana?',
      'Warna favorit kamu buat item fashion ini apa?',
      'Kapan cuaca atau waktu paling pas pakai ini?',
      'Apakah kamu hampir setiap hari pakai item ini?',
      'Hal yang paling kamu perhatiin pas beli barang ini?',
      'Item ini lebih masuk gaya santai atau rapi?',
      'Biasanya kamu punya berapa buah barang ini di lemari?',
      'Hal paling nyebelin kalau barang ini kotor atau rusak?',
    ],
  },
];

function buildClusterClues(clusterLabel: string): string[] {
  return [
    `yg jelas ini favorit bgt di kategori ${clusterLabel.toLowerCase()} sih`,
    'paling cocok pas lagi butuh moodbooster bareng atau sendiri',
    'udah sering bgt jadi pilihan aman tiap minggu',
  ];
}

export function buildWordClusterCase(
  clusterIdx: number,
  w1Idx: number,
  w2Idx: number,
  q1Idx: number,
  q2Idx: number
): WordPairCase {
  const cIdx = clampIndex(clusterIdx, WORD_CLUSTERS.length);
  const cluster = WORD_CLUSTERS[cIdx];

  const i1 = clampIndex(w1Idx, cluster.words.length);
  let i2 = clampIndex(w2Idx, cluster.words.length);
  if (i2 === i1) {
    i2 = (i1 + 1) % cluster.words.length;
  }

  const q1 = clampIndex(q1Idx, cluster.questions.length);
  let q2 = clampIndex(q2Idx, cluster.questions.length);
  if (q2 === q1) {
    q2 = (q1 + 1) % cluster.questions.length;
  }

  const clues = buildClusterClues(cluster.label);

  return {
    id: `cluster-${cIdx}-${i1}-${i2}-${q1}-${q2}`,
    code: `WC-${cIdx + 1}${i1 + 1}${i2 + 1}`,
    category: cluster.id,
    crewWord: cluster.words[i1],
    saboteurWord: `Kategori: ${cluster.label}`,
    prompts: [cluster.questions[q1], cluster.questions[q2]],
    crewClues: clues,
    saboteurClues: clues,
    introText: DEFAULT_INTRO_TEXT,
  };
}

function parseWordClusterCaseId(id: string): WordPairCase | null {
  const match = /^cluster-(\d+)-(\d+)-(\d+)-(\d+)-(\d+)$/.exec(id);
  if (!match) return null;
  return buildWordClusterCase(
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
    Number(match[4]),
    Number(match[5])
  );
}

export interface PickWordPairOptions {
  excludeIds?: string[];
  usedWords?: string[];
  usedEvents?: string[];
  usedLocations?: string[];
  onResetUsedWords?: () => void;
  onResetUsedEvents?: () => void;
  onResetUsedLocations?: () => void;
}

export function getClusterWordsForCase(wordPair: WordPairCase): string[] {
  if (!wordPair.id.startsWith('cluster-')) return [];
  return [wordPair.crewWord];
}

export function getSceneEventsForCase(wordPair: WordPairCase): string[] {
  const match = /^proc-\d+-(\d+)-/.exec(wordPair.id);
  if (!match) return [];
  const pair = EVENT_PAIRS[clampIndex(Number(match[1]), EVENT_PAIRS.length)];
  return pair ? [pair.crewEvent] : [];
}

export function getSceneLocationForCase(wordPair: WordPairCase): string | null {
  const match = /^proc-(\d+)-/.exec(wordPair.id);
  if (!match) return null;
  return LOCATIONS[clampIndex(Number(match[1]), LOCATIONS.length)] ?? null;
}

function normalizeToken(value: string): string {
  return value.trim().toLowerCase();
}

function pickRandomWordClusterPair(
  filterClusterId?: WordCluster['id'],
  options: PickWordPairOptions = {}
): WordPairCase {
  const { excludeIds = [], usedWords = [], onResetUsedWords } = options;

  const eligibleClusterIndices = WORD_CLUSTERS.map((cluster, idx) => ({
    cluster,
    idx,
  }))
    .filter((entry) => !filterClusterId || entry.cluster.id === filterClusterId)
    .map((entry) => entry.idx);

  const clusterIndices =
    eligibleClusterIndices.length > 0 ? eligibleClusterIndices : [0];

  const usedWordSet = new Set(usedWords.map(normalizeToken));

  // Filter each cluster to ONLY individual words that have NOT been used yet
  let clustersWithUnused = clusterIndices
    .map((cIdx) => {
      const unusedWordIndices = WORD_CLUSTERS[cIdx].words
        .map((word, wIdx) => ({ word, wIdx }))
        .filter(({ word }) => !usedWordSet.has(normalizeToken(word)))
        .map(({ wIdx }) => wIdx);
      return { cIdx, unusedWordIndices };
    })
    .filter((entry) => entry.unusedWordIndices.length >= 1);

  // If ALL eligible clusters have no unused words left, reset usedWords stock!
  if (clustersWithUnused.length === 0) {
    onResetUsedWords?.();

    // Still avoid the immediately previous case's word so there is no back-to-back repeat
    const lastId = excludeIds[excludeIds.length - 1];
    const lastCase = lastId ? parseWordClusterCaseId(lastId) : null;
    const lastWord = lastCase ? normalizeToken(lastCase.crewWord) : '';

    clustersWithUnused = clusterIndices
      .map((cIdx) => {
        const allIndices = WORD_CLUSTERS[cIdx].words.map((_, wIdx) => wIdx);
        const withoutLast = allIndices.filter(
          (wIdx) => normalizeToken(WORD_CLUSTERS[cIdx].words[wIdx]) !== lastWord
        );
        return {
          cIdx,
          unusedWordIndices: withoutLast.length >= 1 ? withoutLast : allIndices,
        };
      })
      .filter((entry) => entry.unusedWordIndices.length >= 1);
  }

  const pickedCluster =
    clustersWithUnused[Math.floor(Math.random() * clustersWithUnused.length)];
  const chosenClusterIdx = pickedCluster.cIdx;
  const pool = [...pickedCluster.unusedWordIndices];

  // Pick 1 unused word for Crew (Impostor only receives the cluster's category)
  const w1 = pool[Math.floor(Math.random() * pool.length)];
  const w2 = (w1 + 1) % WORD_CLUSTERS[chosenClusterIdx].words.length;

  const qCount = WORD_CLUSTERS[chosenClusterIdx].questions.length;
  const q1 = Math.floor(Math.random() * qCount);
  const q2 = (q1 + 1 + Math.floor(Math.random() * Math.max(1, qCount - 1))) % qCount;

  const generated = buildWordClusterCase(chosenClusterIdx, w1, w2, q1, q2);
  persistUsedCaseId(generated.id, 500);
  return generated;
}

/* ============================================================================
 * 2. PROCEDURAL SCENE GENERATOR (18 Locations × 20 Events × 8 Times = 2,880 Scenes)
 * ============================================================================ */

export const LOCATIONS: string[] = [
  'Lift Gedung Tua',
  'Warkop Pinggir Jalan',
  'Parkiran Basement',
  'Rooftop Apartemen',
  'Kafe 24 Jam',
  'Bioskop',
  'Stasiun Terakhir',
  'Kamar Mandi Umum',
  'Restoran All-You-Can-Eat',
  'Minimarket',
  'KRL Jam Pulang Kerja',
  'Ruang Tunggu Bandara',
  'Gym Malam Hari',
  'Ruang Karaoke',
  'Lorong Rumah Sakit',
  'Pasar Malam',
  'Pantai Sore Hari',
  'Perpustakaan Sepi',
];

export interface ProceduralEventPair {
  crewEvent: string;
  saboteurEvent: string;
  crewClues: string[];
  saboteurClues: string[];
}

export const EVENT_PAIRS: ProceduralEventPair[] = [
  {
    crewEvent: 'Lampu tiba-tiba mati total',
    saboteurEvent: 'Lampu tiba-tiba mati total',
    crewClues: [
      'langsung gelap gulita ga keliatan apa2 di depan muka',
      'refleks raba kantong cari senter hp biar bisa liat sekitar',
      'suasana langsung hening bikin merinding bgt',
    ],
    saboteurClues: [],
  },
  {
    crewEvent: 'Alarm kebakaran tiba-tiba bunyi keras',
    saboteurEvent: 'Alarm kebakaran tiba-tiba bunyi keras',
    crewClues: [
      'suaranya nyaring bgt bikin kuping sakit sama semua orang panik',
      'langsung liat sekeliling nyari pintu keluar terdekat',
      'orang2 langsung buru2 berdiri ninggalin barangnya',
    ],
    saboteurClues: [],
  },
  {
    crewEvent: 'Pintunya macet nggak bisa dibuka',
    saboteurEvent: 'Pintunya macet nggak bisa dibuka',
    crewClues: [
      'udah ditarik sama didorong kuat2 tetep nyangkut ga gerak',
      'mulai keringet dingin takut kejebak lama di dalem',
      'langsung gedor2 atau panggil petugas biar dibukain dr luar',
    ],
    saboteurClues: [],
  },
  {
    crewEvent: 'AC-nya bocor parah sampai lantai banjir',
    saboteurEvent: 'AC-nya bocor parah sampai lantai banjir',
    crewClues: [
      'airnya netes deres bgt dr atas sampe bikin lantai becek parah',
      'langsung geser tas sama sepatu biar ga kena basah',
      'dingin2 basah bikin risih bgt harus jinjit2 jalannya',
    ],
    saboteurClues: [],
  },
  {
    crewEvent: 'Ada barang misterius ketinggalan',
    saboteurEvent: 'Ada barang misterius ketinggalan',
    crewClues: [
      'bengong liatin benda asing itu bingung mau dipegang atau lapor petugas',
      'keliatannya udah lama di situ ga ada yg ngaku punya siapa',
      'agak curiga tp penasaran juga isinya apa',
    ],
    saboteurClues: [],
  },
  {
    crewEvent: 'Ada orang asing salah duduk di tempat kita',
    saboteurEvent: 'Ada orang asing salah duduk di tempat kita',
    crewClues: [
      'canggung bgt mau negur tp tempat kita udah diambil santai aja',
      'dia malah keliatan ga sadar salah tempat sambil main hp',
      'akhirnya bilang permisi pelan2 biar ga bikin drama',
    ],
    saboteurClues: [],
  },
  {
    crewEvent: 'Sinyal HP mendadak hilang semua',
    saboteurEvent: 'Sinyal HP mendadak hilang semua',
    crewClues: [
      'langsung nyalain airplane mode trs matiin lagi berharap bar muncul',
      'ga bisa chat siapa2 atau buka maps padahal lagi butuh bgt',
      'angkat hp tinggi2 cari sudut yg ada koneksinya',
    ],
    saboteurClues: [],
  },
  {
    crewEvent: 'Dompet atau HP ketinggalan pas mau bayar',
    saboteurEvent: 'Dompet atau HP ketinggalan pas mau bayar',
    crewClues: [
      'panik ngecek semua saku tas bolak balik tp beneran kosong',
      'keringet dingin mikir gimana caranya pulang atau bayar nanti',
      'langsung inget terakhir kali ditaruh di mana sebelum berangkat',
    ],
    saboteurClues: [],
  },
  {
    crewEvent: 'Tiba-tiba ada orang teriak minta tolong',
    saboteurEvent: 'Tiba-tiba ada orang teriak minta tolong',
    crewClues: [
      'jantung langsung deg2an bingung mau nyamperin atau panggil sekuriti',
      'suaranya bikin semua orang langsung nengok ke satu arah',
      'suasana langsung tegang bgt ga ada yg berani bercanda',
    ],
    saboteurClues: [],
  },
  {
    crewEvent: 'Tiba-tiba ada barang besar jatuh keras',
    saboteurEvent: 'Tiba-tiba ada barang besar jatuh keras',
    crewClues: [
      'suara brak nya kenceng bgt bikin semua orang langsung loncat kaget',
      'langsung mundur selangkah takut ada yg nimpa lagi dr atas',
      'abis kaget malah pada bengong liatin barangnya berantakan di lantai',
    ],
    saboteurClues: [],
  },
  {
    crewEvent: 'Pembayaran QRIS error nggak bisa scan',
    saboteurEvent: 'Pembayaran QRIS error nggak bisa scan',
    crewClues: [
      'udah scan berkali2 muter terus sementara belakang udah nungguin',
      'senyum kikuk ke kasir sambil cari aplikasi bayar cadangan',
      'malu bgt dikira saldo kurang padahal sistemnya lagi gangguan',
    ],
    saboteurClues: [],
  },
  {
    crewEvent: 'Antrean diserobot orang tanpa rasa bersalah',
    saboteurEvent: 'Antrean diserobot orang tanpa rasa bersalah',
    crewClues: [
      'langsung lirik sinis kesel bgt padahal kita udah nunggu lama',
      'mikir mau tegur halus atau langsung ngomong agak keras',
      'bikin mood langsung turun drastis di tempat',
    ],
    saboteurClues: [],
  },
  {
    crewEvent: 'Ketemu kenalan lama tapi lupa namanya',
    saboteurEvent: 'Ketemu kenalan lama tapi lupa namanya',
    crewClues: [
      'sok akrab senyum lebar sambil manggil bro/kak biar aman',
      'muter otak keras bgt ini dulu ketemu di mana ya',
      'nunggu dia nyebut clue biar inget tanpa bikin tersinggung',
    ],
    saboteurClues: [],
  },
  {
    crewEvent: 'Salah nyapa orang asing dikira teman',
    saboteurEvent: 'Salah nyapa orang asing dikira teman',
    crewClues: [
      'langsung belokin tangan pura2 benerin rambut biar ga keliatan malu',
      'muka langsung panas pengen cepet2 jalan ngejauh dr situ',
      'orangnya cuma bengong ngeliatin balik bikin tambah canggung',
    ],
    saboteurClues: [],
  },
  {
    crewEvent: 'Bau asap aneh tiba-tiba tercium kuat',
    saboteurEvent: 'Bau asap aneh tiba-tiba tercium kuat',
    crewClues: [
      'langsung tutup hidung sambil celingak celinguk nyari sumbernya',
      'khawatir ada korsleting atau sesuatu yg kebakar di deket situ',
      'langsung siap2 ngejauh ke arah udara terbuka',
    ],
    saboteurClues: [],
  },
  {
    crewEvent: 'Lantai mendadak licin banget hampir terpeleset',
    saboteurEvent: 'Lantai mendadak licin banget hampir terpeleset',
    crewClues: [
      'tangan refleks ngepak cari pegangan biar ga jatuh tengkurap',
      'jantung mau copot hampir aja bikin malu dilihat banyak orang',
      'jalannya langsung pelan2 bgt kayak penguin biar aman',
    ],
    saboteurClues: [],
  },
  {
    crewEvent: 'Ada kucing liar masuk bikin heboh',
    saboteurEvent: 'Ada kucing liar masuk bikin heboh',
    crewClues: [
      'malah gemes sendiri liat tingkahnya lari sana sini',
      'orang2 langsung heboh ada yg ngusir halus ada yg malah fotoin',
      'suasana yg tadinya serius langsung pecah gara2 dia',
    ],
    saboteurClues: [],
  },
  {
    crewEvent: 'Baterai HP tinggal 1% padahal lagi penting',
    saboteurEvent: 'Baterai HP tinggal 1% padahal lagi penting',
    crewClues: [
      'langsung turunin brightness mentok sama matiin semua aplikasi',
      'celingak celinguk nyari colokan terdekat kayak nyari harta karun',
      'buru2 kirim chat terakhir sebelum layar beneran mati total',
    ],
    saboteurClues: [],
  },
  {
    crewEvent: 'Tiba-tiba ada pasangan bertengkar keras di sebelah',
    saboteurEvent: 'Tiba-tiba ada pasangan bertengkar keras di sebelah',
    crewClues: [
      'pura2 fokus liat hp padahal kuping otomatis ikut dengerin',
      'bingung mau pindah tempat atau diem aja biar ga ikutan kena',
      'suasana sekitar langsung jadi super canggung dan hening',
    ],
    saboteurClues: [],
  },
  {
    crewEvent: 'Minuman tumpah kena baju atau meja',
    saboteurEvent: 'Minuman tumpah kena baju atau meja',
    crewClues: [
      'refleks langsung lompat mundur biar celana sama sepatu selamat',
      'buru2 cari tisu sebanyak mungkin buat ngelap sebelum merembes',
      'lengket banget rasanya bikin langsung pengen cari wastafel',
    ],
    saboteurClues: [],
  },
];

export const TIMES: string[] = [
  'jam 2 pagi',
  'pas hujan deras',
  'pas lagi rame banget',
  '5 menit sebelum tutup',
  'saat sendirian',
  'bareng teman lama',
  'pas mati lampu sekota',
  'pas lagi buru-buru banget',
];

export const QUESTIONS: string[] = [
  'Hal pertama yang kamu lakuin di detik pertama kejadian?',
  'Siapa atau apa yang paling bikin panik saat itu?',
  'Benda apa yang langsung kamu pegang atau cari?',
  'Ekspresi atau reaksi spontan kamu gimana?',
  'Hal pertama yang kamu ucapin atau pikirin waktu itu?',
  'Menurutmu, situasi ini bakal kelar dalam berapa menit?',
  'Orang di sekitar kamu reaksinya kayak gimana?',
  'Setelah kejadian beres, hal pertama yang langsung kamu lakukan?',
  'Kamu milih tetap diam di tempat atau langsung kabur?',
  'Suara atau bau apa yang paling kerasa saat itu?',
  'Kalau kejadian ini keulang lagi besok, kamu bakal siapin apa?',
  'Satu kata yang paling pas buat menggambarkan perasaanmu waktu itu?',
];

export const PROCEDURAL_SCENE_TOTAL =
  LOCATIONS.length * EVENT_PAIRS.length * TIMES.length;

export function buildProceduralSceneCase(
  locIdx: number,
  eventIdx: number,
  timeIdx: number,
  q1Idx: number,
  q2Idx: number
): WordPairCase {
  const l = clampIndex(locIdx, LOCATIONS.length);
  const e = clampIndex(eventIdx, EVENT_PAIRS.length);
  const t = clampIndex(timeIdx, TIMES.length);
  const q1 = clampIndex(q1Idx, QUESTIONS.length);
  let q2 = clampIndex(q2Idx, QUESTIONS.length);
  if (q2 === q1) {
    q2 = (q1 + 1) % QUESTIONS.length;
  }

  const location = LOCATIONS[l];
  const eventPair = EVENT_PAIRS[e];
  const time = TIMES[t];

  const saboteurLocationClues = [
    `pas di ${location.toLowerCase()} suasana mendadak bikin tegang banget sih`,
    'aku langsung liat sekitar ikut reaksi orang-orang di situ',
    'jujur agak kaget juga pas kejadian itu mulai tiba-tiba',
  ];

  return {
    id: `proc-${l}-${e}-${t}-${q1}-${q2}`,
    code: `SC-${l + 1}${e + 1}${t + 1}`,
    category: 'scene',
    crewWord: `${location} — ${eventPair.crewEvent} (${time})`,
    saboteurWord: `Lokasi: ${location}`,
    prompts: [QUESTIONS[q1], QUESTIONS[q2]],
    crewClues: eventPair.crewClues,
    saboteurClues: saboteurLocationClues,
    introText: SCENE_INTRO_TEXT,
  };
}

function parseProceduralCaseId(id: string): WordPairCase | null {
  const match = /^proc-(\d+)-(\d+)-(\d+)-(\d+)-(\d+)$/.exec(id);
  if (!match) return null;
  return buildProceduralSceneCase(
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
    Number(match[4]),
    Number(match[5])
  );
}

function pickRandomProceduralScene(options: PickWordPairOptions = {}): WordPairCase {
  const {
    excludeIds = [],
    usedEvents = [],
    usedLocations = [],
    onResetUsedEvents,
    onResetUsedLocations,
  } = options;
  const usedEventSet = new Set(usedEvents.map(normalizeToken));
  const usedLocSet = new Set(usedLocations.map(normalizeToken));

  // Filter EVENT_PAIRS to ONLY events that have NOT been used yet!
  let unusedEventIndices = EVENT_PAIRS.map((pair, idx) => ({ pair, idx }))
    .filter(({ pair }) => !usedEventSet.has(normalizeToken(pair.crewEvent)))
    .map(({ idx }) => idx);

  // If ALL events have been exhausted, reset usedEvents (while avoiding back-to-back repeat)
  if (unusedEventIndices.length === 0) {
    onResetUsedEvents?.();
    const lastId = excludeIds[excludeIds.length - 1] ?? '';
    const lastEventMatch = /^proc-\d+-(\d+)-/.exec(lastId);
    const lastEventIdx = lastEventMatch ? Number(lastEventMatch[1]) : -1;
    const allIndices = EVENT_PAIRS.map((_, idx) => idx);
    const withoutLast = allIndices.filter((idx) => idx !== lastEventIdx);
    unusedEventIndices = withoutLast.length > 0 ? withoutLast : allIndices;
  }

  const chosenE =
    unusedEventIndices[Math.floor(Math.random() * unusedEventIndices.length)];

  // Filter LOCATIONS to ONLY locations that have NOT been used yet!
  let unusedLocIndices = LOCATIONS.map((loc, idx) => ({ loc, idx }))
    .filter(({ loc }) => !usedLocSet.has(normalizeToken(loc)))
    .map(({ idx }) => idx);

  if (unusedLocIndices.length === 0) {
    onResetUsedLocations?.();
    const lastId = excludeIds[excludeIds.length - 1] ?? '';
    const lastLocMatch = /^proc-(\d+)-/.exec(lastId);
    const lastLocIdx = lastLocMatch ? Number(lastLocMatch[1]) : -1;
    const allLocs = LOCATIONS.map((_, idx) => idx);
    const withoutLast = allLocs.filter((idx) => idx !== lastLocIdx);
    unusedLocIndices = withoutLast.length > 0 ? withoutLast : allLocs;
  }

  const chosenL =
    unusedLocIndices[Math.floor(Math.random() * unusedLocIndices.length)];

  const chosenT = Math.floor(Math.random() * TIMES.length);

  const q1 = Math.floor(Math.random() * QUESTIONS.length);
  const q2Offset = 1 + Math.floor(Math.random() * (QUESTIONS.length - 1));
  const q2 = (q1 + q2Offset) % QUESTIONS.length;

  const generated = buildProceduralSceneCase(chosenL, chosenE, chosenT, q1, q2);
  persistUsedCaseId(generated.id, 500);
  return generated;
}

/* ============================================================================
 * 3. PUBLIC API (Deterministic Sync for Multiplayer & Anti-Repeat)
 * ============================================================================ */

export const WORD_PAIR_CASES: WordPairCase[] = [
  buildWordClusterCase(0, 0, 1, 0, 1),
  buildProceduralSceneCase(0, 0, 0, 0, 1),
];

export function getWordPairById(id: string): WordPairCase {
  const clusterCase = parseWordClusterCaseId(id);
  if (clusterCase) return clusterCase;

  const proceduralCase = parseProceduralCaseId(id);
  if (proceduralCase) return proceduralCase;

  return WORD_PAIR_CASES[0];
}

export function pickRandomWordPair(
  category: WordCategory = 'words',
  optionsOrExcludeIds: string[] | PickWordPairOptions = {}
): WordPairCase {
  const options: PickWordPairOptions = Array.isArray(optionsOrExcludeIds)
    ? { excludeIds: optionsOrExcludeIds }
    : optionsOrExcludeIds;

  if (category === 'scene') {
    return pickRandomProceduralScene(options);
  }
  if (category === 'words') {
    return pickRandomWordClusterPair(undefined, options);
  }
  if (
    category === 'food' ||
    category === 'drink' ||
    category === 'hangout' ||
    category === 'entertainment' ||
    category === 'activity' ||
    category === 'transport' ||
    category === 'gadget' ||
    category === 'fashion'
  ) {
    return pickRandomWordClusterPair(category, options);
  }

  // 'all' mixes both Word Clusters (50%) and Procedural Scenes (50%)
  return Math.random() < 0.5
    ? pickRandomWordClusterPair(undefined, options)
    : pickRandomProceduralScene(options);
}

export function getCluesForWord(wordPair: WordPairCase, assignedWord: string): string[] {
  return assignedWord === wordPair.saboteurWord
    ? wordPair.saboteurClues
    : wordPair.crewClues;
}
