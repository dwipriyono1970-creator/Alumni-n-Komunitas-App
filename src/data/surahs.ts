import { SURAH_LIST_114 } from './masterData';

export interface QariItem {
  id: string;
  name: string;
  shortName: string;
  folder: string;
}

export interface SurahInfo {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: 'Makkiyah' | 'Madaniyah';
  juz: number;
}

export interface AyatItem {
  nomorAyat: number;
  teksArab: string;
  teksLatin: string;
  teksIndonesia: string;
  audioUrl?: string;
}

export const QARI_LIST: QariItem[] = [
  {
    id: 'alafasy',
    name: 'Syaikh Mishary Rashid Alafasy',
    shortName: 'Alafasy',
    folder: 'Alafasy_128kbps',
  },
  {
    id: 'sudais',
    name: 'Syaikh Abdurrahman As-Sudais',
    shortName: 'As-Sudais',
    folder: 'Abdurrahmaan_As-Sudais_192kbps',
  },
  {
    id: 'hanirifai',
    name: 'Syaikh Hani Ar-Rifai',
    shortName: 'Hani Ar-Rifai',
    folder: 'Hani_Rifai_192kbps',
  },
];

export function getEveryAyahUrl(qariFolder: string, surahNo: number, ayatNo: number): string {
  const s = String(surahNo).padStart(3, '0');
  const a = String(ayatNo).padStart(3, '0');
  return `https://everyayah.com/data/${qariFolder}/${s}${a}.mp3`;
}

// Nama kaligrafi Arab untuk 114 surah (urutan 1 s/d 114)
const SURAH_ARABIC_NAMES: string[] = [
  'الفاتحة', 'البقرة', 'آل عمران', 'النساء', 'المائدة', 'الأنعام', 'الأعراف', 'الأنفال', 'التوبة', 'يونس',
  'هود', 'يوسف', 'الرعد', 'إبراهيم', 'الحجر', 'النحل', 'الإسراء', 'الكهف', 'مريم', 'طه',
  'الأنبياء', 'الحج', 'المؤمنون', 'النور', 'الفرقان', 'الشعراء', 'النمل', 'القصص', 'العنكبوت', 'الروم',
  'لقمان', 'السجدة', 'الأحزاب', 'سبأ', 'فاطر', 'يس', 'الصافات', 'ص', 'الزمر', 'غافر',
  'فصلت', 'الشورى', 'الزخرف', 'الدخان', 'الجاثية', 'الأحقاف', 'محمد', 'الفتح', 'الحجرات', 'ق',
  'الذاريات', 'الطور', 'النجم', 'القمر', 'الرحمن', 'الواقعة', 'الحديد', 'المجادلة', 'الحشر', 'الممتحنة',
  'الصف', 'الجمعة', 'المنافقون', 'التغابن', 'الطلاق', 'التحريم', 'الملك', 'القلم', 'الحاقة', 'المعارج',
  'نوح', 'الجن', 'المزمل', 'المدثر', 'القيامة', 'الإنسان', 'المرسلات', 'النبأ', 'النازعات', 'عبس',
  'التكوير', 'الإنفطار', 'المطففين', 'الإنشقاق', 'البروج', 'الطارق', 'الأعلى', 'الغاشية', 'الفجر', 'البلد',
  'الشمس', 'الليل', 'الضحى', 'الشرح', 'التين', 'العلق', 'القدر', 'البينة', 'الزلزلة', 'العاديات',
  'القارعة', 'التكاثر', 'العصر', 'الهمزة', 'الفيل', 'قريش', 'الماعون', 'الكوثر', 'الكافرون', 'النصر',
  'المسد', 'الإخلاص', 'الفلق', 'الناس',
];

// Juz awal untuk setiap surah (urutan 1 s/d 114)
const SURAH_START_JUZ: number[] = [
  1, 1, 3, 4, 6, 7, 8, 9, 10, 11,
  11, 12, 13, 13, 14, 14, 15, 15, 16, 16,
  17, 17, 18, 18, 18, 19, 19, 20, 20, 21,
  21, 21, 21, 22, 22, 22, 23, 23, 23, 24,
  24, 25, 25, 25, 25, 26, 26, 26, 26, 26,
  26, 27, 27, 27, 27, 27, 27, 28, 28, 28,
  28, 28, 28, 28, 28, 28, 29, 29, 29, 29,
  29, 29, 29, 29, 29, 29, 29, 30, 30, 30,
  30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  30, 30, 30, 30, 30, 30, 30, 30, 30, 30,
  30, 30, 30, 30,
];

