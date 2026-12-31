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
 * 2. SMART PROCEDURAL SCENE GENERATOR (Tag-Matched Locations × Similar Event Pairs × Logical Times)
 *    - Crew & Impostor share the EXACT same Location & Time, with a closely related decoy Event
 *    - Strict tag matching prevents nonsensical combos (e.g., no AC leak on an outdoor rooftop,
 *      no "jam 2 pagi" at a library/cinema, no "salah duduk" inside an elevator!)
 * ============================================================================ */

export type LocationTag =
  | 'indoor'
  | 'ac'
  | 'seating'
  | 'payment'
  | 'food'
  | 'public_crowd'
  | 'late_night'
  | 'closing_soon';

export interface SceneLocationDef {
  name: string;
  tags: LocationTag[];
}

export const SCENE_LOCATIONS: SceneLocationDef[] = [
  { name: 'Lift Gedung Tua', tags: ['indoor', 'late_night'] },
  { name: 'Warkop Pinggir Jalan', tags: ['seating', 'payment', 'food', 'public_crowd', 'late_night'] },
  { name: 'Parkiran Basement', tags: ['indoor', 'late_night'] },
  { name: 'Rooftop Apartemen', tags: ['seating', 'late_night'] },
  { name: 'Kafe 24 Jam', tags: ['indoor', 'ac', 'seating', 'payment', 'food', 'public_crowd', 'late_night'] },
  { name: 'Bioskop', tags: ['indoor', 'ac', 'seating', 'payment', 'food', 'public_crowd', 'closing_soon'] },
  { name: 'Stasiun Kereta', tags: ['seating', 'payment', 'public_crowd', 'closing_soon'] },
  { name: 'Kamar Mandi Mall', tags: ['indoor', 'ac', 'public_crowd', 'closing_soon'] },
  { name: 'Restoran All-You-Can-Eat', tags: ['indoor', 'ac', 'seating', 'payment', 'food', 'public_crowd', 'closing_soon'] },
  { name: 'Minimarket 24 Jam', tags: ['indoor', 'ac', 'payment', 'food', 'public_crowd', 'late_night'] },
  { name: 'Gerbong KRL', tags: ['indoor', 'ac', 'seating', 'public_crowd'] },
  { name: 'Ruang Tunggu Bandara', tags: ['indoor', 'ac', 'seating', 'public_crowd', 'late_night'] },
  { name: 'Gym', tags: ['indoor', 'ac', 'public_crowd', 'closing_soon'] },
  { name: 'Ruang Karaoke', tags: ['indoor', 'ac', 'seating', 'food', 'closing_soon'] },
  { name: 'Lorong Rumah Sakit', tags: ['indoor', 'ac', 'seating', 'public_crowd', 'late_night'] },
  { name: 'Pasar Malam', tags: ['payment', 'food', 'public_crowd', 'closing_soon'] },
  { name: 'Pantai', tags: ['seating', 'public_crowd'] },
  { name: 'Perpustakaan', tags: ['indoor', 'ac', 'seating', 'public_crowd', 'closing_soon'] },
];

export const LOCATIONS: string[] = SCENE_LOCATIONS.map((l) => l.name);

export interface ProceduralEventPair {
  crewEvent: string;
  saboteurEvent: string;
  requiredTags?: LocationTag[];
  crewClues: string[];
  saboteurClues: string[];
}

