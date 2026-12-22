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

export const MASTER_AUDIO_URL = '/assets/aistudio/Generated_Audio_December_21__2026_-_6_57PM_bd7ef734.wav';
export const TOTAL_PRESENTATION_DURATION_SEC = 281.52;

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
    startSec: 0.01,
    endSec: 5.04,
    cues: [
      {
        id: 's1-title',
        speaker: 'male',
        text: 'برنامجُ ميراث النسائي.',
        startSec: 0.01,
        endSec: 1.87,
        pauseAfterMs: 0,
      },
      {
        id: 's1-subtitle',
        speaker: 'female',
        text: 'لحفظِ السُّنةِ النبويةِ والمتونِ العلمية.',
        startSec: 1.87,
        endSec: 5.04,
        pauseAfterMs: 1130,
      },
    ],
  },
  {
    id: 2,
    indexLabel: '٠٢',
    shortTitle: 'تاريخ بداية البرنامج',
    background: ASSETS.bgHorizon,
    transitionAtSec: 5.45,
    startSec: 6.17,
    endSec: 16.38,
    cues: [
      {
        id: 's2-intro',
        speaker: 'female',
        text: 'ابتدأَ البرنامجُ في يوم.',
        startSec: 6.17,
        endSec: 7.78,
        pauseAfterMs: 460,
      },
      {
        id: 's2-day',
        speaker: 'female',
        text: 'التاسع.',
        startSec: 8.24,
        endSec: 8.81,
        pauseAfterMs: 0,
      },
      {
        id: 's2-month',
        speaker: 'female',
        text: 'من الشهرِ الرابع.',
        startSec: 8.81,
        endSec: 9.97,
        pauseAfterMs: 700,
      },
      {
        id: 's2-term',
        speaker: 'female',
        text: 'للفصلِ الدراسيِّ الأول.',
        startSec: 10.67,
        endSec: 12.15,
        pauseAfterMs: 870,
      },
      {
        id: 's2-year',
        speaker: 'female',
        text: 'عامَ ألفٍ وأربعمئةٍ وثمانيةٍ وأربعين هجرياً.',
        startSec: 13.02,
        endSec: 16.38,
        pauseAfterMs: 1200,
      },
    ],
  },
  {
    id: 3,
    indexLabel: '٠٣',
    shortTitle: 'أرقام البرنامج',
    background: ASSETS.bgImpasto2,
    transitionAtSec: 16.9,
    startSec: 17.58,
    endSec: 26.21,
    cues: [
      {
        id: 's3-students',
        speaker: 'female',
        text: 'بلغَ عددُ الطالباتِ مئةً وعشرَ طالبات.',
        startSec: 17.58,
        endSec: 20.54,
        pauseAfterMs: 700,
      },
      {
        id: 's3-circles',
        speaker: 'female',
        text: 'وثماني حَلَق.',
        startSec: 21.24,
        endSec: 22.37,
        pauseAfterMs: 670,
      },
      {
        id: 's3-teachers',
        speaker: 'female',
        text: 'وثماني معلّمات.',
        startSec: 23.04,
        endSec: 24.3,
        pauseAfterMs: 530,
      },
      {
        id: 's3-admins',
        speaker: 'female',
        text: 'وأربعُ إداريات.',
        startSec: 24.83,
        endSec: 26.21,
        pauseAfterMs: 960,
      },
    ],
  },
  {
    id: 4,
    indexLabel: '٠٤',
    shortTitle: 'رؤية البرنامج',
    background: ASSETS.bgValley,
    transitionAtSec: 26.65,
    startSec: 27.17,
    endSec: 66.05,
    cues: [
      {
        id: 's4-title',
        speaker: 'male',
        text: 'رؤيةُ البرنامج.',
        startSec: 27.17,
        endSec: 28.28,
        pauseAfterMs: 690,
      },
      {
        id: 's4-lead',
        speaker: 'female',
        text: 'برنامجٌ يُعنى بحفظِ السُّنةِ النبويةِ والمتونِ العلمية، وشرحِها في بيئةٍ علميةٍ تعليميةٍ محفِّزة.',
        startSec: 28.97,
        endSec: 36.55,
        pauseAfterMs: 1060,
      },
      {
        id: 's4-p1',
        speaker: 'female',
        text: 'بناءُ طالبةِ علمٍ مؤصَّلةٍ علمياً ومحصَّنةٍ فكرياً.',
        startSec: 37.61,
        endSec: 42.07,
        pauseAfterMs: 990,
      },
      {
        id: 's4-p2',
        speaker: 'female',
        text: 'تحقيقُ بيئةٍ علميةٍ تسهمُ في تأهيلِ طالباتِ العلمِ الشرعيِّ في محافظةِ البدائعِ وما حولَها، للقيامِ بالدعوةِ إلى اللهِ تعالى، ونشرِ السُّنةِ وحمايةِ العقيدة، وخدمةِ البلاد.',
        startSec: 43.06,
        endSec: 56.32,
        pauseAfterMs: 1030,
      },
      {
        id: 's4-p3',
        speaker: 'female',
        text: 'نشرُ ثقافةِ حفظِ السُّنةِ النبويةِ والمتونِ العلميةِ في أوساطِ عامةِ الناسِ على اختلافِ قدراتِهم وأعمارِهم.',
        startSec: 57.35,
        endSec: 66.05,
        pauseAfterMs: 740,
      },
    ],
  },
  {
    id: 5,
    indexLabel: '٠٥',
    shortTitle: 'مسارات البرنامج',
    background: ASSETS.bgBotanical,
    transitionAtSec: 66.35,
    startSec: 66.79,
    endSec: 80.04,
    cues: [
      {
        id: 's5-title',
        speaker: 'male',
        text: 'مساراتُ البرنامج.',
        startSec: 66.79,
        endSec: 68.13,
        pauseAfterMs: 750,
      },
      {
        id: 's5-lead',
        speaker: 'female',
        text: 'مسارُ الحفظِ، واعتُمدَ فيهِ هذا الفصلَ وهيَ المرحلةُ التمهيدية.',
        startSec: 68.88,
        endSec: 74.46,
        pauseAfterMs: 480,
      },
      {
        id: 's5-book1',
        speaker: 'female',
        text: 'بحفظِ متنِ مختصرِ الأذكارِ والآداب.',
        startSec: 74.94,
        endSec: 77.88,
        pauseAfterMs: 540,
      },
      {
        id: 's5-book2',
        speaker: 'female',
        text: 'ومتنِ أصولِ الإسلام.',
        startSec: 78.42,
        endSec: 80.04,
        pauseAfterMs: 790,
      },
    ],
  },
  {
    id: 6,
    indexLabel: '٠٦',
    shortTitle: 'آلية البرنامج',
    background: ASSETS.bgHorizon,
    transitionAtSec: 80.38,
    startSec: 80.83,
    endSec: 100.56,
    cues: [
      {
        id: 's6-title',
        speaker: 'male',
        text: 'آليةُ البرنامج.',
        startSec: 80.83,
        endSec: 82.1,
        pauseAfterMs: 710,
      },
      {
        id: 's6-schedule',
        speaker: 'female',
        text: 'حضورياً يومَ السبتِ، فترةَ العصرِ، على مدارِ الفصلِ الدراسي، عدا أوقاتِ الإجازاتِ والاختباراتِ الرسمية.',
        startSec: 82.81,
        endSec: 92.71,
        pauseAfterMs: 630,
      },
      {
        id: 's6-step1',
        speaker: 'female',
        text: 'تُكلَّفُ الطالبةُ بحفظِ المقدارِ الجديد.',
        startSec: 93.34,
        endSec: 95.84,
        pauseAfterMs: 800,
      },
      {
        id: 's6-step2',
        speaker: 'female',
        text: 'وتربطُ ذلكَ المحفوظ.',
        startSec: 96.64,
        endSec: 98.05,
        pauseAfterMs: 540,
      },
      {
        id: 's6-step3',
        speaker: 'female',
        text: 'ومراجعةُ المحفوظِ السابق.',
        startSec: 98.59,
        endSec: 100.56,
        pauseAfterMs: 590,
      },
    ],
  },
  {
    id: 7,
    indexLabel: '٠٧',
    shortTitle: 'أنشطة البرنامج',
    background: ASSETS.bgWaves,
    transitionAtSec: 100.82,
    startSec: 101.15,
    endSec: 133.0,
    cues: [
      {
        id: 's7-title',
        speaker: 'male',
        text: 'أنشطةُ البرنامج.',
        startSec: 101.15,
        endSec: 102.64,
        pauseAfterMs: 680,
      },
      {
        id: 's7-comp',
        speaker: 'female',
        text: 'تقامُ مسابقةٌ تنافسيةٌ بينَ الحَلَق، ويتمُّ جمعُ النقاط، وتكريمُ الحلقةِ الفائزةِ بآخرِ الفصل.',
        startSec: 103.32,
        endSec: 112.2,
        pauseAfterMs: 710,
      },
      {
        id: 's7-weekly',
        speaker: 'female',
        text: 'وسؤالُ الأسبوع: مسابقةٌ أسبوعيةٌ عبرَ الواتساب، يتمُّ إرسالُ مقطعٍ وسؤال، ويتمُّ تكريمُ الفائزاتِ في يومِ وقتِ البرنامج.',
        startSec: 112.91,
        endSec: 124.6,
        pauseAfterMs: 670,
      },
      {
        id: 's7-stat1',
        speaker: 'female',
        text: 'سؤالُ الأسبوع: عشرةُ أسئلة.',
        startSec: 125.27,
        endSec: 129.36,
        pauseAfterMs: 610,
      },
      {
        id: 's7-stat2',
        speaker: 'female',
        text: 'الأنشطةُ الحضورية: خمسةُ أنشطة.',
        startSec: 129.97,
        endSec: 133.0,
        pauseAfterMs: 460,
      },
    ],
  },
  {
    id: 8,
    indexLabel: '٠٨',
    shortTitle: 'مسار البرنامج',
    background: ASSETS.bgValley,
    transitionAtSec: 133.2,
    startSec: 133.46,
    endSec: 171.97,
    cues: [
      {
        id: 's8-title',
        speaker: 'male',
        text: 'مسارُ البرنامج.',
        startSec: 133.46,
        endSec: 134.84,
        pauseAfterMs: 780,
      },
      {
        id: 's8-lead',
        speaker: 'female',
        text: 'يقسمُ المسارُ إلى أوقاتِ الحفظِ وأوقاتٍ للمراجعةِ والربط.',
        startSec: 135.62,
        endSec: 141.99,
        pauseAfterMs: 900,
      },
      {
        id: 's8-exams',
        speaker: 'female',
        text: 'الاختبارات: تكونُ بعدَ إتمامِ الطالبةِ للمقرر، بحيثُ تختبرُ على المقررِ الواحد، وكذلكَ تسردُ المقررَ كاملاً في جلسةٍ واحدةٍ أو جلستينِ حسبَ تحديدِ المعلمة، وتقييمِ مستواها.',
        startSec: 142.89,
        endSec: 161.66,
        pauseAfterMs: 870,
      },
      {
        id: 's8-cert',
        speaker: 'female',
        text: 'وعندَ إتمامِ الطالبةِ حفظَ المقرراتِ واجتيازِ الاختبار، تُعطى شهادةَ إتمامٍ من قِبلِ إدارةِ قسمِ الدعوة.',
        startSec: 162.53,
        endSec: 171.97,
        pauseAfterMs: 870,
      },
    ],
  },
  {
    id: 9,
    indexLabel: '٠٩',
    shortTitle: 'أحصائية البرنامج',
    background: ASSETS.bgBotanical,
    transitionAtSec: 172.35,
    startSec: 172.84,
    endSec: 217.44,
    cues: [
      {
        id: 's9-title',
        speaker: 'male',
        text: 'إحصائيةُ البرنامج.',
        startSec: 172.84,
        endSec: 174.52,
        pauseAfterMs: 870,
      },
      {
        id: 's9-praise',
        speaker: 'female',
        text: 'بحمدِ اللهِ وفضلِهِ وتوفيقِه.',
        startSec: 175.39,
        endSec: 177.98,
        pauseAfterMs: 690,
      },
      {
        id: 's9-c1',
        speaker: 'female',
        text: 'اثنتانِ وخمسونَ طالبةً حفظنَ متنين: متنَ مختصرِ الأذكارِ والآداب، ومتنَ أصولِ الإسلام.',
        startSec: 178.67,
        endSec: 188.2,
        pauseAfterMs: 850,
      },
      {
        id: 's9-c2',
        speaker: 'female',
        text: 'وإحدى وعشرونَ طالبةً أتممنَ حفظَ متنٍ واحد: متنِ مختصرِ الأذكارِ والآداب.',
        startSec: 189.05,
        endSec: 196.56,
        pauseAfterMs: 800,
      },
      {
        id: 's9-c3',
        speaker: 'female',
        text: 'وتسعٌ وعشرونَ طالبةً سيكملنَ حفظَ ما بقيَ من متنِ مختصرِ الأذكارِ والآدابِ بالفصلِ الثاني إن شاءَ الله.',
        startSec: 197.36,
        endSec: 207.17,
        pauseAfterMs: 870,
      },
      {
        id: 's9-c4',
        speaker: 'female',
        text: 'وثماني طالباتٍ أتممنَ حفظَ المتونِ عبرَ غرفةٍ صوتيةٍ لمن هم خارجَ محافظةِ البدائع.',
        startSec: 208.04,
        endSec: 217.44,
        pauseAfterMs: 550,
      },
    ],
  },
  {
    id: 10,
    indexLabel: '١٠',
    shortTitle: 'إجمالي الحفظ والمراجعة',
    background: ASSETS.bgHorizon,
    transitionAtSec: 217.65,
    startSec: 217.99,
    endSec: 232.99,
    cues: [
      {
        id: 's10-saved',
        speaker: 'female',
        text: 'وعددُ الصفحاتِ المحفوظةِ: أحدَ عشرَ ألفاً ومئةٌ واثنتانِ وثلاثونَ صفحةً وللهِ الحمد.',
        startSec: 217.99,
        endSec: 226.1,
        pauseAfterMs: 710,
      },
      {
        id: 's10-review',
        speaker: 'female',
        text: 'وعددُ صفحاتِ المراجعةِ: ستةٌ وأربعونَ ألفاً ومئةٌ وستَّ عشرةَ صفحةً.',
        startSec: 226.81,
        endSec: 232.99,
        pauseAfterMs: 930,
      },
    ],
  },
  {
    id: 11,
    indexLabel: '١١',
    shortTitle: 'وفي الختام',
    background: ASSETS.bgImpasto1,
    transitionAtSec: 233.3,
    startSec: 233.92,
    endSec: 281.43,
    cues: [
      {
        id: 's11-title',
        speaker: 'female',
        text: 'وفي الختام..',
        startSec: 233.92,
        endSec: 234.71,
        pauseAfterMs: 350,
      },
      {
        id: 's11-p1',
        speaker: 'female',
        text: 'ما أجمل أن تُعمَر الأوقات بحفظ حديث رسول الله ﷺ، وأن تتعلّق القلوب بسنّته، وتسمو الهمم في طلب العلم والعمل به.',
        startSec: 235.06,
        endSec: 247.22,
        pauseAfterMs: 820,
      },
      {
        id: 's11-p2',
        speaker: 'female',
        text: 'نسأل الله أن يجعل القرآن والسنة ربيع قلوبنا، ونور صدورنا، وأن يرزقنا العلم النافع والعمل الصالح، وأن يجعل ما حفظناه حجةً لنا لا علينا.',
        startSec: 248.04,
        endSec: 260.93,
        pauseAfterMs: 860,
      },
      {
        id: 's11-p3',
        speaker: 'female',
        text: 'وأن يبارك في هذه الجهود، ويجعلها غرسًا طيبًا، يمتد أثره، ويعظم أجره، ويكون لنا ميراثًا من الخير لا ينقطع.',
        startSec: 261.79,
        endSec: 272.18,
        pauseAfterMs: 690,
      },
      {
        id: 's11-p4',
        speaker: 'female',
        text: 'فاللهم اجعلنا من أهل السنة، العاملين بها، الداعين إليها، والثابتين عليها حتى نلقاك',
        startSec: 272.87,
        endSec: 281.43,
        pauseAfterMs: 0,
      },
    ],
  },
];

