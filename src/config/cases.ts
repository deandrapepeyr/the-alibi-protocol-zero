export type WordCategory =
  | 'scene'
  | 'words'
  | 'food'
  | 'hangout'
  | 'popculture'
  | 'activity'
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
  hangout: 'HANGOUT',
  popculture: 'HIBURAN',
  activity: 'AKTIVITAS',
  all: 'SEMUA (ACAK)',
};

export function isSceneCase(wordPair: WordPairCase): boolean {
  return wordPair.category === 'scene';
}

const DEFAULT_INTRO_TEXT =
  'Satu kata rahasia telah dibagikan ke tiap kursi. Salah satu di antara kalian memegang kata berbeda. Uji alibi mereka sebelum malam berakhir.';

const SCENE_INTRO_TEXT =
  'Satu scene rahasia telah dibagikan ke tiap kursi. Salah satu di antara kalian berada di situasi berbeda. Uji alibi mereka sebelum malam berakhir.';

const USED_CASES_STORAGE_KEY = 'alibi_used_case_ids_v2';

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
  id: 'food' | 'hangout' | 'popculture' | 'activity';
  label: string;
  words: string[];
  questions: string[];
}

export const WORD_CLUSTERS: WordCluster[] = [
  {
    id: 'food',
    label: 'Makanan & Minuman',
    words: [
      'Kopi Susu',
      'Matcha Latte',
      'Thai Tea',
      'Cokelat Panas',
      'Nasi Goreng',
      'Mie Goreng',
      'Bakso',
      'Seblak',
    ],
    questions: [
      'Paling pas dinikmati jam berapa atau pas suasana gimana?',
      'Biasanya kamu beli atau pesan ini di mana?',
      'Satu kata yang paling menggambarkan rasanya?',
      'Lebih sering dinikmati sendirian atau rame-rame?',
      'Topping atau pelengkap wajib biar makin nikmat?',
      'Hal yang paling bikin nagih dari ini?',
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
    ],
    questions: [
      'Paling enak datang ke tempat ini jam berapa?',
      'Outfit apa yang paling nyaman dipakai ke sini?',
      'Hal yang paling bikin males kalau tempat ini lagi rame?',
      'Lebih asik ke sini bareng siapa?',
      'Suara atau suasana paling khas di tempat ini?',
      'Biasanya kamu betah berapa jam di sini?',
    ],
  },
  {
    id: 'popculture',
    label: 'Hiburan / Pop Culture',
    words: [
      'K-Pop',
      'J-Pop',
      'Anime',
      'K-Drama',
      'Film Horor',
      'Konser',
      'Podcast',
    ],
    questions: [
      'Biasanya kamu nikmati ini pas lagi suasana gimana?',
      'Lebih seru dinikmati sendirian atau bareng teman?',
      'Hal paling khas yang bikin orang ketagihan sama ini?',
      'Satu kata yang paling menggambarkan vibe-nya?',
      'Kapan waktu paling sering kamu buka atau datang ke ini?',
      'Reaksi spontan kamu pas lagi seru-serunya?',
    ],
  },
  {
    id: 'activity',
    label: 'Aktivitas Sehari-hari',
    words: [
      'Gym',
      'Lari Pagi',
      'Main Game',
      'Nonton Maraton',
      'Tidur Siang',
      'Begadang',
    ],
    questions: [
      'Biasanya kamu lakuin ini di jam berapa?',
      'Perlengkapan atau barang wajib sebelum mulai ini?',
      'Hal yang paling sering bikin rencana ini gagal?',
      'Perasaan kamu setelah selesai ngelakuin ini?',
      'Lebih sering dilakuin sendiri atau bareng orang lain?',
      'Biasanya ngabisin berapa jam sekali jalan?',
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
    saboteurWord: cluster.words[i2],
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

/** Canonical unordered pair key so (A,B) and (B,A) count as the same pair for anti-repeat */
function getClusterPairKey(id: string): string | null {
  const match = /^cluster-(\d+)-(\d+)-(\d+)-/.exec(id);
  if (!match) return null;
  const cIdx = Number(match[1]);
  const a = Number(match[2]);
  const b = Number(match[3]);
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  return `cluster-${cIdx}-${lo}-${hi}`;
}

function pickRandomWordClusterPair(
  filterClusterId?: WordCluster['id'],
  excludeIds: string[] = []
): WordPairCase {
  const eligibleClusterIndices = WORD_CLUSTERS.map((cluster, idx) => ({
    cluster,
    idx,
  }))
    .filter((entry) => !filterClusterId || entry.cluster.id === filterClusterId)
    .map((entry) => entry.idx);

  const clusterIndices =
    eligibleClusterIndices.length > 0 ? eligibleClusterIndices : [0];

  const persisted = loadPersistedUsedCaseIds();
  const recentIds = [...persisted, ...excludeIds];
  const excludedPairs = new Set<string>();
  for (const id of recentIds) {
    const key = getClusterPairKey(id);
    if (key) excludedPairs.add(key);
  }
  const lastPairKey =
    getClusterPairKey(excludeIds[excludeIds.length - 1] ?? '') ??
    getClusterPairKey(persisted[persisted.length - 1] ?? '');

  // Build all unused unordered pairs across eligible clusters
  const unusedCandidates: Array<[number, number, number]> = [];
  const fallbackCandidates: Array<[number, number, number]> = [];

  for (const cIdx of clusterIndices) {
    const len = WORD_CLUSTERS[cIdx].words.length;
    for (let a = 0; a < len; a++) {
      for (let b = a + 1; b < len; b++) {
        const pairKey = `cluster-${cIdx}-${a}-${b}`;
        if (pairKey !== lastPairKey) {
          fallbackCandidates.push([cIdx, a, b]);
        }
        if (!excludedPairs.has(pairKey)) {
          unusedCandidates.push([cIdx, a, b]);
        }
      }
    }
  }

  let chosenClusterIdx = clusterIndices[0];
  let idxA = 0;
  let idxB = 1;

  if (unusedCandidates.length > 0) {
    [chosenClusterIdx, idxA, idxB] =
      unusedCandidates[Math.floor(Math.random() * unusedCandidates.length)];
  } else {
    // All pairs in this cluster set have been played — reset history for these clusters
    try {
      const targetPrefixes = new Set(clusterIndices.map((c) => `cluster-${c}-`));
      const kept = persisted.filter((id) => {
        const matchesPool = Array.from(targetPrefixes).some((p) => id.startsWith(p));
        return !matchesPool || getClusterPairKey(id) === lastPairKey;
      });
      localStorage.setItem(USED_CASES_STORAGE_KEY, JSON.stringify(kept));
    } catch {
      // ignore storage errors
    }

    const source = fallbackCandidates.length > 0 ? fallbackCandidates : [[clusterIndices[0], 0, 1] as [number, number, number]];
    [chosenClusterIdx, idxA, idxB] =
      source[Math.floor(Math.random() * source.length)];
  }

  // Randomly swap which word goes to Crew vs Impostor
  const swap = Math.random() < 0.5;
  const w1 = swap ? idxB : idxA;
  const w2 = swap ? idxA : idxB;

  const qCount = WORD_CLUSTERS[chosenClusterIdx].questions.length;
  const q1 = Math.floor(Math.random() * qCount);
  const q2 = (q1 + 1 + Math.floor(Math.random() * Math.max(1, qCount - 1))) % qCount;

  const generated = buildWordClusterCase(chosenClusterIdx, w1, w2, q1, q2);
  persistUsedCaseId(generated.id, 500);
  return generated;
}

/* ============================================================================
 * 2. PROCEDURAL SCENE GENERATOR (10 Locations × 8 Event Pairs × 6 Times = 480 Scenes)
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
    saboteurEvent: 'Alarm kebakaran tiba-tiba bunyi',
    crewClues: [
      'langsung gelap gulita ga keliatan apa2 di depan muka',
      'refleks raba kantong cari senter hp biar bisa liat sekitar',
      'suasana langsung hening bikin merinding bgt',
    ],
    saboteurClues: [
      'suaranya nyaring bgt bikin kuping sakit sama semua orang panik',
      'langsung liat sekeliling nyari pintu keluar terdekat',
      'orang2 langsung buru2 berdiri ninggalin barangnya',
    ],
  },
  {
    crewEvent: 'Pintunya macet nggak bisa dibuka',
    saboteurEvent: 'AC-nya bocor parah sampai banjir',
    crewClues: [
      'udah ditarik sama didorong kuat2 tetep nyangkut ga gerak',
      'mulai keringet dingin takut kejebak lama di dalem',
      'langsung gedor2 atau panggil petugas biar dibukain dr luar',
    ],
    saboteurClues: [
      'airnya netes deres bgt dr atas sampe bikin lantai becek parah',
      'langsung geser tas sama sepatu biar ga kena basah',
      'dingin2 basah bikin risih bgt harus jinjit2 jalannya',
    ],
  },
  {
    crewEvent: 'Ada barang misterius ketinggalan',
    saboteurEvent: 'Ada orang asing salah duduk',
    crewClues: [
      'bengong liatin benda asing itu bingung mau dipegang atau lapor petugas',
      'keliatannya udah lama di situ ga ada yg ngaku punya siapa',
      'agak curiga tp penasaran juga isinya apa',
    ],
    saboteurClues: [
      'canggung bgt mau negur tp tempat kita udah diambil santai aja',
      'dia malah keliatan ga sadar salah tempat sambil main hp',
      'akhirnya bilang permisi pelan2 biar ga bikin drama',
    ],
  },
  {
    crewEvent: 'Sinyal HP mendadak hilang semua',
    saboteurEvent: 'Uang cash / HP ketinggalan',
    crewClues: [
      'langsung nyalain airplane mode trs matiin lagi berharap bar muncul',
      'ga bisa chat siapa2 atau buka maps padahal lagi butuh bgt',
      'angkat hp tinggi2 cari sudut yg ada koneksinya',
    ],
    saboteurClues: [
      'panik ngecek semua saku tas bolak balik tp beneran kosong',
      'keringet dingin mikir gimana caranya pulang atau bayar nanti',
      'langsung inget terakhir kali ditaruh di mana sebelum berangkat',
    ],
  },
  {
    crewEvent: 'Tiba-tiba ada orang teriak minta tolong',
    saboteurEvent: 'Tiba-tiba ada barang besar jatuh keras',
    crewClues: [
      'jantung langsung deg2an bingung mau nyamperin atau panggil sekuriti',
      'suaranya bikin semua orang langsung nengok ke satu arah',
      'suasana langsung tegang bgt ga ada yg berani bercanda',
    ],
    saboteurClues: [
      'suara brak nya kenceng bgt bikin semua orang langsung loncat kaget',
      'langsung mundur selangkah takut ada yg nimpa lagi dr atas',
      'abis kaget malah pada bengong liatin barangnya berantakan di lantai',
    ],
  },
  {
    crewEvent: 'Pembayaran QRIS error nggak bisa scan',
    saboteurEvent: 'Antrean diserobot orang tanpa rasa bersalah',
    crewClues: [
      'udah scan berkali2 muter terus sementara belakang udah nungguin',
      'senyum kikuk ke kasir sambil cari aplikasi bayar cadangan',
      'malu bgt dikira saldo kurang padahal sistemnya lagi gangguan',
    ],
    saboteurClues: [
      'langsung lirik sinis kesel bgt padahal kita udah nunggu lama',
      'mikir mau tegur halus atau langsung ngomong agak keras',
      'bikin mood langsung turun drastis di tempat',
    ],
  },
  {
    crewEvent: 'Ketemu kenalan lama tapi lupa namanya',
    saboteurEvent: 'Salah nyapa orang asing dikira teman',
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
    crewEvent: 'Bau asap aneh tiba-tiba tercium kuat',
    saboteurEvent: 'Lantai mendadak licin banget hampir terpeleset',
    crewClues: [
      'langsung tutup hidung sambil celingak celinguk nyari sumbernya',
      'khawatir ada korsleting atau sesuatu yg kebakar di deket situ',
      'langsung siap2 ngejauh ke arah udara terbuka',
    ],
    saboteurClues: [
      'tangan refleks ngepak cari pegangan biar ga jatuh tengkurap',
      'jantung mau copot hampir aja bikin malu dilihat banyak orang',
      'jalannya langsung pelan2 bgt kayak penguin biar aman',
    ],
  },
];

export const TIMES: string[] = [
  'jam 2 pagi',
  'pas hujan deras',
  'pas lagi rame banget',
  '5 menit sebelum tutup',
  'saat sendirian',
  'bareng teman lama',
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

function getProceduralComboKey(id: string): string | null {
  const match = /^proc-(\d+)-(\d+)-(\d+)-/.exec(id);
  return match ? `proc-${match[1]}-${match[2]}-${match[3]}` : null;
}

function pickRandomProceduralScene(excludeIds: string[] = []): WordPairCase {
  const persisted = loadPersistedUsedCaseIds();
  const excludedCombos = new Set<string>();
  for (const id of [...persisted, ...excludeIds]) {
    const comboKey = getProceduralComboKey(id);
    if (comboKey) excludedCombos.add(comboKey);
  }

  let chosenL = Math.floor(Math.random() * LOCATIONS.length);
  let chosenE = Math.floor(Math.random() * EVENT_PAIRS.length);
  let chosenT = Math.floor(Math.random() * TIMES.length);

  let foundUnused = false;
  for (let attempt = 0; attempt < 40; attempt++) {
    const l = Math.floor(Math.random() * LOCATIONS.length);
    const e = Math.floor(Math.random() * EVENT_PAIRS.length);
    const t = Math.floor(Math.random() * TIMES.length);
    if (!excludedCombos.has(`proc-${l}-${e}-${t}`)) {
      chosenL = l;
      chosenE = e;
      chosenT = t;
      foundUnused = true;
      break;
    }
  }

  if (!foundUnused) {
    const unusedCombos: Array<[number, number, number]> = [];
    for (let l = 0; l < LOCATIONS.length; l++) {
      for (let e = 0; e < EVENT_PAIRS.length; e++) {
        for (let t = 0; t < TIMES.length; t++) {
          if (!excludedCombos.has(`proc-${l}-${e}-${t}`)) {
            unusedCombos.push([l, e, t]);
          }
        }
      }
    }

    if (unusedCombos.length > 0) {
      [chosenL, chosenE, chosenT] =
        unusedCombos[Math.floor(Math.random() * unusedCombos.length)];
    } else {
      try {
        const kept = persisted.filter((id) => !id.startsWith('proc-'));
        localStorage.setItem(USED_CASES_STORAGE_KEY, JSON.stringify(kept));
      } catch {
        // ignore storage errors
      }
    }
  }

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
  excludeIds: string[] = []
): WordPairCase {
  if (category === 'scene') {
    return pickRandomProceduralScene(excludeIds);
  }
  if (category === 'words') {
    return pickRandomWordClusterPair(undefined, excludeIds);
  }
  if (
    category === 'food' ||
    category === 'hangout' ||
    category === 'popculture' ||
    category === 'activity'
  ) {
    return pickRandomWordClusterPair(category, excludeIds);
  }

  // 'all' mixes both Word Clusters (50%) and Procedural Scenes (50%)
  return Math.random() < 0.5
    ? pickRandomWordClusterPair(undefined, excludeIds)
    : pickRandomProceduralScene(excludeIds);
}

export function getCluesForWord(wordPair: WordPairCase, assignedWord: string): string[] {
  return assignedWord === wordPair.saboteurWord
    ? wordPair.saboteurClues
    : wordPair.crewClues;
}
