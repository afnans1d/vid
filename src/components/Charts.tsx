import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { MIRATH_COLORS, toArabicDigits } from '../data/slides';

interface AnimatedNumberProps {
  value: number;
  useArabicDigits?: boolean;
  duration?: number;
  delayMs?: number;
  className?: string;
}

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  useArabicDigits = true,
  duration = 2200,
  delayMs = 0,
  className = '',
}) => {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    setDisplay(0);
    let start: number | null = null;
    let rafId = 0;
    const timeoutId = window.setTimeout(() => {
      const step = (timestamp: number) => {
        if (start === null) start = timestamp;
        const elapsed = timestamp - start;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplay(Math.round(eased * value));
        if (progress < 1) {
          rafId = requestAnimationFrame(step);
        }
      };
      rafId = requestAnimationFrame(step);
    }, delayMs);

    return () => {
      window.clearTimeout(timeoutId);
      cancelAnimationFrame(rafId);
    };
  }, [value, duration, delayMs]);

  return (
    <span className={`tabular-nums ${className}`}>
      {useArabicDigits ? toArabicDigits(display) : display}
    </span>
  );
};

interface AnimatedCircularGaugeProps {
  value: number;
  max: number;
  label: string;
  sublabel?: string;
  color?: string;
  trackColor?: string;
  size?: number;
  strokeWidth?: number;
  useArabicDigits?: boolean;
  delay?: number;
  isHighlighted?: boolean;
}

export const AnimatedCircularGauge: React.FC<AnimatedCircularGaugeProps> = ({
  value,
  max,
  label,
  sublabel,
  color = MIRATH_COLORS.rose,
  trackColor = 'rgba(59, 38, 20, 0.10)',
  size = 132,
  strokeWidth = 10,
  useArabicDigits = true,
  delay = 0,
  isHighlighted = false,
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.min(Math.max(value / max, 0), 1);
  const targetOffset = circumference * (1 - ratio);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 1.15, delay, ease: [0.22, 1, 0.36, 1] }}
      className={`rounded-[26px] p-5 sm:p-6 flex flex-col items-center justify-center text-center transition-all duration-700 ${
        isHighlighted
          ? 'bg-white/95 border border-[#A84452]/45 shadow-[0_18px_38px_-12px_rgba(168,68,82,0.25)]'
          : 'ios-glass-card'
      }`}
    >
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90 overflow-visible"
          aria-hidden="true"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius + strokeWidth * 0.65}
            fill="none"
            stroke={color}
            strokeOpacity={0.1}
            strokeWidth={1}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={trackColor}
            strokeWidth={strokeWidth}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: targetOffset }}
            transition={{
              duration: 2.35,
              delay: delay + 0.15,
              ease: [0.22, 1, 0.36, 1],
            }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center px-2">
          <AnimatedNumber
            value={value}
            useArabicDigits={useArabicDigits}
            duration={2250}
            delayMs={Math.round((delay + 0.15) * 1000)}
            className="text-3xl sm:text-4xl font-bold text-[#3B2614] tracking-tight"
          />
          <span className="text-xs font-medium text-[#7D614D] mt-0.5 tabular-nums">
            {useArabicDigits
              ? `${toArabicDigits(Math.round(ratio * 100))}٪`
              : `${Math.round(ratio * 100)}%`}
          </span>
        </div>
      </div>

      <div className="mt-4 space-y-1">
        <div className="text-base sm:text-lg font-bold text-[#3B2614] leading-snug">
          {label}
        </div>
        {sublabel && (
          <div className="text-xs sm:text-sm text-[#5A3E28] leading-relaxed">
            {sublabel}
          </div>
        )}
      </div>
    </motion.div>
  );
};

export interface DonutSegment {
  id: string;
  label: string;
  shortLabel: string;
  detail: string;
  value: number;
  color: string;
}

interface AnimatedDonutChartProps {
  segments: DonutSegment[];
  totalStudents: number;
  revealedSegmentCount: number; // 0..4 revealed sequentially with audio cues
  activeSegmentIndex: number | null; // currently spoken segment index (0..3)
  showSummaryTotal: boolean; // true on final cue (total 110)
}

export const AnimatedDonutChart: React.FC<AnimatedDonutChartProps> = ({
  segments,
  totalStudents,
  revealedSegmentCount,
  activeSegmentIndex,
  showSummaryTotal,
}) => {
  const size = 220;
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativePercent = 0;
  const activeSegment =
    activeSegmentIndex !== null && activeSegmentIndex >= 0 && activeSegmentIndex < segments.length
      ? segments[activeSegmentIndex]
      : null;

  return (
    <div className="relative flex flex-col items-center justify-center gap-3">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90 overflow-visible"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(59, 38, 20, 0.08)"
            strokeWidth={strokeWidth}
          />

          {segments.map((seg, idx) => {
            const fraction = seg.value / totalStudents;
            const dashLength = Math.max(fraction * circumference - 4, 0);
            const dashOffset = -(cumulativePercent * circumference);
            cumulativePercent += fraction;

            const isRevealed = idx < revealedSegmentCount;
            const isSelected = activeSegmentIndex === idx;

            if (!isRevealed) return null;

            return (
              <motion.circle
                key={seg.id}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={isSelected ? strokeWidth + 5 : strokeWidth}
                strokeLinecap="round"
                strokeDasharray={`${dashLength} ${circumference}`}
                strokeDashoffset={dashOffset}
                initial={{ opacity: 0, pathLength: 0 }}
                animate={{
                  opacity: activeSegmentIndex !== null && !isSelected ? 0.35 : 1,
                  pathLength: 1,
                }}
                transition={{
                  duration: 2.4,
                  ease: [0.22, 1, 0.36, 1],
                }}
              />
            );
          })}
        </svg>

        {/* Center Donut Counter: ALWAYS synchronized strictly with the spoken cue */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
          {activeSegment ? (
            <motion.div
              key={activeSegment.id}
              initial={{ opacity: 0, scale: 0.88 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center"
            >
              <AnimatedNumber
                value={activeSegment.value}
                duration={2100}
                className="text-4xl font-bold tabular-nums"
              />
              <span
                className="text-xs sm:text-sm font-bold mt-1 leading-tight"
                style={{ color: activeSegment.color }}
              >
                {activeSegment.shortLabel}
              </span>
              <span className="text-[11px] text-[#7D614D] mt-0.5 tabular-nums">
                {toArabicDigits(Math.round((activeSegment.value / totalStudents) * 100))}٪ من الطالبات
              </span>
            </motion.div>
          ) : showSummaryTotal ? (
            <motion.div
              key="summary-total"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center"
            >
              <span className="text-xs font-semibold text-[#7D614D]">إجمالي الطالبات</span>
              <span className="text-4xl sm:text-5xl font-bold text-[#3B2614] tabular-nums mt-0.5">
                {toArabicDigits(totalStudents)}
              </span>
              <span className="text-xs text-[#A84452] font-semibold mt-1 tabular-nums">
                {toArabicDigits(segments.reduce((acc, s) => acc + s.value, 0))} في مسارات الإتمام
              </span>
            </motion.div>
          ) : (
            <span className="text-xs font-medium text-[#7D614D]">
              إحصائيات الإتمام
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
