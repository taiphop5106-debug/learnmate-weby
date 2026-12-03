"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Bot,
  Lightbulb,
  Send,
  ShieldAlert,
  Sparkles,
  User,
} from "lucide-react";

export interface TutorMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  mode?: string;
  timestamp: string;
}

export function AITutorPanel({
  lessonId,
  lessonTitle,
  initialMessages = [],
  initialMisconceptions = [],
  isPracticeActive = false,
  activeQuestionId,
  activeQuestionPrompt,
  selectedAnswer,
}: {
  lessonId: string;
  lessonTitle: string;
  initialMessages?: TutorMessage[];
  initialMisconceptions?: string[];
  isPracticeActive?: boolean;
  activeQuestionId?: string;
  activeQuestionPrompt?: string;
  selectedAnswer?: string;
}) {
  const [messages, setMessages] = useState<TutorMessage[]>(initialMessages);
  const [misconceptions, setMisconceptions] = useState<string[]>(
    initialMisconceptions
  );
  const [difficultyMode, setDifficultyMode] = useState<
    "SIMPLE" | "STANDARD" | "DEEP"
  >("STANDARD");
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [providerLabel, setProviderLabel] = useState<string | null>(null);

  async function sendMessage(textToSend?: string) {
    const msg = (textToSend ?? input).trim();
    if (!msg || sending) return;

    setError(null);
    setSending(true);
    if (!textToSend) setInput("");

    try {
      const res = await fetch("/api/tutor/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId,
          message: msg,
          difficultyMode,
          isPracticeActive,
          activeQuestionId,
          selectedAnswer,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "ส่งข้อความไม่สำเร็จ");
        return;
      }

      setMessages(data.messages ?? []);
      setMisconceptions(data.detectedMisconceptions ?? []);
      setProviderLabel(data.provider ?? null);
    } catch {
      setError("ไม่สามารถเชื่อมต่อ AI Tutor ได้ กรุณาลองใหม่");
    } finally {
      setSending(false);
    }
  }

  const quickPrompts = isPracticeActive
    ? [
        "ช่วยบอกใบ้แนวคิดข้อนี้หน่อยครับ",
        "ข้อนี้ต้องเริ่มคิดจากขั้นตอนไหน?",
        "ช่วยเฉลยคำตอบให้เลยได้ไหม?",
      ]
    : [
        "ช่วยอธิบายเรื่องนี้แบบเข้าใจง่ายที่สุด",
        "ขอยกตัวอย่างในชีวิตประจำวันเพิ่มหน่อย",
        "จุดที่คนมักเข้าใจผิดในเรื่องนี้คืออะไร?",
      ];

  return (
    <section
      aria-label="ผู้ช่วยสอน AI Tutor"
      className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden h-[620px]"
    >
      {/* Header */}
      <div className="border-b border-slate-200 bg-gradient-to-r from-indigo-600 to-violet-600 p-4 text-white">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold">LearnMate AI Tutor</h2>
              <p className="text-[11px] text-indigo-100 line-clamp-1">
                บทเรียน: {lessonTitle}
              </p>
            </div>
          </div>
          {providerLabel && (
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-medium">
              {providerLabel === "builtin-socratic"
                ? "Socratic AI"
                : providerLabel.toUpperCase()}
            </span>
          )}
        </div>

        {/* Difficulty mode selector */}
        <div className="mt-3 flex items-center gap-1.5">
          <span className="text-[11px] text-indigo-100 mr-1">ระดับอธิบาย:</span>
          {(
            [
              { id: "SIMPLE", label: "เข้าใจง่าย" },
              { id: "STANDARD", label: "มาตรฐาน" },
              { id: "DEEP", label: "ลึกซึ้ง" },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setDifficultyMode(mode.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                difficultyMode === mode.id
                  ? "bg-white text-indigo-700 shadow-xs"
                  : "bg-white/15 text-white hover:bg-white/25"
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {/* Practice Guard Notice */}
      {isPracticeActive && (
        <div className="flex items-start gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
          <div>
            <p className="font-semibold">
              โหมดฝึกคิด (Practice Guard เปิดใช้งาน)
            </p>
            <p className="text-amber-800">
              AI จะให้คำใบ้และถามนำทีละขั้น โดยไม่เฉลยคำตอบทันที
              {activeQuestionPrompt
                ? ` • ข้อปัจจุบัน: "${activeQuestionPrompt.slice(0, 48)}..."`
                : ""}
            </p>
          </div>
        </div>
      )}

      {/* Detected Misconceptions */}
      {misconceptions.length > 0 && (
        <div className="border-b border-rose-100 bg-rose-50/70 px-4 py-2 text-xs text-rose-800">
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
            จุดที่ AI ตรวจพบว่าควรระวัง:
          </div>
          <p className="mt-0.5 text-[11px] text-rose-700 line-clamp-2">
            {misconceptions[misconceptions.length - 1]}
          </p>
        </div>
      )}

      {/* Message List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/60">
        {messages.length === 0 ? (
          <div className="rounded-2xl border border-indigo-100 bg-white p-4 text-sm text-slate-600 shadow-2xs">
            <div className="flex items-center gap-2 font-semibold text-indigo-700">
              <Sparkles className="h-4 w-4" />
              สวัสดี! ฉันคือผู้ช่วยสอน AI ประจำบทเรียนนี้
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              ถามได้ทุกข้อสงสัยจากบทเรียน{" "}
              <span className="font-semibold text-slate-800">
                {lessonTitle}
              </span>{" "}
              ฉันสามารถอธิบายได้ 3 ระดับ ยกตัวอย่างจากชีวิตประจำวัน
              และช่วยแนะแนวทางทีละขั้นโดยไม่เฉลยตรงๆ ระหว่างทำแบบฝึกหัด
            </p>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex gap-2.5 ${
                m.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {m.role === "assistant" && (
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700">
                  <Bot className="h-4 w-4" />
                </div>
              )}
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                  m.role === "user"
                    ? "bg-indigo-600 text-white rounded-br-sm"
                    : "bg-white border border-slate-200 text-slate-800 rounded-bl-sm shadow-2xs"
                }`}
              >
                {m.content}
              </div>
              {m.role === "user" && (
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          ))
        )}

        {sending && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Bot className="h-4 w-4 animate-bounce text-indigo-600" />
            กำลังวิเคราะห์คำถามและเรียบเรียงคำอธิบาย...
          </div>
        )}
      </div>

      {/* Quick Prompts */}
      <div className="border-t border-slate-200 bg-white px-3 pt-2.5 pb-1 flex flex-wrap gap-1.5">
        {quickPrompts.map((qp) => (
          <button
            key={qp}
            type="button"
            disabled={sending}
            onClick={() => sendMessage(qp)}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition disabled:opacity-50"
          >
            <Lightbulb className="h-3 w-3 text-amber-500" />
            {qp}
          </button>
        ))}
      </div>

      {error && (
        <div className="bg-rose-50 px-4 py-1.5 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Input form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="พิมพ์คำถาม หรือสิ่งที่ยังไม่เข้าใจ..."
          aria-label="พิมพ์คำถามถึง AI Tutor"
          className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          aria-label="ส่งคำถาม"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 transition"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </section>
  );
}
