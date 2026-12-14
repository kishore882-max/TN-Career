import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, MessageSquare, Play, RotateCcw, XCircle } from 'lucide-react';
import type {
  AptitudeModule,
  CodeRunResponse,
  DsaProblem,
  SupportedLanguage,
} from '../types';

interface PrepHubViewProps {
  aptitudeModules: AptitudeModule[];
  dsaProblems: DsaProblem[];
  onAskMentor: (prompt: string, deepThinking?: boolean) => void;
}

const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  javascript: 'JavaScript (Node)',
  python: 'Python 3',
  cpp: 'C++ 17',
  java: 'Java 21',
  c: 'C (GCC)',
};

export function PrepHubView({ aptitudeModules, dsaProblems, onAskMentor }: PrepHubViewProps) {
  const [section, setSection] = useState<'dsa' | 'aptitude'>('dsa');

  // DSA Workspace State
  const [selectedProblemId, setSelectedProblemId] = useState<number>(dsaProblems[0]?.id ?? 0);
  const [language, setLanguage] = useState<SupportedLanguage>('javascript');
  const [codeByKey, setCodeByKey] = useState<Record<string, string>>({});
  const [runningCode, setRunningCode] = useState(false);
  const [runResult, setRunResult] = useState<CodeRunResponse | null>(null);
  const [runError, setRunError] = useState('');

  // Aptitude Workspace State
  const [selectedAptId, setSelectedAptId] = useState<number>(aptitudeModules[0]?.id ?? 0);
  const [quizStarted, setQuizStarted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(480);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const activeProblem = useMemo(
    () => dsaProblems.find((p) => p.id === selectedProblemId) ?? dsaProblems[0],
    [dsaProblems, selectedProblemId],
  );

  const activeAptitude = useMemo(
    () => aptitudeModules.find((m) => m.id === selectedAptId) ?? aptitudeModules[0],
    [aptitudeModules, selectedAptId],
  );

  useEffect(() => {
    if (!selectedProblemId && dsaProblems[0]) {
      setSelectedProblemId(dsaProblems[0].id);
    }
  }, [dsaProblems, selectedProblemId]);

  useEffect(() => {
    if (!selectedAptId && aptitudeModules[0]) {
      setSelectedAptId(aptitudeModules[0].id);
    }
  }, [aptitudeModules, selectedAptId]);

  // Countdown Timer for Timed Aptitude MCQ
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

  const editorKey = activeProblem ? `${activeProblem.id}:${language}` : '';
  const currentCode = activeProblem
    ? codeByKey[editorKey] ?? activeProblem.starter_code[language]
    : '';

  function handleCodeChange(next: string) {
    if (!editorKey) return;
    setCodeByKey((prev) => ({ ...prev, [editorKey]: next }));
  }

  function handleResetCode() {
    if (!activeProblem || !editorKey) return;
    setCodeByKey((prev) => ({ ...prev, [editorKey]: activeProblem.starter_code[language] }));
    setRunResult(null);
    setRunError('');
  }

  async function handleRunTests() {
    if (!activeProblem) return;
    setRunningCode(true);
    setRunError('');
    try {
      const res = await fetch('/api/code/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problemId: activeProblem.id,
          language,
          code: currentCode,
        }),
      });
      const data = (await res.json()) as CodeRunResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Code execution failed.');
      }
      setRunResult(data);
    } catch (err) {
      setRunError(err instanceof Error ? err.message : 'Unable to execute code.');
    } finally {
      setRunningCode(false);
    }
  }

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
            In-Platform Placement & TNPSC Training
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Aptitude & DSA Coding Prep Hub
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Zoho, Freshworks, SaaS startups மற்றும் TNPSC தேர்வுகளுக்கான Coding மற்றும் Aptitude பயிற்சி.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setSection('dsa')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              section === 'dsa'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            DSA Coding Playground ({dsaProblems.length})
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
            Aptitude & Timed MCQ ({aptitudeModules.length})
          </button>
        </div>
      </div>

      {/* SECTION 1: LEETCODE-STYLE DSA PLAYGROUND */}
      {section === 'dsa' && activeProblem && (
        <div className="space-y-4">
          {/* Problem Selector Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {dsaProblems.map((prob, idx) => (
              <button
                key={prob.id}
                type="button"
                onClick={() => {
                  setSelectedProblemId(prob.id);
                  setRunResult(null);
                  setRunError('');
                }}
                className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  prob.id === activeProblem.id
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {idx + 1}. {prob.title} ({prob.difficulty})
              </button>
            ))}
          </div>

          {/* 2-Column Coding IDE Split */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
            {/* Problem Statement Panel */}
            <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div>
                <p className="text-xs text-slate-500">
                  <strong className="font-semibold text-slate-800">{activeProblem.difficulty}</strong>{' '}
                  · Asked at {activeProblem.company_tags.join(' · ')}
                </p>
                <h2 className="mt-1.5 text-lg font-bold text-slate-900">{activeProblem.title}</h2>
                <p className="text-xs text-slate-500">{activeProblem.title_tamil}</p>
              </div>

              <div className="space-y-2 text-sm leading-relaxed text-slate-700">
                <p>{activeProblem.statement}</p>
                <p className="text-slate-800">{activeProblem.statement_tamil}</p>
              </div>

              <div className="border-t border-slate-100 pt-3 text-xs space-y-2">
                <div>
                  <p className="font-semibold text-slate-800">Input Format</p>
                  <pre className="mt-1 whitespace-pre-wrap font-mono text-slate-600">
                    {activeProblem.input_format}
                  </pre>
                </div>
                <div>
                  <p className="font-semibold text-slate-800">Output Format</p>
                  <p className="mt-1 font-mono text-slate-600">{activeProblem.output_format}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-800">Constraints</p>
                  <ul className="mt-1 list-disc pl-4 text-slate-600 space-y-0.5">
                    {activeProblem.constraints.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3 space-y-2.5">
                <p className="text-xs font-semibold text-slate-800">Visible Test Cases</p>
                {activeProblem.test_cases
                  .filter((tc) => !tc.hidden)
                  .map((tc, i) => (
                    <div
                      key={i}
                      className="rounded-lg bg-slate-50 p-3 font-mono text-xs text-slate-700 space-y-1"
                    >
                      <p>
                        <span className="font-semibold text-slate-900">Input #{i + 1}:</span>{' '}
                        {tc.input.replace(/\n/g, ' | ')}
                      </p>
                      <p>
                        <span className="font-semibold text-slate-900">Expected:</span> {tc.expected}
                      </p>
                    </div>
                  ))}
                <p className="text-[11px] text-slate-500">
                  + {activeProblem.test_cases.filter((tc) => tc.hidden).length} hidden edge-case test
                  evaluated automatically on run.
                </p>
              </div>
            </section>

            {/* Code Editor + Test Runner Panel */}
            <section className="lg:col-span-7 flex flex-col rounded-xl border border-slate-200 bg-white overflow-hidden">
              {/* Editor Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
                <div className="flex items-center gap-2">
                  <label htmlFor="lang-select" className="text-xs font-medium text-slate-600">
                    Language
                  </label>
                  <select
                    id="lang-select"
                    value={language}
                    onChange={(e) => {
                      setLanguage(e.target.value as SupportedLanguage);
                      setRunResult(null);
                      setRunError('');
                    }}
                    className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
                  >
                    {(Object.keys(LANGUAGE_LABELS) as SupportedLanguage[]).map((lang) => (
                      <option key={lang} value={lang}>
                        {LANGUAGE_LABELS[lang]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleResetCode}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onAskMentor(
                        `Review my ${LANGUAGE_LABELS[language]} solution for "${activeProblem.title}". Explain time/space complexity and edge cases in simple Tamil + English:\n\n\`\`\`${language}\n${currentCode}\n\`\`\``,
                        true,
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    AI Code Review
                  </button>
                  <button
                    type="button"
                    disabled={runningCode}
                    onClick={handleRunTests}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {runningCode ? 'Running Tests...' : 'Run Test Cases'}
                  </button>
                </div>
              </div>

              {/* Monospace Code Surface */}
              <textarea
                spellCheck={false}
                value={currentCode}
                onChange={(e) => handleCodeChange(e.target.value)}
                aria-label="Code editor"
                className="code-editor min-h-[320px] flex-1 w-full resize-y bg-[#0F172A] p-4 font-mono text-[13px] leading-relaxed text-slate-100 focus:outline-none"
              />

              {/* Automated Evaluation Results */}
              <div className="border-t border-slate-200 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-slate-900">Test Case Output</h3>
                  {runResult && (
                    <span className="font-mono text-xs font-semibold text-slate-800 tabular-nums">
                      {runResult.passedCount} / {runResult.totalCount} Passed · {runResult.engine}
                    </span>
                  )}
                </div>

                {runError && <p className="mt-2 text-xs text-[#B91C1C]">{runError}</p>}

                {!runResult && !runError && (
                  <p className="mt-2 text-xs text-slate-500">
                    Click Run Test Cases to evaluate your solution against visible and hidden test cases.
                  </p>
                )}

                {runResult?.message && (
                  <p className="mt-2 text-xs text-slate-600">{runResult.message}</p>
                )}

                {runResult && runResult.results.length > 0 && (
                  <div className="mt-3 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
                    {runResult.results.map((r) => (
                      <div key={r.index} className="p-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 font-medium">
                            {r.passed ? (
                              <CheckCircle2 className="h-4 w-4 text-[#15803D]" />
                            ) : (
                              <XCircle className="h-4 w-4 text-[#B91C1C]" />
                            )}
                            <span className={r.passed ? 'text-[#15803D]' : 'text-[#B91C1C]'}>
                              Case #{r.index} {r.hidden ? '(Hidden)' : ''} —{' '}
                              {r.passed ? 'Passed' : 'Failed'}
                            </span>
                          </div>
                          {typeof r.runtimeMs === 'number' && (
                            <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                              {r.runtimeMs} ms
                            </span>
                          )}
                        </div>
                        {!r.hidden && (
                          <div className="mt-1.5 grid grid-cols-1 gap-1 font-mono text-[11px] text-slate-600 sm:grid-cols-2">
                            <p>Expected: {r.expected}</p>
                            <p>Actual: {r.actual || '(empty)'}</p>
                          </div>
                        )}
                        {r.error && (
                          <p className="mt-1 font-mono text-[11px] text-[#B91C1C]">{r.error}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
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
                  Designed for Anna University campus placements (TCS, Zoho, CTS) and TNPSC Group II / Technical Services aptitude sections.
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