export function computeVisionPillarProgress(t: number, cueIdx: number): number {
  const cue = SLIDES[3].cues[cueIdx];
  if (!cue) return 0;
  const dur = Math.max(0.1, cue.endSec - cue.startSec);
  const ratio = (t - cue.startSec) / dur;
  return Math.min(100, Math.max(0, ratio * 100));
}

export function computeSlide8Progress(t: number): number {
  const lerp = (a: number, b: number, t0: number, t1: number) =>
    a + (b - a) * Math.min(1, Math.max(0, (t - t0) / Math.max(0.01, t1 - t0)));

  const s8 = SLIDES[7];
  const tLead = s8.cues[1].startSec; // 135.62 — أوقات الحفظ والمراجعة والربط
  const tExams = s8.cues[2].startSec; // 142.89 — الاختبارات
  const tRecite = 150.62; // السرد الكامل في جلسة أو جلستين
  const tCert = s8.cues[3].startSec; // 162.53 — شهادة الإتمام
  const tEnd = s8.cues[3].endSec; // 171.97

  if (t <= tLead) return 0;
  if (t < tExams) return lerp(0, 28, tLead, tExams);
  if (t < tRecite) return lerp(28, 56, tExams, tRecite);
  if (t < tCert) return lerp(56, 78, tRecite, tCert);
  if (t < tEnd) return lerp(78, 100, tCert, tEnd);
  return 100;
}

export function toArabicDigits(num: number): string {
  const map = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return Math.round(num)
    .toString()
    .replace(/\d/g, (d) => map[Number(d)]);
}
