export interface NarrativeCue {
  id: string;
  speaker: 'male' | 'female';
  text: string;
  startSec: number;
  endSec: number;
  pauseAfterMs: number;
}

export interface SlideMeta {
  id: number;
  indexLabel: string;
  shortTitle: string;
  background: string;
  transitionAtSec: number;
  startSec: number;
  endSec: number;
  cues: NarrativeCue[];
}

export const MASTER_AUDIO_URL =
  '/assets/aistudio/Generated_Audio_December_18__2026_-_5_48PM_41782a67.wav';

export const ASSETS = {
  mirathLogo: '/assets/aistudio/Elegant_Arabic_Calligraphy_Logo_430a490b.png',
  dawahLogo: '/assets/aistudio/69e0930ab1b976.13630770_0b855a8a.png',
  bookUsul: '/assets/aistudio/___________________________________________4abdbd35.png',
  bookAdhkar: '/assets/aistudio/Arabic_Calligraphy_Book_Cover_with_Ornate_Border_54a1fc3e.png',
  bgImpasto1: '/assets/aistudio/50df1100-5ee7-4ea7-b4fd-f50308b28afd_51ee0395.png',
  bgImpasto2: '/assets/aistudio/c2186357-0d56-4062-a9ef-9028a4658016_fd7edb21.png',
  bgValley: '/assets/aistudio/329c143c-2bd8-4590-b214-0751fbbf0c27_97732eeb.png',
  bgWaves: '/assets/aistudio/95ee5ccc-3b57-4236-acb9-56c3b15b9e7a_d10792a2.png',
  bgHorizon: '/assets/aistudio/5f9e8e80-e145-49e5-a365-02bd5635ffbd_8e89b519.png',
  bgBotanical: '/assets/aistudio/9e17d678-2d24-4881-8d70-ebc15056550a_bbdb3d4c.png',
} as const;

export const MIRATH_COLORS = {
  espresso: '#3B2614',
  espressoDeep: '#26170B',
  cocoa: '#5A3E28',
  taupe: '#7D614D',
  rose: '#A84452',
  roseDeep: '#7E2C38',
  roseLight: '#C96E7B',
  roseSoft: '#E9C8CD',
  cream: '#FBF7F0',
} as const;