export const SURAHS_LIST: SurahInfo[] = SURAH_LIST_114.map((item, idx) => ({
  number: idx + 1,
  name: SURAH_ARABIC_NAMES[idx] || '',
  englishName: item[0],
  englishNameTranslation: item[1],
  numberOfAyahs: item[2],
  revelationType: item[3],
  juz: SURAH_START_JUZ[idx] || 1,
}));

// Cache offline untuk surah yang paling sering dibuka agar tampil instan walau tanpa sinyal
export const OFFLINE_AYAT_DICT: Record<number, AyatItem[]> = {
  1: [
    {
      nomorAyat: 1,
      teksArab: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
      teksLatin: 'Bismillāhir-raḥmānir-raḥīm(i).',
      teksIndonesia: 'Dengan nama Allah Yang Maha Pengasih lagi Maha Penyayang.',
    },
    {
      nomorAyat: 2,
      teksArab: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
      teksLatin: 'Al-ḥamdu lillāhi rabbil-‘ālamīn(a).',
      teksIndonesia: 'Segala puji bagi Allah, Tuhan semesta alam.',
    },
    {
      nomorAyat: 3,
      teksArab: 'الرَّحْمَٰنِ الرَّحِيمِ',
      teksLatin: 'Ar-raḥmānir-raḥīm(i).',
      teksIndonesia: 'Yang Maha Pengasih lagi Maha Penyayang,',
    },
    {
      nomorAyat: 4,
      teksArab: 'مَالِكِ يَوْمِ الدِّينِ',
      teksLatin: 'Māliki yaumid-dīn(i).',
      teksIndonesia: 'Pemilik hari Pembalasan.',
    },
    {
      nomorAyat: 5,
      teksArab: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ',
      teksLatin: 'Iyyāka na‘budu wa iyyāka nasta‘īn(u).',
      teksIndonesia: 'Hanya kepada Engkaulah kami menyembah dan hanya kepada Engkaulah kami mohon pertolongan.',
    },
    {
      nomorAyat: 6,
      teksArab: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ',
      teksLatin: 'Ihdinaṣ-ṣirāṭal-mustaqīm(a).',
      teksIndonesia: 'Bimbinglah kami ke jalan yang lurus,',
    },
    {
      nomorAyat: 7,
      teksArab: 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ',
      teksLatin: 'Ṣirāṭal-lażīna an‘amta ‘alaihim gairil-magḍūbi ‘alaihim wa laḍ-ḍāllīn(a).',
      teksIndonesia:
        '(yaitu) jalan orang-orang yang telah Engkau beri nikmat, bukan (jalan) mereka yang dimurkai dan bukan (pula jalan) orang-orang yang sesat.',
    },
  ],
  112: [
    {
      nomorAyat: 1,
      teksArab: 'قُلْ هُوَ اللَّهُ أَحَدٌ',
      teksLatin: 'Qul huwallāhu aḥad(un).',
      teksIndonesia: 'Katakanlah (Nabi Muhammad), "Dialah Allah Yang Maha Esa.',
    },
    {
      nomorAyat: 2,
      teksArab: 'اللَّهُ الصَّمَدُ',
      teksLatin: 'Allāhuṣ-ṣamad(u).',
      teksIndonesia: 'Allah tempat meminta segala sesuatu.',
    },
    {
      nomorAyat: 3,
      teksArab: 'لَمْ يَلِدْ وَلَمْ يُولَدْ',
      teksLatin: 'Lam yalid wa lam yūlad.',
      teksIndonesia: 'Dia tidak beranak dan tidak pula diperanakkan,',
    },
    {
      nomorAyat: 4,
      teksArab: 'وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ',
      teksLatin: 'Wa lam yakul lahū kufuwan aḥad(un).',
      teksIndonesia: 'serta tidak ada sesuatu pun yang setara dengan-Nya."',
    },
  ],
};

export const POPULAR_SURAH_NUMBERS = [1, 18, 36, 55, 56, 67, 112, 113, 114];
