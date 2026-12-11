import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';
const PRIMARY_TIMEOUT_MS = 10000;

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isTransientGeminiError(error: unknown): boolean {
  const raw = error instanceof Error ? error.message : String(error);
  const name = error instanceof Error ? error.name : '';
  const status = (error as { status?: number })?.status;
  return (
    status === 503 ||
    status === 500 ||
    name === 'AbortError' ||
    name === 'TimeoutError' ||
    raw.includes('503') ||
    raw.includes('UNAVAILABLE') ||
    raw.includes('high demand') ||
    raw.includes('aborted') ||
    raw.includes('timeout')
  );
}

async function withTimeout<T>(fn: (signal: AbortSignal) => Promise<T>, timeoutMs: number): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fn(controller.signal);
  } finally {
    clearTimeout(timer);
  }
}

async function withModelFallback<T>(
  run: (model: string, abortSignal?: AbortSignal) => Promise<T>,
): Promise<T> {
  try {
    return await withTimeout((signal) => run(PRIMARY_MODEL, signal), PRIMARY_TIMEOUT_MS);
  } catch (err) {
    if (!isTransientGeminiError(err)) {
      throw err;
    }
    return await run(FALLBACK_MODEL);
  }
}

function formatGeminiError(error: unknown): { status: number; message: string; code: string } {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('MISSING_API_KEY')) {
    return {
      status: 503,
      code: 'MISSING_API_KEY',
      message: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY ใน Settings > Secrets',
    };
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('403') || raw.includes('400')) {
    return {
      status: 400,
      code: 'API_KEY_INVALID',
      message: 'API Key ไม่ถูกต้อง กรุณาตรวจสอบ GEMINI_API_KEY',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      code: 'RATE_LIMITED',
      message: 'ใช้งานเกินโควต้าชั่วคราว กรุณารอสักครู่',
    };
  }
  if (isTransientGeminiError(error)) {
    return {
      status: 503,
      code: 'MODEL_BUSY',
      message: 'Gemini AI กำลังมีผู้ใช้งานจำนวนมาก กรุณาลองใหม่อีกครั้ง',
    };
  }
  return {
    status: 500,
    code: 'AI_ERROR',
    message: 'ไม่สามารถเชื่อมต่อ Gemini AI ได้ในขณะนี้',
  };
}

interface CycleSummaryPayload {
  currentCycleDay?: number | null;
  currentPhase?: string;
  averageCycleLength?: number;
  averagePeriodLength?: number;
  nextPeriodDate?: string | null;
  ovulationDate?: string | null;
  recentCycles?: Array<{
    startDate: string;
    cycleLength: number | null;
    periodLength: number;
  }>;
  recentLogs?: Array<{
    date: string;
    flow?: string;
    symptoms?: string[];
    moods?: string[];
    discharge?: string;
    notes?: string;
  }>;
}

function buildCycleContextText(summary?: CycleSummaryPayload): string {
  if (!summary) {
    return 'ยังไม่มีข้อมูลรอบเดือน';
  }
  const lines: string[] = [];
  if (summary.currentCycleDay) {
    lines.push(`- วันรอบเดือน: วันที่ ${summary.currentCycleDay} (${summary.currentPhase || '-'})`);
  }
  if (summary.averageCycleLength) {
    lines.push(`- รอบเดือนเฉลี่ย: ${summary.averageCycleLength} วัน`);
  }
  if (summary.averagePeriodLength) {
    lines.push(`- มีประจำเดือนเฉลี่ย: ${summary.averagePeriodLength} วัน`);
  }
  if (summary.nextPeriodDate) {
    lines.push(`- คาดการณ์รอบถัดไป: ${summary.nextPeriodDate}`);
  }
  if (summary.ovulationDate) {
    lines.push(`- คาดการณ์วันไข่ตก: ${summary.ovulationDate}`);
  }
  if (summary.recentCycles && summary.recentCycles.length > 0) {
    const cycleText = summary.recentCycles
      .slice(0, 6)
      .map((c) => `${c.startDate} (${c.periodLength} วัน${c.cycleLength ? `, รอบ ${c.cycleLength} วัน` : ''})`)
      .join('; ');
    lines.push(`- ประวัติรอบเดือน: ${cycleText}`);
  }
  if (summary.recentLogs && summary.recentLogs.length > 0) {
    const logText = summary.recentLogs
      .slice(0, 14)
      .map((l) => {
        const parts: string[] = [];
        if (l.flow && l.flow !== 'none') parts.push(`ปริมาณ=${l.flow}`);
        if (l.symptoms && l.symptoms.length > 0) parts.push(`อาการ=[${l.symptoms.join(',')}]`);
        if (l.moods && l.moods.length > 0) parts.push(`อารมณ์=[${l.moods.join(',')}]`);
        if (l.discharge) parts.push(`ตกขาว=${l.discharge}`);
        if (l.notes) parts.push(`โน้ต="${l.notes.slice(0, 80)}"`);
        return `${l.date}: ${parts.join(' | ')}`;
      })
      .join('\n  ');
    lines.push(`- บันทึกอาการล่าสุด:\n  ${logText}`);
  }
  return lines.length > 0 ? lines.join('\n') : 'ยังไม่มีข้อมูลรอบเดือน';
}

