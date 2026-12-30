import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Bot,
  Maximize2,
  Minimize2,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { useHospital } from "../../context/HospitalContext";
import { AVATAR_ASSETS } from "../../data/seedData";

export const SUGGESTED_PROMPTS = [
  "How many patients are registered?",
  "Show today's appointments.",
  "Which doctors are available?",
  "Show pending appointments.",
  "Show unpaid bills.",
  "Generate a hospital monthly report.",
  "Show the total number of doctors.",
  "Find patient PT-2026-1001.",
  "Summarize hospital activities.",
  "What administrative tasks are pending?",
];

function renderFormattedText(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const MediAssistChatWindow: React.FC<{
  mode: "floating" | "embedded";
  onClose?: () => void;
}> = ({ mode, onClose }) => {
  const {
    chatMessages,
    appendChatMessage,
    clearChatHistory,
    buildHospitalSnapshot,
    settings,
    setActivePage,
    aiConfigured,
    checkAiStatus,
  } = useHospital();

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, sending]);

  const sendMessage = async (textOverride?: string) => {
    const query = (textOverride ?? input).trim();
    if (!query || sending) return;

    setInput("");
    const userMsg = appendChatMessage({ role: "user", text: query });
    setSending(true);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 25000);

    try {
      const historyForApi = [...chatMessages, userMsg].slice(-10).map((m) => ({
        role: m.role,
        text: m.text,
      }));

      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          messages: historyForApi,
          hospitalSnapshot: buildHospitalSnapshot(),
          settings: {
            responseTone: settings.aiResponseTone,
            reasoningDepth: settings.aiReasoningDepth,
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        if (response.status === 503) void checkAiStatus();
        appendChatMessage({
          role: "assistant",
          text:
            data.error ||
            "AI Assistant configuration is incomplete. Please configure the Gemini API key.",
          isError: true,
        });
        return;
      }

      appendChatMessage({
        role: "assistant",
        text: data.reply || "No response received from MediAssist AI.",
        usedTools: Array.isArray(data.usedTools) ? data.usedTools : undefined,
      });
    } catch (err) {
      const isAbort = err instanceof DOMException && err.name === "AbortError";
      appendChatMessage({
        role: "assistant",
        text: isAbort
          ? "MediAssist AI took too long to respond. Please try asking a shorter question."
          : "Unable to reach the MediAssist AI service right now. Please check your connection and try again.",
        isError: true,
      });
    } finally {
      window.clearTimeout(timeoutId);
      setSending(false);
    }
  };

  const containerClass =
    mode === "embedded"
      ? "flex flex-col h-[620px] surface-card rounded-2xl overflow-hidden"
      : `flex flex-col rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1C31] shadow-2xl overflow-hidden transition-all duration-200 ${
          expanded
            ? "w-[min(92vw,640px)] h-[min(82vh,680px)]"
            : "w-[min(92vw,400px)] h-[min(74vh,560px)]"
        }`;

  return (
    <div className={containerClass} role={mode === "floating" ? "dialog" : undefined} aria-label="MediAssist AI chat">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-[#0A1D37] via-[#1D5B9B] to-[#0D9488] px-4 py-3 text-white shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={AVATAR_ASSETS.aiAssistant}
            alt="MediAssist AI"
            referrerPolicy="no-referrer"
            className="h-9 w-9 rounded-xl object-cover border border-white/20 shrink-0"
          />
          <div className="min-w-0">
            <h3 className="truncate font-display text-sm font-semibold">MediAssist AI</h3>
            <p className="truncate text-[11px] text-teal-100/90">
              Your Hospital Administrative Assistant
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={clearChatHistory}
            title="Clear conversation"
            aria-label="Clear conversation"
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white transition-colors"
          >
            <Trash2 className="h-4 w-4" />
          </button>
          {mode === "floating" && (
            <>
              <button
                onClick={() => setExpanded((v) => !v)}
                title={expanded ? "Shrink window" : "Expand window"}
                aria-label={expanded ? "Shrink chat window" : "Expand chat window"}
                className="hidden sm:inline-flex rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white transition-colors"
              >
                {expanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </button>
              <button
                onClick={() => {
                  onClose?.();
                  setActivePage("ai-assistant");
                }}
                title="Open full AI workspace"
                className="hidden sm:inline-flex rounded-lg px-2 py-1 text-[11px] font-medium text-white/90 hover:bg-white/15 transition-colors"
              >
                Full view
              </button>
              <button
                onClick={onClose}
                aria-label="Close MediAssist AI"
                className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Configuration banner if missing */}
      {aiConfigured === false && (
        <div className="flex items-start gap-2 border-b border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/40 px-4 py-2 text-xs text-amber-800 dark:text-amber-200">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>AI Assistant configuration is incomplete. Please configure the Gemini API key.</span>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-[#F4F7FB]/70 dark:bg-[#071527]">
        {chatMessages.length === 0 ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-white dark:bg-[#0E223B] border border-slate-200/80 dark:border-slate-700/70 p-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              <p className="font-semibold text-[#0A1D37] dark:text-white">
                Hello Administrator.
              </p>
              <p className="mt-1">
                I query your authorized hospital records in real time to help with patient counts,
                today&apos;s appointments, doctor availability, unpaid bills, tasks, and monthly reports.
              </p>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Administrative assistance only — no medical diagnoses or treatment advice.
              </p>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                Suggested administrative questions
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_PROMPTS.slice(0, mode === "embedded" ? 10 : 6).map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => void sendMessage(prompt)}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E223B] px-2.5 py-1.5 text-left text-xs font-medium text-[#1D5B9B] dark:text-teal-300 hover:border-teal-500 hover:bg-teal-50/50 dark:hover:bg-teal-950/40 transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          chatMessages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === "user"
                    ? "bg-[#1D5B9B] text-white rounded-br-sm"
                    : msg.isError
                      ? "bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/70 text-red-700 dark:text-red-200 rounded-bl-sm"
                      : "bg-white dark:bg-[#0E223B] border border-slate-200/80 dark:border-slate-700/70 text-[#0A1D37] dark:text-slate-100 rounded-bl-sm shadow-sm"
                }`}
              >
                {renderFormattedText(msg.text)}
              </div>
              <div className="mt-1 flex items-center gap-2 px-1 text-[10px] text-slate-400 tabular-nums">
                <span>
                  {new Date(msg.timestamp).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
                {msg.usedTools && msg.usedTools.length > 0 && (
                  <span>· Records queried: {msg.usedTools.join(", ").replace(/_/g, " ")}</span>
                )}
              </div>
            </div>
          ))
        )}

        {sending && (
          <div className="flex items-start">
            <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-[#0E223B] px-4 py-3">
              <span className="h-2 w-2 rounded-full bg-teal-500 animate-bounce [animation-delay:0ms]" />
              <span className="h-2 w-2 rounded-full bg-teal-500 animate-bounce [animation-delay:150ms]" />
              <span className="h-2 w-2 rounded-full bg-teal-500 animate-bounce [animation-delay:300ms]" />
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage();
        }}
        className="flex items-center gap-2 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1C31] px-3 py-3 shrink-0"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about patients, schedules, or unpaid bills..."
          className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F4F7FB] dark:bg-[#0F2440] px-3.5 py-2 text-sm text-[#0A1D37] dark:text-slate-100 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!input.trim() || sending}
          aria-label="Send message"
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#1D5B9B] to-[#0D9488] text-white hover:opacity-95 disabled:opacity-45 transition-opacity shrink-0"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
};

export const FloatingMediAssistWidget: React.FC = () => {
  const { chatOpen, setChatOpen } = useHospital();

  return (
    <>
      <AnimatePresence>
        {chatOpen && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-20 right-4 sm:right-6 z-50"
          >
            <MediAssistChatWindow mode="floating" onClose={() => setChatOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={() => setChatOpen(!chatOpen)}
        aria-label={chatOpen ? "Close MediAssist AI" : "Open MediAssist AI"}
        className="fixed bottom-4 right-4 sm:right-6 z-50 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0A1D37] via-[#1D5B9B] to-[#0D9488] text-white shadow-xl hover:scale-105 active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
      >
        {chatOpen ? <X className="h-6 w-6" /> : <Bot className="h-6 w-6" />}
      </button>
    </>
  );
};
