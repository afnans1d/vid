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
  '/assets/aistudio/mirath_complete_master.wav';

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
    endSec: 12.4,
    cues: [
      {
        id: 's1-title',
        speaker: 'male',
        text: 'برنامجُ ميراث النسائي.',
        startSec: 0.0,
        endSec: 1.9,
        pauseAfterMs: 450,
      },
      {
        id: 's1-subtitle',
        speaker: 'female',
        text: 'لحفظِ السُّنةِ النبويةِ والمتونِ العلمية.',
        startSec: 1.95,
        endSec: 4.18,
        pauseAfterMs: 550,
      },
      {
        id: 's1-date',
        speaker: 'female',
        text: 'ابتدأَ البرنامجُ في يومِ التاسعِ من الشهرِ الرابع، للفصلِ الدراسيِّ الأول، عامَ ألفٍ وأربعمئةٍ وثمانيةٍ وأربعين هجرياً.',
        startSec: 5.38,
        endSec: 12.4,
        pauseAfterMs: 900,
      },
    ],
  },
  {
    id: 2,
    indexLabel: '٠٢',
    shortTitle: 'أرقام البرنامج',
    background: ASSETS.bgImpasto2,
    transitionAtSec: 12.45,
    startSec: 13.45,
    endSec: 21.12,
    cues: [
      {
        id: 's2-students',
        speaker: 'female',
        text: 'بلغَ عددُ الطالباتِ مئةً وعشرَ طالبات.',
        startSec: 13.45,
        endSec: 16.47,
        pauseAfterMs: 550,
      },
      {
        id: 's2-circles',
        speaker: 'female',
        text: 'وثماني حَلَق.',
        startSec: 17.01,
        endSec: 17.87,
        pauseAfterMs: 450,
      },
      {
        id: 's2-teachers',
        speaker: 'female',
        text: 'وثماني معلّمات.',
        startSec: 18.4,
        endSec: 19.56,
        pauseAfterMs: 450,
      },
      {
        id: 's2-admins',
        speaker: 'female',
        text: 'وأربعُ إدارات.',
        startSec: 19.96,
        endSec: 21.12,
        pauseAfterMs: 900,
      },
    ],
  },
  {
    id: 3,
    indexLabel: '٠٣',
    shortTitle: 'رؤية البرنامج',
    background: ASSETS.bgValley,
    transitionAtSec: 21.18,
    startSec: 22.07,
    endSec: 57.96,
    cues: [
      {
        id: 's3-title',
        speaker: 'male',
        text: 'رؤيةُ البرنامج.',
        startSec: 22.07,
        endSec: 23.1,
        pauseAfterMs: 450,
      },
      {
        id: 's3-lead',
        speaker: 'female',
        text: 'برنامجٌ يُعنى بحفظِ السُّنةِ النبويةِ والمتونِ العلمية، وشرحِها في بيئةٍ علميةٍ تعليميةٍ محفِّزة.',
        startSec: 23.96,
        endSec: 30.8,
        pauseAfterMs: 650,
      },
      {
        id: 's3-p1',
        speaker: 'female',
        text: 'بناءُ طالبةِ علمٍ مؤصَّلةٍ علمياً ومحصَّنةٍ فكرياً.',
        startSec: 31.86,
        endSec: 36.08,
        pauseAfterMs: 600,
      },
      {
        id: 's3-p2',
        speaker: 'female',
        text: 'تحقيقُ بيئةٍ علميةٍ تسهمُ في تأهيلِ طالباتِ العلمِ الشرعيِّ في محافظةِ البدائعِ وما حولَها، للقيامِ بالدعوةِ إلى اللهِ تعالى، ونشرِ السُّنةِ وحمايةِ العقيدة، وخدمةِ البلاد.',
        startSec: 36.98,
        endSec: 49.52,
        pauseAfterMs: 600,
      },
      {
        id: 's3-p3',
        speaker: 'female',
        text: 'نشرُ ثقافةِ حفظِ السُّنةِ النبويةِ والمتونِ العلميةِ في أوساطِ عامةِ الناسِ على اختلافِ قدراتِهم وأعمارِهم.',
        startSec: 50.09,
        endSec: 57.96,
        pauseAfterMs: 900,
      },
    ],
  },
  {
    id: 4,
    indexLabel: '٠٤',
    shortTitle: 'مسارات البرنامج',
    background: ASSETS.bgBotanical,
    transitionAtSec: 58.02,
    startSec: 58.68,
    endSec: 70.69,
    cues: [
      {
        id: 's4-title',
        speaker: 'male',
        text: 'مساراتُ البرنامج.',
        startSec: 58.68,
        endSec: 59.81,
        pauseAfterMs: 450,
      },
      {
        id: 's4-lead',
        speaker: 'female',
        text: 'مسارُ الحفظِ، واعتُمدَ فيهِ هذا الفصلَ وهيَ المرحلةُ التمهيدية.',
        startSec: 60.46,
        endSec: 65.48,
        pauseAfterMs: 550,
      },
      {
        id: 's4-book1',
        speaker: 'female',
        text: 'بحفظِ متنِ مختصرِ الأذكارِ والآداب.',
        startSec: 65.96,
        endSec: 68.68,
        pauseAfterMs: 600,
      },
      {
        id: 's4-book2',
        speaker: 'female',
        text: 'ومتنِ أصولِ الإسلام.',
        startSec: 69.0,
        endSec: 70.69,
        pauseAfterMs: 900,
      },
    ],
  },
  {
    id: 5,
    indexLabel: '٠٥',
    shortTitle: 'آلية البرنامج',
    background: ASSETS.bgHorizon,
    transitionAtSec: 70.75,
    startSec: 71.53,
    endSec: 87.22,
    cues: [
      {
        id: 's5-title',
        speaker: 'male',
        text: 'آليةُ البرنامج.',
        startSec: 71.53,
        endSec: 72.57,
        pauseAfterMs: 450,
      },
      {
        id: 's5-schedule',
        speaker: 'female',
        text: 'حضورياً يومَ السبتِ، فترةَ العصرِ، على مدارِ الفصلِ الدراسي، عدا أوقاتِ الإجازاتِ والاختباراتِ الرسمية.',
        startSec: 72.98,
        endSec: 80.34,
        pauseAfterMs: 650,
      },
      {
        id: 's5-step1',
        speaker: 'female',
        text: 'تُكلَّفُ الطالبةُ بحفظِ المقدارِ الجديد.',
        startSec: 81.27,
        endSec: 83.46,
        pauseAfterMs: 550,
      },
      {
        id: 's5-step2',
        speaker: 'female',
        text: 'وتربطُ ذلكَ المحفوظ.',
        startSec: 83.84,
        endSec: 85.25,
        pauseAfterMs: 550,
      },
      {
        id: 's5-step3',
        speaker: 'female',
        text: 'ومراجعةُ المحفوظِ السابق.',
        startSec: 85.54,
        endSec: 87.22,
        pauseAfterMs: 900,
      },
    ],
  },
  {
    id: 6,
    indexLabel: '٠٦',
    shortTitle: 'أنشطة البرنامج',
    background: ASSETS.bgWaves,
    transitionAtSec: 87.28,
    startSec: 88.08,
    endSec: 111.47,
    cues: [
      {
        id: 's6-title',
        speaker: 'male',
        text: 'أنشطةُ البرنامج.',
        startSec: 88.08,
        endSec: 89.23,
        pauseAfterMs: 450,
      },
      {
        id: 's6-comp',
        speaker: 'female',
        text: 'تقامُ مسابقةٌ تنافسيةٌ بينَ الحَلَق، ويتمُّ جمعُ النقاط، وتكريمُ الحلقةِ الفائزةِ بآخرِ الفصل.',
        startSec: 90.12,
        endSec: 96.69,
        pauseAfterMs: 600,
      },
      {
        id: 's6-weekly',
        speaker: 'female',
        text: 'وسؤالُ الأسبوع: مسابقةٌ أسبوعيةٌ عبرَ الواتساب، يتمُّ إرسالُ مقطعٍ وسؤال، ويتمُّ تكريمُ الفائزاتِ في يومِ وقتِ البرنامج.',
        startSec: 97.56,
        endSec: 106.36,
        pauseAfterMs: 600,
      },
      {
        id: 's6-stat1',
        speaker: 'female',
        text: 'سؤالُ الأسبوع: عشرةُ أسئلة.',
        startSec: 106.83,
        endSec: 108.79,
        pauseAfterMs: 500,
      },
      {
        id: 's6-stat2',
        speaker: 'female',
        text: 'الأنشطةُ الحضورية: خمسةُ أنشطة.',
        startSec: 109.32,
        endSec: 111.47,
        pauseAfterMs: 900,
      },
    ],
  },
  {
    id: 7,
    indexLabel: '٠٧',
    shortTitle: 'مسار البرنامج',
    background: ASSETS.bgValley,
    transitionAtSec: 111.53,
    startSec: 112.21,
    endSec: 142.87,
    cues: [
      {
        id: 's7-title',
        speaker: 'male',
        text: 'مسارُ البرنامج.',
        startSec: 112.21,
        endSec: 113.41,
        pauseAfterMs: 450,
      },
      {
        id: 's7-lead',
        speaker: 'female',
        text: 'يقسمُ المسارُ إلى أوقاتِ الحفظِ وأوقاتٍ للمراجعةِ والربط.',
        startSec: 114.19,
        endSec: 118.65,
        pauseAfterMs: 600,
      },
      {
        id: 's7-exams',
        speaker: 'female',
        text: 'الاختبارات: تكونُ بعدَ إتمامِ الطالبةِ للمقرر، بحيثُ تختبرُ على المقررِ الواحد، وكذلكَ تسردُ المقررَ كاملاً في جلسةٍ واحدةٍ أو جلستينِ حسبَ تحديدِ المعلمة، وتقييمِ مستواها.',
        startSec: 118.98,
        endSec: 134.45,
        pauseAfterMs: 650,
      },
      {
        id: 's7-cert',
        speaker: 'female',
        text: 'وعندَ إتمامِ الطالبةِ حفظَ المقرراتِ واجتيازِ الاختبار، تُعطى شهادةَ إتمامٍ من قِبلِ إدارةِ قسمِ الدعوة.',
        startSec: 135.12,
        endSec: 142.87,
        pauseAfterMs: 900,
      },
    ],
  },
  {
    id: 8,
    indexLabel: '٠٨',
    shortTitle: 'أحصائية البرنامج',
    background: ASSETS.bgBotanical,
    transitionAtSec: 142.92,
    startSec: 143.56,
    endSec: 182.05,
    cues: [
      {
        id: 's8-title',
        speaker: 'male',
        text: 'إحصائيةُ البرنامج.',
        startSec: 143.56,
        endSec: 144.97,
        pauseAfterMs: 450,
      },
      {
        id: 's8-praise',
        speaker: 'female',
        text: 'بحمدِ اللهِ وفضلِهِ وتوفيقِه.',
        startSec: 145.6,
        endSec: 147.5,
        pauseAfterMs: 600,
      },
      {
        id: 's8-c1',
        speaker: 'female',
        text: 'خمسٌ وعشرونَ طالبةً حفظنَ متنين: متنَ مختصرِ الأذكارِ والآداب، ومختصرَ أصولِ الإسلام.',
        startSec: 147.97,
        endSec: 154.89,
        pauseAfterMs: 650,
      },
      {
        id: 's8-c2',
        speaker: 'female',
        text: 'وعشرونَ طالبةً أتممنَ حفظَ متنٍ واحد: متنِ مختصرِ الأذكارِ والآداب.',
        startSec: 155.44,
        endSec: 160.62,
        pauseAfterMs: 650,
      },
      {
        id: 's8-c3',
        speaker: 'female',
        text: 'وثلاثونَ طالبةً سيكملنَ حفظَ ما بقيَ من متنِ مختصرِ الأذكارِ والآدابِ بالفصلِ الثاني إن شاءَ الله.',
        startSec: 161.2,
        endSec: 167.56,
        pauseAfterMs: 650,
      },
      {
        id: 's8-c4',
        speaker: 'female',
        text: 'وثماني طالباتٍ أتممنَ حفظَ المتونِ عبرَ غرفةٍ صوتيةٍ لمن هم خارجَ محافظةِ البدائع.',
        startSec: 168.47,
        endSec: 174.65,
        pauseAfterMs: 650,
      },
      {
        id: 's8-pages',
        speaker: 'female',
        text: 'وعددُ الصفحاتِ المحفوظةِ: أحدَ عشرَ ألفاً وسبعمئةٍ وثماني وأربعينَ صفحةً، وللهِ الحمد.',
        startSec: 175.43,
        endSec: 182.05,
        pauseAfterMs: 1400,
      },
    ],
  },
  {
    id: 9,
    indexLabel: '٠٩',
    shortTitle: 'وفي الختام',
    background: ASSETS.bgImpasto1,
    transitionAtSec: 182.12,
    startSec: 182.8,
    endSec: 216.11,
    cues: [
      {
        id: 's9-title',
        speaker: 'female',
        text: 'وفي الختام..',
        startSec: 182.8,
        endSec: 183.53,
        pauseAfterMs: 300,
      },
      {
        id: 's9-p1',
        speaker: 'female',
        text: 'ما أجمل أن تُعمَر الأوقات بحفظ حديث رسول الله ﷺ، وأن تتعلّق القلوب بسنّته، وتسمو الهمم في طلب العلم والعمل به.',
        startSec: 183.78,
        endSec: 192.95,
        pauseAfterMs: 300,
      },
      {
        id: 's9-p2',
        speaker: 'female',
        text: 'نسأل الله أن يجعل القرآن والسنة ربيع قلوبنا، ونور صدورنا، وأن يرزقنا العلم النافع والعمل الصالح، وأن يجعل ما حفظناه حجةً لنا لا علينا.',
        startSec: 193.15,
        endSec: 202.75,
        pauseAfterMs: 300,
      },
      {
        id: 's9-p3',
        speaker: 'female',
        text: 'وأن يبارك في هذه الجهود، ويجعلها غرسًا طيبًا، يمتد أثره، ويعظم أجره، ويكون لنا ميراثًا من الخير لا ينقطع.',
        startSec: 202.95,
        endSec: 210.55,
        pauseAfterMs: 300,
      },
      {
        id: 's9-p4',
        speaker: 'female',
        text: 'فاللهم اجعلنا من أهل السنة، العاملين بها، الداعين إليها، والثابتين عليها حتى نلقاك',
        startSec: 210.75,
        endSec: 216.11,
        pauseAfterMs: 1000,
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
