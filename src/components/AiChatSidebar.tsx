import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Database,
  Loader2,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { ChatAction, ChatMessage } from '../types/hospital';
import { GroundedAiContext } from '../utils/queryEngine';

interface AiChatSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  dataContext: GroundedAiContext;
  onExecuteAction: (action: ChatAction) => string | null;
}

const SUGGESTED_PROMPTS = [
  'Which department had the longest average wait times?',
  'Forecast bed occupancy for the next 14 days',
  'Compare weekend vs weekday staffing gaps and overtime',
  'Forecast Emergency patient demand for the next 21 days',
];

export function AiChatSidebar({
  isOpen,
  onClose,
  dataContext,
  onExecuteAction,
}: AiChatSidebarProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Ask any operational question about admissions, wait times, staffing ratios, bed bottlenecks, or request a 7–30 day forecast. Every answer is computed directly from your active hospital dataset.',
      citations: [
        `Connected to ${dataContext.datasetScope.filteredDailyRecords.toLocaleString()} daily shift records and ${dataContext.datasetScope.filteredEncounterRecords.toLocaleString()} patient encounters (${dataContext.activeFilters.startDate} to ${dataContext.activeFilters.endDate})`,
      ],
      timestamp: 'Ready',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending]);

  const sendMessage = async (textOverride?: string) => {
    const query = (textOverride ?? input).trim();
    if (!query || sending) return;

    setErrorMsg(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setSending(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: query,
          history: nextMessages
            .filter((m) => m.id !== 'welcome')
            .slice(-6)
            .map((m) => ({ role: m.role, content: m.content })),
          dataContext,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || 'Unable to process analytics query.');
      }

      let actionNote: string | undefined;
      if (payload.action && payload.action.type && payload.action.type !== 'none') {
        const applied = onExecuteAction(payload.action as ChatAction);
        if (applied) actionNote = applied;
      }

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: payload.answer || 'No answer returned.',
        citations: Array.isArray(payload.citations) ? payload.citations : [],
        actionApplied: actionNote,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Connection error contacting AI assistant.';
      setErrorMsg(msg);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage();
  };

  if (!isOpen) return null;

  return (
    <aside
      aria-label="Hospital Analytics AI Chatbot"
      className="fixed top-16 right-0 bottom-0 z-40 w-full sm:w-[410px] bg-[#0A2E36] text-white border-l border-[#02808F]/40 flex flex-col shadow-2xl no-print"
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-[#00A795] text-[#0A2E36] flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white leading-tight">
              Operations AI Analyst
            </h2>
            <p className="text-[11px] text-white/70 tabular-nums mt-0.5">
              Scope: {dataContext.activeFilters.department} ·{' '}
              {dataContext.datasetScope.filteredDailyRecords.toLocaleString()} shift rows
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
          aria-label="Close AI Assistant"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[92%] rounded-md px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                msg.role === 'user'
                  ? 'bg-[#00A795] text-white font-medium'
                  : 'bg-[#02808F]/30 border border-[#02808F]/50 text-white/95'
              }`}
            >
              {msg.content}

              {msg.actionApplied ? (
                <div className="mt-2.5 pt-2 border-t border-white/15 flex items-center gap-1.5 text-xs font-semibold text-[#00A795]">
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                  <span>{msg.actionApplied}</span>
                </div>
              ) : null}

              {msg.citations && msg.citations.length > 0 ? (
                <div className="mt-2.5 pt-2 border-t border-white/15 space-y-1">
                  {msg.citations.map((cite, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-1.5 text-[11px] text-white/75"
                    >
                      <Database className="w-3 h-3 mt-0.5 shrink-0 text-[#00A795]" />
                      <span>{cite}</span>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
            <span className="mt-1 text-[10px] text-white/50 tabular-nums">
              {msg.timestamp}
            </span>
          </div>
        ))}

        {sending ? (
          <div className="flex items-center gap-2 text-xs text-white/75 py-1">
            <Loader2 className="w-4 h-4 animate-spin text-[#00A795]" />
            <span>Analyzing active hospital records...</span>
          </div>
        ) : null}

        {errorMsg ? (
          <div className="rounded-md bg-red-950/60 border border-red-400/40 px-3.5 py-2.5 text-xs text-red-100">
            {errorMsg}
          </div>
        ) : null}
      </div>

      {/* Quick Prompts */}
      <div className="px-5 py-2.5 border-t border-white/10 bg-[#0A2E36]">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-white/55 mb-2">
          Quick Analytics Prompts
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SUGGESTED_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={sending}
              onClick={() => sendMessage(prompt)}
              className="text-left text-[11px] px-2.5 py-1.5 rounded bg-white/10 hover:bg-[#02808F] text-white/90 transition-colors disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Input Composer */}
      <form
        onSubmit={handleSubmit}
        className="p-4 border-t border-white/15 bg-[#08242B] flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about wait times, occupancy, or forecasts..."
          disabled={sending}
          className="flex-1 h-10 rounded-md bg-white/10 border border-white/15 px-3 text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-[#00A795]"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="h-10 w-10 rounded-md bg-[#00A795] hover:bg-[#02808F] disabled:opacity-40 text-white flex items-center justify-center shrink-0 transition-colors"
          aria-label="Send analytics question"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </aside>
  );
}
