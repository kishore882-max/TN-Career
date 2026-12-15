import { useEffect, useMemo, useState } from 'react';
import { Clock } from 'lucide-react';
import type { AptitudeModule, DsaProblem } from '../types';
import { PREHUBS_PROBLEMS } from '../data/prehubsCatalog';
import { PrehubsPlatform } from './PrehubsPlatform';

interface PrepHubViewProps {
  aptitudeModules: AptitudeModule[];
  dsaProblems: DsaProblem[];
  defaultUserName?: string;
  onAskMentor: (prompt: string, deepThinking?: boolean) => void;
}

export function PrepHubView({
  aptitudeModules,
  defaultUserName = '',
  onAskMentor,
}: PrepHubViewProps) {
  const [section, setSection] = useState<'coding' | 'aptitude'>('coding');

  // Aptitude Workspace State
  const [selectedAptId, setSelectedAptId] = useState<number>(aptitudeModules[0]?.id ?? 0);
  const [quizStarted, setQuizStarted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(480);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const activeAptitude = useMemo(
    () => aptitudeModules.find((m) => m.id === selectedAptId) ?? aptitudeModules[0],
    [aptitudeModules, selectedAptId],
  );

  useEffect(() => {
    if (!selectedAptId && aptitudeModules[0]) {
      setSelectedAptId(aptitudeModules[0].id);
    }
  }, [aptitudeModules, selectedAptId]);

  useEffect(() => {
    if (!quizStarted || quizSubmitted) return;
    if (secondsLeft <= 0) {
      setQuizSubmitted(true);
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [quizStarted, quizSubmitted, secondsLeft]);

  function startAptitudeTest(mod: AptitudeModule) {
    setSelectedAptId(mod.id);
    setAnswers({});
    setQuizSubmitted(false);
    setSecondsLeft(mod.duration_minutes * 60);
    setQuizStarted(true);
  }

  const formattedClock = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(
    secondsLeft % 60,
  ).padStart(2, '0')}`;

  const aptitudeScore = useMemo(() => {
    if (!activeAptitude || !quizSubmitted) return 0;
    return activeAptitude.questions.reduce(
      (sum, q) => sum + (answers[q.id] === q.correct_index ? 1 : 0),
      0,
    );
  }, [activeAptitude, answers, quizSubmitted]);

  return (
    <div className="mx-auto max-w-[1380px] px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      {/* Header + Segmented Mode Switch */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-slate-500">
            In-Platform Placement &amp; TNPSC Training
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Prep Hub — Coding &amp; Aptitude Practice
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Zoho, Freshworks, SaaS startups மற்றும் TNPSC தேர்வுகளுக்கான Coding மற்றும் Aptitude பயிற்சி.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setSection('coding')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              section === 'coding'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Prehubs ({PREHUBS_PROBLEMS.length})
          </button>
          <button
            type="button"
            onClick={() => setSection('aptitude')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              section === 'aptitude'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Aptitude &amp; Timed MCQ ({aptitudeModules.length})
          </button>
        </div>
      </div>

      {/* SECTION 1: PREHUBS 800-PROBLEM LIGHT GLASSMORPHISM CODING PLATFORM */}
      {section === 'coding' && (
        <PrehubsPlatform defaultUserName={defaultUserName} onAskMentor={onAskMentor} />
      )}

      {/* SECTION 2: APTITUDE TUTORIALS & TIMED MCQ TEST */}
      {section === 'aptitude' && activeAptitude && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Module Selector + Bilingual Formula Sheet */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {aptitudeModules.map((mod) => (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => {
                    setSelectedAptId(mod.id);
                    setQuizStarted(false);
                    setQuizSubmitted(false);
                    setAnswers({});
                  }}
                  className={`block w-full p-4 text-left transition-colors ${
                    mod.id === activeAptitude.id ? 'bg-slate-50' : 'hover:bg-slate-50/60'
                  }`}
                >
                  <p className="text-[11px] font-medium text-slate-500 tabular-nums">
                    {mod.difficulty} · {mod.questions.length} MCQs · {mod.duration_minutes} mins
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{mod.title}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{mod.title_tamil}</p>
                </button>
              ))}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">Quick Formula Sheet</h3>
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-700">
                {activeAptitude.tutorial_markdown}
              </pre>
              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs font-semibold text-slate-900">தமிழ் குறிப்புகள்</p>
                <pre className="mt-1 whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-700">
                  {activeAptitude.tutorial_tamil}
                </pre>
              </div>
            </div>
          </aside>

          {/* Timed MCQ Interactive Assessment */}
          <section className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{activeAptitude.title}</h2>
                <p className="text-xs text-slate-500">{activeAptitude.title_tamil}</p>
              </div>

              {quizStarted ? (
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    <Clock className="h-4 w-4 text-[#1D4ED8]" />
                    {formattedClock}
                  </span>
                  {quizSubmitted && (
                    <span className="font-mono text-sm font-semibold text-[#15803D] tabular-nums">
                      Score: {aptitudeScore} / {activeAptitude.questions.length}
                    </span>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => startAptitudeTest(activeAptitude)}
                  className="rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
                >
                  Start Timed Test ({activeAptitude.duration_minutes}m)
                </button>
              )}
            </div>

            {!quizStarted ? (
              <div className="py-10 text-center space-y-3">
                <p className="text-sm font-medium text-slate-900">
                  Review the bilingual formula sheet on the left, then launch the timed MCQ test.
                </p>
                <p className="mx-auto max-w-md text-xs leading-relaxed text-slate-500">
                  Designed for Anna University campus placements (TCS, Zoho, CTS) and TNPSC Group II
                  / Technical Services aptitude sections.
                </p>
                <button
                  type="button"
                  onClick={() => startAptitudeTest(activeAptitude)}
                  className="mt-2 rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-medium text-white hover:bg-slate-800"
                >
                  Begin {activeAptitude.questions.length}-Question Assessment
                </button>
              </div>
            ) : (
              <div className="mt-5 space-y-6">
                {activeAptitude.questions.map((q, idx) => {
                  const chosen = answers[q.id];
                  return (
                    <div key={q.id} className="border-b border-slate-100 pb-5 last:border-b-0">
                      <p className="text-sm font-semibold text-slate-900">
                        <span className="font-mono text-slate-500 tabular-nums">{idx + 1}. </span>
                        {q.question}
                      </p>
                      <p className="mt-1 text-xs text-slate-600">{q.question_tamil}</p>

                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {q.options.map((opt, optIdx) => {
                          const isSelected = chosen === optIdx;
                          const isCorrect = optIdx === q.correct_index;
                          let style =
                            'border-slate-200 bg-white text-slate-700 hover:bg-slate-50';
                          if (quizSubmitted) {
                            if (isCorrect) {
                              style = 'border-[#15803D] bg-[#15803D]/5 text-[#15803D] font-medium';
                            } else if (isSelected && !isCorrect) {
                              style = 'border-[#B91C1C] bg-[#B91C1C]/5 text-[#B91C1C]';
                            }
                          } else if (isSelected) {
                            style = 'border-[#1D4ED8] bg-[#1D4ED8]/5 text-[#1D4ED8] font-medium';
                          }

                          return (
                            <button
                              key={optIdx}
                              type="button"
                              disabled={quizSubmitted}
                              onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                              className={`rounded-lg border px-3.5 py-2.5 text-left text-xs transition-colors ${style}`}
                            >
                              {String.fromCharCode(65 + optIdx)}. {opt}
                            </button>
                          );
                        })}
                      </div>

                      {quizSubmitted && (
                        <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                          <span className="font-semibold text-slate-800">Explanation:</span>{' '}
                          {q.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  {!quizSubmitted ? (
                    <button
                      type="button"
                      onClick={() => setQuizSubmitted(true)}
                      className="rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#1E40AF]"
                    >
                      Submit Answers
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => startAptitudeTest(activeAptitude)}
                        className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Retake Test
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onAskMentor(
                            `I just scored ${aptitudeScore}/${activeAptitude.questions.length} in "${activeAptitude.title}". Give me 3 quick shortcut tricks in simple Tamil + English to improve my speed for Zoho & TNPSC.`,
                            false,
                          )
                        }
                        className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
                      >
                        Ask AI Mentor for Shortcuts
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