export const EVENT_PAIRS: ProceduralEventPair[] = [
  {
    crewEvent: 'Lampu tiba-tiba mati total',
    saboteurEvent: 'Lampu mendadak kedip-kedip aneh kayak film horor',
    requiredTags: ['indoor'],
    crewClues: [
      'langsung gelap gulita ga keliatan apa2 di depan muka',
      'refleks raba kantong cari senter hp biar bisa liat sekitar',
      'suasana langsung hening bikin merinding bgt',
    ],
    saboteurClues: [
      'cahayanya nyala mati nyala mati bikin mata sakit dan merinding',
      'langsung liat ke atas plafon takut lampunya konslet atau meledak',
      'suasananya mendadak serem bgt kayak mau ada jumpscare',
    ],
  },
  {
    crewEvent: 'Alarm kebakaran tiba-tiba bunyi nyaring',
    saboteurEvent: 'Pengumuman darurat lewat speaker tiba-tiba bunyi keras',
    requiredTags: ['indoor', 'public_crowd'],
    crewClues: [
      'suaranya nyaring bgt bikin kuping sakit sama semua orang panik',
      'langsung liat sekeliling nyari pintu keluar terdekat',
      'orang2 langsung buru2 berdiri ninggalin barangnya',
    ],
    saboteurClues: [
      'semua orang langsung diem dengerin suara dari pengeras suara',
      'langsung siap2 beresin barang takut disuruh evakuasi mendadak',
      'suasana yg tadinya santai langsung berubah tegang bgt',
    ],
  },
  {
    crewEvent: 'Pintunya macet nggak bisa dibuka dari dalam',
    saboteurEvent: 'Kunci atau sensor pintu mendadak error nggak mau kebuka',
    requiredTags: ['indoor'],
    crewClues: [
      'udah ditarik sama didorong kuat2 tetep nyangkut ga gerak',
      'mulai keringet dingin takut kejebak lama di dalem',
      'langsung gedor2 atau panggil petugas biar dibukain dr luar',
    ],
    saboteurClues: [
      'udah dicoba tap dan pencet tombolnya berkali2 tetep merah terus',
      'panik dikit sambil liat sekitar nyari petugas buat reset sistemnya',
      'rasanya pengen dobrak tp takut malah makin rusak',
    ],
  },
  {
    crewEvent: 'AC-nya bocor parah sampai lantai basah',
    saboteurEvent: 'Plafon atap mendadak bocor netes air deras',
    requiredTags: ['ac'],
    crewClues: [
      'airnya netes deres bgt dari mesin dingin di atas sampe becek',
      'langsung geser tas sama sepatu biar ga kena basah',
      'dingin2 basah bikin risih bgt harus jinjit2 jalannya',
    ],
    saboteurClues: [
      'tetesan air dr atas makin kenceng bikin lantai langsung tergenang',
      'langsung mundur cepet takut plafonnya ikut ambrol ke bawah',
      'refleks nutup kepala sama nyelametin barang bawaan dulu',
    ],
  },
  {
    crewEvent: 'Ada tas misterius ketinggalan tanpa pemilik',
    saboteurEvent: 'Ada dompet tergeletak di lantai nggak ada yang ngaku',
    requiredTags: ['public_crowd'],
    crewClues: [
      'bengong liatin barang asing itu bingung mau dipegang atau lapor petugas',
      'keliatannya udah lama di situ ga ada yg ngaku punya siapa',
      'agak curiga tp penasaran juga isinya apa',
    ],
    saboteurClues: [
      'ragu mau langsung diambil takut malah dituduh macem2',
      'langsung nanya ke orang sekitar ada yg merasa kehilangan ga',
      'akhirnya milih serahin ke petugas atau kasir biar aman',
    ],
  },
  {
    crewEvent: 'Ada orang asing salah duduk di tempat kita',
    saboteurEvent: 'Tempat duduk kita sudah ditempati barang orang lain',
    requiredTags: ['seating'],
    crewClues: [
      'canggung bgt mau negur tp tempat kita udah diambil santai aja',
      'dia malah keliatan ga sadar salah tempat sambil main hp',
      'akhirnya bilang permisi pelan2 biar ga bikin drama',
    ],
    saboteurClues: [
      'bingung mau mindahin barangnya langsung takut orangnya marah',
      'celingak celinguk nyari pemiliknya di sekitar situ dulu',
      'mau ga mau berdiri nunggu sebentar sambil agak kesel',
    ],
  },
  {
    crewEvent: 'Sinyal HP mendadak hilang total nggak ada bar',
    saboteurEvent: 'Baterai HP tiba-tiba sisa 1% padahal lagi penting',
    crewClues: [
      'langsung nyalain airplane mode trs matiin lagi berharap bar muncul',
      'ga bisa chat siapa2 atau buka maps padahal lagi butuh bgt',
      'angkat hp tinggi2 cari sudut yg ada koneksinya',
    ],
    saboteurClues: [
      'langsung turunin brightness mentok sama matiin semua aplikasi',
      'celingak celinguk nyari colokan terdekat kayak nyari harta karun',
      'buru2 kirim chat terakhir sebelum layar beneran mati total',
    ],
  },
  {
    crewEvent: 'Dompet ketinggalan pas sudah di depan kasir',
    saboteurEvent: 'Pembayaran QRIS error terus nggak bisa ke-scan',
    requiredTags: ['payment'],
    crewClues: [
      'panik ngecek semua saku tas bolak balik tp beneran kosong',
      'keringet dingin mikir gimana caranya bayar sementara belakang udah ngantre',
      'senyum kikuk ke kasir sambil nyari opsi bayar lewat hp',
    ],
    saboteurClues: [
      'udah scan berkali2 muter terus sementara belakang udah nungguin',
      'senyum kikuk ke kasir sambil cari aplikasi bayar cadangan',
      'malu bgt dikira saldo kurang padahal sistemnya lagi gangguan',
    ],
  },
  {
    crewEvent: 'Antrean diserobot orang tanpa rasa bersalah',
    saboteurEvent: 'Orang di depan antrean lama banget bikin antrean macet',
    requiredTags: ['payment'],
    crewClues: [
      'langsung lirik sinis kesel bgt padahal kita udah nunggu lama',
      'mikir mau tegur halus atau langsung ngomong agak keras',
      'bikin mood langsung turun drastis di tempat',
    ],
    saboteurClues: [
      'udah ngecek jam berkali2 sambil hela napas panjang bgt',
      'pengen pindah jalur tp tanggung udah deket banget',
      'kaki udah pegel berdiri lama gara2 proses di depan ga kelar2',
    ],
  },
  {
    crewEvent: 'Minuman tumpah kena baju dan meja',
    saboteurEvent: 'Makanan jatuh berantakan ke lantai',
    requiredTags: ['food'],
    crewClues: [
      'refleks langsung lompat mundur biar celana sama sepatu selamat',
      'buru2 cari tisu sebanyak mungkin buat ngelap sebelum merembes',
      'lengket banget rasanya bikin langsung pengen cari wastafel',
    ],
    saboteurClues: [
      'langsung bengong nyesel bgt padahal baru aja mau dinikmatin',
      'malu diliatin orang sekitar sambil buru2 beresin pakai tisu',
      'langsung panggil petugas minta bantuan sapu atau lap',
    ],
  },
  {
    crewEvent: 'Tiba-tiba ada orang teriak minta tolong',
    saboteurEvent: 'Tiba-tiba ada dua orang bertengkar keras di sebelah',
    requiredTags: ['public_crowd'],
    crewClues: [
      'jantung langsung deg2an bingung mau nyamperin atau panggil sekuriti',
      'suaranya bikin semua orang langsung nengok ke satu arah',
      'suasana langsung tegang bgt ga ada yg berani bercanda',
    ],
    saboteurClues: [
      'pura2 fokus liat hp padahal kuping otomatis ikut dengerin',
      'bingung mau pindah tempat atau diem aja biar ga ikutan kena',
      'suasana sekitar langsung jadi super canggung dan tegang',
    ],
  },
  {
    crewEvent: 'Bau asap hangus tiba-tiba tercium kuat',
    saboteurEvent: 'Bau aneh menyengat tiba-tiba muncul dari sudut ruangan',
    requiredTags: ['indoor'],
    crewClues: [
      'langsung tutup hidung sambil celingak celinguk nyari sumbernya',
      'khawatir ada korsleting atau sesuatu yg kebakar di deket situ',
      'langsung siap2 ngejauh ke arah udara terbuka',
    ],
    saboteurClues: [
      'langsung nutup hidung pakai baju karena baunya bikin mual',
      'saling tatap sama orang sebelah bingung baunya dateng dari mana',
      'otomatis geser menjauh cari tempat yg udaranya lebih segar',
    ],
  },
  {
    crewEvent: 'Lantai mendadak licin banget hampir terpeleset',
    saboteurEvent: 'Tiba-tiba ada barang besar jatuh keras di dekat kita',
    crewClues: [
      'tangan refleks ngepak cari pegangan biar ga jatuh tengkurap',
      'jantung mau copot hampir aja bikin malu dilihat banyak orang',
      'jalannya langsung pelan2 bgt kayak penguin biar aman',
    ],
    saboteurClues: [
      'suara brak nya kenceng bgt bikin semua orang langsung loncat kaget',
      'langsung mundur selangkah takut ada yg nimpa lagi dr atas',
      'abis kaget malah pada bengong liatin barangnya berantakan di lantai',
    ],
  },
  {
    crewEvent: 'Ketemu kenalan lama tapi lupa banget namanya',
    saboteurEvent: 'Salah nyapa orang asing yang mirip banget sama teman',
    requiredTags: ['public_crowd'],
    crewClues: [
      'sok akrab senyum lebar sambil manggil bro/kak biar aman',
      'muter otak keras bgt ini dulu ketemu di mana ya',
      'nunggu dia nyebut clue biar inget tanpa bikin tersinggung',
    ],
    saboteurClues: [
      'langsung belokin tangan pura2 benerin rambut biar ga keliatan malu',
      'muka langsung panas pengen cepet2 jalan ngejauh dr situ',
      'orangnya cuma bengong ngeliatin balik bikin tambah canggung',
    ],
  },
  {
    crewEvent: 'Ada kucing liar nyelonong masuk bikin heboh',
    saboteurEvent: 'Ada kecoa terbang tiba-tiba lewat di depan muka',
    crewClues: [
      'malah gemes sendiri liat tingkahnya lari sana sini',
      'orang2 langsung heboh ada yg ngusir halus ada yg malah fotoin',
      'suasana yg tadinya serius langsung pecah gara2 dia',
    ],
    saboteurClues: [
      'langsung loncat mundur sambil teriak kaget ga pake mikir',
      'semua orang di sekitar langsung bubar nyari tempat aman',
      'merinding parah sambil terus ngawasin arah terbangnya',
    ],
  },
  {
    crewEvent: 'HP hampir jatuh dan layarnya nyaris pecah',
    saboteurEvent: 'Kunci atau barang kecil jatuh nyelip ke kolong',
    crewClues: [
      'jantung langsung berhenti sedetik pas refleks nangkap di udara',
      'langsung ngecek layar depan belakang takut ada retak halus',
      'akhirnya pegang super erat biar ga keulang lagi',
    ],
    saboteurClues: [
      'langsung jongkok ngintip ke bawah pakai senter hp nyariin',
      'agak panik takut ga bisa diambil karena tempatnya sempit bgt',
      'tangan sampe kotor gara2 ngerogoh kolong lantai',
    ],
  },
];