const SYSTEM_INSTRUCTION_TH = `คุณคือระบบ AI วิเคราะห์สุขภาพผู้หญิงและรอบเดือน (ขับเคลื่อนด้วย Gemini)
หลักการตอบ:
1. ตอบตรงประเด็น กระชับ อ่านง่าย เป็นภาษาไทยสุภาพ ไม่มีชื่อตัวละครหรือบทบาทสมมติ
2. อ้างอิงจากข้อมูลรอบเดือนและอาการจริงที่ส่งมาเท่านั้น
3. แนะนำวิธีดูแลตัวเองที่ทำได้จริง และเตือนอย่างเหมาะสมหากพบอาการผิดปกติที่ควรปรึกษาแพทย์`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', (_req: Request, res: Response, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (_req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'flowcal-api', aiProvider: 'gemini', model: PRIMARY_MODEL });
  });

  app.post('/api/ai/checkin', async (req: Request, res: Response) => {
    try {
      const { cycleSummary } = req.body as { cycleSummary?: CycleSummaryPayload };
      const ai = createGeminiClient();
      const contextText = buildCycleContextText(cycleSummary);

      const response = await withModelFallback((model, abortSignal) =>
        ai.models.generateContent({
          model,
          contents: `สร้างคำถามเช็คอาการสั้นๆ 1 ข้อสำหรับวันนี้ พร้อมตัวเลือกคำตอบสั้นๆ 4 ข้อ:\n\n${contextText}`,
          config: {
            abortSignal,
            systemInstruction: SYSTEM_INSTRUCTION_TH,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                question: {
                  type: Type.STRING,
                  description: 'คำถามสั้นๆ 1 ประโยคสำหรับเช็คอาการวันนี้',
                },
                quickReplies: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'ตัวเลือกคำตอบสั้นๆ 4 ข้อ',
                },
              },
              required: ['question', 'quickReplies'],
            },
          },
        }),
      );

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);
      res.json({ checkin: parsed });
    } catch (error) {
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  app.post('/api/ai/analyze', async (req: Request, res: Response) => {
    try {
      const { cycleSummary } = req.body as { cycleSummary?: CycleSummaryPayload };
      const ai = createGeminiClient();
      const contextText = buildCycleContextText(cycleSummary);

      const response = await withModelFallback((model, abortSignal) =>
        ai.models.generateContent({
          model,
          contents: `วิเคราะห์ข้อมูลรอบเดือนและอาการล่าสุดแบบกระชับ:\n\n${contextText}`,
          config: {
            abortSignal,
            systemInstruction: SYSTEM_INSTRUCTION_TH,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                headline: {
                  type: Type.STRING,
                  description: 'สรุปภาพรวมสั้นๆ 1 ประโยค',
                },
                regularityStatus: {
                  type: Type.STRING,
                  description: 'ความสม่ำเสมอ เช่น สม่ำเสมอดี / คลาดเคลื่อนเล็กน้อย / รอข้อมูลเพิ่ม',
                },
                phaseInsight: {
                  type: Type.STRING,
                  description: 'คำอธิบายระยะรอบเดือนปัจจุบันสั้นๆ 1-2 ประโยค',
                },
                symptomPatterns: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'ข้อสังเกตจากอาการที่บันทึก 2-3 ข้อ',
                },
                selfCareTips: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'คำแนะนำดูแลตัวเองสั้นๆ 3 ข้อ',
                },
                doctorNote: {
                  type: Type.STRING,
                  description: 'คำแนะนำหากควรพบแพทย์ (1 ประโยคสั้นๆ)',
                },
              },
              required: [
                'headline',
                'regularityStatus',
                'phaseInsight',
                'symptomPatterns',
                'selfCareTips',
                'doctorNote',
              ],
            },
          },
        }),
      );

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);
      res.json({ analysis: parsed });
    } catch (error) {
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    try {
      const { message, history, cycleSummary } = req.body as {
        message?: string;
        history?: Array<{ role: 'user' | 'assistant'; content: string }>;
        cycleSummary?: CycleSummaryPayload;
      };

      if (!message || typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'กรุณาพิมพ์คำถามก่อนส่ง', code: 'INVALID_INPUT' });
        return;
      }

      const ai = createGeminiClient();
      const contextText = buildCycleContextText(cycleSummary);

      const historyBlock = (history || [])
        .slice(-8)
        .map((m) => `${m.role === 'user' ? 'ผู้ใช้' : 'AI'}: ${m.content}`)
        .join('\n');

      const prompt = [
        'ข้อมูลรอบเดือนปัจจุบัน:',
        contextText,
        historyBlock ? `\nบทสนทนาก่อนหน้า:\n${historyBlock}` : '',
        `\nคำถาม:\n${message.trim()}`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await withModelFallback((model, abortSignal) =>
        ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            abortSignal,
            systemInstruction:
              SYSTEM_INSTRUCTION_TH +
              '\nตอบสั้นกระชับ 80-160 คำ อ่านง่ายบนมือถือ',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        }),
      );

      const reply = (response.text ?? '').trim();
      if (!reply) {
        res.status(502).json({ error: 'Gemini AI ไม่ได้ส่งคำตอบ', code: 'EMPTY_RESPONSE' });
        return;
      }

      res.json({ reply });
    } catch (error) {
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  app.post('/api/ai/chat-stream', async (req: Request, res: Response) => {
    try {
      const { message, history, cycleSummary } = req.body as {
        message?: string;
        history?: Array<{ role: 'user' | 'assistant'; content: string }>;
        cycleSummary?: CycleSummaryPayload;
      };

      if (!message || typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'กรุณาพิมพ์คำถามก่อนส่ง', code: 'INVALID_INPUT' });
        return;
      }

      const ai = createGeminiClient();
      const contextText = buildCycleContextText(cycleSummary);

      const historyBlock = (history || [])
        .slice(-8)
        .map((m) => `${m.role === 'user' ? 'ผู้ใช้' : 'AI'}: ${m.content}`)
        .join('\n');

      const prompt = [
        'ข้อมูลรอบเดือนปัจจุบัน:',
        contextText,
        historyBlock ? `\nบทสนทนาก่อนหน้า:\n${historyBlock}` : '',
        `\nคำถาม:\n${message.trim()}`,
      ]
        .filter(Boolean)
        .join('\n');

      const stream = await withModelFallback((model, abortSignal) =>
        ai.models.generateContentStream({
          model,
          contents: prompt,
          config: {
            abortSignal,
            systemInstruction:
              SYSTEM_INSTRUCTION_TH +
              '\nตอบสั้นกระชับ 80-160 คำ อ่านง่ายบนมือถือ',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        }),
      );

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();

      for await (const chunk of stream) {
        const textPart = chunk.text;
        if (textPart) {
          res.write(`data: ${JSON.stringify({ text: textPart })}\n\n`);
        }
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (error) {
      const formatted = formatGeminiError(error);
      if (!res.headersSent) {
        res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
      } else {
        res.write(`data: ${JSON.stringify({ error: formatted.message })}\n\n`);
        res.end();
      }
    }
  });

  const distPath = path.resolve(__dirname, 'dist');
  const distIndexPath = path.join(distPath, 'index.html');
  const isRunningUnderTsx = process.execArgv.some((arg) => arg.includes('tsx'));
  const shouldServeStatic =
    process.env.NODE_ENV === 'production' ||
    (!isRunningUnderTsx && fs.existsSync(distIndexPath));

  if (!shouldServeStatic) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('sw.js') || filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(distIndexPath);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FlowCal server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
