/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { MASTER_AUDIO_URL, SLIDES } from './data/slides';
import {
  Slide1Cover,
  Slide2Numbers,
  Slide3Vision,
  Slide4Tracks,
  Slide5Mechanism,
  Slide6Activities,
  Slide7Exams,
  Slide8Statistics,
  Slide9Closing,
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

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const touchStartX = useRef<number | null>(null);
  const currentIndexRef = useRef(0);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  const currentSlide = SLIDES[currentIndex];

  // Frame-accurate real-time synchronization driven directly by audio.currentTime
  useEffect(() => {
    const audio = audioElRef.current;
    if (!audio || !hasStarted || !isPlaying) return;

    let rafId = 0;

    const syncFromAudio = () => {
      const { slideIndex, cueIndex: nextCue } = computeSyncedState(audio.currentTime);

      if (slideIndex !== currentIndexRef.current) {
        setDirection(slideIndex >= currentIndexRef.current ? 1 : -1);
        currentIndexRef.current = slideIndex;
        setCurrentIndex(slideIndex);
      }

      setCueIndex(nextCue);

      if (!audio.paused && !audio.ended) {
        rafId = window.requestAnimationFrame(syncFromAudio);
      }
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setHasEnded(true);
      setCurrentIndex(SLIDES.length - 1);
      setCueIndex(SLIDES[SLIDES.length - 1].cues.length - 1);
    };

    rafId = window.requestAnimationFrame(syncFromAudio);
    audio.addEventListener('timeupdate', syncFromAudio);
    audio.addEventListener('ended', handleEnded);

    return () => {
      window.cancelAnimationFrame(rafId);
      audio.removeEventListener('timeupdate', syncFromAudio);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [hasStarted, isPlaying]);

  const startPresentation = useCallback(() => {
    const audio = audioElRef.current;
    setHasEnded(false);
    setHasStarted(true);
    setDirection(-1);
    currentIndexRef.current = 0;
    setCurrentIndex(0);
    setCueIndex(0);
    setIsPlaying(true);

    if (audio) {
      audio.currentTime = 0;
      audio.play().catch(() => {});
    }
  }, []);

  const goToSlide = useCallback(
    (nextIdx: number) => {
      if (nextIdx < 0 || nextIdx >= SLIDES.length) return;
      const targetSlide = SLIDES[nextIdx];
      setHasEnded(false);
      setHasStarted(true);
      setDirection(nextIdx >= currentIndexRef.current ? 1 : -1);
      currentIndexRef.current = nextIdx;
      setCurrentIndex(nextIdx);
      setCueIndex(targetSlide.transitionAtSec === targetSlide.startSec ? 0 : -1);

      const audio = audioElRef.current;
      if (audio) {
        audio.currentTime = targetSlide.transitionAtSec;
        setIsPlaying(true);
        audio.play().catch(() => {});
      }
    },
    []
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
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play().catch(() => {});
      setIsPlaying(true);
    }
  }, [hasStarted, hasEnded, isPlaying, startPresentation]);

  // Keyboard shortcuts (capture phase prevents focused buttons from intercepting Space)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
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
  }, [handleNext, handlePrev, handleTogglePlay, startPresentation]);

  // Touch swipe handlers
  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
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
        return <Slide2Numbers cueIndex={activeCue} />;
      case 3:
        return <Slide3Vision cueIndex={activeCue} />;
      case 4:
        return <Slide4Tracks cueIndex={activeCue} />;
      case 5:
        return <Slide5Mechanism cueIndex={activeCue} />;
      case 6:
        return <Slide6Activities cueIndex={activeCue} />;
      case 7:
        return <Slide7Exams cueIndex={activeCue} />;
      case 8:
        return <Slide8Statistics cueIndex={activeCue} />;
      case 9:
        return <Slide9Closing cueIndex={activeCue} />;
      default:
        return null;
    }
  };

  const slideVariants = {
    enter: (dir: number) => ({
      opacity: 0,
      scale: 0.96,
      x: dir > 0 ? -36 : 36,
      filter: 'blur(12px)',
    }),
    center: {
      opacity: 1,
      scale: 1,
      x: 0,
      filter: 'blur(0px)',
      transition: {
        duration: 0.45,
        ease: [0.16, 1, 0.3, 1] as const,
      },
      transitionEnd: {
        filter: 'none',
      },
    },
    exit: (dir: number) => ({
      opacity: 0,
      scale: 1.025,
      x: dir > 0 ? 36 : -36,
      filter: 'blur(12px)',
      transition: {
        duration: 0.28,
        ease: [0.4, 0, 1, 1] as const,
      },
    }),
  };

  return (
    <div
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      className="relative h-screen w-screen overflow-hidden bg-[#F7F1E7] select-none flex items-center justify-center"
    >
      {/* Master Human Voiceover Track Synced Frame-by-Frame */}
      <audio ref={audioElRef} src={MASTER_AUDIO_URL} preload="auto" />

      {/* Dynamic Painterly Video Backdrop */}
      <AnimatePresence mode="sync">
        <motion.div
          key={currentSlide.background}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.2, ease: 'easeInOut' }}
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

        <div className="relative w-full max-w-[1220px] h-full max-h-[750px] ios-glass-panel rounded-[30px] sm:rounded-[40px] p-6 sm:p-9 md:p-11 overflow-hidden flex flex-col">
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

          {/* Clean Initial Launch Overlay */}
          {!hasStarted && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 z-30 flex flex-col items-center justify-end pb-9 sm:pb-12 bg-gradient-to-t from-[#FBF7F0]/80 via-transparent to-transparent"
            >
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  startPresentation();
                }}
                className="inline-flex items-center gap-3 rounded-full bg-[#3B2614] hover:bg-[#26170B] text-[#FBF7F0] px-8 py-4 text-base sm:text-lg font-semibold shadow-[0_18px_40px_-10px_rgba(59,38,20,0.48)] transition-transform hover:scale-[1.03] active:scale-[0.98] cursor-pointer whitespace-nowrap"
              >
                <Play className="w-5 h-5 fill-current text-[#E9C8CD]" />
                <span>تشغيل المقطع</span>
              </button>
            </motion.div>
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

          {/* Clean Replay Option After Final Slide Audio Finishes */}
          {hasEnded && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.6 }}
              className="absolute top-5 left-5 sm:top-6 sm:left-6 z-30"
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
    </div>
  );
}
