import express from 'express';
import path from 'path';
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
