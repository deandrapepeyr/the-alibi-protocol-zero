export type WordCategory =
  | 'scene'
  | 'location'
  | 'scenario'
  | 'all'
  | 'food'
  | 'social'
  | 'popculture';
export type ConcreteWordCategory = Exclude<WordCategory, 'all' | 'scene'>;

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
  location: 'LOKASI',
  scenario: 'SKENARIO',
  all: 'SEMUA (ACAK)',
  food: 'FOOD',
  social: 'SOCIAL',
  popculture: 'POP CULTURE',
};

export function isSceneCase(wordPair: WordPairCase): boolean {
  return wordPair.category === 'location' || wordPair.category === 'scenario';
}

const DEFAULT_INTRO_TEXT =
  'Satu kata rahasia telah dibagikan ke tiap kursi. Salah satu di antara kalian memegang kata berbeda. Uji alibi mereka sebelum malam berakhir.';

const SCENE_INTRO_TEXT =
  'Satu scene rahasia telah dibagikan ke tiap kursi. Salah satu di antara kalian berada di situasi berbeda. Uji alibi mereka sebelum malam berakhir.';

/* ============================================================================
 * PROCEDURAL SCENE GENERATOR (10 Locations × 8 Event Pairs × 6 Times = 480 Scenes)
 * Easy to expand anytime by simply appending items to the arrays below!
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

function clampIndex(n: number, max: number): number {
  if (!Number.isFinite(n) || max <= 0) return 0;
  return ((Math.floor(n) % max) + max) % max;
}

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
    category: 'scenario',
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

  // Try fast random sampling first to avoid repeating any Location+Event+Time combo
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

  // Fallback exhaustive scan if almost all 480 combos have been played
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
      // All 480 combos exhausted! Reset procedural history cleanly.
      try {
        const kept = persisted.filter((id) => !id.startsWith('proc-'));
        localStorage.setItem(USED_CASES_STORAGE_KEY, JSON.stringify(kept));
      } catch {
        // ignore storage errors
      }
    }
  }

  // Pick 2 distinct random questions from QUESTIONS
  const q1 = Math.floor(Math.random() * QUESTIONS.length);
  const q2Offset = 1 + Math.floor(Math.random() * (QUESTIONS.length - 1));
  const q2 = (q1 + q2Offset) % QUESTIONS.length;

  const generated = buildProceduralSceneCase(chosenL, chosenE, chosenT, q1, q2);
  persistUsedCaseId(generated.id, 500);
  return generated;
}

export const WORD_PAIR_CASES: WordPairCase[] = [
  // ================= LOKASI & SUASANA (20 Scene Pairs) =================
  {
    id: 'scene-konser-pasarmalam',
    code: 'L-01',
    category: 'location',
    crewWord: 'KONSER MUSIK MALAM',
    saboteurWord: 'PASAR MALAM / FESTIVAL KULINER',
    prompts: [
      'Hal paling berisik di tempat ini?',
      'Outfit apa yg paling nyaman dipakai ke sini?',
      'Hal paling bikin males kalau lagi ramai-ramainya?',
    ],
    crewClues: [
      'suara bass sama teriakan orang nyanyi bareng kenceng bgt',
      'kaos adem sama sepatu kets biar kuat berdiri berjam2',
      'orang depan ngangkat hp tinggi2 nutupin pandangan ke panggung',
    ],
    saboteurClues: [
      'suara abang2 nawarin jajan sama musik wahana kenceng bgt',
      'pake baju santai aja soalnya pasti bau asap makanan',
      'antreannya panjang parah trs susah cari tempat duduk buat makan',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-bandara-stasiun',
    code: 'L-02',
    category: 'location',
    crewWord: 'NUNGGU PESAWAT DELAY DI BANDARA',
    saboteurWord: 'NUNGGU KERETA DI STASIUN',
    prompts: [
      'Hal pertama yg kamu lakukan biar gak bosan?',
      'Suara pengumuman di sini biasanya bikin kamu ngapain?',
      'Barang wajib yg selalu ada di tanganmu di sini?',
    ],
    crewClues: [
      'cari colokan deket gate sambil beli kopi mahal buat ganjel',
      'langsung melotot liat layar jadwal takut gate pindah mendadak',
      'boarding pass sama koper kabin selalu deket badan',
    ],
    saboteurClues: [
      'duduk di bangku besi sambil liatin rel atau beli roti di minimarket',
      'langsung siap2 berdiri deket peron biar ga ketinggalan gerbong',
      'tiket barcode di hp sama tas ransel di pangkuan',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-bioskop-kamar',
    code: 'L-03',
    category: 'location',
    crewWord: 'NONTON BIOSKOP TENGAH MALAM',
    saboteurWord: 'MARATON FILM DI KAMAR GELAP',
    prompts: [
      'Cemilan atau minuman yg paling pas di suasana ini?',
      'Hal paling ganggu pas adegan lagi tegang?',
      'Posisi duduk/santai favorit kamu gimana?',
    ],
    crewClues: [
      'popcorn caramel gede sama cola dingin biar ga ngantuk',
      'orang belakang nendang kursi atau ada yg buka hp terang bgt',
      'duduk di baris tengah atas biar layar pas di depan mata',
    ],
    saboteurClues: [
      'apa aja yg ada di kulkas atau keripik seplastik gede',
      'wifi tiba2 muter buffering atau baterai laptop sekarat',
      'rebahan di balik selimut sambil ganjel bantal tinggi2',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-doktergigi-interview',
    code: 'L-04',
    category: 'location',
    crewWord: 'RUANG TUNGGU DOKTER GIGI',
    saboteurWord: 'RUANG TUNGGU INTERVIEW KERJA',
    prompts: [
      'Perasaan kamu pas nama kamu dipanggil masuk?',
      'Hal yg paling sering kamu lihat di ruangan ini?',
      'Kegiatan yg kamu lakuin buat nenangin diri?',
    ],
    crewClues: [
      'langsung deg2an ngebayangin suara alat bor yg ngilu',
      'poster anatomi mulut sama bau obat antiseptik yg khas',
      'scroll hp sambil komat kamit berdoa biar ga dicabut',
    ],
    saboteurClues: [
      'langsung tarik napas dalem sambil ngerapiin baju biar keliatan pede',
      'kandidat lain yg bajunya rapi semua sama kaca lobi kantor',
      'baca ulang catatan CV di hp sambil latihan perkenalan di kepala',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-warkop-coffeeshop',
    code: 'L-05',
    category: 'location',
    crewWord: 'NONGKRONG DI WARKOP JAM 2 PAGI',
    saboteurWord: 'NONGKRONG DI COFFEESHOP ESTETIK',
    prompts: [
      'Menu paling aman yg biasa kamu pesan?',
      'Tipe orang yg paling sering kamu temui di sini?',
      'Hal yg bikin betah berlama-lama di sini?',
    ],
    crewClues: [
      'indomie telor kornet sama es teh manis atau kopi item sachet',
      'anak motor, ojol istirahat, sama sirkel begadang ketawa kenceng',
      'harganya murah meriah sama bisa duduk santai ga usah jaim',
    ],
    saboteurClues: [
      'es kopi susu gula aren atau matcha latte plus croissant',
      'orang kerja buka laptop serius sama yg foto2 buat story',
      'AC dingin, wifi kenceng, sama lagunya chill bgt buat fokus',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-lift-terjebak',
    code: 'L-06',
    category: 'location',
    crewWord: 'DI DALAM LIFT PENUH ORANG ASING',
    saboteurWord: 'DI DALAM KRL / BUSWAY JAM PULANG KERJA',
    prompts: [
      'Posisi pandangan mata kamu biasanya ke arah mana?',
      'Hal paling bikin canggung di situasi ini?',
      'Hal pertama yg kamu rasakan pas akhirnya keluar?',
    ],
    crewClues: [
      'pura2 fokus liatin angka lantai di atas pintu atau layar hp',
      'ada yg bau parfum nyengat atau perut bunyi pas suasana hening bgt',
      'langsung lega bisa napas lega tanpa dempetan sama cermin',
    ],
    saboteurClues: [
      'pegangan tiang erat2 sambil liat rute stasiun biar ga kelewatan',
      'kaki keinjek atau tiba2 ngerem mendadak trs badan oleng ke orang lain',
      'akhirnya bisa jalan normal ga usah desek2an lagi di pintu',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-gym-kolamrenang',
    code: 'L-07',
    category: 'location',
    crewWord: 'GYM JAM PULANG KANTOR',
    saboteurWord: 'KOLAM RENANG UMUM WEEKEND',
    prompts: [
      'Hal paling ngeselin yg sering kejadian di sini?',
      'Barang wajib yg ada di tas kamu?',
      'Aroma atau suara khas yg langsung kerasa?',
    ],
    crewClues: [
      'alat yg mau dipake direbut orang yg cuma duduk main hp doang',
      'handuk kecil, botol minum, sama earphone biar fokus',
      'suara besi dumbbell kebanting sama musik jedag jedug kenceng',
    ],
    saboteurClues: [
      'jalur penuh anak kecil nyipratin air kemana mana',
      'baju ganti, kacamata air, sama sabun buat bilas abis itu',
      'bau kaporit yg nyengat bgt sama suara cipratan air rame',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-pantai-villa',
    code: 'L-08',
    category: 'location',
    crewWord: 'MALAM BARBEQUE DI PINGGIR PANTAI',
    saboteurWord: 'MALAM BARBEQUE DI VILLA PUNCAK',
    prompts: [
      'Baju yg paling pas dipakai di suasana ini?',
      'Suara alam yg paling kedengeran di belakang?',
      'Hal paling males pas acara udah selesai?',
    ],
    crewClues: [
      'kaos santai sama celana pendek soalnya anginnya lembap asin',
      'suara deburan ombak gelap yg konstan di kejauhan',
      'pasir nempel di kaki sama sendal bikin lengket semua',
    ],
    saboteurClues: [
      'jaket tebel atau hoodie soalnya udara malemnya menusuk bgt',
      'suara jangkrik, angin pohon pinus, sama kabut tipis turun',
      'beresin piring berminyak pake air keran yg dinginnya kayak es',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-kondangan-reuni',
    code: 'L-09',
    category: 'location',
    crewWord: 'DATANG KE KONDANGAN MANTAN',
    saboteurWord: 'DATANG KE REUNI SEKOLAH',
    prompts: [
      'Persiapan paling penting sebelum berangkat?',
      'Pertanyaan paling males yg pasti muncul?',
      'Strategi kamu biar cepat pulang dengan elegan?',
    ],
    crewClues: [
      'outfit harus paling cakep trs kalo bisa bawa gandengan biar ga kasian',
      'ditanyain kapan nyusul atau masih inget masa lalu ga',
      'salaman cepet di pelaminan, ambil zuppa soup, langsung kabur',
    ],
    saboteurClues: [
      'hafalin nama temen lama biar ga awkward kalo lupa muka',
      'ditanyain sekarang kerja dimana sama gaji udah berapa',
      'foto bareng satu sesi, ngobrol bentar, trs izin ada urusan keluarga',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-supermarket-ikea',
    code: 'L-10',
    category: 'location',
    crewWord: 'BELANJA BULANAN DI SUPERMARKET',
    saboteurWord: 'JALAN-JALAN DI IKEA WEEKEND',
    prompts: [
      'Niat awal datang vs kenyataan pas pulang?',
      'Bagian mana yg paling lama kamu habiskan waktunya?',
      'Hal yg paling bikin capek di sini?',
    ],
    crewClues: [
      'niat beli sabun sama beras eh malah penuh cemilan di keranjang',
      'lorong jajanan sama minuman dingin sambil bandingin promo',
      'antre kasir panjang bgt pas tanggal gajian weekend',
    ],
    saboteurClues: [
      'niat cuma liat2 inspirasi kamar eh pulangnya cuma beli es krim sama bakso',
      'showroom kamar estetik sambil nyobain duduk di sofa empuk',
      'jalurnya muter jauh bgt ga bisa langsung potong jalan keluar',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-barbershop-salon',
    code: 'L-11',
    category: 'location',
    crewWord: 'POTONG RAMBUT DI BARBERSHOP',
    saboteurWord: 'CREAMBATH / PIJAT DI SALON',
    prompts: [
      'Momen paling bikin deg-degan di kursi ini?',
      'Obrolan yg paling sering terjadi sama pegawainya?',
      'Perasaan kamu pas lihat hasil akhirnya di cermin?',
    ],
    crewClues: [
      'pas udah bilang rapihin dikit aja tp suaranya udah terlalu pendek',
      'ditanyain mau model apa trs bahas cuaca atau kerjaan bentar',
      'pura2 senyum bilang cocok bang padahal dalem hati nyesel',
    ],
    saboteurClues: [
      'pas kepala dipijet kenceng bgt sampe hampir ketiduran beneran',
      'ditawarin paket perawatan tambahan yg harganya lumayan mahal',
      'kepala enteng, wangi bgt, trs males gerak lagi',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-perpus-coworking',
    code: 'L-12',
    category: 'location',
    crewWord: 'PERPUSTAKAAN KAMPUS PAS MUSIM UJIAN',
    saboteurWord: 'COWORKING SPACE DI KANTOR STARTUP',
    prompts: [
      'Suasana paling khas di ruangan ini?',
      'Hal kecil yg langsung bikin orang lain melirik sinis?',
      'Alasan utama kamu datang ke sini?',
    ],
    crewClues: [
      'hening bgt cuma ada suara halaman dibalik sama ketikan pelan',
      'hp lupa di-silent atau buka bungkus snack yg kresek2 kenceng',
      'cari meja tenang ber-AC buat ngebut belajar H-1 ujian',
    ],
    saboteurClues: [
      'banyak orang pake headphone lagi call meeting sambil minum kopi',
      'ngomong terlalu kenceng pas meeting tanpa masuk phone booth',
      'butuh internet ngebut sama suasana produktif biar ga rebahan',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-karaoke-club',
    code: 'L-13',
    category: 'location',
    crewWord: 'RUANG KARAOKE BARENG TEMEN',
    saboteurWord: 'LIVE MUSIC BAR / LOUNGE MALAM',
    prompts: [
      'Lagu tipe apa yg pasti bikin suasana pecah?',
      'Hal paling kocak yg biasanya kejadian di sini?',
      'Kondisi kamu pas keluar dari tempat ini?',
    ],
    crewClues: [
      'lagu galau tahun 2000an yg semua orang hafal reff nya',
      'ada satu temen yg monopoli mic ga mau gantian sambil fals',
      'suara serak abis teriak2 tp hati puas bgt',
    ],
    saboteurClues: [
      'lagu nostalgia yg dibawain band panggung sambil sing along',
      'request lagu ke vokalisnya trs tiba2 disorot lampu panggung',
      'telinga agak berdenging tp mood naik parah',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-kemah-glamping',
    code: 'L-14',
    category: 'location',
    crewWord: 'CAMPING TENDA DI GUNUNG',
    saboteurWord: 'GLAMPING MEWAH DI PINGGIR DANAU',
    prompts: [
      'Hal paling menantang pas malam hari?',
      'Menu sarapan paling nikmat pas pagi?',
      'Hal yg paling kamu kangenin dari rumah?',
    ],
    crewClues: [
      'dingin nusuk tulang sama harus tahan kalo mau ke toilet gelap',
      'mie rebus panas sama kopi sachet dimasak pake kompor portable',
      'kasur empuk sama kamar mandi bersih berair hangat',
    ],
    saboteurClues: [
      'sinyal agak lemot sama banyak serangga deket lampu teras',
      'roti bakar, telor, sama kopi hangat sambil liat kabut air',
      'sebenarnya nyaman sih cuma pengen jajan ojol ga ada yg nyampe',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-bengkel-cucimobil',
    code: 'L-15',
    category: 'location',
    crewWord: 'NUNGGU SERVIS DI BENGKEL',
    saboteurWord: 'NUNGGU DI TEMPAT CUCI MOBIL / MOTOR',
    prompts: [
      'Biasanya kamu ngapain sambil nunggu selesai?',
      'Hal yg bikin deg-degan pas pegawainya nyamperin kamu?',
      'Berapa lama biasanya kamu terjebak di sini?',
    ],
    crewClues: [
      'duduk di ruang tunggu minum kopi gratis sambil liat mekanik kerja',
      'takut dikasih tau ada sparepart mahal yg harus diganti sekarang',
      'bisa 2 jam lebih kalo antrean servisnya lagi penuh bgt',
    ],
    saboteurClues: [
      'duduk di bangku pinggir sambil liatin busa salju disemprot kenceng',
      'takut baret halus keliatan atau tiba2 langit mendung mau ujan',
      'sekitar 30-45 menitan doang asal bukan hari minggu siang',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-ugd-apotek',
    code: 'L-16',
    category: 'location',
    crewWord: 'RUANG TUNGGU RUMAH SAKIT TENGAH MALAM',
    saboteurWord: 'LOBI HOTEL TUA TENGAH MALAM',
    prompts: [
      'Kesan pertama begitu kamu melangkah masuk?',
      'Suara yg paling terasa di keheningan tempat ini?',
      'Hal yg bikin kamu nggak nyaman berlama-lama?',
    ],
    crewClues: [
      'lampu putih terang bgt, dingin, sama bau disinfektan kuat',
      'suara langkah sepatu cepat, monitor bip pelan, sama tirai ditarik',
      'suasananya tegang dan bikin kepikiran hal macem2',
    ],
    saboteurClues: [
      'lampu kuning redup, karpet tebal, sama lorong panjang sepi bgt',
      'suara jam dinding, AC mendengung, sama bunyi lift kebuka sendiri',
      'kerasa kayak ada yg merhatiin dr ujung koridor yg gelap',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-warnet-rentalps',
    code: 'L-17',
    category: 'location',
    crewWord: 'WARNET BEGADANG PAKET MALAM',
    saboteurWord: 'RENTAL PS BARENG TONGKRONGAN',
    prompts: [
      'Suara paling ikonik yg selalu terdengar di sini?',
      'Makanan atau minuman sejuta umat di tempat ini?',
      'Momen paling bikin emosi pas lagi main?',
    ],
    crewClues: [
      'suara klik mouse brutal, keyboard mekanis, sama teriakan open mic',
      'indomie goreng kuah nyemek sama minuman dingin botol',
      'billing tinggal 2 menit pas match lagi seru2nya atau DC massal',
    ],
    saboteurClues: [
      'suara tombol stik dipencet kenceng sama sorakan gol menit akhir',
      'es teh manis plastik sama gorengan anget dr depan',
      'stik R1 nya macet atau analog lari sendiri pas mau nendang',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-mall-tutup',
    code: 'L-18',
    category: 'location',
    crewWord: 'MALL BESAR 10 MENIT SEBELUM TUTUP',
    saboteurWord: 'BANDARA TERMINAL SEPI JAM 3 PAGI',
    prompts: [
      'Suasana yg langsung berubah di sekitarmu?',
      'Hal yg bikin kamu jalan lebih cepat?',
      'Tipe orang yg masih tersisa di sana?',
    ],
    crewClues: [
      'musik mulai diganti lagu pulang sama rolling door toko mulai turun',
      'takut parkiran kekunci atau eskalator udah dimatiin semua',
      'cuma pegawai toko beres2, satpam, sama penonton bioskop terakhir',
    ],
    saboteurClues: [
      'sebagian besar toko tutup, lampu agak diredupin, tinggal suara koper',
      'takut ketiduran di bangku trs kelewatan jadwal subuh',
      'cuma penumpang transit yg tidur miring sama petugas kebersihan',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-rooftop-balkon',
    code: 'L-19',
    category: 'location',
    crewWord: 'ROOFTOP BAR GEDUNG TINGGI',
    saboteurWord: 'BALKON APARTEMEN LANTAI 30',
    prompts: [
      'Pemandangan terbaik yg kamu lihat dari sini?',
      'Sensasi udara di sekitar kamu gimana?',
      'Aktivitas paling enak dilakukan di sini?',
    ],
    crewClues: [
      'lampu kota 360 derajat sama lampu lounge hangat yg mewah',
      'angin kenceng sejuk sambil denger musik DJ pelan di belakang',
      'ngobrol santai sambil foto2 view malam pegang gelas minuman',
    ],
    saboteurClues: [
      'lampu jalanan kecil bgt di bawah kayak mainan sama langit gelap',
      'anginnya kenceng bgt bikin merinding kalo liat langsung ke bawah',
      'bengong sendirian malem2 sambil dengerin lagu pake earphone',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-dapur-kantin',
    code: 'L-20',
    category: 'location',
    crewWord: 'KANTIN KANTOR JAM 12 SIANG',
    saboteurWord: 'FOOD COURT MALL HARI MINGGU',
    prompts: [
      'Tantangan terbesar begitu kamu datang ke sini?',
      'Strategi andalan kamu biar nggak kalah cepat?',
      'Suasana suara di sekitarmu gimana?',
    ],
    crewClues: [
      'rebutan meja sama antrean lauk favorit yg cepet bgt abis',
      'turun jam 11.45 sebelum jam istirahat resmi dimulai',
      'rame obrolan kerjaan sama gibah tipis antar divisi',
    ],
    saboteurClues: [
      'cari meja kosong buat rombongan susah bgt penuh semua',
      'satu orang jagain meja duluan yg lain baru muter pesen makanan',
      'rame bgt suara keluarga, anak kecil, sama piring sendok',
    ],
    introText: SCENE_INTRO_TEXT,
  },

  // ================= SKENARIO / MOMEN APES (20 Scene Pairs) =================
  {
    id: 'scene-ketiduran-meeting-kereta',
    code: 'C-01',
    category: 'scenario',
    crewWord: 'KETIDURAN PAS MEETING / KULIAH ONLINE',
    saboteurWord: 'KETIDURAN DI KERETA / BUS SAMPAI KELEWATAN',
    prompts: [
      'Hal pertama yg langsung kamu cek pas kebangun?',
      'Reaksi panik spontan kamu gimana?',
      'Alasan paling klasik yg keluar dari mulutmu?',
    ],
    crewClues: [
      'langsung cek mic sama kamera nyala atau mati trs liat chat grup',
      'pura2 sinyal jelek atau langsung nanya tadi bahas apa ya',
      'bilang maaf tadi koneksi sempat putus atau audio bermasalah',
    ],
    saboteurClues: [
      'langsung melotot liat papan nama stasiun di luar jendela',
      'buruburu sambar tas trs lari ke pintu sebelum nutup lagi',
      'yaudah turun di pemberhentian berikutnya trs naik arah balik',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-dompet-qris',
    code: 'C-02',
    category: 'scenario',
    crewWord: 'NGE-DATE PERTAMA TAPI DOMPET KETINGGALAN',
    saboteurWord: 'MAKAN DI RESTO TAPI SALDO QRIS KURANG',
    prompts: [
      'Ekspresi wajah kamu pas sadar kejadian ini?',
      'Langkah darurat paling cepat yg kamu ambil?',
      'Hal yg paling kamu takutkan saat itu juga?',
    ],
    crewClues: [
      'keringet dingin sambil pura2 ngecek saku celana berkali2',
      'cek hp apakah bisa bayar digital atau minta tolong transfer temen',
      'malu parah takut dikira ga niat atau modus ga mau bayar',
    ],
    saboteurClues: [
      'senyum kikuk ke kasir sambil bilang bentar ya kak sinyalnya lemot',
      'buruburu pindahin saldo dr rekening lain atau chat temen pinjem bentar',
      'antrean di belakang udah melotot nungguin transaksi gagal mulu',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-salahkirim-keluarga-bos',
    code: 'C-03',
    category: 'scenario',
    crewWord: 'SALAH KIRIM CHAT KE GRUP KELUARGA',
    saboteurWord: 'SALAH KIRIM CHAT KE ATASAN / DOSEN',
    prompts: [
      'Kecepatan jari kamu dalam 3 detik pertama?',
      'Hal paling ngeri yg mungkin terjadi kalau telat hapus?',
      'Pesan klarifikasi apa yg akhirnya kamu kirim?',
    ],
    crewClues: [
      'panik cari tombol hapus untuk semua orang sblm dibaca tante',
      'langsung di-screenshot trs jadi bahan interogasi pas kumpul lebaran',
      'bilang maaf kepencet salah kirim ke grup sebelah hehe',
    ],
    saboteurClues: [
      'jantung langsung berhenti trs ngebut klik unsend sebelum centang biru',
      'takut langsung dipanggil evaluasi atau nilai jadi taruhannya',
      'mohon maaf pak/bu, pesan sebelumnya salah kirim, harap diabaikan',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-mandi-wifi',
    code: 'C-04',
    category: 'scenario',
    crewWord: 'LAGI MANDI SABUNAN TIBA-TIBA AIR MATI',
    saboteurWord: 'LAGI PUSH RANK TIBA-TIBA WIFI MATI',
    prompts: [
      'Kata pertama yg langsung keluar dari mulutmu?',
      'Berapa detik kamu bengong sebelum bertindak?',
      'Solusi darurat paling nekat yg pernah kamu lakuin?',
    ],
    crewClues: [
      'teriak nanya orang rumah kenapa kerannya mati pas mata masih perih',
      'bengong 5 detik sambil megang gayung kosong badan penuh busa',
      'terpaksa bilas pake air galon minum atau sisa air di ember',
    ],
    saboteurClues: [
      'langsung misuh2 liat ping merah 999ms pas lagi war penentuan',
      'langsung lompat nyalain tethering data HP secepat kilat',
      'pas berhasil reconnect eh tau2 udah kalah sama kena report AFK',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-lupanama-salahsapa',
    code: 'C-05',
    category: 'scenario',
    crewWord: 'KETEMU KENALAN LAMA TAPI LUPA NAMANYA',
    saboteurWord: 'DADAH-DADAH KE ORANG TAPI TERNYATA SALAH ORANG',
    prompts: [
      'Trik penyelamat muka andalan kamu?',
      'Seberapa lama rasa malunya masih keinget?',
      'Bahasa tubuh kamu pas sadar situasi ini?',
    ],
    crewClues: [
      'panggil pake bro, kak, atau eh kamu apa kabar tanpa sebut nama',
      'masih mikir keras sampe rumah ini tadi siapa ya asli lupa bgt',
      'senyum lebar sok akrab sambil nunggu dia nyebut clue nama sendiri',
    ],
    saboteurClues: [
      'langsung belokin tangan pura2 benerin rambut atau manggil orang belakangnya',
      'tiap mau tidur malem masih suka keinget terus bikin cringe sendiri',
      'langsung jalan cepet menunduk pura2 ga terjadi apa2',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-hplobat-nyasar',
    code: 'C-06',
    category: 'scenario',
    crewWord: 'HP LOWBAT 2% PAS LAGI BUTUH MAPS DI JALAN',
    saboteurWord: 'KUNCI MOTOR / RUMAH KETINGGALAN DI DALAM',
    prompts: [
      'Hal pertama yg langsung kamu cari di sekitarmu?',
      'Level kepanikan kamu dari 1 sampai 10?',
      'Cara kamu akhirnya keluar dari masalah ini?',
    ],
    crewClues: [
      'langsung turunin brightness mentok sama matiin semua aplikasi lain',
      'panik bgt apalagi malem2 di daerah yg ga hafal jalan pulang',
      'hafalin belokan 3 langkah ke depan atau nanya orang pinggir jalan',
    ],
    saboteurClues: [
      'langsung intip jendela atau cek semua kantong siapa tau ada serep',
      'kesel bgt sama diri sendiri padahal baru aja dipegang semenit lalu',
      'terpaksa panggil tukang kunci atau nunggu orang rumah pulang',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-telat-alarm',
    code: 'C-07',
    category: 'scenario',
    crewWord: 'BANGUN KESIANGAN PADAHAL ADA JADWAL PENTING',
    saboteurWord: 'SALAH LIAT JADWAL DATANG KECEPETAN 2 JAM',
    prompts: [
      'Reaksi pertama kamu pas lihat jam di HP?',
      'Berapa menit waktu yg kamu butuhkan buat siap-siap?',
      'Perasaan kamu pas akhirnya sampai di lokasi?',
    ],
    crewClues: [
      'langsung lompat dr kasur jantung mau copot liat jam udah lewat',
      'rekor mandi bebek 5 menit langsung sambar baju tanpa sarapan',
      'ngos2an masuk ruangan sambil nunduk takut diliatin semua orang',
    ],
    saboteurClues: [
      'bengong liat ruangan masih kosong melompong ga ada satu orang pun',
      'padahal udah buru2 bangun pagi eh ternyata salah baca jam',
      'akhirnya nongkrong dulu di minimarket deket situ sambil nunggu',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-hujan-jemuran',
    code: 'C-08',
    category: 'scenario',
    crewWord: 'TERJEBAK HUJAN DERAS TANPA PAYUNG DI LUAR',
    saboteurWord: 'HUJAN DERAS TAPI JEMURAN DI RUMAH BELUM DIANGKAT',
    prompts: [
      'Pikiran pertama yg langsung melintas di kepala?',
      'Keputusan paling realistis yg kamu ambil?',
      'Kondisi akhirnya gimana?',
    ],
    crewClues: [
      'cari teras minimarket buat neduh sambil liat harga ojol langsung naik 3x',
      'nunggu reda setengah jam atau nekat terobos pake tas nutupin kepala',
      'sepatu basah kuyup sama kedinginan nyampe rumah',
    ],
    saboteurClues: [
      'langsung inget baju favorit yg baru dicuci masih gantung di luar',
      'chat orang rumah cepet2 atau pasrah aja nunggu nyampe rumah',
      'pas pulang udah basah semua terpaksa ulang jemur dr awal',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-ketawa-serius',
    code: 'C-09',
    category: 'scenario',
    crewWord: 'PENGEN KETAWA PAS SUASANA LAGI SERIUS BANGET',
    saboteurWord: 'NAHAN BERSIN / BATUK DI RUANGAN HENING',
    prompts: [
      'Cara kamu nahan biar nggak ketahuan orang lain?',
      'Apa yg terjadi kalau tatapan matamu ketemu teman sebelah?',
      'Ekspresi muka kamu pas lagi nahan banget?',
    ],
    crewClues: [
      'gigit bibir dalem kuat2 sambil pura2 fokus baca kertas di meja',
      'langsung pecah ambyar ga bisa ditahan lagi makanya ga boleh lirik',
      'muka merah nahan senyum bahu geter2 sendiri',
    ],
    saboteurClues: [
      'tutup hidung/mulut rapet2 sambil minum air biar reda',
      'malah tambah gatel tenggorokan makin diliatin orang makin gugup',
      'mata langsung berair muka tegang takut suaranya meledak kenceng',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-paket-cod',
    code: 'C-10',
    category: 'scenario',
    crewWord: 'BELANJA ONLINE TAPI BARANG DATANG JAUH DARI FOTO',
    saboteurWord: 'PESAN MAKANAN ONLINE TAPI MENU SALAH KIRIM',
    prompts: [
      'Reaksi pertama pas buka bungkusannya?',
      'Langkah selanjutnya yg kamu lakuin di aplikasi?',
      'Hal yg bikin kamu masih agak kesel?',
    ],
    crewClues: [
      'ketawa miris liat ukurannya mini bgt beda jauh dr gambar katalog',
      'foto bukti unboxing trs klik komplain atau kasih bintang kecil',
      'udah nungguin seminggu pengirimannya eh hasilnya zonk',
    ],
    saboteurClues: [
      'bengong liat isi kotaknya padahal udah laper parah ngebayangin menu tadi',
      'lapor pusat bantuan buat refund sambil mikir ini tetep dimakan aja ga ya',
      'perut udah keroncongan males nunggu pesen ulang lagi',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-stalking-kelike',
    code: 'C-11',
    category: 'scenario',
    crewWord: 'STALKING AKUN ORANG EH KEPENCET LIKE FOTO 3 TAHUN LALU',
    saboteurWord: 'SCREENSHOT CHAT ORANG EH MALAH KE-KIRIM KE ORANGNYA',
    prompts: [
      'Detik pertama pas sadar jari kamu kepencet?',
      'Tindakan darurat paling cepat yg kamu ambil?',
      'Seberapa besar keinginanmu buat hapus akun?',
    ],
    crewClues: [
      'langsung lempar hp ke kasur trs buru2 unlike padahal notif udah masuk',
      'sempet kepikiran mau block atau deactivate akun sementara biar aman',
      'malunya ga ketulungan soalnya ketahuan scroll sampe bawah bgt',
    ],
    saboteurClues: [
      'darah langsung naik ke kepala panik klik hapus pesan secepat cahaya',
      'mikir keras mau bikin alesan apa biar ga ketahuan lagi nge-gibah',
      'rasanya pengen pindah planet aja pas liat statusnya udah read',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-baterai-presentasi',
    code: 'C-12',
    category: 'scenario',
    crewWord: 'LAPTOP RESTART UPDATE SENDIRI PAS MAU PRESENTASI',
    saboteurWord: 'MIC LUPA DI-MUTE PAS LAGI NGOMEL DI MEETING ONLINE',
    prompts: [
      'Suasana ruangan dalam 5 detik setelah kejadian?',
      'Cara kamu menyelamatkan situasi biar tetap profesional?',
      'Pelajaran paling mahal dari kejadian ini?',
    ],
    crewClues: [
      'semua orang di ruangan langsung diem liatin layar biru muter2',
      'langsung pinjem laptop temen atau buka slide lewat hp sambil improvisasi',
      'lain kali selalu backup file di drive sama matiin auto update',
    ],
    saboteurClues: [
      'hening mencekam satu call tiba2 berhenti ngomong semua',
      'langsung klik mute panik trs pura2 ga terjadi apa2 atau minta maaf',
      'selalu cek ikon mic merah dua kali sebelum buka mulut',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-parkir-lupa',
    code: 'C-13',
    category: 'scenario',
    crewWord: 'LUPA LOKASI PARKIR KENDARAAN DI MALL BESAR',
    saboteurWord: 'KARTU PARKIR / E-TOLL HILANG PAS DI DEPAN PALANG',
    prompts: [
      'Hal pertama yg kamu lakukan buat ngatasin ini?',
      'Hal paling bikin stres di momen ini?',
      'Berapa lama biasanya masalah ini kelar?',
    ],
    crewClues: [
      'jalan mondar mandir tiap lantai sambil pencet remote alarm biar bunyi',
      'kaki udah pegel bawa belanjaan tp mobilnya ga ketemu2',
      'bisa 20 menitan muter basement gara2 lupa foto tiang hurufnya',
    ],
    saboteurClues: [
      'bongkar semua tas sama dashboard mobil sambil keringet dingin',
      'antrean kendaraan di belakang udah mulai klakson ga sabar',
      'akhirnya pencet tombol bantuan petugas buat bayar denda atau tap cadangan',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-kecoa-mati-lampu',
    code: 'C-14',
    category: 'scenario',
    crewWord: 'KECOA TIBA-TIBA TERBANG DI DALAM KAMAR',
    saboteurWord: 'MATI LAMPU TOTAL MALAM-MALAM SAAT SENDIRIAN',
    prompts: [
      'Reaksi spontan pertama kamu?',
      'Benda pertama yg langsung kamu raih?',
      'Berapa lama sampai kamu bisa tenang lagi?',
    ],
    crewClues: [
      'langsung lompat ke atas kasur atau lari keluar kamar sambil teriak',
      'cari sendal, sapu, atau semprotan serangga buat senjata darurat',
      'selama belum ketemu jasadnya ga bakal berani tidur tenang',
    ],
    saboteurClues: [
      'langsung diem membeku dengerin suara sekitar yg jadi sepi bgt',
      'raba2 cari hp buat nyalain senter trs cek grup komplek',
      'baru tenang kalo lampu udah nyala lagi atau liat tetangga jg mati',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-makanpedas-tumpah',
    code: 'C-15',
    category: 'scenario',
    crewWord: 'BAJU PUTIH KETUMPAHAN SAUS / KOPI PAS ACARA',
    saboteurWord: 'SEPATU / SENDAL PUTUS DI TENGAH JALAN',
    prompts: [
      'Reaksi pertama kamu pas baru nyadar?',
      'Trik darurat paling kreatif buat nutupin/ngatasin?',
      'Mood kamu sisa hari itu jadi gimana?',
    ],
    crewClues: [
      'langsung panik lari ke toilet cuci pake air sama tisu tp malah melebar',
      'tutupin pake jaket, tas selempang, atau lipet posisi biar ga keliatan',
      'jadi kurang pede tiap kali difoto atau ketemu orang baru',
    ],
    saboteurClues: [
      'langsung berhenti jalan pincang sebelah sambil liat sekeliling',
      'cari minimarket terdekat buat beli lem atau beli sendal jepit darurat',
      'jalan pelan2 bgt sambil berharap ga ketemu orang yg dikenal',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-kado-ulangtahun',
    code: 'C-16',
    category: 'scenario',
    crewWord: 'LUPA ULANG TAHUN ORANG TERDEKAT',
    saboteurWord: 'LUPA BALAS CHAT PENTING SELAMA 3 HARI',
    prompts: [
      'Momen pas kamu akhirnya baru sadar?',
      'Jurusan minta maaf andalan kamu gimana?',
      'Cara kamu menebus kesalahan biar dia nggak ngambek?',
    ],
    crewClues: [
      'pas liat story temen lain ngucapin atau notif kalender telat muncul',
      'langsung telepon sambil bilang sengaja ngucapin terakhir biar berkesan',
      'langsung beliin makanan favorit atau ajak traktir dadakan',
    ],
    saboteurClues: [
      'pas buka aplikasi eh chatnya udah tenggelem jauh di bawah padahal udah kebaca',
      'bilang maaf bgt baru sempet bales kemarin lagi hectic parah',
      'langsung bales panjang lebar sama respons super cepet abis itu',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-kamar-berantakan',
    code: 'C-17',
    category: 'scenario',
    crewWord: 'TAMU DATANG MENDADAK PADAHAL RUMAH BERANTAKAN',
    saboteurWord: 'VIDEO CALL MENDADAK PAS BARU BANGUN TIDUR',
    prompts: [
      'Waktu 30 detik sebelum dibuka, kamu ngapain aja?',
      'Bagian mana yg paling buru-buru kamu sembunyikan?',
      'Ekspresi kamu pas akhirnya tampil di depan mereka?',
    ],
    crewClues: [
      'lempar semua baju sama barang ke dalem satu kamar trs tutup pintunya',
      'tumpukan cucian, piring kotor, sama kabel berantakan di sofa',
      'senyum ramah bilang masuk2 maaf agak berantakan dikit ya',
    ],
    saboteurClues: [
      'buru2 sisir rambut pake tangan, cari posisi cahaya bagus, trs pake kacamata',
      'bantal berantakan di belakang sama muka bantal masih belekan',
      'angkat sambil miringin kamera dikit biar cuma keliatan setengah muka',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-potong-antrean',
    code: 'C-18',
    category: 'scenario',
    crewWord: 'ANTRIAN KAMU DISEROBOT ORANG TANPA RASA BERSALAH',
    saboteurWord: 'TEMEN PINJEM DUIT BILANG BESOK TAPI NGILANG SEBULAN',
    prompts: [
      'Reaksi awal kamu: langsung tegur atau dipendem dulu?',
      'Kalimat sindiran halus atau langsung yg kepikiran?',
      'Seberapa cepat emosi kamu naik di situasi ini?',
    ],
    crewClues: [
      'biasanya lirik sinis dulu baru negur permisi pak/bu antreannya di belakang',
      'maaf ya saya udah berdiri di sini dari tadi loh',
      'langsung kesel bgt apalagi kalo antreannya udah panjang sama panas',
    ],
    saboteurClues: [
      'awalnya sungkan nagih tp lama2 kesel liat dia update story jalan2 terus',
      'eh btw yg kemarin aman kan bro, aku lagi butuh juga nih',
      'anehnya malah kita yg lebih ga enak pas mau nagih hak sendiri',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-file-belumdisave',
    code: 'C-19',
    category: 'scenario',
    crewWord: 'KERJAAN 3 JAM HILANG KARENA LUPA DI-SAVE',
    saboteurWord: 'HP JATUH LAYAR RETAK PAS BARU BELI',
    prompts: [
      'Ekspresi kamu selama 10 detik pertama?',
      'Tahap penolakan (denial) yg kamu rasakan?',
      'Apa yg akhirnya kamu lakukan setelah sadar kenyataan?',
    ],
    crewClues: [
      'diem melongo natap layar kosong sambil berharap ada auto-recovery',
      'klik undo berkali2 sama cek folder temp berharap masih nyangkut',
      'tarik napas panjang, istirahat 10 menit, trs terpaksa ketik ulang dr nol',
    ],
    saboteurClues: [
      'lama bgt ga berani ngebalik hpnya dr lantai takut liat layarnya',
      'berharap yg retak cuma tempered glass nya doang bukan LCD nya',
      'cek harga servis sambil nyesel kenapa tadi ga pake casing tebel',
    ],
    introText: SCENE_INTRO_TEXT,
  },
  {
    id: 'scene-liburan-batal',
    code: 'C-20',
    category: 'scenario',
    crewWord: 'RENCANA LIBURAN GRUP BATAL H-1',
    saboteurWord: 'ACARA NONGKRONG TAPI YANG DATANG CUMA BERDUA',
    prompts: [
      'Alasan klasik yg paling sering dipakai teman yg batal?',
      'Perasaan kamu yg sudah siap dari jauh-jauh hari?',
      'Akhirnya hari itu kamu pakai buat apa?',
    ],
    crewClues: [
      'tiba2 ada acara keluarga mendadak atau ga dapet izin di menit terakhir',
      'udah packing sama beli outfit eh malah wacana abadi lagi',
      'yaudah rebahan di rumah atau tetep berangkat sendiri buat healing',
    ],
    saboteurClues: [
      'bilang otw trs tiba2 ngabarin lagi ujan atau kecapekan habis kerja',
      'padahal di grup kemaren pada semangat bgt bilang pasti dateng semua',
      'malah jadi deep talk berdua lebih asik drpd rame2',
    ],
    introText: SCENE_INTRO_TEXT,
  },

  // ================= FOOD (12 pairs) =================
  {
    id: 'kopi-teh',
    code: 'F-01',
    category: 'food',
    crewWord: 'KOPI',
    saboteurWord: 'TEH',
    prompts: ['Paling pas diminum jam berapa?', 'Lebih suka versi panas atau dingin?'],
    crewClues: [
      'paling pas pagi bgt sih pas mata masih berat mau kerja',
      'gw tim es sih biar seger tp paitnya tetep kerasa',
      'kalo sore minum ini kadang bikin susah tidur malemnya',
    ],
    saboteurClues: [
      'sore2 santai abis makan paling enak minum ini',
      'panas enak dingin jg enak, apalagi kalo manisnya pas',
      'minuman paling aman sih mau diminum kapan aja ga bikin deg2an',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'kfc-mcd',
    code: 'F-02',
    category: 'food',
    crewWord: 'KFC',
    saboteurWord: 'MCD',
    prompts: ['Menu paling wajib dipesan di sini?', 'Paling enak ke sini jam berapa?'],
    crewClues: [
      'yg paling wajib sih kulit crispy nya sama nasi anget',
      'jam makan siang atau malem laper parah langsung gas ke sini',
      'saus sambelnya sama paket kombo ayamnya ga ada obat',
    ],
    saboteurClues: [
      'menu wajib gw kentang goreng sama es krim cone nya sih',
      'tengah malem drive thru pas laper bgt paling mantep',
      'kadang ke sini cuma buat beli burger sama mcflurry doang',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'mieinstan-bubur',
    code: 'F-03',
    category: 'food',
    crewWord: 'MIE INSTAN',
    saboteurWord: 'BUBUR AYAM',
    prompts: ['Topping wajib biar makin nikmat?', 'Biasanya makan ini pas suasana gimana?'],
    crewClues: [
      'wajib pake telor setengah mateng sama cabe rawit sih',
      'paling nikmat pas ujan malem2 atau tanggal tua',
      'baunya doang udah bikin laper satu ruangan',
    ],
    saboteurClues: [
      'kacang kedelai sama kerupuk yg banyak itu wajib bgt',
      'biasanya pagi2 bgt pas sarapan sebelum beraktivitas',
      'tim diaduk atau gak diaduk selalu jadi debat sih ini',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'bakso-mieayam',
    code: 'F-04',
    category: 'food',
    crewWord: 'BAKSO',
    saboteurWord: 'MIE AYAM',
    prompts: ['Bumbu tambahan yg gak boleh ketinggalan?', 'Paling enak dibeli di gerobak atau resto?'],
    crewClues: [
      'kecap manis sama sambel banyak plus cuka dikit biar seger',
      'gerobak abang2 keliling justru lebih gurih kuahnya drpd resto',
      'yg ada urat atau isi telornya itu favorit gw bgt',
    ],
    saboteurClues: [
      'saus sambel sama acar atau pangsit goreng wajib bgt ada',
      'gerobak pinggir jalan yg porsinya brutal paling juara sih',
      'paling enak kalo topping daging manisnya dikasih banyak',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'nasgor-nasduk',
    code: 'F-05',
    category: 'food',
    crewWord: 'NASI GORENG',
    saboteurWord: 'NASI UDUK',
    prompts: ['Lauk pendamping paling cocok?', 'Lebih sering beli pagi atau malam?'],
    crewClues: [
      'telor ceplok setengah mateng sama kerupuk udah paling bener',
      'jelas malem sih abang2 yg bunyi tek tek di depan komplek',
      'yg dimasak pake wajan gede sampe wangi smoky itu juara',
    ],
    saboteurClues: [
      'bihun goreng, orek tempe, sama sambel kacang wajib bgt',
      'seringnya pagi buat sarapan sih sblm berangkat',
      'wanginya gurih santan bgt apalagi ditaburin bawang goreng',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'eskrim-coklat',
    code: 'F-06',
    category: 'food',
    crewWord: 'ES KRIM',
    saboteurWord: 'COKLAT',
    prompts: ['Varian rasa favorit kamu apa?', 'Biasanya makan ini pas mood lagi gimana?'],
    crewClues: [
      'gw paling suka vanila atau stroberi yg lumer dingin gitu',
      'pas cuaca gerah bgt atau abis makan pedes paling cocok',
      'harus cepet dimakan sih sebelum meleleh kemana mana',
    ],
    saboteurClues: [
      'yg agak dark pahit dikit atau ada kacangnya enak bgt',
      'pas lagi stres atau butuh moodbooster manis biasanya gw makan ini',
      'gampang dikantongin buat cemilan pas lagi kerja atau nonton',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'sate-rendang',
    code: 'F-07',
    category: 'food',
    crewWord: 'SATE',
    saboteurWord: 'RENDANG',
    prompts: ['Hal pertama yg terlintas dari aromanya?', 'Paling enak dimakan bareng apa?'],
    crewClues: [
      'bau asap bakaran arangnya tuh langsung bikin laper parah',
      'paling mantep pake lontong sama bumbu kacang + bawang merah',
      'biasanya ditusuk tusuk trs dibakar sambil dikipasin',
    ],
    saboteurClues: [
      'wangi rempah sama santan pekatnya kerasa bgt dr jauh',
      'nasi putih anget sama daun singkong + sambel ijo udah kelar',
      'makin dipanasin berulang kali malah makin meresap bumbunya',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'pizza-burger',
    code: 'F-08',
    category: 'food',
    crewWord: 'PIZZA',
    saboteurWord: 'BURGER',
    prompts: ['Lebih seru makan sendiri atau rame-rame?', 'Bagian paling enak dari makanan ini?'],
    crewClues: [
      'jelas rame2 sih soalnya potongannya banyak buat sharing',
      'keju lelehnya pas ditarik sama pinggiran rotinya yg crunchy',
      'datengnya selalu pake kotak gepeng gede gitu',
    ],
    saboteurClues: [
      'makan sendiri aja udah cukup buat satu porsi kenyang',
      'daging patty juicy sama keju leleh di dalem rotinya sih',
      'kadang makannya agak ribet kalo isiannya ketebalan',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'martabak-terangbulan',
    code: 'F-09',
    category: 'food',
    crewWord: 'MARTABAK TELUR',
    saboteurWord: 'MARTABAK MANIS',
    prompts: ['Biasanya beli ini jam berapa?', 'Isian atau rasa favorit kamu apa?'],
    crewClues: [
      'malem2 sih biasanya beli buat cemilan bareng keluarga',
      'daging cincang sama daun bawang yg banyak plus kuah cuko',
      'kulit luarnya garing bgt apalagi pas masih baru diangkat',
    ],
    saboteurClues: [
      'malem sih paling cocok buat dessert abis makan malem',
      'keju susu sama meses udah kombinasi klasik paling bener',
      'tebel empuk trs olesan menteganya bikin wangi bgt',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'boba-matcha',
    code: 'F-10',
    category: 'food',
    crewWord: 'BOBA',
    saboteurWord: 'MATCHA',
    prompts: ['Level manis favorit kamu seberapa?', 'Satu kata buat rasanya?'],
    crewClues: [
      'less sugar aja sih soalnya gula arennya udah manis bgt',
      'kenyal2 manis gitu bikin nagih dikunyah',
      'sedotannya harus gede biar topping itemnya bisa naik',
    ],
    saboteurClues: [
      'gw suka yg ga terlalu manis biar rasa pait daunnya kerasa',
      'earthy tp creamy, yg ga suka biasanya bilang mirip rumput',
      'warnanya ijo khas bgt gampang dikenalin dr jauh',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'sushi-ramen',
    code: 'F-11',
    category: 'food',
    crewWord: 'SUSHI',
    saboteurWord: 'RAMEN',
    prompts: ['Alat makan yg biasa dipakai?', 'Lebih nikmat dimakan dingin atau panas?'],
    crewClues: [
      'biasanya pake sumpit sih trs dicocol kecap asin dikit',
      'enakan suhu ruang atau agak dingin biar ikannya seger',
      'sekali suap langsung masuk mulut satu potong',
    ],
    saboteurClues: [
      'wajib pake sumpit sama sendok bebek buat kuahnya',
      'harus panas mengepul sih biar kuah kaldunya nampol',
      'paling enak kalo ada telor ajitama setengah matengnya',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'soto-rawon',
    code: 'F-12',
    category: 'food',
    crewWord: 'SOTO',
    saboteurWord: 'RAWON',
    prompts: ['Warna kuahnya identik dengan apa?', 'Pelengkap wajib di mangkoknya?'],
    crewClues: [
      'kuahnya kuning seger gitu sih biasanya ada aroma kunyit',
      'koya, jeruk nipis, sama soun wajib ada biar mantep',
      'enak bgt dimakan pas pagi atau pas lagi agak meriang',
    ],
    saboteurClues: [
      'kuahnya item pekat khas bgt beda dr yg lain',
      'tauge pendek sama telor asin itu pasangan wajibnya sih',
      'potongan daging sapinya empuk bgt berenang di kuah gelap',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },

  // ================= SOCIAL (12 pairs) =================
  {
    id: 'mantan-gebetan',
    code: 'S-01',
    category: 'social',
    crewWord: 'MANTAN',
    saboteurWord: 'GEBETAN',
    prompts: ['Satu kata yg paling menggambarkan?', 'Reaksi kamu kalau ketemu di jalan?'],
    crewClues: [
      'masa lalu sih yg kadang masih suka bikin awkward',
      'pura2 liat hp atau senyum tipis doang trs jalan cepet',
      'kadang masih ada fotonya nyelip di galeri lama',
    ],
    saboteurClues: [
      'bikin deg2an tiap kali notif chatnya muncul di layar',
      'langsung benerin rambut trs salting sendiri kalo ketemu',
      'statusnya masih abu2 belum ada kepastian jelas',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'kuliah-kerja',
    code: 'S-02',
    category: 'social',
    crewWord: 'KULIAH',
    saboteurWord: 'KERJA',
    prompts: ['Hal yg paling bikin capek dari ini?', 'Hari apa yg paling ditunggu?'],
    crewClues: [
      'tugas kelompok yg cuma dikerjain satu orang sama revisi dosen',
      'hari libur semester atau pas kelas tiba2 dibatalin',
      'masih bisa bolos titip absen kalo lagi males bangun',
    ],
    saboteurClues: [
      'meeting ga kelar2 sama revisi mendadak dr atasan sih',
      'jumat sore sama tanggal gajian jelas paling ditunggu',
      'tiap senin pagi rasanya berat bgt mau mulai',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'gym-jogging',
    code: 'S-03',
    category: 'social',
    crewWord: 'GYM',
    saboteurWord: 'JOGGING',
    prompts: ['Perlengkapan wajib yg harus dibawa?', 'Biasanya dilakukan di dalam atau luar ruangan?'],
    crewClues: [
      'botol minum, handuk kecil, sama kartu member wajib dibawa',
      'jelas di dalem ruangan ber-AC sih biar ga kepanasan',
      'kadang niatnya angkat beban tp malah kebanyakan foto cermin',
    ],
    saboteurClues: [
      'sepatu lari yg nyaman sama earphone biar ga bosen',
      'di luar ruangan sih biasanya keliling taman atau komplek pagi2',
      'ga perlu bayar bulanan mahal tinggal modal niat bangun pagi',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'pantai-gunung',
    code: 'S-04',
    category: 'social',
    crewWord: 'PANTAI',
    saboteurWord: 'GUNUNG',
    prompts: ['Outfit wajib kalau mau ke sini?', 'Momen paling keren pas lagi di sana?'],
    crewClues: [
      'kaos santai, celana pendek, sama kacamata item + sunscreen',
      'liat sunset sore2 sambil denger suara ombak itu juara',
      'pulang2 pasti kulit agak gosong sama ada pasir di sendal',
    ],
    saboteurClues: [
      'jaket tebel, sepatu trekking, sama kupluk biar ga kedinginan',
      'pas sampe puncak liat lautan awan sama sunrise pagi2',
      'napas ngos2an pas naik tp pemandangannya bayar lunas',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'motor-mobil',
    code: 'S-05',
    category: 'social',
    crewWord: 'MOTOR',
    saboteurWord: 'MOBIL',
    prompts: ['Hal paling menyebalkan pas macet?', 'Bisa muat berapa orang biasanya?'],
    crewClues: [
      'kepanasan kena asap knalpot atau tiba2 turun ujan di jalan',
      'normalnya sih maksimal 2 orang aja biar ga keberatan',
      'enaknya bisa nyelip2 di sela kemacetan biar cepet sampe',
    ],
    saboteurClues: [
      'cuma bisa diem melongo ga bisa nyelip sambil dengerin lagu',
      'bisa muat 4 sampe 7 orang bareng keluarga atau temen',
      'aman sih kalo ujan ga bakal basah kuyup',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'kucing-anjing',
    code: 'S-06',
    category: 'social',
    crewWord: 'KUCING',
    saboteurWord: 'ANJING',
    prompts: ['Sifat paling khas dari hewan ini?', 'Hal paling lucu yg sering dilakuinnya?'],
    crewClues: [
      'cuek bgt kalo dipanggil kecuali pas lagi jam makan',
      'suka tidur di posisi aneh atau tiba2 lari kenceng tengah malem',
      'paling demen masuk ke dalem kardus kosong',
    ],
    saboteurClues: [
      'setia bgt sama heboh tiap kali pemiliknya baru pulang',
      'ekornya goyang kenceng bgt pas diajak main lempar bola',
      'kalo ada tamu asing dateng langsung gonggong keras',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'hujan-panas',
    code: 'S-07',
    category: 'social',
    crewWord: 'HUJAN',
    saboteurWord: 'PANAS',
    prompts: ['Kegiatan paling enak pas cuaca gini?', 'Barang yg wajib dibawa keluar rumah?'],
    crewClues: [
      'tiduran di bawah selimut atau makan yg berkuah anget',
      'payung atau jas ujan wajib bgt sedia di tas',
      'suara rintiknya bikin ngantuk bgt sih asli',
    ],
    saboteurClues: [
      'ngadem di ruangan AC sambil minum es yg banyak',
      'sunscreen, topi, atau kipas mini wajib ada di tas',
      'keluar bentar aja keringet udah bercucuran parah',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'liburan-gajian',
    code: 'S-08',
    category: 'social',
    crewWord: 'LIBURAN',
    saboteurWord: 'GAJIAN',
    prompts: ['Hal pertama yg langsung kamu lakuin?', 'Seberapa cepat biasanya ini berlalu?'],
    crewClues: [
      'matikan alarm pagi trs siapin koper atau rebahan puas',
      'rasanya cepet bgt sih baru kerasa bentar udah senin lagi',
      'bikin pikiran fresh tp baliknya kadang malah lebih capek',
    ],
    saboteurClues: [
      'langsung cek saldo trs bayar tagihan sama checkout keranjang',
      'cuma numpang lewat doang perasaan beberapa hari udah tipis lagi',
      'tiap akhir bulan momen ini yg paling bikin senyum',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'kos-apartemen',
    code: 'S-09',
    category: 'social',
    crewWord: 'KOS',
    saboteurWord: 'APARTEMEN',
    prompts: ['Masalah paling klasik yg sering kejadian?', 'Fasilitas yg paling dicari?'],
    crewClues: [
      'wifi lemot, sendal ilang, atau ibu pemilik yg galak',
      'kamar mandi dalem sama parkiran aman itu wajib dicari',
      'biasanya deket kampus atau kantor biar irit ongkos',
    ],
    saboteurClues: [
      'nunggu lift lama pas jam berangkat atau biaya IPL mahal',
      'kolam renang, gym, sama view kota dr lantai atas sih',
      'aksesnya harus pake kartu tap khusus buat naik lift',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'nongkrong-rebahan',
    code: 'S-10',
    category: 'social',
    crewWord: 'NONGKRONG',
    saboteurWord: 'REBAHAN',
    prompts: ['Biasanya ngabisin berapa jam buat ini?', 'Paling cocok dilakukan malam minggu atau hari biasa?'],
    crewClues: [
      'niatnya cuma 1 jam eh tau2 udah 4 jam ngobrol ngalor ngidul',
      'malem minggu paling rame sih bareng sirkel di kafe',
      'dompet suka ikut jebol kalo keseringan',
    ],
    saboteurClues: [
      'bisa seharian penuh di kasur sambil scroll hp ga sadar waktu',
      'kapan aja cocok sih apalagi pas weekend ga ada jadwal',
      'hobi paling murah meriah ga perlu keluar duit sama sekali',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'introvert-ekstrovert',
    code: 'S-11',
    category: 'social',
    crewWord: 'INTROVERT',
    saboteurWord: 'EKSTROVERT',
    prompts: ['Cara paling ampuh buat nge-charge energi?', 'Reaksi mereka pas diajak ke pesta dadakan?'],
    crewClues: [
      'sendirian di kamar tenang tanpa ngobrol sama siapa2',
      'langsung mikir seribu alesan buat nolak secara halus',
      'social battery nya cepet abis kalo di tempat terlalu rame',
    ],
    saboteurClues: [
      'ketemu banyak orang baru sama ngobrol rame2 justru makin semangat',
      'langsung gas tanpa mikir panjang malah semangat milih baju',
      'kalo kelamaan sendirian di rumah malah bosen parah',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'nikah-wisuda',
    code: 'S-12',
    category: 'social',
    crewWord: 'NIKAH',
    saboteurWord: 'WISUDA',
    prompts: ['Pertanyaan paling sering muncul dari keluarga?', 'Persiapan yg paling bikin ribet?'],
    crewClues: [
      'pertanyaan kapan nyusul atau calonnya mana selalu muncul',
      'ngurus catering, gedung, sama daftar tamu undangan bikin pusing',
      'sekali seumur hidup jadi semuanya pengen tampil maksimal',
    ],
    saboteurClues: [
      'abis lulus mau kerja dimana itu pertanyaan template bgt',
      'ribet ngurus toga, kebaya/jas, sama cari slot foto keluarga',
      'momen lega bgt setelah bertahun2 berjuang ngerjain skripsi',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },

  // ================= POP CULTURE (12 pairs) =================
  {
    id: 'ios-android',
    code: 'P-01',
    category: 'popculture',
    crewWord: 'IOS',
    saboteurWord: 'ANDROID',
    prompts: ['Hal yg paling sering bikin kesel?', 'Alasan utama orang milih ini?'],
    crewClues: [
      'baterai cepet drop sama harga aksesorisnya yg mahal bgt',
      'kameranya stabil buat story sama ekosistemnya enak',
      'kadang mau transfer file ke perangkat lain agak ribet',
    ],
    saboteurClues: [
      'kadang ada iklan bawaan atau pilihan merknya kebanyakan',
      'bebas kustomisasi, fast charging kenceng, sama banyak pilihan harga',
      'lebih fleksibel buat install macem2 aplikasi',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'instagram-tiktok',
    code: 'P-02',
    category: 'popculture',
    crewWord: 'INSTAGRAM',
    saboteurWord: 'TIKTOK',
    prompts: ['Konten apa yg paling sering lewat di beranda kamu?', 'Fitur yg paling sering kamu pakai?'],
    crewClues: [
      'foto estetik temen liburan sama meme receh di explore',
      'paling sering sih buka story sama bales DM',
      'profilnya rapi bgt buat pamer feed foto',
    ],
    saboteurClues: [
      'video pendek joget, review makanan, sama racun belanja',
      'scroll FYP terus sampe lupa jam tidur sih',
      'algoritmanya serem bgt selalu tau apa yg lagi kita pikirin',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'bioskop-netflix',
    code: 'P-03',
    category: 'popculture',
    crewWord: 'BIOSKOP',
    saboteurWord: 'NETFLIX',
    prompts: ['Cemilan wajib sambil nonton?', 'Hal paling ganggu pas lagi seru-serunya?'],
    crewClues: [
      'popcorn caramel gede sama cola dingin wajib bgt beli',
      'orang di belakang nendang kursi atau ada yg main hp terang bgt',
      'suara sound systemnya bikin merinding apalagi layar gede',
    ],
    saboteurClues: [
      'cemilan apa aja yg ada di kulkas atau pesan ojol ke rumah',
      'wifi tiba2 buffering muter2 atau bingung milih film 1 jam sendiri',
      'enaknya bisa dipause kapan aja kalo mau ke kamar mandi',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'spotify-youtube',
    code: 'P-04',
    category: 'popculture',
    crewWord: 'SPOTIFY',
    saboteurWord: 'YOUTUBE',
    prompts: ['Kapan waktu paling sering buka aplikasi ini?', 'Fitur paling ngeselin kalau belum premium?'],
    crewClues: [
      'pas lagi di jalan, kerja, atau sebelum tidur buat dengerin playlist',
      'ga bisa skip lagu sesuka hati sama shuffle otomatis mulu',
      'tiap akhir tahun selalu ditunggu rangkuman wrapped nya',
    ],
    saboteurClues: [
      'pas lagi makan sendirian wajib bgt buka ini buat tontonan',
      'iklan dobel yg ga bisa diskip sama ga bisa diputer pas layar mati',
      'dari tutorial sampe podcast panjang semua ada di sini',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'valorant-mlbb',
    code: 'P-05',
    category: 'popculture',
    crewWord: 'VALORANT',
    saboteurWord: 'MOBILE LEGENDS',
    prompts: ['Hal yg paling bikin emosi di game ini?', 'Mainnya lebih enak pakai perangkat apa?'],
    crewClues: [
      'temen yg nge-bait terus atau kena one-tap headshot dr musuh',
      'jelas wajib di PC pake mouse sama headset biar denger step',
      'kalo tim ga ada yg mau pake smoker udah pasti susah menang',
    ],
    saboteurClues: [
      'ketemu tim dark system yg rebutan lane atau AFK pas ranked',
      'main santai di HP sambil rebahan atau nongkrong bareng temen',
      'kalo udah late game sekali blunder langsung rata base nya',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'anime-drakor',
    code: 'P-06',
    category: 'popculture',
    crewWord: 'ANIME',
    saboteurWord: 'DRAKOR',
    prompts: ['Biasanya durasi 1 episode berapa lama?', 'Adegan klise yg hampir selalu ada?'],
    crewClues: [
      'sekitar 20 menitan doang jadi gampang bgt maraton banyak episode',
      'karakter utama teriak kenceng trs tiba2 dapet kekuatan persahabatan',
      'lagu openingnya sering bgt terngiang2 di kepala',
    ],
    saboteurClues: [
      'rata2 1 jam lebih per episode, bisa mewek semaleman',
      'adegan ketabrak truk putih atau payung berdua pas ujan',
      'biasanya cuma 16 episode tp bikin susah move on',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'marvel-dc',
    code: 'P-07',
    category: 'popculture',
    crewWord: 'MARVEL',
    saboteurWord: 'DC',
    prompts: ['Karakter paling ikonik menurutmu?', 'Nuansa filmnya cenderung terang atau gelap?'],
    crewClues: [
      'yg pake baju besi merah emas sama yg bisa ngeluarin jaring sih',
      'lebih cerah penuh bercandaan sama wajib nunggu post-credit scene',
      'semuanya nyambung satu semesta panjang bgt',
    ],
    saboteurClues: [
      'yg pake kostum kelelawar gelap sama yg kuat bgt pake jubah merah',
      'nuansanya lebih gelap, serius, dan kelam bgt atmosfernya',
      'musuh badutnya bahkan lebih terkenal dr bbrp heronya',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'kpop-jpop',
    code: 'P-08',
    category: 'popculture',
    crewWord: 'K-POP',
    saboteurWord: 'J-POP',
    prompts: ['Ciri khas paling gampang dikenali dari musiknya?', 'Hal yg bikin fansnya loyal banget?'],
    crewClues: [
      'koreografi dance nya sinkron parah sama visual MV super niat',
      'koleksi photocard, lightstick, sama voting chart tiap comeback',
      'member grupnya sering gantian nyanyi sama bagian rap',
    ],
    saboteurClues: [
      'melodinya cepet, instrumen gitar/band nya kuat bgt, sering jadi OST',
      'vibe konsernya rame bgt sama banyak lagu yg nemenin masa kecil',
      'banyak solois atau duo yg musiknya unik bgt',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'ps5-pc',
    code: 'P-09',
    category: 'popculture',
    crewWord: 'PLAYSTATION',
    saboteurWord: 'PC GAMING',
    prompts: ['Kelebihan utamanya dibanding platform lain?', 'Kendala klasik yg sering dialami pemainnya?'],
    crewClues: [
      'tinggal colok TV langsung main ga ribet setting grafik',
      'harga gamenya lumayan mahal sama harus langganan buat main online',
      'stik nya enak bgt ada getaran adaptif di triggernya',
    ],
    saboteurClues: [
      'bisa di-upgrade komponennya, mod bebas, sama multifungsi buat kerja',
      'kalo tiba2 crash, driver error, atau spek ga kuat bikin pusing',
      'harganya bisa bikin dompet nangis kalo ngejar rata kanan RGB',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'whatsapp-discord',
    code: 'P-10',
    category: 'popculture',
    crewWord: 'WHATSAPP',
    saboteurWord: 'DISCORD',
    prompts: ['Biasanya dipakai buat ngobrol sama siapa?', 'Notifikasi paling bikin males di sini?'],
    crewClues: [
      'keluarga, grup kantor, sampe abang paket semuanya di sini',
      'grup kerjaan yg rame malem2 atau centang biru yg ga dibales',
      'hampir semua orang di HP pasti punya aplikasi ijo ini',
    ],
    saboteurClues: [
      'temen mabar game atau komunitas hobi di server khusus',
      'kena tag @everyone dr admin server padahal cuma info ga penting',
      'enaknya bisa masuk voice channel sambil share screen bareng',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'horor-komedi',
    code: 'P-11',
    category: 'popculture',
    crewWord: 'FILM HOROR',
    saboteurWord: 'FILM KOMEDI',
    prompts: ['Lebih seru ditonton sendirian atau rame-rame?', 'Reaksi spontan kamu pas nonton ini?'],
    crewClues: [
      'rame2 sih kalo sendirian malem2 bisa kebayang pas mau ke WC',
      'nutup muka pake tangan sambil ngintip dr sela jari pas jumpscare',
      'musiknya tiba2 sepi tuh pertanda bakal ada yg ngagetin',
    ],
    saboteurClues: [
      'rame2 makin pecah sih ketawanya tp sendiri jg tetep asik',
      'ngakak sampe sakit perut atau tepuk tangan refleks',
      'paling cocok ditonton pas lagi capek butuh hiburan ringan',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'chatgpt-google',
    code: 'P-12',
    category: 'popculture',
    crewWord: 'CHATGPT',
    saboteurWord: 'GOOGLE',
    prompts: ['Biasanya kamu buka ini pas lagi butuh apa?', 'Hal yg kadang bikin jawabannya kurang pas?'],
    crewClues: [
      'pas butuh ringkasan cepet, ide tulisan, atau bantu benerin kode',
      'kadang suka ngarang jawaban pede bgt padahal salah',
      'enaknya tinggal ngobrol kayak nanya temen pinter',
    ],
    saboteurClues: [
      'cari berita terbaru, lokasi tempat, atau link website spesifik',
      'halaman atasnya sering penuh iklan sama artikel SEO panjang',
      'udah jadi refleks jari tiap kali penasaran sama sesuatu',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },

  // ================= ULTRA-CLOSE / HARD MODE PAIRS (10 pairs) =================
  {
    id: 'kopihitam-americano',
    code: 'F-13',
    category: 'food',
    crewWord: 'KOPI HITAM',
    saboteurWord: 'AMERICANO',
    prompts: ['Biasanya beli atau bikin ini di mana?', 'Gimana rasanya di tenggorokan?'],
    crewClues: [
      'sering bgt nemu di warkop atau seduh sendiri pake air panas di rumah',
      'pekat bgt sama kadang masih ada ampas halus di dasar gelas',
      'harganya murah meriah merakyat bgt',
    ],
    saboteurClues: [
      'sering pesen di coffeeshop modern pake gelas plastik sama es batu',
      'rasanya bersih tanpa ampas, agak encer tp tetep pahit seger',
      'biasanya dibuat dr shot espresso yg ditambahin air dingin',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'indomie-miesedaap',
    code: 'F-14',
    category: 'food',
    crewWord: 'INDOMIE GORENG',
    saboteurWord: 'MIE SEDAAP GORENG',
    prompts: ['Ciri khas paling gampang dikenali dr toppingnya?', 'Paling pas dimakan berapa bungkus?'],
    crewClues: [
      'bumbu gurih manisnya legend bgt sama ada bawang goreng keringnya',
      'satu bungkus kurang dua bungkus kekenyangan sih asli',
      'warna bungkus putih merahnya udah ikonik sampe luar negeri',
    ],
    saboteurClues: [
      'bawang goreng kriuknya banyak bgt sama teksturnya agak lebih kenyal',
      'satu bungkus aja udah gurih nendang bgt di lidah',
      'bumbu kecap sama kriuk2nya tuh yg bikin beda tipis dr saingannya',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'estehmanis-lemontea',
    code: 'F-15',
    category: 'food',
    crewWord: 'ES TEH MANIS',
    saboteurWord: 'LEMON TEA',
    prompts: ['Rasa dominannya pas pertama kali diseruput?', 'Biasanya dipesen di tempat makan kayak gimana?'],
    crewClues: [
      'manis dingin seger doang ga ada rasa asemnya sama sekali',
      'dari warteg sampe resto mahal pasti selalu ada di menu',
      'minuman sejuta umat paling murah pas makan siang',
    ],
    saboteurClues: [
      'manis tp langsung ketabrak rasa asem seger di lidah',
      'sering ada di kafe atau resto dan kadang dikasih irisan buah kuning',
      'enak bgt buat netralin rasa berminyak abis makan gorengan',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'alfamart-indomaret',
    code: 'S-13',
    category: 'social',
    crewWord: 'ALFAMART',
    saboteurWord: 'INDOMARET',
    prompts: ['Warna seragam atau logo tokonya identik dengan apa?', 'Biasanya ke sini buat beli apa?'],
    crewClues: [
      'identik sama warna merah kuning biru mencolok dr pinggir jalan',
      'beli air mineral, cemilan, atau top up e-wallet sekalian ngadem',
      'sering bgt berdiri persis di seberang saingannya',
    ],
    saboteurClues: [
      'identik sama warna biru merah kuning plus maskot lebah atau logo point',
      'beli minuman dingin, kopi cup, atau jajan cemilan malem2',
      'kadang ada versi point nya yg bisa sekalian nongkrong',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'grab-gojek',
    code: 'S-14',
    category: 'social',
    crewWord: 'GRAB',
    saboteurWord: 'GOJEK',
    prompts: ['Warna jaket drivernya gimana?', 'Fitur yg paling sering kamu pakai di aplikasinya?'],
    crewClues: [
      'jaketnya ijo terang dengan garis putih, sering ada promo langganan unlimited',
      'paling sering pesen makanan sama transportasi pas lagi buru2',
      'aplikasinya sering nyambung sama dompet digital warna ungu',
    ],
    saboteurClues: [
      'jaketnya ijo gelap khas karya anak bangsa yg udah ada dr dulu',
      'paling sering pesen ojek, kirim barang, sama bayar pake saldo ijo',
      'hampir tiap jalanan di Indo pasti nemu drivernya',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'dana-ovo',
    code: 'S-15',
    category: 'social',
    crewWord: 'DANA',
    saboteurWord: 'OVO',
    prompts: ['Warna utama aplikasinya apa?', 'Biasanya kamu pakai ini buat bayar apa?'],
    crewClues: [
      'aplikasinya warna biru cerah dengan ikon dompet putih',
      'sering buat scan QRIS, kirim saldo gratis biaya admin, sama beli pulsa',
      'kadang suka ada fitur kaget bagi2 saldo link di grup',
    ],
    saboteurClues: [
      'aplikasinya warna ungu khas bgt gampang dikenalin',
      'sering dipakai buat bayar parkir mall, pesan ojol, sama scan QRIS',
      'kadang dpt poin cashback yg bisa dipakai belanja lagi',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'shopee-tokopedia',
    code: 'S-16',
    category: 'social',
    crewWord: 'SHOPEE',
    saboteurWord: 'TOKOPEDIA',
    prompts: ['Warna aplikasi & promo khasnya apa?', 'Barang apa yg paling sering kamu beli di sini?'],
    crewClues: [
      'warna oranye terang, terkenal sama gratis ongkir sama live streaming jualan',
      'sering checkout baju, aksesoris murah, sampe jajan makanan',
      'bunyi notifikasinya khas bgt kalo lagi ada pesanan masuk',
    ],
    saboteurClues: [
      'warna ijo segar, tampilannya rapi bgt dan sering dicari buat barang elektronik',
      'sering beli gadget, perlengkapan hobi, atau kebutuhan rumah tangga',
      'dulu identik bgt sama maskot burung hantu ijo',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'whatsapp-telegram',
    code: 'P-13',
    category: 'popculture',
    crewWord: 'WHATSAPP',
    saboteurWord: 'TELEGRAM',
    prompts: ['Warna ikon aplikasinya apa?', 'Kelebihan utama yg bikin orang pakai ini?'],
    crewClues: [
      'ikon ijo gambar telepon yg udah wajib ada di semua HP orang Indo',
      'semua kontak keluarga sampe kerjaan nyambung otomatis lewat nomor HP',
      'bisa bikin status harian yg ilang dalam 24 jam',
    ],
    saboteurClues: [
      'ikon biru gambar pesawat kertas, enteng bgt dipakai di HP maupun PC',
      'bisa kirim file gede tanpa kompresi, banyak stiker animasi, sama channel gede',
      'chatnya kesimpen di cloud jadi ga bikin memori HP cepet penuh',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'netflix-disneyplus',
    code: 'P-14',
    category: 'popculture',
    crewWord: 'NETFLIX',
    saboteurWord: 'DISNEY+',
    prompts: ['Warna logo & bunyi pembukanya khas gimana?', 'Tontonan paling populer di platform ini?'],
    crewClues: [
      'logo huruf merah di latar item dengan bunyi tudum yg ikonik bgt',
      'banyak serial original, drakor hits, sama film dokumenter kriminal',
      'sering bikin bingung milih tontonan saking banyaknya katalog',
    ],
    saboteurClues: [
      'logo biru gelap berkilau khas film keluarga dan animasi legendaris',
      'gudangnya film superhero, animasi Pixar, sama Star Wars',
      'paling cocok buat nostalgia film masa kecil sama maraton superhero',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
  {
    id: 'spotify-applemusic',
    code: 'P-15',
    category: 'popculture',
    crewWord: 'SPOTIFY',
    saboteurWord: 'APPLE MUSIC',
    prompts: ['Warna tema aplikasinya identik dengan apa?', 'Fitur paling disukai dr aplikasi musik ini?'],
    crewClues: [
      'warna ijo item, gampang bgt nemu playlist buatan orang lain sama podcast',
      'fitur rangkuman akhir tahunnya selalu rame dipamerin di medsos',
      'ada versi gratisnya walaupun diselingi iklan',
    ],
    saboteurClues: [
      'warna merah pink bersih yg nyatu bgt sama ekosistem iPhone',
      'kualitas audio lossless & spatial audio nya jernih bgt plus lirik karaoke',
      'ga ada versi gratisnya tp integrasinya mulus bgt buat pengguna iOS',
    ],
    introText: DEFAULT_INTRO_TEXT,
  },
];

const USED_CASES_STORAGE_KEY = 'alibi_used_case_ids_v1';

export function loadPersistedUsedCaseIds(): string[] {
  try {
    const raw = localStorage.getItem(USED_CASES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function persistUsedCaseId(caseId: string, maxKeep = 200): void {
  try {
    const current = loadPersistedUsedCaseIds().filter((id) => id !== caseId);
    const next = [...current, caseId].slice(-maxKeep);
    localStorage.setItem(USED_CASES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

export function getCasesForCategory(category: WordCategory): WordPairCase[] {
  if (category === 'all') return WORD_PAIR_CASES;
  if (category === 'scene') {
    return WORD_PAIR_CASES.filter(
      (c) => c.category === 'location' || c.category === 'scenario'
    );
  }
  return WORD_PAIR_CASES.filter((c) => c.category === category);
}

export function getWordPairById(id: string): WordPairCase {
  const procedural = parseProceduralCaseId(id);
  if (procedural) return procedural;
  return WORD_PAIR_CASES.find((c) => c.id === id) ?? WORD_PAIR_CASES[0];
}

export function pickRandomWordPair(
  category: WordCategory = 'scene',
  excludeIds: string[] = []
): WordPairCase {
  // Primary mode: Procedural Scene Generator (480 unique Location × Event × Time combinations)
  if (category === 'scene') {
    return pickRandomProceduralScene(excludeIds);
  }

  const pool = getCasesForCategory(category);
  const base = pool.length > 0 ? pool : WORD_PAIR_CASES;

  // Combine in-memory excludeIds with persisted localStorage history so scenes/words
  // NEVER repeat across rounds, cycles, or browser refreshes until the full pool is exhausted!
  const persisted = loadPersistedUsedCaseIds();
  const combinedExcluded = new Set<string>([...persisted, ...excludeIds]);

  const unused = base.filter((c) => !combinedExcluded.has(c.id));
  if (unused.length > 0) {
    const picked = unused[Math.floor(Math.random() * unused.length)];
    persistUsedCaseId(picked.id, 500);
    return picked;
  }

  // Entire pool has been played! Reset this category's persisted history while still avoiding
  // the immediately previous case so we never get a back-to-back repeat.
  const lastId = excludeIds[excludeIds.length - 1] ?? persisted[persisted.length - 1];
  try {
    const poolIds = new Set(base.map((c) => c.id));
    const kept = persisted.filter((id) => !poolIds.has(id) || id === lastId);
    localStorage.setItem(USED_CASES_STORAGE_KEY, JSON.stringify(kept));
  } catch {
    // ignore storage errors
  }

  const withoutLast = lastId ? base.filter((c) => c.id !== lastId) : base;
  const source = withoutLast.length > 0 ? withoutLast : base;
  const picked = source[Math.floor(Math.random() * source.length)];
  persistUsedCaseId(picked.id, 500);
  return picked;
}

export function getCluesForWord(wordPair: WordPairCase, assignedWord: string): string[] {
  return assignedWord === wordPair.saboteurWord
    ? wordPair.saboteurClues
    : wordPair.crewClues;
}
