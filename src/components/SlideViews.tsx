import React from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  CheckCircle2,
  Clock,
  Compass,
  Mic,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { ASSETS, MIRATH_COLORS, computeSlide8Progress, computeVisionPillarProgress, toArabicDigits } from '../data/slides';
import {
  AnimatedCircularGauge,
  AnimatedDonutChart,
  AnimatedNumber,
  DonutSegment,
} from './Charts';

interface SlideViewProps {
  cueIndex: number; // -1 before audio starts, then 0, 1, 2... as each voice cue plays
  audioTime?: number;
}

const cueMotion = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 1.15, ease: [0.22, 1, 0.36, 1] as const },
};

/* ============================================================================
   SLIDE 1 — COVER & TRANSPARENT LOGOS (NO BACKGROUND BOXES)
   Cues: 0 = title, 1 = subtitle
   ============================================================================ */
export const Slide1Cover: React.FC<SlideViewProps> = ({ cueIndex }) => {
  return (
    <div className="flex flex-col items-center justify-between h-full w-full gap-6 py-2 overflow-hidden">
      {/* Transparent Logos Directly on Frosted Canvas — NO box/background, zero clipping */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
        className="w-full flex items-center justify-between gap-6 border-b border-[#3B2614]/10 pb-4 pt-1 shrink-0"
      >
        <img
          src={ASSETS.mirathLogo}
          alt="شعار برنامج ميراث"
          referrerPolicy="no-referrer"
          className="h-16 sm:h-24 md:h-28 max-w-[48%] w-auto object-contain p-1.5 shrink-0"
        />

        <img
          src={ASSETS.dawahLogo}
          alt="شعار دعوة البدائع"
          referrerPolicy="no-referrer"
          className="h-16 sm:h-24 md:h-28 max-w-[48%] w-auto object-contain p-1 shrink-0"
        />
      </motion.div>

      <div className="flex flex-col items-center text-center max-w-3xl mx-auto my-auto space-y-6 sm:space-y-8">
        {cueIndex >= 0 && (
          <motion.h1
            {...cueMotion}
            className="font-display text-5xl sm:text-6xl md:text-[78px] font-bold text-[#3B2614] leading-[1.15] text-balance"
          >
            برنامج ميراث النسائي
          </motion.h1>
        )}

        {cueIndex >= 1 && (
          <>
            <motion.div
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="h-[3px] w-32 bg-[#A84452] rounded-full"
            />
            <motion.p
              {...cueMotion}
              className="font-editorial text-2xl sm:text-3xl md:text-[34px] font-medium text-[#A84452] leading-relaxed text-balance"
            >
              لحفظ السنة النبوية والمتون العلمية
            </motion.p>
          </>
        )}
      </div>

      <div className="h-4 shrink-0" aria-hidden="true" />
    </div>
  );
};

/* ============================================================================
   SLIDE 2 — PROGRAM START DATE (MINIMAL, PROGRESSIVE TEAR-OFF CALENDAR)
   Cues: 0 = intro/calendar shell, 1 = day 9, 2 = month 4, 3 = semester, 4 = year 1448 AH
   ============================================================================ */
export const Slide2Date: React.FC<SlideViewProps> = ({ cueIndex }) => {
  const showDay = cueIndex >= 1;
  const showMonth = cueIndex >= 2;
  const showTerm = cueIndex >= 3;
  const showYear = cueIndex >= 4;

  return (
    <div className="flex flex-col items-center justify-between h-full w-full gap-6 py-3 overflow-hidden">
      {/* Clean Title */}
      <motion.div {...cueMotion} className="text-center space-y-3 shrink-0 pt-2">
        <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#3B2614]">
          تاريخ بداية البرنامج
        </h2>
        <div className="h-[2px] w-20 bg-[#A84452]/55 rounded-full mx-auto" />
      </motion.div>

      {/* Single Iconic Calendar Leaf — Clean Shell First, Details Appear Gradually */}
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-[400px] sm:max-w-[430px] my-auto rounded-[36px] bg-white/95 border border-[#3B2614]/12 shadow-[0_30px_60px_-20px_rgba(59,38,20,0.25)] overflow-hidden"
      >
        {/* Subtle Calendar Binder Rings */}
        <div
          className="absolute top-2.5 inset-x-16 flex justify-between pointer-events-none z-10"
          aria-hidden="true"
        >
          <span className="w-3.5 h-3.5 rounded-full bg-[#FBF7F0] shadow-inner border border-[#3B2614]/25" />
          <span className="w-3.5 h-3.5 rounded-full bg-[#FBF7F0] shadow-inner border border-[#3B2614]/25" />
        </div>

        {/* Month Header Strip — Fixed Height, Text Reveals on Cue 2 */}
        <div className="bg-gradient-to-l from-[#3B2614] via-[#5A3424] to-[#7E2C38] px-8 pt-9 pb-6 text-center text-[#FBF7F0] min-h-[118px] flex flex-col items-center justify-center">
          <motion.div
            initial={false}
            animate={
              showMonth
                ? { opacity: 1, y: 0, filter: 'blur(0px)' }
                : { opacity: 0, y: 8, filter: 'blur(4px)' }
            }
            transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden={!showMonth}
            className="flex flex-col items-center"
          >
            <div className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              ربيع الآخر
            </div>
            <div className="text-sm sm:text-base font-medium text-[#E9C8CD] mt-1 tabular-nums">
              الشهر {toArabicDigits(4)}
            </div>
          </motion.div>
        </div>

        {/* Body Slots — Stable Height, Each Piece Reveals Calmly When Spoken */}
        <div className="px-8 py-9 sm:py-11 flex flex-col items-center justify-center text-center gap-4">
          {/* Day 9 — Cue 1 */}
          <div className="min-h-[108px] sm:min-h-[132px] flex items-center justify-center">
            {showDay && (
              <motion.div
                initial={{ opacity: 0, y: 12, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
                className="font-display text-[108px] sm:text-[132px] font-bold leading-none text-[#A84452] tabular-nums"
              >
                <AnimatedNumber value={9} duration={1350} />
              </motion.div>
            )}
          </div>

          {/* Hairline Divider — Reveals with Year (Cue 4) */}
          <motion.div
            initial={false}
            animate={showYear ? { opacity: 1, scaleX: 1 } : { opacity: 0, scaleX: 0 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="h-[1px] w-28 bg-[#3B2614]/15"
          />

          {/* Year 1448 AH — Cue 4 */}
          <div className="min-h-[42px] sm:min-h-[48px] flex items-center justify-center">
            {showYear && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
                className="font-display text-3xl sm:text-4xl font-bold tabular-nums text-[#3B2614]"
              >
                <AnimatedNumber value={1448} duration={1850} />{' '}
                <span className="text-xl sm:text-2xl text-[#A84452]">هـ</span>
              </motion.div>
            )}
          </div>

          {/* First Semester — Cue 3 */}
          <div className="min-h-[30px] flex items-center justify-center">
            {showTerm && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
                className={`font-editorial text-lg sm:text-xl font-medium transition-colors duration-700 ${
                  cueIndex === 3 ? 'text-[#A84452]' : 'text-[#5A3E28]'
                }`}
              >
                الفصل الدراسي الأول
              </motion.div>
            )}
          </div>
        </div>
      </motion.div>

      <div className="h-3 shrink-0" aria-hidden="true" />
    </div>
  );
};

/* ============================================================================
   SLIDE 2 — KEY NUMBERS
   Cues: 0 = 110 students, 1 = 8 circles, 2 = 8 teachers, 3 = 4 admins
   ============================================================================ */
export const Slide2Numbers: React.FC<SlideViewProps> = ({ cueIndex }) => {
  const metrics = [
    { id: 'students', cue: 0, value: 110, max: 110, label: 'بلغ عدد الطالبات (١١٠)', color: MIRATH_COLORS.rose },
    { id: 'circles', cue: 1, value: 8, max: 10, label: 'و٨ حلق', color: MIRATH_COLORS.espresso },
    { id: 'teachers', cue: 2, value: 8, max: 10, label: 'و٨ معلمات', color: MIRATH_COLORS.roseDeep },
    { id: 'admins', cue: 3, value: 4, max: 6, label: 'و ٤ إدارات', color: MIRATH_COLORS.taupe },
  ];

  return (
    <div className="flex flex-col justify-between h-full w-full gap-6 py-2 overflow-hidden">
      <div className="text-center space-y-3 shrink-0 pt-2">
        <motion.div {...cueMotion} className="space-y-3">
          <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#3B2614]">
            أرقام البرنامج
          </h2>
          <div className="h-[2px] w-20 bg-[#A84452]/50 rounded-full mx-auto" />
        </motion.div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7 my-auto">
        {metrics.map((m) =>
          cueIndex >= m.cue ? (
            <AnimatedCircularGauge
              key={m.id}
              value={m.value}
              max={m.max}
              label={m.label}
              color={m.color}
              size={134}
              strokeWidth={11}
              isHighlighted={cueIndex === m.cue}
            />
          ) : (
            <div key={m.id} className="h-[220px]" aria-hidden="true" />
          )
        )}
      </div>

      <div className="h-2 shrink-0" aria-hidden="true" />
    </div>
  );
};

/* ============================================================================
   SLIDE 3 — PROGRAM VISION
   Cues: 0 = title, 1 = lead, 2 = pillar 1, 3 = pillar 2, 4 = pillar 3
   ============================================================================ */
export const Slide3Vision: React.FC<SlideViewProps> = ({ cueIndex, audioTime = 0 }) => {
  const pillars = [
    {
      num: '٠١',
      cue: 2,
      text: 'بناء طالبة علم مؤصلة علمياً ومحصنة فكرياً',
      accent: MIRATH_COLORS.rose,
    },
    {
      num: '٠٢',
      cue: 3,
      text: 'تحقيق بيئة علمية تسهم في تأهيل طالبات العلم الشرعي في محافظة البدائع وماحولها ، للقيام بالدعوة إلى الله تعالى، ونشر السنة وحماية العقيدة ، وخدمة البلاد',
      accent: MIRATH_COLORS.espresso,
    },
    {
      num: '٠٣',
      cue: 4,
      text: 'نشر ثقافة حفظ السنة النبوية والمتون العلمية في أوساط عامة الناس على اختلاف قدراتهم وأعمارهم',
      accent: MIRATH_COLORS.roseDeep,
    },
  ];

  return (
    <div className="flex flex-col justify-between h-full w-full gap-6 sm:gap-8 py-2 overflow-hidden">
      <div className="text-center space-y-4 max-w-4xl mx-auto shrink-0 pt-1">
        {cueIndex >= 0 && (
          <motion.h2
            {...cueMotion}
            className="font-display text-3xl sm:text-5xl font-bold text-[#3B2614]"
          >
            رؤية البرنامج
          </motion.h2>
        )}

        {cueIndex >= 1 && (
          <motion.p
            {...cueMotion}
            className="font-editorial text-lg sm:text-2xl font-medium text-[#5A3E28] leading-relaxed text-balance"
          >
            برنامج يعنى بحفظ السنة النبوية والمتون العلمية ، وشرحها في بيئة علمية تعليمية محفزة ..
          </motion.p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-7 my-auto">
        {pillars.map((pillar) =>
          cueIndex >= pillar.cue ? (
            <motion.div
              key={pillar.num}
              {...cueMotion}
              className={`rounded-[26px] p-6 sm:p-7 flex flex-col justify-between gap-5 text-right transition-all duration-500 ${
                cueIndex === pillar.cue
                  ? 'bg-white/95 border border-[#A84452]/40 shadow-[0_16px_34px_-12px_rgba(168,68,82,0.22)]'
                  : 'ios-glass-card'
              }`}
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <span
                    className="font-display text-3xl font-bold tabular-nums"
                    style={{ color: pillar.accent }}
                  >
                    {pillar.num}
                  </span>
                  <Compass className="w-5 h-5" style={{ color: pillar.accent }} />
                </div>
                <p className="text-sm sm:text-base font-medium text-[#3B2614] leading-loose">
                  {pillar.text}
                </p>
              </div>

              <div className="h-1.5 w-full rounded-full bg-[#3B2614]/10 overflow-hidden">
                <div
                  className="h-full rounded-full transition-[width] duration-100 ease-linear"
                  style={{
                    backgroundColor: pillar.accent,
                    width: `${
                      cueIndex > pillar.cue
                        ? 100
                        : cueIndex === pillar.cue
                        ? computeVisionPillarProgress(audioTime, pillar.cue)
                        : 0
                    }%`,
                  }}
                />
              </div>
            </motion.div>
          ) : (
            <div key={pillar.num} className="h-[240px]" aria-hidden="true" />
          )
        )}
      </div>
    </div>
  );
};

/* ============================================================================
   SLIDE 4 — PROGRAM TRACKS & TWO BOOK COVERS
   Cues: 0 = title, 1 = track lead, 2 = Book 1 (Adhkar), 3 = Book 2 (Usul)
   ============================================================================ */
export const Slide4Tracks: React.FC<SlideViewProps> = ({ cueIndex }) => {
  return (
    <div className="flex flex-col justify-between h-full w-full gap-5 sm:gap-6 py-2 overflow-hidden">
      <div className="text-center space-y-4 max-w-4xl mx-auto shrink-0">
        {cueIndex >= 0 && (
          <motion.h2
            {...cueMotion}
            className="font-display text-3xl sm:text-5xl font-bold text-[#3B2614]"
          >
            مسارات البرنامج
          </motion.h2>
        )}

        {cueIndex >= 1 && (
          <motion.p
            {...cueMotion}
            className="font-editorial text-base sm:text-xl font-medium text-[#5A3E28] leading-relaxed text-balance"
          >
            مسار الحفظ : واعتمد فيه هذا الفصل وهي ( المرحلة التمهيدية) بحفظ متن مختصر الأذكار والآداب ومتن أصول الإسلام
          </motion.p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-10 my-auto max-w-4xl w-full mx-auto items-stretch">
        <motion.div
          initial={false}
          animate={
            cueIndex >= 2
              ? { opacity: 1, y: 0, scale: 1 }
              : { opacity: 0, y: 12, scale: 0.96 }
          }
          transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
          aria-hidden={cueIndex < 2}
          className={`rounded-[28px] p-5 sm:p-6 flex items-center gap-5 sm:gap-6 transition-all duration-300 ${
            cueIndex < 2 ? 'pointer-events-none select-none' : ''
          } ${
            cueIndex === 2
              ? 'bg-white/95 border border-[#A84452]/40 shadow-[0_18px_36px_-12px_rgba(168,68,82,0.22)]'
              : 'ios-glass-card'
          }`}
        >
          <div className="relative shrink-0">
            <div className="relative w-28 sm:w-36 aspect-[3/4.2] rounded-xl overflow-hidden border border-[#3B2614]/15 shadow-[10px_14px_26px_-8px_rgba(59,38,20,0.35)] bg-white">
              <img
                src={ASSETS.bookAdhkar}
                alt="غلاف متن مختصر الأذكار والآداب"
                loading="eager"
                decoding="sync"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="space-y-2.5 text-right">
            <div className="text-xs sm:text-sm font-semibold text-[#A84452]">
              المرحلة التمهيدية
            </div>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-[#3B2614] leading-snug">
              متن مختصر الأذكار والآداب
            </h3>
            <div className="h-[2px] w-14 bg-[#A84452]/40 rounded-full" />
          </div>
        </motion.div>

        <motion.div
          initial={false}
          animate={
            cueIndex >= 3
              ? { opacity: 1, y: 0, scale: 1 }
              : { opacity: 0, y: 12, scale: 0.96 }
          }
          transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
          aria-hidden={cueIndex < 3}
          className={`rounded-[28px] p-5 sm:p-6 flex items-center gap-5 sm:gap-6 transition-all duration-300 ${
            cueIndex < 3 ? 'pointer-events-none select-none' : ''
          } ${
            cueIndex === 3
              ? 'bg-white/95 border border-[#A84452]/40 shadow-[0_18px_36px_-12px_rgba(168,68,82,0.22)]'
              : 'ios-glass-card'
          }`}
        >
          <div className="relative shrink-0">
            <div className="relative w-28 sm:w-36 aspect-[3/4.2] rounded-xl overflow-hidden border border-[#3B2614]/15 shadow-[10px_14px_26px_-8px_rgba(59,38,20,0.35)] bg-white">
              <img
                src={ASSETS.bookUsul}
                alt="غلاف متن أصول الإسلام"
                loading="eager"
                decoding="sync"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="space-y-2.5 text-right">
            <div className="text-xs sm:text-sm font-semibold text-[#3B2614]/75">
              المرحلة التمهيدية
            </div>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-[#3B2614] leading-snug">
              متن أصول الإسلام
            </h3>
            <div className="h-[2px] w-14 bg-[#3B2614]/35 rounded-full" />
          </div>
        </motion.div>
      </div>
    </div>
  );
};

/* ============================================================================
   SLIDE 5 — PROGRAM MECHANISM (CLEAN STEP SPOTLIGHTING SYNCED WITH VOICE)
   Cues: 0 = title, 1 = schedule, 2 = step1 (حفظ), 3 = step2 (ربط), 4 = step3 (مراجعة)
   ============================================================================ */
export const Slide5Mechanism: React.FC<SlideViewProps> = ({ cueIndex }) => {
  const cycleSteps = [
    {
      cue: 2,
      title: 'حفظ المقدار الجديد',
      desc: 'تكلف الطالبة بحفظ المقدار الجديد',
      percent: 33,
      color: MIRATH_COLORS.rose,
    },
    {
      cue: 3,
      title: 'ربط المحفوظ',
      desc: 'وتربط ذلك المحفوظ',
      percent: 66,
      color: MIRATH_COLORS.roseDeep,
    },
    {
      cue: 4,
      title: 'مراجعة المحفوظ السابق',
      desc: 'ومراجعة المحفوظ السابق',
      percent: 100,
      color: MIRATH_COLORS.espresso,
    },
  ];

  // Active step tracks whichever cue (2, 3, or 4) is currently speaking
  const activeStepIdx = cueIndex >= 4 ? 2 : cueIndex === 3 ? 1 : 0;
  const currentStep = cycleSteps[activeStepIdx];

  return (
    <div className="flex flex-col justify-between h-full w-full gap-6 py-2 overflow-hidden">
      <div className="text-center space-y-3 shrink-0">
        {cueIndex >= 0 && (
          <motion.div {...cueMotion} className="space-y-3">
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#3B2614]">
              آلية البرنامج
            </h2>
            <div className="h-[2px] w-20 bg-[#A84452]/50 rounded-full mx-auto" />
          </motion.div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 my-auto items-stretch">
        {/* Schedule Card */}
        <div className="lg:col-span-5 flex flex-col">
          {cueIndex >= 1 && (
            <motion.div
              {...cueMotion}
              className="ios-glass-card rounded-[26px] p-6 sm:p-7 flex flex-col justify-between gap-5 flex-1"
            >
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#A84452]/12 text-[#A84452] flex items-center justify-center shrink-0">
                    <Clock className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="text-xl sm:text-2xl font-bold text-[#3B2614]">
                      حضورياً يوم السبت
                    </div>
                    <div className="text-base sm:text-lg font-semibold text-[#A84452] mt-0.5">
                      فترة العصر
                    </div>
                  </div>
                </div>

                <div className="border-t border-[#3B2614]/10 pt-4">
                  <p className="text-sm sm:text-base text-[#5A3E28] leading-loose">
                    على مدار الفصل الدراسي.، عدا أوقات الإجازات والاختبارات الرسمية
                  </p>
                </div>
              </div>

              {cueIndex >= 2 && (
                <motion.div
                  {...cueMotion}
                  className="rounded-2xl bg-[#3B2614]/5 border border-[#3B2614]/10 p-4 sm:p-5"
                >
                  <p className="text-sm sm:text-base font-semibold text-[#3B2614] leading-relaxed">
                    تكلف الطالبة بحفظ المقدار الجديد ، وتربط ذلك المحفوظ ، ومراجعة المحفوظ السابق
                  </p>
                </motion.div>
              )}
            </motion.div>
          )}
        </div>

        {/* Sequential Cycle Card — Each Step Lights Up Brightly When Spoken, Previous Remains Crisp & Readable */}
        <div className="lg:col-span-7 flex flex-col">
          {cueIndex >= 2 && (
            <motion.div
              {...cueMotion}
              className="ios-glass-card rounded-[26px] p-6 sm:p-7 flex flex-col justify-center flex-1"
            >
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <div className="shrink-0">
                  <AnimatedCircularGauge
                    value={currentStep.percent}
                    max={100}
                    label={currentStep.title}
                    sublabel={`المرحلة ${toArabicDigits(activeStepIdx + 1)} من ٣`}
                    color={currentStep.color}
                    size={136}
                    strokeWidth={11}
                    delay={0}
                  />
                </div>

                <div className="flex flex-col gap-3 w-full">
                  {cycleSteps.map((step, i) => {
                    if (cueIndex < step.cue) {
                      return <div key={step.title} className="h-[74px]" aria-hidden="true" />;
                    }
                    const isCurrentlySpoken = cueIndex === step.cue;
                    return (
                      <motion.div
                        key={step.title}
                        initial={{ opacity: 0, x: -14 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
                        className={`w-full text-right rounded-2xl p-3.5 sm:p-4 transition-all duration-1000 border ${
                          isCurrentlySpoken
                            ? 'bg-white border-[#A84452] shadow-[0_12px_28px_-8px_rgba(168,68,82,0.28)] scale-[1.02]'
                            : 'ios-glass-card border-[#3B2614]/12'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-sm sm:text-base font-bold ${
                              isCurrentlySpoken ? 'text-[#A84452]' : 'text-[#3B2614]'
                            }`}
                          >
                            {toArabicDigits(i + 1)}. {step.title}
                          </span>
                          <span
                            className="text-xs font-bold tabular-nums"
                            style={{ color: step.color }}
                          >
                            {toArabicDigits(step.percent)}٪
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[#5A3E28] mt-1">
                          {step.desc}
                        </p>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   SLIDE 6 — PROGRAM ACTIVITIES
   Cues: 0 = title, 1 = competition, 2 = weekly question, 3 = stat 10, 4 = stat 5
   ============================================================================ */
export const Slide6Activities: React.FC<SlideViewProps> = ({ cueIndex }) => {
  return (
    <div className="flex flex-col justify-between h-full w-full gap-6 py-2 overflow-hidden">
      <div className="text-center space-y-3 shrink-0">
        {cueIndex >= 0 && (
          <motion.div {...cueMotion} className="space-y-3">
            <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#3B2614]">
              أنشطة البرنامج
            </h2>
            <div className="h-[2px] w-20 bg-[#A84452]/50 rounded-full mx-auto" />
          </motion.div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 my-auto items-stretch">
        <div className="lg:col-span-6 flex flex-col gap-5 justify-between">
          {cueIndex >= 1 ? (
            <motion.div
              {...cueMotion}
              className={`rounded-[26px] p-5 sm:p-6 flex items-start gap-4 flex-1 transition-all duration-500 ${
                cueIndex === 1 ? 'bg-white/95 border border-[#A84452]/40 shadow-md' : 'ios-glass-card'
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-[#3B2614]/10 text-[#3B2614] flex items-center justify-center shrink-0">
                <Trophy className="w-6 h-6" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg sm:text-xl font-bold text-[#3B2614]">
                  المسابقة التنافسية بين الحلق
                </h3>
                <p className="text-sm sm:text-base text-[#5A3E28] leading-loose">
                  تقام مسابقة تنافسية بين الحلق ، ويتم جمع النقاط ، وتكريم الحلقة الفائزة بآخر الفصل
                </p>
              </div>
            </motion.div>
          ) : (
            <div className="flex-1" aria-hidden="true" />
          )}

          {cueIndex >= 2 ? (
            <motion.div
              {...cueMotion}
              className={`rounded-[26px] p-5 sm:p-6 flex items-start gap-4 flex-1 transition-all duration-500 ${
                cueIndex === 2 ? 'bg-white/95 border border-[#A84452]/40 shadow-md' : 'ios-glass-card'
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-[#A84452]/12 text-[#A84452] flex items-center justify-center shrink-0">
                <Sparkles className="w-6 h-6" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg sm:text-xl font-bold text-[#3B2614]">
                  سؤال الأسبوع
                </h3>
                <p className="text-sm sm:text-base text-[#5A3E28] leading-loose">
                  مسابقة اسبوعية عبر الواتساب ، يتم إرسال مقطع وسؤال ، ويتم تكريم الفائزات بيوم وقت البرنامج
                </p>
              </div>
            </motion.div>
          ) : (
            <div className="flex-1" aria-hidden="true" />
          )}
        </div>

        <div className="lg:col-span-6 grid grid-cols-2 gap-5 items-stretch">
          {cueIndex >= 3 ? (
            <AnimatedCircularGauge
              value={10}
              max={15}
              label="سؤال الاسبوع : 10"
              sublabel="عبر الواتساب"
              color={MIRATH_COLORS.rose}
              size={140}
              strokeWidth={12}
              useArabicDigits={false}
              isHighlighted={cueIndex === 3}
            />
          ) : (
            <div aria-hidden="true" />
          )}

          {cueIndex >= 4 ? (
            <AnimatedCircularGauge
              value={5}
              max={15}
              label="الأنشطة الحضورية : 5"
              sublabel="مسابقات الحلق"
              color={MIRATH_COLORS.espresso}
              size={140}
              strokeWidth={12}
              useArabicDigits={false}
              isHighlighted={cueIndex === 4}
            />
          ) : (
            <div aria-hidden="true" />
          )}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   SLIDE 7 — PROGRAM PATH, EXAMS & CERTIFICATION
   Cues: 0 = title, 1 = study/review/link times card, 2 = exams, 3 = certificate
   ============================================================================ */
export const Slide7Exams: React.FC<SlideViewProps> = ({ cueIndex, audioTime = 0 }) => {
  const barPercent = cueIndex >= 1 ? computeSlide8Progress(audioTime) : 0;
  return (
    <div className="flex flex-col justify-between h-full w-full gap-5 py-2 overflow-hidden">
      <div className="text-center space-y-3 max-w-3xl mx-auto shrink-0">
        {cueIndex >= 0 && (
          <motion.h2
            {...cueMotion}
            className="font-display text-3xl sm:text-5xl font-bold text-[#3B2614]"
          >
            مسار البرنامج
          </motion.h2>
        )}
        {cueIndex >= 1 && (
          <motion.p
            {...cueMotion}
            className="font-editorial text-base sm:text-xl font-medium text-[#5A3E28]"
          >
            يقسم المسار الى أوقات الحفظ وأوقات للمراجعة والربط
          </motion.p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 my-auto">
        {cueIndex >= 1 ? (
          <motion.div
            {...cueMotion}
            className={`rounded-[26px] p-5 sm:p-6 flex flex-col justify-between gap-4 transition-all duration-500 ${
              cueIndex === 1 ? 'bg-white/95 border border-[#A84452]/40 shadow-md' : 'ios-glass-card'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-[#7E2C38]/12 text-[#7E2C38] flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-[#3B2614] leading-snug">
                  أوقات الحفظ والمراجعة والربط
                </h3>
              </div>
              <p className="text-sm sm:text-base text-[#5A3E28] leading-relaxed">
                يقسم المسار الى أوقات الحفظ وأوقات للمراجعة والربط
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#7E2C38] pt-2 border-t border-[#3B2614]/10">
              <span>حفظ</span>
              <span>•</span>
              <span>مراجعة</span>
              <span>•</span>
              <span>ربط</span>
            </div>
          </motion.div>
        ) : (
          <div className="h-[220px]" aria-hidden="true" />
        )}

        {cueIndex >= 2 ? (
          <motion.div
            {...cueMotion}
            className={`rounded-[26px] p-5 sm:p-6 flex flex-col justify-between gap-4 transition-all duration-500 ${
              cueIndex === 2 ? 'bg-white/95 border border-[#A84452]/40 shadow-md' : 'ios-glass-card'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-[#A84452]/12 text-[#A84452] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-[#3B2614]">
                  الاختبارات
                </h3>
              </div>
              <p className="text-sm sm:text-base text-[#5A3E28] leading-relaxed">
                تكون بعد إتمام الطالبة من المقرر ، بحيث تختبر على المقرر الواحد ، وكذلك تسرد المقرر كاملاً في جلسة واحدة أو جلستين حسب تحديد المعلمة ، وتقييم مستواها
              </p>
            </div>
          </motion.div>
        ) : (
          <div className="h-[220px]" aria-hidden="true" />
        )}

        {cueIndex >= 3 ? (
          <motion.div
            {...cueMotion}
            className={`rounded-[26px] p-5 sm:p-6 flex flex-col justify-between gap-4 transition-all duration-500 ${
              cueIndex === 3 ? 'bg-white/95 border border-[#A84452]/40 shadow-md' : 'ios-glass-card'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-[#3B2614]/10 text-[#3B2614] flex items-center justify-center shrink-0">
                  <Award className="w-5 h-5" />
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-[#3B2614]">
                  شهادة الإتمام
                </h3>
              </div>
              <p className="text-sm sm:text-base text-[#5A3E28] leading-relaxed">
                عند اتمام الطالبة بحفظ المقررات واجتياز الاختبار تعطئ شهادة إتمام من قبل إدارة قسم الدعوة ..
              </p>
            </div>
          </motion.div>
        ) : (
          <div className="h-[220px]" aria-hidden="true" />
        )}
      </div>

      {cueIndex >= 1 && (
        <motion.div
          {...cueMotion}
          className="ios-glass-card rounded-[22px] px-6 py-3.5 flex flex-col gap-2.5 shrink-0"
        >
          <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-[#3B2614]">
            <span className={barPercent < 28 ? 'text-[#A84452] transition-colors' : 'transition-colors'}>
              أوقات الحفظ والمراجعة والربط
            </span>
            <span className={barPercent >= 28 && barPercent < 56 ? 'text-[#A84452] transition-colors' : 'transition-colors'}>
              إتمام المقرر
            </span>
            <span className={barPercent >= 56 && barPercent < 78 ? 'text-[#A84452] transition-colors' : 'transition-colors'}>
              الاختبار والسرد
            </span>
            <span className={barPercent >= 78 ? 'text-[#A84452] transition-colors' : 'text-[#3B2614]/70 transition-colors'}>
              شهادة الإتمام
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[#3B2614]/10 overflow-hidden p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-l from-[#3B2614] via-[#7E2C38] to-[#A84452] transition-[width] duration-75 ease-linear"
              style={{ width: `${barPercent}%` }}
            />
          </div>
        </motion.div>
      )}
    </div>
  );
};

/* ============================================================================
   SLIDE 8 — STUDENT STATISTICS (DONUT CHART + 4 COMPLETION CARDS)
   Cues: 0=title, 1=praise, 2=52, 3=21, 4=29, 5=8
   ============================================================================ */
export const Slide8Statistics: React.FC<SlideViewProps> = ({ cueIndex }) => {
  const segments: DonutSegment[] = [
    {
      id: 'two-texts',
      label: '٥٢ طالبة حفظن متنين',
      shortLabel: 'حفظن متنين',
      detail: 'متن مختصر الأذكار والآداب ومتن أصول الإسلام',
      value: 52,
      color: MIRATH_COLORS.rose,
    },
    {
      id: 'one-text',
      label: '٢١ طالبة أتممن حفظ متن واحد',
      shortLabel: 'أتممن متن واحد',
      detail: '( متن مختصر الأذكار والآداب)',
      value: 21,
      color: MIRATH_COLORS.espresso,
    },
    {
      id: 'continuing',
      label: '٢٩ طالبة سيكملن الحفظ',
      shortLabel: 'سيكملن الحفظ',
      detail: 'سيكملن حفظ مابقي من متن( مختصر الأذكار والآداب) بالفصل الثاني إن شاء الله',
      value: 29,
      color: MIRATH_COLORS.roseDeep,
    },
    {
      id: 'remote-voice',
      label: '٨ طالبات عبر غرفة صوتية',
      shortLabel: 'عبر غرفة صوتية',
      detail: 'أتممن حفظ المتون عبر غرفة صوتية لمن هم خارج محافظة البدائع',
      value: 8,
      color: MIRATH_COLORS.taupe,
    },
  ];

  // Number of segments drawn so far based on spoken cues (cue 2 -> 1, cue 3 -> 2, cue 4 -> 3, cue 5 -> 4)
  const revealedSegmentCount = Math.max(0, Math.min(4, cueIndex - 1));
  const activeSegmentIndex = cueIndex >= 2 && cueIndex <= 4 ? cueIndex - 2 : null;
  const showSummaryTotal = cueIndex >= 5;

  return (
    <div className="flex flex-col justify-between h-full w-full gap-3.5 sm:gap-4 py-1 overflow-hidden">
      <div className="text-center space-y-1 shrink-0">
        {cueIndex >= 0 && (
          <motion.h2
            {...cueMotion}
            className="font-display text-3xl sm:text-4xl font-bold text-[#3B2614]"
          >
            أحصائية البرنامج
          </motion.h2>
        )}
        {cueIndex >= 1 && (
          <motion.p
            {...cueMotion}
            className="font-editorial text-base sm:text-xl font-medium text-[#A84452]"
          >
            بحمد الله وفضله وتوفيقه
          </motion.p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 my-auto items-stretch">
        <div className="lg:col-span-5 flex flex-col">
          {cueIndex >= 1 ? (
            <motion.div
              {...cueMotion}
              className="ios-glass-card rounded-[26px] p-4 sm:p-5 flex items-center justify-center flex-1"
            >
              <AnimatedDonutChart
                segments={segments}
                totalStudents={110}
                revealedSegmentCount={revealedSegmentCount}
                activeSegmentIndex={activeSegmentIndex}
                showSummaryTotal={showSummaryTotal}
              />
            </motion.div>
          ) : (
            <div className="flex-1" aria-hidden="true" />
          )}
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
          {segments.map((seg, idx) => {
            const targetCue = idx + 2;
            if (cueIndex < targetCue) {
              return <div key={seg.id} className="h-[150px]" aria-hidden="true" />;
            }

            const isCurrentlySpoken = cueIndex === targetCue;
            const radius = 24;
            const circ = 2 * Math.PI * radius;
            const offset = circ * (1 - seg.value / 110);

            return (
              <motion.div
                key={seg.id}
                {...cueMotion}
                className={`text-right rounded-[24px] p-4 sm:p-5 transition-all duration-500 flex flex-col justify-between gap-2.5 ${
                  isCurrentlySpoken
                    ? 'bg-white border border-[#A84452] shadow-[0_14px_30px_-10px_rgba(168,68,82,0.28)]'
                    : 'ios-glass-card'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      {seg.id === 'remote-voice' ? (
                        <Mic className="w-4 h-4 text-[#7D614D] shrink-0" />
                      ) : (
                        <Users className="w-4 h-4 shrink-0" style={{ color: seg.color }} />
                      )}
                      <span
                        className="text-xs font-semibold tabular-nums"
                        style={{ color: seg.color }}
                      >
                        {toArabicDigits(Math.round((seg.value / 110) * 100))}٪
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-[#3B2614] leading-snug">
                      {seg.label}
                    </h3>
                  </div>

                  <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
                    <svg viewBox="0 0 60 60" className="w-full h-full -rotate-90" aria-hidden="true">
                      <circle
                        cx="30"
                        cy="30"
                        r={radius}
                        fill="none"
                        stroke="rgba(59, 38, 20, 0.08)"
                        strokeWidth="5.5"
                      />
                      <motion.circle
                        cx="30"
                        cy="30"
                        r={radius}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="5.5"
                        strokeLinecap="round"
                        strokeDasharray={circ}
                        initial={{ strokeDashoffset: circ }}
                        animate={{ strokeDashoffset: offset }}
                        transition={{ duration: 2.3, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
                      />
                    </svg>
                    <span className="absolute text-sm font-bold text-[#3B2614] tabular-nums">
                      <AnimatedNumber value={seg.value} duration={2200} />
                    </span>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-[#5A3E28] leading-relaxed">
                  {seg.detail}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>

      <div className="h-2 shrink-0" aria-hidden="true" />
    </div>
  );
};

/* ============================================================================
   SLIDE 9 — TOTAL MEMORIZATION & REVIEW PAGES (ARCHITECTURAL DUAL-ARC DIAL)
   Cues: 0 = saved pages (11132), 1 = review pages (46116) & total (57248)
   ============================================================================ */
export const Slide9Totals: React.FC<SlideViewProps> = ({ cueIndex }) => {
  const savedPages = 11132;
  const reviewPages = 46116;
  const grandTotal = savedPages + reviewPages; // 57248
  const savedPct = Math.round((savedPages / grandTotal) * 100); // 19%
  const reviewPct = 100 - savedPct; // 81%

  const r = 112;
  const circ = 2 * Math.PI * r;
  const gapPx = 10;
  const savedArc = Math.max(0, circ * (savedPages / grandTotal) - gapPx);
  const reviewArc = Math.max(0, circ * (reviewPages / grandTotal) - gapPx);
  const savedStartOffset = 0;
  const reviewStartOffset = -(circ * (savedPages / grandTotal));

  return (
    <div className="flex flex-col items-center justify-between h-full w-full py-3 sm:py-4 px-2 sm:px-6 overflow-hidden">
      {/* Minimal Header */}
      <motion.div {...cueMotion} className="text-center space-y-3 shrink-0 pt-1">
        <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#3B2614]">
          إجمالي الحفظ والمراجعة
        </h2>
        <div className="h-[2px] w-20 bg-[#A84452]/55 rounded-full mx-auto" />
      </motion.div>

      {/* Open Sculptural Composition — ZERO Card Boxes, Maximum Breathing Room */}
      <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-12 items-center gap-8 md:gap-4 my-auto">
        {/* Right Wing (RTL First): Saved Pages */}
        <motion.div
          initial={{ opacity: 0, x: 18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          className="md:col-span-4 flex flex-col items-center md:items-start text-center md:text-right gap-2.5"
        >
          <div className="inline-flex items-center gap-2.5 text-base sm:text-lg font-bold text-[#3B2614]">
            <span className="w-3 h-3 rounded-full bg-[#3B2614]" />
            <span>الحفظ</span>
          </div>

          <div className="font-display text-6xl sm:text-7xl lg:text-[78px] font-bold leading-none text-[#3B2614] tracking-tight tabular-nums">
            <AnimatedNumber value={savedPages} duration={2400} />
          </div>

          <div className="h-[2px] w-20 bg-[#3B2614]/25 rounded-full" />

          <div className="text-sm sm:text-base font-medium text-[#5A3E28] tabular-nums">
            صفحة محفوظة • <span className="font-bold text-[#3B2614]">{toArabicDigits(savedPct)}٪</span>
          </div>
        </motion.div>

        {/* Centerpiece: Fine Dual-Arc Watch-Dial Ring */}
        <div className="md:col-span-4 flex items-center justify-center relative">
          <div className="relative w-[240px] h-[240px] sm:w-[276px] sm:h-[276px] flex items-center justify-center">
            <svg viewBox="0 0 280 280" className="w-full h-full -rotate-90" aria-hidden="true">
              {/* Whisper-thin outer & inner hairline compass rings */}
              <circle
                cx="140"
                cy="140"
                r="130"
                fill="none"
                stroke="rgba(59, 38, 20, 0.08)"
                strokeWidth="1"
              />
              <circle
                cx="140"
                cy="140"
                r="92"
                fill="none"
                stroke="rgba(168, 68, 82, 0.14)"
                strokeWidth="1"
                strokeDasharray="3 7"
              />
              {/* Base Track */}
              <circle
                cx="140"
                cy="140"
                r={r}
                fill="none"
                stroke="rgba(59, 38, 20, 0.07)"
                strokeWidth="14"
              />
              {/* Espresso Arc — Saved (19%) */}
              <motion.circle
                cx="140"
                cy="140"
                r={r}
                fill="none"
                stroke={MIRATH_COLORS.espresso}
                strokeWidth="14"
                strokeLinecap="round"
                strokeDashoffset={savedStartOffset}
                initial={{ strokeDasharray: `0 ${circ}` }}
                animate={{ strokeDasharray: `${savedArc} ${circ}` }}
                transition={{ duration: 2.3, ease: [0.22, 1, 0.36, 1] }}
              />
              {/* Rose Arc — Review (81%) */}
              <motion.circle
                cx="140"
                cy="140"
                r={r}
                fill="none"
                stroke={MIRATH_COLORS.rose}
                strokeWidth="14"
                strokeLinecap="round"
                strokeDashoffset={reviewStartOffset}
                initial={{ strokeDasharray: `0 ${circ}` }}
                animate={{
                  strokeDasharray: cueIndex >= 1 ? `${reviewArc} ${circ}` : `0 ${circ}`,
                }}
                transition={{ duration: 2.8, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>

            {/* Centered Total */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center gap-1 pointer-events-none">
              <span className="text-xs sm:text-sm font-medium text-[#7D614D]">
                إجمالي الصفحات
              </span>
              <span className="font-display text-4xl sm:text-[44px] font-bold leading-none text-[#3B2614] tabular-nums">
                {cueIndex >= 1 ? (
                  <AnimatedNumber value={grandTotal} duration={2600} />
                ) : (
                  <AnimatedNumber value={savedPages} duration={2200} />
                )}
              </span>
            </div>
          </div>
        </div>

        {/* Left Wing (RTL Second): Review Pages */}
        <motion.div
          initial={false}
          animate={
            cueIndex >= 1
              ? { opacity: 1, x: 0, filter: 'blur(0px)' }
              : { opacity: 0.18, x: -14, filter: 'blur(3px)' }
          }
          transition={{ duration: 1.25, ease: [0.22, 1, 0.36, 1] }}
          className="md:col-span-4 flex flex-col items-center md:items-end text-center md:text-left gap-2.5"
        >
          <div className="inline-flex items-center gap-2.5 text-base sm:text-lg font-bold text-[#7E2C38]">
            <span>المراجعة</span>
            <span className="w-3 h-3 rounded-full bg-[#A84452]" />
          </div>

          <div className="font-display text-6xl sm:text-7xl lg:text-[78px] font-bold leading-none text-[#7E2C38] tracking-tight tabular-nums">
            {cueIndex >= 1 ? (
              <AnimatedNumber value={reviewPages} duration={2600} />
            ) : (
              toArabicDigits(0)
            )}
          </div>

          <div className="h-[2px] w-20 bg-[#A84452]/30 rounded-full" />

          <div className="text-sm sm:text-base font-medium text-[#5A3E28] tabular-nums">
            <span className="font-bold text-[#7E2C38]">{toArabicDigits(reviewPct)}٪</span> • صفحة مراجعة
          </div>
        </motion.div>
      </div>

      {/* Quiet Editorial Closing Note */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.3, delay: 0.25 }}
        className="font-editorial text-base sm:text-xl font-medium text-[#7D614D] shrink-0 pb-1"
      >
        بحمد الله وفضله وتوفيقه
      </motion.p>
    </div>
  );
};

/* ============================================================================
   SLIDE 10 — CLOSING REFLECTION & DUA (الختام)
   Clean typographic hierarchy with uncropped logo, zero colliding underlines,
   single unified text where each phrase snaps crisply out of blur when spoken.
   ============================================================================ */
export const Slide10Closing: React.FC<SlideViewProps> = ({ cueIndex }) => {
  const sentences = [
    {
      cue: 1,
      tier: 'lead' as const,
      text: 'ما أجمل أن تُعمَر الأوقات بحفظ حديث رسول الله ﷺ، وأن تتعلّق القلوب بسنّته، وتسمو الهمم في طلب العلم والعمل به.',
    },
    {
      cue: 2,
      tier: 'body' as const,
      text: 'نسأل الله أن يجعل القرآن والسنة ربيع قلوبنا، ونور صدورنا، وأن يرزقنا العلم النافع والعمل الصالح، وأن يجعل ما حفظناه حجةً لنا لا علينا.',
    },
    {
      cue: 3,
      tier: 'body' as const,
      text: 'وأن يبارك في هذه الجهود، ويجعلها غرسًا طيبًا، يمتد أثره، ويعظم أجره، ويكون لنا ميراثًا من الخير لا ينقطع.',
    },
    {
      cue: 4,
      tier: 'dua' as const,
      text: 'فاللهم اجعلنا من أهل السنة، العاملين بها، الداعين إليها، والثابتين عليها حتى نلقاك',
    },
  ];

  return (
    <div className="flex flex-col justify-between h-full w-full py-2 sm:py-3 px-3 sm:px-10 overflow-hidden text-center">
      {/* Top Emblem First, Then Closing Title — Clean Hierarchy & Uncropped Logo */}
      <div className="flex flex-col items-center gap-3 shrink-0 pt-1 min-h-[120px] sm:min-h-[132px]">
        <motion.img
          src={ASSETS.mirathLogo}
          alt="شعار برنامج ميراث"
          loading="eager"
          decoding="sync"
          referrerPolicy="no-referrer"
          initial={{ opacity: 0, scale: 0.9, y: -8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
          className="h-14 sm:h-16 w-auto object-contain p-1.5 shrink-0"
        />

        <motion.h2
          initial={false}
          animate={
            cueIndex >= 0
              ? { opacity: 1, filter: 'blur(0px)', y: 0 }
              : { opacity: 0, filter: 'blur(6px)', y: 5 }
          }
          transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
          aria-hidden={cueIndex < 0}
          className="font-display text-2xl sm:text-4xl font-bold text-[#A84452] leading-[1.5]"
        >
          وفي الختام..
        </motion.h2>
      </div>

      {/* Unified Flowing Text With Clear Hierarchy — Snappy Blur-to-Clear Reveal */}
      <div className="max-w-3xl mx-auto flex flex-col gap-4 sm:gap-5 my-auto">
        {sentences.map((item) => {
          const isVisible = cueIndex >= item.cue;
          const isCurrentlySpoken = cueIndex === item.cue;

          let styleClasses = '';
          if (item.tier === 'lead') {
            styleClasses =
              'text-base sm:text-xl md:text-[21px] font-semibold leading-[1.85] text-[#3B2614]';
          } else if (item.tier === 'dua') {
            styleClasses =
              'text-lg sm:text-2xl md:text-[24px] font-bold leading-[1.85] text-[#7E2C38] pt-2';
          } else {
            styleClasses = isCurrentlySpoken
              ? 'text-sm sm:text-lg md:text-[18.5px] font-medium leading-[1.9] text-[#3B2614]'
              : 'text-sm sm:text-lg md:text-[18.5px] font-normal leading-[1.9] text-[#5A3E28]';
          }

          return (
            <motion.p
              key={item.cue}
              initial={false}
              animate={
                isVisible
                  ? {
                      opacity: isCurrentlySpoken ? 1 : 0.88,
                      filter: 'blur(0px)',
                      y: 0,
                    }
                  : {
                      opacity: 0,
                      filter: 'blur(10px)',
                      y: 8,
                    }
              }
              transition={{ duration: 1.35, ease: [0.22, 1, 0.36, 1] }}
              className={`font-editorial text-balance transition-colors duration-700 ${styleClasses}`}
            >
              {item.text}
            </motion.p>
          );
        })}
      </div>

      <div className="h-1 shrink-0" aria-hidden="true" />
    </div>
  );
};
