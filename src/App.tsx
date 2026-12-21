/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Pause, RotateCcw } from 'lucide-react';
import { ASSETS, MASTER_AUDIO_URL, SLIDES, TOTAL_PRESENTATION_DURATION_SEC } from './data/slides';
import { DownloadModal } from './components/DownloadModal';
import {
  Slide1Cover,
  Slide2Date,
  Slide2Numbers,
  Slide3Vision,
  Slide4Tracks,
  Slide5Mechanism,
  Slide6Activities,
  Slide7Exams,
  Slide8Statistics,
  Slide9Totals,
  Slide10Closing,
} from './components/SlideViews';

function computeSyncedState(t: number): { slideIndex: number; cueIndex: number } {
  let slideIndex = 0;
  for (let s = SLIDES.length - 1; s >= 0; s--) {
    if (t >= SLIDES[s].transitionAtSec) {
      slideIndex = s;
      break;
    }
  }

  const slide = SLIDES[slideIndex];
  let cueIndex = -1;
  for (let c = 0; c < slide.cues.length; c++) {
    if (t >= slide.cues[c].startSec - 0.08) {
      cueIndex = c;
    }
  }

  return { slideIndex, cueIndex };
}

export default function App() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [cueIndex, setCueIndex] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasEnded, setHasEnded] = useState(false);
  const [slideAudioTime, setSlideAudioTime] = useState(0);
  const [showDownload, setShowDownload] = useState(false);
  const [holdIndicator, setHoldIndicator] = useState<{ x: number; y: number } | null>(null);

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const timelineTimeRef = useRef(0);
  const hasAudio = Boolean(MASTER_AUDIO_URL);
  const touchStartX = useRef<number | null>(null);
  const currentIndexRef = useRef(0);
  const preloadedImagesRef = useRef<HTMLImageElement[]>([]);
  const longPressTimerRef = useRef<number | null>(null);
  const holdStartPosRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  // Preload & decode all logos, backgrounds, and book covers up front so slides render instantaneously
  useEffect(() => {
    const imgs = Object.values(ASSETS).map((src) => {
      const img = new Image();
      img.decoding = 'sync';
      img.src = src;
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {});
      }
      return img;
    });
    preloadedImagesRef.current = imgs;
  }, []);

  const currentSlide = SLIDES[currentIndex];

  // Frame-accurate synchronization driven by audio.currentTime or silent timeline clock
  useEffect(() => {
    if (!hasStarted || !isPlaying) return;

    const applySyncedTime = (t: number) => {
      timelineTimeRef.current = t;
      const { slideIndex, cueIndex: nextCue } = computeSyncedState(t);

      if (slideIndex !== currentIndexRef.current) {
        setDirection(slideIndex >= currentIndexRef.current ? 1 : -1);
        currentIndexRef.current = slideIndex;
        setCurrentIndex(slideIndex);
      }

      setCueIndex(nextCue);
      if (slideIndex === 3 || slideIndex === 7) {
        setSlideAudioTime(t);
      }
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setHasEnded(true);
      setCurrentIndex(SLIDES.length - 1);
      setCueIndex(SLIDES[SLIDES.length - 1].cues.length - 1);
    };

    let rafId = 0;

    if (hasAudio && audioElRef.current) {
      const audio = audioElRef.current;
      const syncFromAudio = () => {
        applySyncedTime(audio.currentTime);
        if (!audio.paused && !audio.ended) {
          rafId = window.requestAnimationFrame(syncFromAudio);
        }
      };

      rafId = window.requestAnimationFrame(syncFromAudio);
      audio.addEventListener('timeupdate', syncFromAudio);
      audio.addEventListener('ended', handleEnded);

      return () => {
        window.cancelAnimationFrame(rafId);
        audio.removeEventListener('timeupdate', syncFromAudio);
        audio.removeEventListener('ended', handleEnded);
      };
    }

    const startWall = performance.now();
    const startTimeline = timelineTimeRef.current;
    const tick = (now: number) => {
      const nextTime = startTimeline + (now - startWall) / 1000;
      if (nextTime >= TOTAL_PRESENTATION_DURATION_SEC) {
        applySyncedTime(TOTAL_PRESENTATION_DURATION_SEC);
        handleEnded();
        return;
      }
      applySyncedTime(nextTime);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [hasAudio, hasStarted, isPlaying]);

  const startPresentation = useCallback(() => {
    const audio = audioElRef.current;
    setHasEnded(false);
    setHasStarted(true);
    setDirection(-1);
    currentIndexRef.current = 0;
    timelineTimeRef.current = 0;
    setCurrentIndex(0);
    setCueIndex(0);
    setSlideAudioTime(0);
    setIsPlaying(true);

    if (hasAudio && audio) {
      audio.currentTime = 0;
      audio.play().catch(() => {});
    }
  }, [hasAudio]);

  const goToSlide = useCallback(
    (nextIdx: number) => {
      if (nextIdx < 0 || nextIdx >= SLIDES.length) return;
      const targetSlide = SLIDES[nextIdx];
      setHasEnded(false);
      setHasStarted(true);
      setDirection(nextIdx >= currentIndexRef.current ? 1 : -1);
      currentIndexRef.current = nextIdx;
      timelineTimeRef.current = targetSlide.transitionAtSec;
      setCurrentIndex(nextIdx);
      setCueIndex(targetSlide.transitionAtSec === targetSlide.startSec ? 0 : -1);
      setSlideAudioTime(targetSlide.transitionAtSec);
      setIsPlaying(true);

      const audio = audioElRef.current;
      if (hasAudio && audio) {
        audio.currentTime = targetSlide.transitionAtSec;
        audio.play().catch(() => {});
      }
    },
    [hasAudio]
  );

  const handleNext = useCallback(() => {
    if (currentIndex < SLIDES.length - 1) goToSlide(currentIndex + 1);
  }, [currentIndex, goToSlide]);

  const handlePrev = useCallback(() => {
    if (currentIndex > 0) goToSlide(currentIndex - 1);
  }, [currentIndex, goToSlide]);

  const handleTogglePlay = useCallback(() => {
    if (!hasStarted || hasEnded) {
      startPresentation();
      return;
    }

    const audio = audioElRef.current;
    if (isPlaying) {
      if (hasAudio && audio) audio.pause();
      setIsPlaying(false);
    } else {
      if (hasAudio && audio) audio.play().catch(() => {});
      setIsPlaying(true);
    }
  }, [hasAudio, hasStarted, hasEnded, isPlaying, startPresentation]);

  const openDownloadModal = useCallback(() => {
    const audio = audioElRef.current;
    if (hasAudio && audio && !audio.paused) {
      audio.pause();
    }
    setIsPlaying(false);
    setShowDownload(true);
  }, [hasAudio]);

  // Keyboard shortcuts (capture phase prevents focused buttons from intercepting Space)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showDownload) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setShowDownload(false);
        }
        return;
      }
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        handleTogglePlay();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        startPresentation();
      }
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [handleNext, handlePrev, handleTogglePlay, startPresentation, showDownload]);

  const cancelLongPress = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    holdStartPosRef.current = null;
    setHoldIndicator(null);
  }, []);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  const handleFramePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (showDownload) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const target = e.target as HTMLElement;
      if (target.closest('button')) return;

      cancelLongPress();
      const rect = e.currentTarget.getBoundingClientRect();
      holdStartPosRef.current = { x: e.clientX, y: e.clientY };
      setHoldIndicator({ x: e.clientX - rect.left, y: e.clientY - rect.top });

      longPressTimerRef.current = window.setTimeout(() => {
        longPressTimerRef.current = null;
        holdStartPosRef.current = null;
        setHoldIndicator(null);
        openDownloadModal();
      }, 650);
    },
    [showDownload, cancelLongPress, openDownloadModal]
  );

  const handleFramePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!holdStartPosRef.current) return;
      const dx = e.clientX - holdStartPosRef.current.x;
      const dy = e.clientY - holdStartPosRef.current.y;
      if (Math.hypot(dx, dy) > 12) {
        cancelLongPress();
      }
    },
    [cancelLongPress]
  );

  // Touch swipe handlers
  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    cancelLongPress();
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) < 48) return;
    if (dx > 0) handleNext();
    else handlePrev();
  };

  const renderSlide = () => {
    const activeCue = hasStarted ? cueIndex : 0;
    switch (currentSlide.id) {
      case 1:
        return <Slide1Cover cueIndex={activeCue} />;
      case 2:
        return <Slide2Date cueIndex={activeCue} />;
      case 3:
        return <Slide2Numbers cueIndex={activeCue} />;
      case 4:
        return <Slide3Vision cueIndex={activeCue} audioTime={slideAudioTime} />;
      case 5:
        return <Slide4Tracks cueIndex={activeCue} />;
      case 6:
        return <Slide5Mechanism cueIndex={activeCue} />;
      case 7:
        return <Slide6Activities cueIndex={activeCue} />;
      case 8:
        return <Slide7Exams cueIndex={activeCue} audioTime={slideAudioTime} />;
      case 9:
        return <Slide8Statistics cueIndex={activeCue} />;
      case 10:
        return <Slide9Totals cueIndex={activeCue} />;
      case 11:
        return <Slide10Closing cueIndex={activeCue} />;
      default:
        return null;
    }
  };

  const slideVariants = {
    enter: (dir: number) => ({
      opacity: 0,
      scale: 0.985,
      x: dir > 0 ? -18 : 18,
      filter: 'blur(4px)',
    }),
    center: {
      opacity: 1,
      scale: 1,
      x: 0,
      filter: 'blur(0px)',
      transition: {
        duration: 0.9,
        ease: [0.22, 1, 0.36, 1] as const,
      },
      transitionEnd: {
        filter: 'none',
      },
    },
    exit: (dir: number) => ({
      opacity: 0,
      scale: 1.01,
      x: dir > 0 ? 18 : -18,
      filter: 'blur(4px)',
      transition: {
        duration: 0.5,
        ease: [0.4, 0, 0.6, 1] as const,
      },
    }),
  };

  return (
    <div
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      className="relative h-screen w-screen overflow-hidden bg-[#F7F1E7] select-none flex items-center justify-center"
    >
      {hasAudio && <audio ref={audioElRef} src={MASTER_AUDIO_URL} preload="auto" />}

      {/* Dynamic Painterly Video Backdrop */}
      <AnimatePresence mode="sync">
        <motion.div
          key={currentSlide.background}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 2.0, ease: 'easeInOut' }}
          className="absolute inset-0 pointer-events-none overflow-hidden"
        >
          <img
            src={currentSlide.background}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover animate-ken-burns"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#FBF7F0]/30 via-transparent to-[#F2E8DA]/45" />
        </motion.div>
      </AnimatePresence>

      {/* Main Centered Zero-Scroll Frosted Matte Glass Video Frame */}
      <main className="group relative z-10 w-full h-full flex items-center justify-center px-3 sm:px-6 md:px-10 py-3 sm:py-5">
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            handlePrev();
          }}
          disabled={currentIndex === 0}
          aria-label="الشريحة السابقة"
          className="hidden lg:flex items-center justify-center w-10 h-10 rounded-full bg-white/65 backdrop-blur-md text-[#3B2614] opacity-0 group-hover:opacity-100 hover:scale-105 disabled:opacity-0 disabled:pointer-events-none transition-all cursor-pointer shrink-0 ml-2.5 shadow-sm"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        <div
          onPointerDown={handleFramePointerDown}
          onPointerMove={handleFramePointerMove}
          onPointerUp={cancelLongPress}
          onPointerCancel={cancelLongPress}
          onPointerLeave={cancelLongPress}
          onContextMenu={(e) => e.preventDefault()}
          className="relative w-full max-w-[1220px] h-full max-h-[750px] ios-glass-panel rounded-[30px] sm:rounded-[40px] p-6 sm:p-9 md:p-11 overflow-hidden flex flex-col"
        >
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={currentSlide.id}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="flex-1 flex flex-col h-full overflow-hidden"
            >
              {renderSlide()}
            </motion.div>
          </AnimatePresence>

          {/* Subtle Long-Press Radial Progress Ring */}
          {holdIndicator && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute z-40 w-16 h-16 -ml-8 -mt-8 flex items-center justify-center"
              style={{ left: holdIndicator.x, top: holdIndicator.y }}
            >
              <svg viewBox="0 0 64 64" className="w-full h-full -rotate-90 drop-shadow-md">
                <circle
                  cx="32"
                  cy="32"
                  r="26"
                  fill="rgba(251, 247, 240, 0.72)"
                  stroke="rgba(59, 38, 20, 0.14)"
                  strokeWidth="4"
                />
                <motion.circle
                  cx="32"
                  cy="32"
                  r="26"
                  fill="none"
                  stroke="#A84452"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 26}
                  initial={{ strokeDashoffset: 2 * Math.PI * 26 }}
                  animate={{ strokeDashoffset: 0 }}
                  transition={{ duration: 0.65, ease: 'linear' }}
                />
              </svg>
            </div>
          )}

          {/* Subtle Paused Overlay When Stopped via Spacebar */}
          {hasStarted && !hasEnded && !isPlaying && (
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute inset-0 z-30 flex items-center justify-center bg-[#FBF7F0]/25 backdrop-blur-[2px]"
            >
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleTogglePlay();
                }}
                className="inline-flex items-center gap-3 rounded-full bg-[#3B2614]/92 hover:bg-[#26170B] text-[#FBF7F0] px-7 py-3.5 text-sm sm:text-base font-semibold shadow-[0_18px_40px_-10px_rgba(59,38,20,0.48)] transition-transform hover:scale-[1.03] cursor-pointer whitespace-nowrap"
              >
                <Pause className="w-4 h-4 text-[#E9C8CD]" />
                <span>متوقف مؤقتاً — اضغط مسافة للاستئناف</span>
              </button>
            </motion.div>
          )}

          {/* Clean Replay Option After Final Slide Audio Finishes (Save/Download opens on long-press) */}
          {hasEnded && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.6 }}
              className="absolute top-5 left-5 sm:top-6 sm:left-6 z-30 flex items-center gap-2.5 flex-wrap"
            >
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  startPresentation();
                }}
                className="inline-flex items-center gap-2 rounded-full bg-[#3B2614]/90 hover:bg-[#26170B] text-[#FBF7F0] px-5 py-2.5 text-sm font-semibold shadow-lg transition-transform hover:scale-[1.03] cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4 text-[#E9C8CD]" />
                <span>إعادة تشغيل المقطع</span>
              </button>
            </motion.div>
          )}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            handleNext();
          }}
          disabled={currentIndex === SLIDES.length - 1}
          aria-label="الشريحة التالية"
          className="hidden lg:flex items-center justify-center w-10 h-10 rounded-full bg-white/65 backdrop-blur-md text-[#3B2614] opacity-0 group-hover:opacity-100 hover:scale-105 disabled:opacity-0 disabled:pointer-events-none transition-all cursor-pointer shrink-0 mr-2.5 shadow-sm"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
      </main>

      <AnimatePresence>
        {showDownload && <DownloadModal onClose={() => setShowDownload(false)} />}
      </AnimatePresence>
    </div>
  );
}
