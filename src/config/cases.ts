export type WordCategory = 'all' | 'food' | 'social' | 'popculture';
export type ConcreteWordCategory = Exclude<WordCategory, 'all'>;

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
  all: 'ALL (ACAK)',
  food: 'FOOD',
  social: 'SOCIAL',
  popculture: 'POP CULTURE',
};

const DEFAULT_INTRO_TEXT =
  'Satu kata rahasia telah dibagikan ke tiap kursi. Salah satu di antara kalian memegang kata berbeda. Uji alibi mereka sebelum malam berakhir.';

export const WORD_PAIR_CASES: WordPairCase[] = [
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

export function getWordPairById(id: string): WordPairCase {
  return WORD_PAIR_CASES.find((c) => c.id === id) ?? WORD_PAIR_CASES[0];
}

export function pickRandomWordPair(
  category: WordCategory = 'all',
  excludeIds: string[] = []
): WordPairCase {
  const pool =
    category === 'all'
      ? WORD_PAIR_CASES
      : WORD_PAIR_CASES.filter((c) => c.category === category);
  const base = pool.length > 0 ? pool : WORD_PAIR_CASES;

  const unused =
    excludeIds.length > 0 ? base.filter((c) => !excludeIds.includes(c.id)) : base;
  if (unused.length > 0) {
    return unused[Math.floor(Math.random() * unused.length)];
  }

  // If all words in this category have been played, avoid at least the immediately previous one
  const lastId = excludeIds[excludeIds.length - 1];
  const withoutLast = lastId ? base.filter((c) => c.id !== lastId) : base;
  const source = withoutLast.length > 0 ? withoutLast : base;
  return source[Math.floor(Math.random() * source.length)];
}

export function getCluesForWord(wordPair: WordPairCase, assignedWord: string): string[] {
  return assignedWord === wordPair.saboteurWord
    ? wordPair.saboteurClues
    : wordPair.crewClues;
}