export const SLIDES: SlideMeta[] = [
  {
    id: 1,
    indexLabel: '٠١',
    shortTitle: 'برنامج ميراث النسائي',
    background: ASSETS.bgImpasto1,
    transitionAtSec: 0,
    startSec: 0,
    endSec: 15.32,
    cues: [
      {
        id: 's1-title',
        speaker: 'male',
        text: 'برنامجُ ميراث النسائي.',
        startSec: 0.0,
        endSec: 2.05,
        pauseAfterMs: 250,
      },
      {
        id: 's1-subtitle',
        speaker: 'female',
        text: 'لحفظِ السُّنةِ النبويةِ والمتونِ العلمية.',
        startSec: 2.3,
        endSec: 5.57,
        pauseAfterMs: 990,
      },
      {
        id: 's1-date',
        speaker: 'female',
        text: 'ابتدأَ البرنامجُ في يومِ التاسعِ من الشهرِ الرابع، للفصلِ الدراسيِّ الأول، عامَ ألفٍ وأربعمئةٍ وثمانيةٍ وأربعين هجرياً.',
        startSec: 6.56,
        endSec: 15.32,
        pauseAfterMs: 700,
      },
    ],
  },
  {
    id: 2,
    indexLabel: '٠٢',
    shortTitle: 'أرقام البرنامج',
    background: ASSETS.bgImpasto2,
    transitionAtSec: 15.52,
    startSec: 16.02,
    endSec: 24.72,
    cues: [
      {
        id: 's2-students',
        speaker: 'female',
        text: 'بلغَ عددُ الطالباتِ مئةً وعشرَ طالبات.',
        startSec: 16.02,
        endSec: 19.45,
        pauseAfterMs: 640,
      },
      {
        id: 's2-circles',
        speaker: 'female',
        text: 'وثماني حَلَق.',
        startSec: 20.09,
        endSec: 21.12,
        pauseAfterMs: 470,
      },
      {
        id: 's2-teachers',
        speaker: 'female',
        text: 'وثماني معلّمات.',
        startSec: 21.59,
        endSec: 22.84,
        pauseAfterMs: 540,
      },
      {
        id: 's2-admins',
        speaker: 'female',
        text: 'وأربعُ إدارات.',
        startSec: 23.38,
        endSec: 24.72,
        pauseAfterMs: 700,
      },
    ],
  },
  {
    id: 3,
    indexLabel: '٠٣',
    shortTitle: 'رؤية البرنامج',
    background: ASSETS.bgValley,
    transitionAtSec: 24.92,
    startSec: 25.42,
    endSec: 64.15,
    cues: [
      {
        id: 's3-title',
        speaker: 'male',
        text: 'رؤيةُ البرنامج.',
        startSec: 25.42,
        endSec: 26.55,
        pauseAfterMs: 790,
      },
      {
        id: 's3-lead',
        speaker: 'female',
        text: 'برنامجٌ يُعنى بحفظِ السُّنةِ النبويةِ والمتونِ العلمية، وشرحِها في بيئةٍ علميةٍ تعليميةٍ محفِّزة.',
        startSec: 27.34,
        endSec: 35.1,
        pauseAfterMs: 640,
      },
      {
        id: 's3-p1',
        speaker: 'female',
        text: 'بناءُ طالبةِ علمٍ مؤصَّلةٍ علمياً ومحصَّنةٍ فكرياً.',
        startSec: 35.74,
        endSec: 41.0,
        pauseAfterMs: 800,
      },
      {
        id: 's3-p2',
        speaker: 'female',
        text: 'تحقيقُ بيئةٍ علميةٍ تسهمُ في تأهيلِ طالباتِ العلمِ الشرعيِّ في محافظةِ البدائعِ وما حولَها، للقيامِ بالدعوةِ إلى اللهِ تعالى، ونشرِ السُّنةِ وحمايةِ العقيدة، وخدمةِ البلاد.',
        startSec: 41.8,
        endSec: 55.09,
        pauseAfterMs: 630,
      },
      {
        id: 's3-p3',
        speaker: 'female',
        text: 'نشرُ ثقافةِ حفظِ السُّنةِ النبويةِ والمتونِ العلميةِ في أوساطِ عامةِ الناسِ على اختلافِ قدراتِهم وأعمارِهم.',
        startSec: 55.72,
        endSec: 64.15,
        pauseAfterMs: 730,
      },
    ],
  },
  {
    id: 4,
    indexLabel: '٠٤',
    shortTitle: 'مسارات البرنامج',
    background: ASSETS.bgBotanical,
    transitionAtSec: 64.35,
    startSec: 64.88,
    endSec: 78.12,
    cues: [
      {
        id: 's4-title',
        speaker: 'male',
        text: 'مساراتُ البرنامج.',
        startSec: 64.88,
        endSec: 66.21,
        pauseAfterMs: 580,
      },
      {
        id: 's4-lead',
        speaker: 'female',
        text: 'مسارُ الحفظِ، واعتُمدَ فيهِ هذا الفصلَ وهيَ المرحلةُ التمهيدية.',
        startSec: 66.79,
        endSec: 72.7,
        pauseAfterMs: 580,
      },
      {
        id: 's4-book1',
        speaker: 'female',
        text: 'بحفظِ متنِ مختصرِ الأذكارِ والآداب.',
        startSec: 73.15,
        endSec: 76.28,
        pauseAfterMs: 300,
      },
      {
        id: 's4-book2',
        speaker: 'female',
        text: 'ومتنِ أصولِ الإسلام.',
        startSec: 76.55,
        endSec: 78.12,
        pauseAfterMs: 720,
      },
    ],
  },
  {
    id: 5,
    indexLabel: '٠٥',
    shortTitle: 'آلية البرنامج',
    background: ASSETS.bgHorizon,
    transitionAtSec: 78.42,
    startSec: 78.84,
    endSec: 96.54,
    cues: [
      {
        id: 's5-title',
        speaker: 'male',
        text: 'آليةُ البرنامج.',
        startSec: 78.84,
        endSec: 80.13,
        pauseAfterMs: 530,
      },
      {
        id: 's5-schedule',
        speaker: 'female',
        text: 'حضورياً يومَ السبتِ، فترةَ العصرِ، على مدارِ الفصلِ الدراسي، عدا أوقاتِ الإجازاتِ والاختباراتِ الرسمية.',
        startSec: 80.66,
        endSec: 88.55,
        pauseAfterMs: 610,
      },
      {
        id: 's5-step1',
        speaker: 'female',
        text: 'تُكلَّفُ الطالبةُ بحفظِ المقدارِ الجديد.',
        startSec: 89.16,
        endSec: 91.73,
        pauseAfterMs: 590,
      },
      {
        id: 's5-step2',
        speaker: 'female',
        text: 'وتربطُ ذلكَ المحفوظ.',
        startSec: 92.32,
        endSec: 94.0,
        pauseAfterMs: 480,
      },
      {
        id: 's5-step3',
        speaker: 'female',
        text: 'ومراجعةُ المحفوظِ السابق.',
        startSec: 94.48,
        endSec: 96.54,
        pauseAfterMs: 650,
      },
    ],
  },
  {
    id: 6,
    indexLabel: '٠٦',
    shortTitle: 'أنشطة البرنامج',
    background: ASSETS.bgWaves,
    transitionAtSec: 96.74,
    startSec: 97.19,
    endSec: 122.24,
    cues: [
      {
        id: 's6-title',
        speaker: 'male',
        text: 'أنشطةُ البرنامج.',
        startSec: 97.19,
        endSec: 98.43,
        pauseAfterMs: 570,
      },
      {
        id: 's6-comp',
        speaker: 'female',
        text: 'تقامُ مسابقةٌ تنافسيةٌ بينَ الحَلَق، ويتمُّ جمعُ النقاط، وتكريمُ الحلقةِ الفائزةِ بآخرِ الفصل.',
        startSec: 99.0,
        endSec: 106.73,
        pauseAfterMs: 540,
      },
      {
        id: 's6-weekly',
        speaker: 'female',
        text: 'وسؤالُ الأسبوع: مسابقةٌ أسبوعيةٌ عبرَ الواتساب، يتمُّ إرسالُ مقطعٍ وسؤال، ويتمُّ تكريمُ الفائزاتِ في يومِ وقتِ البرنامج.',
        startSec: 107.27,
        endSec: 117.02,
        pauseAfterMs: 610,
      },
      {
        id: 's6-stat1',
        speaker: 'female',
        text: 'سؤالُ الأسبوع: عشرةُ أسئلة.',
        startSec: 117.63,
        endSec: 119.63,
        pauseAfterMs: 510,
      },
      {
        id: 's6-stat2',
        speaker: 'female',
        text: 'الأنشطةُ الحضورية: خمسةُ أنشطة.',
        startSec: 120.14,
        endSec: 122.24,
        pauseAfterMs: 700,
      },
    ],
  },
  {
    id: 7,
    indexLabel: '٠٧',
    shortTitle: 'مسار البرنامج',
    background: ASSETS.bgValley,
    transitionAtSec: 122.44,
    startSec: 122.94,
    endSec: 154.03,
    cues: [
      {
        id: 's7-title',
        speaker: 'male',
        text: 'مسارُ البرنامج.',
        startSec: 122.94,
        endSec: 124.05,
        pauseAfterMs: 540,
      },
      {
        id: 's7-lead',
        speaker: 'female',
        text: 'يقسمُ المسارُ إلى أوقاتِ الحفظِ وأوقاتٍ للمراجعةِ والربط.',
        startSec: 124.59,
        endSec: 129.28,
        pauseAfterMs: 570,
      },
      {
        id: 's7-exams',
        speaker: 'female',
        text: 'الاختبارات: تكونُ بعدَ إتمامِ الطالبةِ للمقرر، بحيثُ تختبرُ على المقررِ الواحد، وكذلكَ تسردُ المقررَ كاملاً في جلسةٍ واحدةٍ أو جلستينِ حسبَ تحديدِ المعلمة، وتقييمِ مستواها.',
        startSec: 129.85,
        endSec: 145.41,
        pauseAfterMs: 750,
      },
      {
        id: 's7-cert',
        speaker: 'female',
        text: 'وعندَ إتمامِ الطالبةِ حفظَ المقرراتِ واجتيازِ الاختبار، تُعطى شهادةَ إتمامٍ من قِبلِ إدارةِ قسمِ الدعوة.',
        startSec: 146.16,
        endSec: 154.03,
        pauseAfterMs: 920,
      },
    ],
  },
  {
    id: 8,
    indexLabel: '٠٨',
    shortTitle: 'أحصائية البرنامج',
    background: ASSETS.bgBotanical,
    transitionAtSec: 154.25,
    startSec: 154.95,
    endSec: 195.76,
    cues: [
      {
        id: 's8-title',
        speaker: 'male',
        text: 'إحصائيةُ البرنامج.',
        startSec: 154.95,
        endSec: 156.22,
        pauseAfterMs: 80,
      },
      {
        id: 's8-praise',
        speaker: 'female',
        text: 'بحمدِ اللهِ وفضلِهِ وتوفيقِه.',
        startSec: 156.3,
        endSec: 158.32,
        pauseAfterMs: 740,
      },
      {
        id: 's8-c1',
        speaker: 'female',
        text: 'خمسٌ وعشرونَ طالبةً حفظنَ متنين: متنَ مختصرِ الأذكارِ والآداب، ومختصرَ أصولِ الإسلام.',
        startSec: 159.06,
        endSec: 166.29,
        pauseAfterMs: 810,
      },
      {
        id: 's8-c2',
        speaker: 'female',
        text: 'وعشرونَ طالبةً أتممنَ حفظَ متنٍ واحد: متنِ مختصرِ الأذكارِ والآداب.',
        startSec: 167.1,
        endSec: 172.74,
        pauseAfterMs: 790,
      },
      {
        id: 's8-c3',
        speaker: 'female',
        text: 'وثلاثونَ طالبةً سيكملنَ حفظَ ما بقيَ من متنِ مختصرِ الأذكارِ والآدابِ بالفصلِ الثاني إن شاءَ الله.',
        startSec: 173.53,
        endSec: 181.0,
        pauseAfterMs: 660,
      },
      {
        id: 's8-c4',
        speaker: 'female',
        text: 'وثماني طالباتٍ أتممنَ حفظَ المتونِ عبرَ غرفةٍ صوتيةٍ لمن هم خارجَ محافظةِ البدائع.',
        startSec: 181.66,
        endSec: 188.08,
        pauseAfterMs: 680,
      },
      {
        id: 's8-pages',
        speaker: 'female',
        text: 'وعددُ الصفحاتِ المحفوظةِ: أحدَ عشرَ ألفاً وسبعمئةٍ وثماني وأربعينَ صفحةً، وللهِ الحمد.',
        startSec: 188.76,
        endSec: 195.76,
        pauseAfterMs: 730,
      },
    ],
  },
  {
    id: 9,
    indexLabel: '٠٩',
    shortTitle: 'وفي الختام',
    background: ASSETS.bgImpasto1,
    transitionAtSec: 195.78,
    startSec: 196.56,
    endSec: 249.17,
    cues: [
      {
        id: 's9-title',
        speaker: 'female',
        text: 'وفي الختام..',
        startSec: 196.56,
        endSec: 197.19,
        pauseAfterMs: 440,
      },
      {
        id: 's9-p1',
        speaker: 'female',
        text: 'ما أجمل أن تُعمَر الأوقات بحفظ حديث رسول الله ﷺ، وأن تتعلّق القلوب بسنّته، وتسمو الهمم في طلب العلم والعمل به.',
        startSec: 197.63,
        endSec: 211.5,
        pauseAfterMs: 970,
      },
      {
        id: 's9-p2',
        speaker: 'female',
        text: 'نسأل الله أن يجعل القرآن والسنة ربيع قلوبنا، ونور صدورنا، وأن يرزقنا العلم النافع والعمل الصالح، وأن يجعل ما حفظناه حجةً لنا لا علينا.',
        startSec: 212.47,
        endSec: 227.33,
        pauseAfterMs: 760,
      },
      {
        id: 's9-p3',
        speaker: 'female',
        text: 'وأن يبارك في هذه الجهود، ويجعلها غرسًا طيبًا، يمتد أثره، ويعظم أجره، ويكون لنا ميراثًا من الخير لا ينقطع.',
        startSec: 228.09,
        endSec: 239.44,
        pauseAfterMs: 780,
      },
      {
        id: 's9-p4',
        speaker: 'female',
        text: 'فاللهم اجعلنا من أهل السنة، العاملين بها، الداعين إليها، والثابتين عليها حتى نلقاك',
        startSec: 240.22,
        endSec: 249.17,
        pauseAfterMs: 0,
      },
    ],
  },
];

export function toArabicDigits(num: number): string {
  const map = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return Math.round(num)
    .toString()
    .replace(/\d/g, (d) => map[Number(d)]);
}
