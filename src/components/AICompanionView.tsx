import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Loader2,
  MessageCircleQuestion,
  RefreshCw,
  Send,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import {
  AIAnalysisResult,
  ChatMessage,
  CycleOverview,
  DayLog,
} from '../types/cycle';
import { buildAISummaryPayload, formatThaiDate } from '../utils/cycleCalculator';

interface AICompanionViewProps {
  overview: CycleOverview;
  logs: Record<string, DayLog>;
  chatHistory: ChatMessage[];
  lastAnalysis: AIAnalysisResult | null;
  onUpdateAnalysis: (analysis: AIAnalysisResult) => void;
  onAppendMessages: (messages: ChatMessage[]) => void;
  onClearChat: () => void;
}

interface CheckinData {
  question: string;
  quickReplies: string[];
}

const API_BASE = ((import.meta as { env?: Record<string, string> }).env?.VITE_API_BASE_URL || '').replace(/\/$/, '');

function apiEndpoint(path: string): string {
  return `${API_BASE}${path}`;
}

async function readJsonSafe(res: Response): Promise<Record<string, unknown>> {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return {};
  }
  return res.json().catch(() => ({}));
}

function getFriendlyApiError(res: Response, fallbackMsg: string, serverMsg?: unknown): string {
  if (typeof serverMsg === 'string' && serverMsg.trim()) {
    return serverMsg;
  }
  if (res.status === 404 || res.status === 405) {
    return 'หน้านี้รันบนเว็บสถิต (ไม่มีเซิร์ฟเวอร์ AI) — ปฏิทินและบันทึกอาการใช้ได้ปกติ หากต้องการใช้ AI ให้เปิดผ่านเซิร์ฟเวอร์ Node/Cloud Run';
  }
  return fallbackMsg;
}

const STARTER_QUESTIONS = [
  'รอบเดือนสม่ำเสมอไหม?',
  'ช่วงนี้โอกาสตั้งครรภ์เท่าไหร่?',
  'วิธีลดปวดท้องประจำเดือน',
];

