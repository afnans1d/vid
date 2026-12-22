import express from 'express';
import path from 'path';
import fs from 'fs';
import os from 'os';
import crypto from 'crypto';
import { execFile } from 'child_process';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface CueInput {
  id: string;
  text: string;
}

interface SlideInput {
  id: number;
  title: string;
  cues: CueInput[];
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '35mb' }));

  const exportJobs = new Map<string, { dir: string; frameCount: number; createdAt: number }>();

  const cleanupJob = (jobId: string) => {
    const job = exportJobs.get(jobId);
    if (!job) return;
    exportJobs.delete(jobId);
    fs.rm(job.dir, { recursive: true, force: true }, () => {});
  };

  // Sweep stale temp export jobs older than 15 minutes
  setInterval(() => {
    const cutoff = Date.now() - 15 * 60 * 1000;
    for (const [id, job] of exportJobs.entries()) {
      if (job.createdAt < cutoff) cleanupJob(id);
    }
  }, 5 * 60 * 1000).unref();

  const probeDuration = (filePath: string): Promise<number> =>
    new Promise((resolve, reject) => {
      execFile(
        'ffprobe',
        [
          '-v',
          'error',
          '-show_entries',
          'format=duration',
          '-of',
          'default=noprint_wrappers=1:nokey=1',
          filePath,
        ],
        (err, stdout) => {
          if (err) return reject(err);
          const d = parseFloat(stdout.trim());
          if (!Number.isFinite(d) || d <= 0) return reject(new Error('Invalid audio duration'));
          resolve(d);
        }
      );
    });

  app.get('/api/export-video/status', (_req, res) => {
    execFile('ffmpeg', ['-version'], (err) => {
      res.json({ available: !err });
    });
  });

  app.post('/api/export-video/start', (_req, res) => {
    try {
      const jobId = crypto.randomUUID();
      const dir = path.join(os.tmpdir(), `mirath-export-${jobId}`);
      fs.mkdirSync(dir, { recursive: true });
      exportJobs.set(jobId, { dir, frameCount: 0, createdAt: Date.now() });
      res.json({ jobId });
    } catch (err) {
      console.error('[Export Start Error]', err);
      res.status(500).json({ error: 'تعذّر بدء تجهيز الفيديو.' });
    }
  });

  const saveExportFrame = (
    jobId: string,
    index: number,
    dataUrl: string
  ): { ok: true } | { ok: false; error: string } => {
    if (
      typeof jobId !== 'string' ||
      !exportJobs.has(jobId) ||
      typeof index !== 'number' ||
      !Number.isInteger(index) ||
      index < 0 ||
      index > 3000 ||
      typeof dataUrl !== 'string'
    ) {
      return { ok: false, error: 'بيانات الإطار غير صالحة.' };
    }

    const match = dataUrl.match(/^data:image\/(png|jpeg);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      return { ok: false, error: 'صيغة الصورة غير مدعومة.' };
    }

    const job = exportJobs.get(jobId)!;
    const ext = match[1] === 'png' ? 'png' : 'jpg';
    const fileName = `frame_${String(index).padStart(4, '0')}.${ext}`;
    fs.writeFileSync(path.join(job.dir, fileName), Buffer.from(match[2], 'base64'));
    job.frameCount = Math.max(job.frameCount, index + 1);
    return { ok: true };
  };

  app.post('/api/export-video/frame', (req, res) => {
    try {
      const { jobId, index, dataUrl } = req.body as {
        jobId?: string;
        index?: number;
        dataUrl?: string;
      };
      const result = saveExportFrame(jobId ?? '', index ?? -1, dataUrl ?? '');
      if (!result.ok) {
        res.status(400).json({ error: result.error });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      console.error('[Export Frame Error]', err);
      res.status(500).json({ error: 'تعذّر حفظ أحد إطارات الفيديو.' });
    }
  });

  app.post('/api/export-video/frames', (req, res) => {
    try {
      const { jobId, frames } = req.body as {
        jobId?: string;
        frames?: Array<{ index?: number; dataUrl?: string }>;
      };
      if (
        typeof jobId !== 'string' ||
        !exportJobs.has(jobId) ||
        !Array.isArray(frames) ||
        frames.length === 0 ||
        frames.length > 40
      ) {
        res.status(400).json({ error: 'بيانات دفعة الإطارات غير صالحة.' });
        return;
      }

      for (const frame of frames) {
        const result = saveExportFrame(jobId, frame?.index ?? -1, frame?.dataUrl ?? '');
        if (!result.ok) {
          res.status(400).json({ error: result.error });
          return;
        }
      }
      res.json({ ok: true, count: frames.length });
    } catch (err) {
      console.error('[Export Frames Batch Error]', err);
      res.status(500).json({ error: 'تعذّر حفظ دفعة إطارات الفيديو.' });
    }
  });

  app.post('/api/export-video/cancel', (req, res) => {
    const { jobId } = req.body as { jobId?: string };
    if (typeof jobId === 'string' && exportJobs.has(jobId)) {
      cleanupJob(jobId);
    }
    res.json({ ok: true });
  });

  app.post('/api/export-video/finish', async (req, res) => {
    const { jobId, audioUrl, segments } = req.body as {
      jobId?: string;
      audioUrl?: string;
      segments?: Array<{ frameIndex: number; durationSec: number; ext: 'png' | 'jpg' }>;
    };

    if (
      typeof jobId !== 'string' ||
      !exportJobs.has(jobId) ||
      !Array.isArray(segments) ||
      segments.length === 0
    ) {
      res.status(400).json({ error: 'بيانات تجميع الفيديو غير مكتملة.' });
      return;
    }

    const job = exportJobs.get(jobId)!;

    try {
      let audioPath: string | null = null;
      let audioDuration = 0;

      if (typeof audioUrl === 'string' && audioUrl.trim().length > 0) {
        // Strictly resolve audio filename inside public/assets/aistudio
        const safeName = path.basename(audioUrl.split('?')[0]);
        const audioDir = path.resolve(process.cwd(), 'public', 'assets', 'aistudio');
        const resolved = path.resolve(audioDir, safeName);
        if (!resolved.startsWith(audioDir + path.sep) || !fs.existsSync(resolved)) {
          cleanupJob(jobId);
          res.status(400).json({ error: 'ملف الصوت غير موجود.' });
          return;
        }
        audioPath = resolved;
        audioDuration = await probeDuration(audioPath);
      }

      const concatLines: string[] = ['ffconcat version 1.0'];
      let totalSegDur = 0;
      let lastFile = '';
      for (const seg of segments) {
        if (
          typeof seg.frameIndex !== 'number' ||
          !Number.isInteger(seg.frameIndex) ||
          seg.frameIndex < 0 ||
          typeof seg.durationSec !== 'number' ||
          !Number.isFinite(seg.durationSec) ||
          seg.durationSec <= 0
        ) {
          continue;
        }
        const ext = seg.ext === 'png' ? 'png' : 'jpg';
        const fileName = `frame_${String(seg.frameIndex).padStart(4, '0')}.${ext}`;
        const fullFrame = path.join(job.dir, fileName);
        if (!fs.existsSync(fullFrame)) continue;
        concatLines.push(`file '${fileName}'`);
        concatLines.push(`duration ${seg.durationSec.toFixed(4)}`);
        totalSegDur += seg.durationSec;
        lastFile = fileName;
      }

      if (!lastFile) {
        cleanupJob(jobId);
        res.status(400).json({ error: 'لم يتم استلام إطارات صالحة.' });
        return;
      }

      if (!audioPath) {
        audioDuration = totalSegDur;
      }

      // Pad final frame if segments are slightly shorter than exact audio duration
      const remaining = audioDuration - totalSegDur;
      if (remaining > 0.01) {
        concatLines.push(`file '${lastFile}'`);
        concatLines.push(`duration ${remaining.toFixed(4)}`);
      }
      // ffconcat requires trailing file entry without duration so previous duration is honored
      concatLines.push(`file '${lastFile}'`);

      const concatPath = path.join(job.dir, 'concat.txt');
      const outputPath = path.join(job.dir, 'mirath_full_hd.mp4');
      fs.writeFileSync(concatPath, concatLines.join('\n') + '\n', 'utf8');

      const ffmpegArgs: string[] = [
        '-y',
        '-f',
        'concat',
        '-safe',
        '0',
        '-i',
        concatPath,
      ];
      if (audioPath) {
        ffmpegArgs.push('-i', audioPath, '-map', '0:v:0', '-map', '1:a:0');
      } else {
        ffmpegArgs.push('-map', '0:v:0');
      }
      ffmpegArgs.push(
        '-vf',
        'scale=1920:1080:flags=lanczos,format=yuv420p',
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '17',
        '-r',
        '30',
        '-vsync',
        'cfr'
      );
      if (audioPath) {
        ffmpegArgs.push('-c:a', 'aac', '-b:a', '256k', '-ar', '48000');
      }
      ffmpegArgs.push(
        '-movflags',
        '+faststart',
        '-t',
        audioDuration.toFixed(3),
        outputPath
      );

      await new Promise<void>((resolve, reject) => {
        execFile(
          'ffmpeg',
          ffmpegArgs,
          { maxBuffer: 1024 * 1024 * 16 },
          (err, _stdout, stderr) => {
            if (err) {
              console.error('[FFMPEG Error]', stderr);
              return reject(new Error('تعذّر ترميز الفيديو باستخدام ffmpeg.'));
            }
            resolve();
          }
        );
      });

      const stat = fs.statSync(outputPath);
      res.setHeader('Content-Type', 'video/mp4');
      res.setHeader('Content-Length', String(stat.size));
      res.setHeader('Content-Disposition', 'attachment; filename="mirath-presentation.mp4"');
      res.setHeader('X-Export-Duration', audioDuration.toFixed(3));

      const stream = fs.createReadStream(outputPath);
      stream.on('close', () => cleanupJob(jobId));
      stream.on('error', () => cleanupJob(jobId));
      stream.pipe(res);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'فشل تصدير الفيديو.';
      console.error('[Export Finish Error]', message);
      cleanupJob(jobId);
      if (!res.headersSent) {
        res.status(500).json({ error: message });
      }
    }
  });

  // Lossless fast remux: takes a hardware-encoded H.264 1080p30 video-only MP4 stream
  // from WebCodecs and muxes the exact master WAV as AAC 48kHz 256kbps without re-encoding video.
  app.post(
    '/api/export-video/mux-audio',
    express.raw({ type: ['video/mp4', 'application/octet-stream'], limit: '400mb' }),
    async (req, res) => {
      const jobId = crypto.randomUUID();
      const dir = path.join(os.tmpdir(), `mirath-mux-${jobId}`);
      fs.mkdirSync(dir, { recursive: true });
      const cleanup = () => fs.rm(dir, { recursive: true, force: true }, () => {});

      try {
        const videoBuf = req.body as Buffer;
        if (!Buffer.isBuffer(videoBuf) || videoBuf.length < 1024) {
          cleanup();
          res.status(400).json({ error: 'بيانات الفيديو غير صالحة.' });
          return;
        }

        const audioUrl = typeof req.query.audioUrl === 'string' ? req.query.audioUrl : '';
        let audioPath: string | null = null;
        let audioDuration = 0;

        if (audioUrl.trim().length > 0) {
          const safeName = path.basename(audioUrl.split('?')[0]);
          const audioDir = path.resolve(process.cwd(), 'public', 'assets', 'aistudio');
          const resolved = path.resolve(audioDir, safeName);
          if (!resolved.startsWith(audioDir + path.sep) || !fs.existsSync(resolved)) {
            cleanup();
            res.status(400).json({ error: 'ملف الصوت غير موجود.' });
            return;
          }
          audioPath = resolved;
          audioDuration = await probeDuration(audioPath);
        }

        const inputVideo = path.join(dir, 'video.mp4');
        const outputPath = path.join(dir, 'mirath_final.mp4');
        fs.writeFileSync(inputVideo, videoBuf);

        const ffmpegArgs: string[] = ['-y', '-i', inputVideo];
        if (audioPath) {
          ffmpegArgs.push('-i', audioPath, '-map', '0:v:0', '-map', '1:a:0');
        } else {
          ffmpegArgs.push('-map', '0:v:0');
        }
        ffmpegArgs.push('-c:v', 'copy');
        if (audioPath) {
          ffmpegArgs.push('-c:a', 'aac', '-b:a', '256k', '-ar', '48000');
          if (audioDuration > 0) {
            ffmpegArgs.push('-t', audioDuration.toFixed(3));
          }
        }
        ffmpegArgs.push('-movflags', '+faststart', outputPath);

        await new Promise<void>((resolve, reject) => {
          execFile(
            'ffmpeg',
            ffmpegArgs,
            { maxBuffer: 1024 * 1024 * 16 },
            (err, _stdout, stderr) => {
              if (err) {
                console.error('[FFMPEG Mux Error]', stderr);
                return reject(new Error('تعذّر دمج الصوت مع الفيديو.'));
              }
              resolve();
            }
          );
        });

        const stat = fs.statSync(outputPath);
        res.setHeader('Content-Type', 'video/mp4');
        res.setHeader('Content-Length', String(stat.size));
        res.setHeader('Content-Disposition', 'attachment; filename="mirath-presentation.mp4"');

        const stream = fs.createReadStream(outputPath);
        stream.on('close', cleanup);
        stream.on('error', cleanup);
        stream.pipe(res);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'فشل دمج الصوت مع الفيديو.';
        console.error('[Export Mux Error]', message);
        cleanup();
        if (!res.headersSent) {
          res.status(500).json({ error: message });
        }
      }
    }
  );

  app.post('/api/align-audio', async (req, res) => {
    try {
      const { audioBase64, mimeType, durationSec, slides } = req.body as {
        audioBase64?: string;
        mimeType?: string;
        durationSec?: number;
        slides?: SlideInput[];
      };

      if (!audioBase64 || !mimeType || !Array.isArray(slides) || slides.length === 0) {
        res.status(400).json({ error: 'بيانات الملف الصوتي أو الشرائح غير مكتملة.' });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({ error: 'مفتاح GEMINI_API_KEY غير مهيأ على الخادم.' });
        return;
      }

      const cueSummary = slides
        .map(
          (s) =>
            `الشريحة ${s.id} (${s.title}):\n` +
            s.cues.map((c) => `  - [${c.id}]: ${c.text}`).join('\n')
        )
        .join('\n\n');

      const totalDuration =
        typeof durationSec === 'number' && durationSec > 0 ? durationSec.toFixed(2) : 'unknown';

      const prompt = `استمع إلى هذا التسجيل الصوتي العربي بدقة، وحدد التوقيت الزمني الدقيق بالثواني (startSec و endSec) لكل مقطع (cue) من الشرائح التالية.
المدة الإجمالية للتسجيل: ${totalDuration} ثانية.
القواعد:
1. يجب أن تكون الأوقات متسلسلة تصاعدياً بدون تداخل، وتبدأ من 0 وتنتهي عند مدة التسجيل.
2. كل id من القائمة التالية يجب أن يظهر مرة واحدة بالضبط في النتيجة.
3. أعد التوقيت الدقيق للحظة نطق بداية كل جملة ونهايتها في التسجيل الصوتي.

الشرائح والجمل المطلوب مطابقتها:
${cueSummary}`;

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: [
          {
            type: 'audio',
            mime_type: mimeType,
            data: audioBase64,
          },
          {
            type: 'text',
            text: prompt,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              cues: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    startSec: { type: 'number' },
                    endSec: { type: 'number' },
                  },
                  required: ['id', 'startSec', 'endSec'],
                },
              },
            },
            required: ['cues'],
          },
        },
        store: false,
      });

      const jsonText = interaction.output_text?.trim();
      if (!jsonText) {
        throw new Error('لم يتم إرجاع توقيتات صالحة من تحليل الصوت.');
      }

      const parsed = JSON.parse(jsonText) as {
        cues: Array<{ id: string; startSec: number; endSec: number }>;
      };

      res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'فشل تحليل وتقطيع الصوت.';
      console.error('[Align Audio Error]', message);
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mirath interactive video server running on port ${PORT}`);
  });
}

startServer();
