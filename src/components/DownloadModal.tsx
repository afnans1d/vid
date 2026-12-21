import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Download, Film, Music, Square, X } from 'lucide-react';
import { MASTER_AUDIO_URL, toArabicDigits } from '../data/slides';
import {
  ExportController,
  ExportProgress,
  exportPresentationVideo,
  triggerBlobDownload,
} from '../utils/exportVideo';

interface DownloadModalProps {
  onClose: () => void;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${toArabicDigits(m)}:${r < 10 ? '٠' : ''}${toArabicDigits(r)}`;
}

export const DownloadModal: React.FC<DownloadModalProps> = ({ onClose }) => {
  const [status, setStatus] = useState<'idle' | 'recording' | 'done' | 'error'>('idle');
  const [progress, setProgress] = useState<ExportProgress>({
    percent: 0,
    currentTime: 0,
    duration: 279,
    slideTitle: 'برنامج ميراث النسائي',
    slideIndex: 1,
    totalSlides: 11,
  });
  const [errorMsg, setErrorMsg] = useState('');
  const controllerRef = useRef<ExportController | null>(null);

  useEffect(() => {
    return () => {
      controllerRef.current?.cancel();
    };
  }, []);

  const handleAudioDownload = () => {
    const a = document.createElement('a');
    a.href = MASTER_AUDIO_URL;
    a.download = 'برنامج-ميراث-النسائي.wav';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleVideoExport = async () => {
    setErrorMsg('');
    setStatus('recording');
    controllerRef.current = await exportPresentationVideo(
      (p) => setProgress(p),
      (blob, ext) => {
        triggerBlobDownload(blob, `برنامج-ميراث-النسائي.${ext}`);
        setStatus('done');
      },
      (msg) => {
        setErrorMsg(msg);
        setStatus('error');
      }
    );
  };

  const handleFinishEarly = () => {
    controllerRef.current?.finishEarly();
  };

  const handleClose = () => {
    if (status === 'recording') {
      controllerRef.current?.cancel();
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#26170B]/40 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="تنزيل المقطع"
      onClick={(e) => {
        if (e.target === e.currentTarget && status !== 'recording') handleClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 12 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md ios-glass-panel rounded-[30px] p-6 sm:p-7 space-y-5 text-right"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-display text-2xl font-bold text-[#3B2614]">
              تنزيل المقطع
            </h3>
            <p className="text-xs sm:text-sm text-[#5A3E28]">
              اختر تنزيل الفيديو كاملاً مع الصوت أو الملف الصوتي فقط
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-full bg-[#3B2614]/8 hover:bg-[#3B2614]/15 text-[#3B2614] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {status === 'recording' ? (
          <div className="rounded-[22px] bg-white/80 border border-[#A84452]/25 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 text-sm font-bold text-[#3B2614]">
              <span className="truncate">
                الشريحة {toArabicDigits(progress.slideIndex)} من {toArabicDigits(progress.totalSlides)} — {progress.slideTitle}
              </span>
              <span className="text-[#A84452] tabular-nums shrink-0">
                {toArabicDigits(Math.round(progress.percent))}٪
              </span>
            </div>

            <div className="h-3 w-full rounded-full bg-[#3B2614]/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-l from-[#3B2614] via-[#7E2C38] to-[#A84452] transition-[width] duration-150"
                style={{ width: `${progress.percent}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-[#5A3E28] tabular-nums">
              <span>{formatTime(progress.currentTime)} / {formatTime(progress.duration)}</span>
              <span>جاري التصدير بجودة HD</span>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleFinishEarly}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#3B2614] hover:bg-[#26170B] text-[#FBF7F0] px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
                <span>إنهاء وحفظ الآن</span>
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="rounded-2xl bg-[#3B2614]/10 hover:bg-[#3B2614]/18 text-[#3B2614] px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {status === 'done' && (
              <div className="flex items-center gap-2.5 rounded-2xl bg-[#3B2614]/8 px-4 py-3 text-sm font-semibold text-[#3B2614]">
                <CheckCircle2 className="w-5 h-5 text-[#A84452] shrink-0" />
                <span>تم تجهيز وتنزيل ملف الفيديو بنجاح.</span>
              </div>
            )}

            {status === 'error' && (
              <div className="rounded-2xl bg-[#A84452]/12 px-4 py-3 text-sm font-semibold text-[#7E2C38]">
                {errorMsg}
              </div>
            )}

            <button
              type="button"
              onClick={handleVideoExport}
              className="w-full rounded-[22px] p-4 bg-gradient-to-br from-[#3B2614] to-[#26170B] hover:from-[#4A301A] hover:to-[#26170B] text-[#FBF7F0] flex items-center justify-between gap-4 shadow-md transition-transform hover:scale-[1.01] cursor-pointer text-right"
            >
              <div className="flex items-center gap-3.5">
                <span className="w-11 h-11 rounded-2xl bg-white/12 flex items-center justify-center shrink-0">
                  <Film className="w-5 h-5 text-[#E9C8CD]" />
                </span>
                <div>
                  <div className="text-sm sm:text-base font-bold">
                    تنزيل الفيديو مع الصوت
                  </div>
                  <div className="text-xs text-[#E9C8CD]/85 mt-0.5">
                    تصوير جميع الشرائح بدقة HD مع الصوت المتزامن
                  </div>
                </div>
              </div>
              <Download className="w-5 h-5 text-[#E9C8CD] shrink-0" />
            </button>

            <button
              type="button"
              onClick={handleAudioDownload}
              className="w-full rounded-[22px] p-4 ios-glass-card hover:bg-white/95 text-[#3B2614] flex items-center justify-between gap-4 transition-all hover:scale-[1.01] cursor-pointer text-right"
            >
              <div className="flex items-center gap-3.5">
                <span className="w-11 h-11 rounded-2xl bg-[#A84452]/12 flex items-center justify-center shrink-0">
                  <Music className="w-5 h-5 text-[#A84452]" />
                </span>
                <div>
                  <div className="text-sm sm:text-base font-bold">
                    تنزيل الصوت فقط (WAV)
                  </div>
                  <div className="text-xs text-[#5A3E28] mt-0.5">
                    تحميل فوري بجودة الصوت الأصلية الكاملة
                  </div>
                </div>
              </div>
              <Download className="w-5 h-5 text-[#A84452] shrink-0" />
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
};