export interface SceneTimeDef {
  label: string;
  requiredTag?: LocationTag;
}

export const SCENE_TIMES: SceneTimeDef[] = [
  { label: 'jam 2 pagi', requiredTag: 'late_night' },
  { label: 'pas hujan deras' },
  { label: 'pas lagi rame banget', requiredTag: 'public_crowd' },
  { label: '5 menit sebelum tutup', requiredTag: 'closing_soon' },
  { label: 'saat sendirian' },
  { label: 'bareng teman lama' },
  { label: 'pas lagi sepi banget' },
  { label: 'pas lagi buru-buru banget' },
];

export const TIMES: string[] = SCENE_TIMES.map((t) => t.label);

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

function isLocationCompatibleWithEvent(
  loc: SceneLocationDef,
  event: ProceduralEventPair
): boolean {
  if (!event.requiredTags || event.requiredTags.length === 0) return true;
  return event.requiredTags.every((tag) => loc.tags.includes(tag));
}

function isTimeCompatibleWithLocation(
  time: SceneTimeDef,
  loc: SceneLocationDef
): boolean {
  if (!time.requiredTag) return true;
  return loc.tags.includes(time.requiredTag);
}

export const PROCEDURAL_SCENE_TOTAL = SCENE_LOCATIONS.reduce((sum, loc) => {
  const validEvents = EVENT_PAIRS.filter((ev) => isLocationCompatibleWithEvent(loc, ev)).length;
  const validTimes = SCENE_TIMES.filter((t) => isTimeCompatibleWithLocation(t, loc)).length;
  return sum + validEvents * validTimes;
}, 0);