export const AICompanionView: React.FC<AICompanionViewProps> = ({
  overview,
  logs,
  chatHistory,
  lastAnalysis,
  onUpdateAnalysis,
  onAppendMessages,
  onClearChat,
}) => {
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [streamingReply, setStreamingReply] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [checkin, setCheckin] = useState<CheckinData | null>(null);
  const [chatError, setChatError] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, streamingReply, isSending]);

  const handleAnalyzeCycle = async () => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    try {
      const cycleSummary = buildAISummaryPayload(overview, logs);
      const res = await fetch(apiEndpoint('/api/ai/analyze'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cycleSummary }),
      });
      const data = await readJsonSafe(res);
      if (!res.ok) {
        throw new Error(getFriendlyApiError(res, 'วิเคราะห์ไม่สำเร็จ', data.error));
      }
      onUpdateAnalysis({
        ...(data.analysis as AIAnalysisResult),
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'เชื่อมต่อ Gemini AI ไม่ได้');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGenerateCheckin = async () => {
    setIsCheckingIn(true);
    setChatError(null);
    try {
      const cycleSummary = buildAISummaryPayload(overview, logs);
      const res = await fetch(apiEndpoint('/api/ai/checkin'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cycleSummary }),
      });
      const data = await readJsonSafe(res);
      if (!res.ok) {
        throw new Error(getFriendlyApiError(res, 'สร้างคำถามไม่สำเร็จ', data.error));
      }
      setCheckin(data.checkin as CheckinData);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'เชื่อมต่อ Gemini AI ไม่ได้');
    } finally {
      setIsCheckingIn(false);
    }
  };

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isSending) return;

    setChatError(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    onAppendMessages([userMsg]);
    setInput('');
    setStreamingReply('');
    setIsSending(true);

    try {
      const cycleSummary = buildAISummaryPayload(overview, logs);
      const res = await fetch(apiEndpoint('/api/ai/chat-stream'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: [...chatHistory, userMsg].slice(-8).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          cycleSummary,
        }),
      });

      if (!res.ok) {
        const errData = await readJsonSafe(res);
        throw new Error(getFriendlyApiError(res, 'เชื่อมต่อ Gemini AI ไม่ได้', errData.error));
      }

      if (!res.body) {
        throw new Error('ไม่พบข้อมูลตอบกลับ');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let accumulated = '';
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const evt of events) {
          const line = evt.split('\n').find((l) => l.startsWith('data: '));
          if (!line) continue;
          const jsonStr = line.slice(6).trim();
          if (!jsonStr) continue;
          const payload = JSON.parse(jsonStr) as {
            text?: string;
            done?: boolean;
            error?: string;
          };
          if (payload.error) {
            throw new Error(payload.error);
          }
          if (payload.text) {
            accumulated += payload.text;
            setStreamingReply(accumulated);
          }
        }
      }

      const finalText = accumulated.trim();
      if (!finalText) {
        throw new Error('ไม่ได้รับข้อความตอบกลับ');
      }

      const aiMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: finalText,
        timestamp: new Date().toISOString(),
      };
      onAppendMessages([aiMsg]);
      setStreamingReply('');
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'เชื่อมต่อ Gemini AI ไม่ได้');
      setStreamingReply('');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      {/* Left: Gemini Analysis & Check-in */}
      <div className="space-y-5 lg:col-span-5">
        <div className="rounded-3xl border border-[#EDE7E5] bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#231B20]">วิเคราะห์รอบเดือน</h2>
              <p className="text-xs text-[#6E5F66]">Gemini AI</p>
            </div>
            <button
              type="button"
              onClick={handleAnalyzeCycle}
              disabled={isAnalyzing}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-[#E84A69] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#D43558] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>กำลังวิเคราะห์...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4" />
                  <span>{lastAnalysis ? 'วิเคราะห์ใหม่' : 'วิเคราะห์'}</span>
                </>
              )}
            </button>
          </div>

          {analysisError && (
            <div className="mt-4 flex items-start gap-2 rounded-2xl border border-[#F3D5DC] bg-[#FFF5F7] p-3 text-xs text-[#9F1239]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{analysisError}</span>
            </div>
          )}

          {lastAnalysis && (
            <div className="mt-4 space-y-3.5 border-t border-[#EFE8E7] pt-4">
              <div>
                <div className="text-xs font-semibold text-[#E84A69]">
                  {lastAnalysis.regularityStatus}
                </div>
                <h3 className="mt-1 text-sm font-bold text-[#231B20]">
                  {lastAnalysis.headline}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#6E5F66]">
                  {lastAnalysis.phaseInsight}
                </p>
              </div>

              {lastAnalysis.symptomPatterns?.length > 0 && (
                <div className="rounded-2xl bg-[#FAF8F7] p-3.5">
                  <div className="text-xs font-bold text-[#231B20]">อาการที่พบ</div>
                  <ul className="mt-1.5 space-y-1 text-xs text-[#6E5F66]">
                    {lastAnalysis.symptomPatterns.map((item, idx) => (
                      <li key={idx}>• {item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {lastAnalysis.selfCareTips?.length > 0 && (
                <div className="rounded-2xl bg-[#ECFDF8] p-3.5">
                  <div className="text-xs font-bold text-[#0D7366]">การดูแลตัวเอง</div>
                  <ul className="mt-1.5 space-y-1 text-xs text-[#145349]">
                    {lastAnalysis.selfCareTips.map((tip, idx) => (
                      <li key={idx}>• {tip}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex items-start gap-2 text-[11px] text-[#6E5F66]">
                <Stethoscope className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8B5E83]" />
                <span>
                  {lastAnalysis.doctorNote} · {formatThaiDate(lastAnalysis.generatedAt.slice(0, 10), true)}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-[#EDE7E5] bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F8F2F7] text-[#8B5E83]">
                <MessageCircleQuestion className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-bold text-[#231B20]">ให้ AI ถามเช็คอาการ</h3>
            </div>
            <button
              type="button"
              onClick={handleGenerateCheckin}
              disabled={isCheckingIn}
              className="min-h-[40px] rounded-xl border border-[#E6DCD9] bg-[#FAF8F7] px-3 py-1.5 text-xs font-semibold text-[#231B20] hover:bg-[#F2ECEA] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isCheckingIn ? 'กำลังสร้าง...' : checkin ? 'ถามใหม่' : 'สร้างคำถาม'}
            </button>
          </div>

          {checkin && (
            <div className="mt-3.5 space-y-2.5 border-t border-[#EFE8E7] pt-3">
              <p className="text-xs font-medium leading-relaxed text-[#231B20]">
                {checkin.question}
              </p>
              <div className="flex flex-wrap gap-2">
                {checkin.quickReplies.map((reply) => (
                  <button
                    key={reply}
                    type="button"
                    disabled={isSending}
                    onClick={() => {
                      sendMessage(`${checkin.question} — ${reply}`);
                      setCheckin(null);
                    }}
                    className="min-h-[38px] rounded-xl border border-[#E6DCD9] bg-[#FAF8F7] px-3 py-1.5 text-xs font-medium text-[#231B20] hover:border-[#E84A69] hover:bg-[#FFF5F7]"
                  >
                    {reply}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right: Gemini Chat */}
      <div className="flex h-[540px] flex-col rounded-3xl border border-[#EDE7E5] bg-white lg:col-span-7">
        <div className="flex items-center justify-between border-b border-[#EFE8E7] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF0F3] text-[#E84A69]">
              <Bot className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-bold text-[#231B20]">ถาม-ตอบ Gemini AI</h2>
          </div>
          {chatHistory.length > 0 && (
            <button
              type="button"
              onClick={onClearChat}
              aria-label="ล้างแชท"
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[#6E5F66] hover:bg-[#FAF8F7] hover:text-[#B91C47]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex-1 space-y-3.5 overflow-y-auto px-5 py-4">
          {chatHistory.length === 0 && !streamingReply ? (
            <div className="flex flex-wrap gap-2 py-2">
              {STARTER_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="min-h-[40px] rounded-2xl border border-[#E6DCD9] bg-[#FAF8F7] px-3.5 py-2 text-left text-xs font-medium text-[#231B20] transition-colors hover:border-[#E84A69] hover:bg-[#FFF5F7]"
                >
                  {q}
                </button>
              ))}
            </div>
          ) : (
            <>
              {chatHistory.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-[#231B20] text-white'
                        : 'border border-[#EFE8E7] bg-[#FAF8F7] text-[#231B20]'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}

              {streamingReply && (
                <div className="flex justify-start">
                  <div className="max-w-[85%] rounded-2xl border border-[#EFE8E7] bg-[#FAF8F7] px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap text-[#231B20]">
                    {streamingReply}
                  </div>
                </div>
              )}
            </>
          )}

          {isSending && !streamingReply && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2 rounded-2xl border border-[#EFE8E7] bg-[#FAF8F7] px-4 py-2.5 text-xs text-[#6E5F66]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E84A69]" />
                <span>กำลังตอบ...</span>
              </div>
            </div>
          )}

          {chatError && (
            <div className="flex items-start gap-2 rounded-2xl border border-[#F3D5DC] bg-[#FFF5F7] p-3 text-xs text-[#9F1239]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{chatError}</span>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="flex items-center gap-2 border-t border-[#EFE8E7] p-3.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="พิมพ์คำถาม..."
            className="min-h-[44px] flex-1 rounded-2xl border border-[#E6DCD9] bg-[#FAF8F7] px-4 text-sm text-[#231B20] placeholder:text-[#9A8B92] focus:border-[#E84A69] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || isSending}
            aria-label="ส่งข้อความ"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl bg-[#E84A69] px-4 text-white transition-colors hover:bg-[#D43558] disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
