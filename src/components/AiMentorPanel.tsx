import React, { useEffect, useRef, useState } from 'react';
import { Brain, Send, Trash2, X } from 'lucide-react';
import type { ChatMessage, UserProfile } from '../types';
import { SafeMarkdown } from './SafeMarkdown';

interface AiMentorPanelProps {
  profile: UserProfile;
  messages: ChatMessage[];
  thinkingMode: boolean;
  onToggleThinkingMode: (enabled: boolean) => void;
  languagePreference: 'bilingual' | 'tamil' | 'english';
  onChangeLanguagePreference: (lang: 'bilingual' | 'tamil' | 'english') => void;
  loading: boolean;
  error: string;
  onSendMessage: (text: string) => Promise<void>;
  onRetryFastChat?: () => void;
  onClearChat: () => void;
  mode: 'page' | 'drawer';
  onCloseDrawer?: () => void;
}

export function AiMentorPanel({
  profile,
  messages,
  thinkingMode,
  onToggleThinkingMode,
  languagePreference,
  onChangeLanguagePreference,
  loading,
  error,
  onSendMessage,
  onRetryFastChat,
  onClearChat,
  mode,
  onCloseDrawer,
}: AiMentorPanelProps) {
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const starterPrompts = [
    `என் skills (${profile.skills.slice(0, 4).join(', ') || 'Python, C'}) வெச்சு Chennai startups-க்கு 3-month roadmap சொல்லுங்க`,
    profile.is_pwd
      ? 'PwD / Differently-Abled college students-க்கான TNPSC 4% quota மற்றும் NSP scholarships details சொல்லுங்க'
      : 'TNPSC, Naan Mudhalvan & TN higher education scholarships-ல எனக்கு எது best?',
    'Explain how to crack Zoho Round 2 DSA coding interviews step-by-step in Tanglish',
    'Which verified roles in my feed match my current profile best, and what skill should I learn next?',
  ];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;
    setInput('');
    await onSendMessage(trimmed);
  }

  const containerClass =
    mode === 'page'
      ? 'mx-auto flex h-[calc(100vh-88px)] max-w-[1060px] flex-col px-4 py-6 sm:px-6'
      : 'flex h-full flex-col bg-white';

  return (
    <div className={containerClass}>
      <div
        className={`flex flex-1 flex-col overflow-hidden bg-white ${
          mode === 'page' ? 'rounded-xl border border-slate-200' : ''
        }`}
      >
        {/* Mentor Header + Reasoning Mode Controls */}
        <div className="border-b border-slate-200 px-5 py-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                AI Career & Tamil Nadu Prep Mentor
              </h2>
              <p className="text-xs text-slate-500">
                Grounded in {profile.name}’s SQLite profile ({profile.education_status}
                {profile.is_pwd ? ' · PwD Inclusive' : ''}) and verified platform opportunities.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onClearChat}
                aria-label="Clear conversation"
                className="rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-800"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              {mode === 'drawer' && onCloseDrawer && (
                <button
                  type="button"
                  onClick={onCloseDrawer}
                  aria-label="Close AI Mentor drawer"
                  className="rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Interactive Controls: Deep Thinking Mode Toggle + Language Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => onToggleThinkingMode(false)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  !thinkingMode
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Fast Chat
              </button>
              <button
                type="button"
                onClick={() => onToggleThinkingMode(true)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  thinkingMode
                    ? 'bg-[#1D4ED8] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Brain className="h-3.5 w-3.5" />
                Deep Thinking (High)
              </button>
            </div>

            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              {(
                [
                  ['bilingual', 'Tanglish + தமிழ்'],
                  ['tamil', 'தமிழ்'],
                  ['english', 'English'],
                ] as const
              ).map(([code, label]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeLanguagePreference(code)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    languagePreference === code
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Scrollable Multi-Turn Message Thread */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {messages.length === 0 ? (
            <div className="space-y-4 py-4">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900">
                  வணக்கம் {profile.name}! What should we plan today?
                </p>
                <p className="text-xs leading-relaxed text-slate-600">
                  Use Fast Chat for quick Tamil/English opportunity lookups, or turn on Deep Thinking for detailed 90-day CSE roadmaps, DSA algorithm proofs, and complex eligibility planning.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {starterPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => onSendMessage(prompt)}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-left text-xs leading-relaxed text-slate-700 transition-colors hover:border-[#1D4ED8]/40 hover:bg-white hover:text-slate-900"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div className="mb-1 flex items-center gap-1.5 text-[11px] text-slate-500">
                  <span className="font-medium text-slate-700">
                    {msg.role === 'user' ? profile.name : 'AI Career Mentor'}
                  </span>
                  {msg.thinkingMode && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#1D4ED8]">Deep Thinking</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{msg.timestamp}</span>
                </div>

                <div
                  className={`max-w-[90%] rounded-xl px-4 py-3 ${
                    msg.role === 'user'
                      ? 'bg-[#1D4ED8] text-white text-sm leading-relaxed'
                      : 'border border-slate-200 bg-slate-50/60 text-slate-800'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                  ) : (
                    <SafeMarkdown content={msg.text} />
                  )}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex flex-col items-start">
              <p className="mb-1 text-[11px] text-slate-500">
                AI Career Mentor ·{' '}
                {thinkingMode ? 'Deep reasoning in progress...' : 'Drafting reply...'}
              </p>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                {thinkingMode
                  ? 'Analyzing your skills, TN eligibility rules, and verified openings carefully...'
                  : 'Preparing your Tamil & English career guidance...'}
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-[#B91C1C]/30 bg-[#B91C1C]/5 p-3.5 text-xs text-[#B91C1C] space-y-2">
              <p className="leading-relaxed">{error}</p>
              {onRetryFastChat && (
                <button
                  type="button"
                  onClick={onRetryFastChat}
                  className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                >
                  Retry with Fast Chat
                </button>
              )}
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Message Input Bar */}
        <form onSubmit={handleSubmit} className="border-t border-slate-200 bg-white p-4">
          <div className="flex items-end gap-2">
            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void handleSubmit(e);
                }
              }}
              placeholder="Ask in Tamil, Tanglish, or English (e.g., Zoho interview prep, PwD scholarships, skill roadmap)..."
              className="flex-1 resize-none rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Send className="h-4 w-4" />
              Send
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