export function buildProceduralSceneCase(
  locIdx: number,
  eventIdx: number,
  timeIdx: number,
  q1Idx: number,
  q2Idx: number
): WordPairCase {
  const l = clampIndex(locIdx, SCENE_LOCATIONS.length);
  const e = clampIndex(eventIdx, EVENT_PAIRS.length);
  const t = clampIndex(timeIdx, SCENE_TIMES.length);
  const q1 = clampIndex(q1Idx, QUESTIONS.length);
  let q2 = clampIndex(q2Idx, QUESTIONS.length);
  if (q2 === q1) {
    q2 = (q1 + 1) % QUESTIONS.length;
  }

  const location = SCENE_LOCATIONS[l].name;
  const eventPair = EVENT_PAIRS[e];
  const time = SCENE_TIMES[t].label;

  return {
    id: `proc-${l}-${e}-${t}-${q1}-${q2}`,
    code: `SC-${l + 1}${e + 1}${t + 1}`,
    category: 'scene',
    crewWord: `${location} — ${eventPair.crewEvent} (${time})`,
    saboteurWord: `${location} — ${eventPair.saboteurEvent} (${time})`,
    prompts: [QUESTIONS[q1], QUESTIONS[q2]],
    crewClues: eventPair.crewClues,
    saboteurClues: eventPair.saboteurClues,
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

  // 1. Pick an unused EVENT_PAIR
  let unusedEventIndices = EVENT_PAIRS.map((pair, idx) => ({ pair, idx }))
    .filter(({ pair }) => !usedEventSet.has(normalizeToken(pair.crewEvent)))
    .map(({ idx }) => idx);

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
  const chosenEvent = EVENT_PAIRS[chosenE];

  // 2. Pick a COMPATIBLE location (strictly matching event.requiredTags, preferring unused locations)
  const compatibleLocIndices = SCENE_LOCATIONS.map((loc, idx) => ({ loc, idx }))
    .filter(({ loc }) => isLocationCompatibleWithEvent(loc, chosenEvent))
    .map(({ idx }) => idx);

  let candidateLocIndices = compatibleLocIndices.filter(
    (idx) => !usedLocSet.has(normalizeToken(SCENE_LOCATIONS[idx].name))
  );

  if (candidateLocIndices.length === 0) {
    // Only reset global usedLocations if ALL locations in the bank have been used
    const anyUnusedAtAll = SCENE_LOCATIONS.some(
      (loc) => !usedLocSet.has(normalizeToken(loc.name))
    );
    if (!anyUnusedAtAll) {
      onResetUsedLocations?.();
    }
    const lastId = excludeIds[excludeIds.length - 1] ?? '';
    const lastLocMatch = /^proc-(\d+)-/.exec(lastId);
    const lastLocIdx = lastLocMatch ? Number(lastLocMatch[1]) : -1;
    const withoutLast = compatibleLocIndices.filter((idx) => idx !== lastLocIdx);
    candidateLocIndices = withoutLast.length > 0 ? withoutLast : compatibleLocIndices;
  }

  const chosenL =
    candidateLocIndices[Math.floor(Math.random() * candidateLocIndices.length)] ?? 0;
  const chosenLoc = SCENE_LOCATIONS[chosenL];

  // 3. Pick a COMPATIBLE time for this location
  const compatibleTimeIndices = SCENE_TIMES.map((t, idx) => ({ t, idx }))
    .filter(({ t }) => isTimeCompatibleWithLocation(t, chosenLoc))
    .map(({ idx }) => idx);

  const chosenT =
    compatibleTimeIndices[Math.floor(Math.random() * compatibleTimeIndices.length)] ?? 0;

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
