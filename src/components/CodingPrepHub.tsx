import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Code2,
  Flame,
  Lightbulb,
  MessageSquare,
  Play,
  RotateCcw,
  Send,
  Trophy,
  User,
  X,
} from 'lucide-react';
import {
  POINTS_BY_DIFFICULTY,
  PROBLEMS,
  TOPICS,
  type PrepDifficulty,
  type PrepProblem,
  type PrepTestCase,
} from '../data/prepHubProblems';

interface CodingPrepHubProps {
  defaultUserName?: string;
  onAskMentor?: (prompt: string, deepThinking?: boolean) => void;
}

interface SolvedEntry {
  date: string;
  points: number;
}

interface RecentActivityItem {
  id: string;
  title: string;
  difficulty: PrepDifficulty;
  date: string;
  displayDate: string;
}

interface LastProblemInfo {
  id: string;
  title: string;
  date: string;
}

interface PrepHubState {
  userName: string;
  solved: Record<string, SolvedEntry>;
  score: number;
  savedCode: Record<string, string>;
  activityDates: Record<string, number>;
  recentActivity: RecentActivityItem[];
  lastProblem: LastProblemInfo | null;
}

interface WorkerTestResult {
  index: number;
  passed: boolean;
  actualText: string;
  error: string | null;
}

interface RunOutcome {
  passedCount: number;
  results: WorkerTestResult[] | null;
  errorMsg: string;
  submitBanner: { ok: boolean; title: string; detail: string } | null;
}

interface LeaderboardRow {
  rank: number;
  name: string;
  score: number;
  solvedCount: number;
  daysActive: number;
  isCurrentUser: boolean;
}

const STORAGE_KEY = 'prep_hub_state_v1';
const WORKER_TIMEOUT_MS = 2000;
const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const SAMPLE_LEADERBOARD = [
  { name: 'Ananya R.', score: 540, solvedCount: 27, daysActive: 34 },
  { name: 'Karthik M.', score: 425, solvedCount: 21, daysActive: 26 },
  { name: 'Divya S.', score: 310, solvedCount: 15, daysActive: 19 },
  { name: 'Rohan V.', score: 195, solvedCount: 9, daysActive: 12 },
  { name: 'Meera K.', score: 90, solvedCount: 4, daysActive: 5 },
];

function createFreshState(userName = ''): PrepHubState {
  return {
    userName,
    solved: {},
    score: 0,
    savedCode: {},
    activityDates: {},
    recentActivity: [],
    lastProblem: null,
  };
}

function loadInitialState(): { state: PrepHubState; notice: string } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { state: createFreshState(''), notice: '' };
    const parsed = JSON.parse(raw) as Partial<PrepHubState>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Invalid state');
    }
    return {
      state: {
        userName: typeof parsed.userName === 'string' ? parsed.userName : '',
        solved:
          parsed.solved && typeof parsed.solved === 'object' && !Array.isArray(parsed.solved)
            ? parsed.solved
            : {},
        score: typeof parsed.score === 'number' && Number.isFinite(parsed.score) ? parsed.score : 0,
        savedCode:
          parsed.savedCode &&
          typeof parsed.savedCode === 'object' &&
          !Array.isArray(parsed.savedCode)
            ? parsed.savedCode
            : {},
        activityDates:
          parsed.activityDates &&
          typeof parsed.activityDates === 'object' &&
          !Array.isArray(parsed.activityDates)
            ? parsed.activityDates
            : {},
        recentActivity: Array.isArray(parsed.recentActivity) ? parsed.recentActivity : [],
        lastProblem:
          parsed.lastProblem && typeof parsed.lastProblem === 'object' ? parsed.lastProblem : null,
      },
      notice: '',
    };
  } catch {
    const fresh = createFreshState('');
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore storage quota errors
    }
    return {
      state: fresh,
      notice: 'Saved progress data in localStorage was corrupted. Started with fresh progress.',
    };
  }
}

function toDateKey(dateObj: Date): string {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getTodayKey(): string {
  return toDateKey(new Date());
}

function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function addDays(dateObj: Date, delta: number): Date {
  return new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate() + delta);
}

function formatDisplayDate(dateKey: string): string {
  if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey || '';
  const [y, m, d] = dateKey.split('-').map(Number);
  return `${d} ${MONTHS_SHORT[m - 1]} ${y}`;
}

function computeStreaks(activityDates: Record<string, number>) {
  const activeKeys = Object.keys(activityDates)
    .filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k) && activityDates[k] > 0)
    .sort();

  if (activeKeys.length === 0) {
    return { currentStreak: 0, longestStreak: 0, totalDaysActive: 0, monthDaysActive: 0 };
  }

  let longestStreak = 1;
  let run = 1;
  for (let i = 1; i < activeKeys.length; i++) {
    const prev = parseDateKey(activeKeys[i - 1]);
    const expectedNext = toDateKey(addDays(prev, 1));
    if (activeKeys[i] === expectedNext) {
      run++;
      if (run > longestStreak) longestStreak = run;
    } else {
      run = 1;
    }
  }

  const activeSet = new Set(activeKeys);
  const today = new Date();
  const todayKey = toDateKey(today);
  const yesterdayKey = toDateKey(addDays(today, -1));
  let cursor: Date | null = null;
  if (activeSet.has(todayKey)) cursor = today;
  else if (activeSet.has(yesterdayKey)) cursor = addDays(today, -1);

  let currentStreak = 0;
  while (cursor && activeSet.has(toDateKey(cursor))) {
    currentStreak++;
    cursor = addDays(cursor, -1);
  }

  const currentMonthPrefix = todayKey.slice(0, 7);
  const monthDaysActive = activeKeys.filter((k) => k.startsWith(currentMonthPrefix)).length;

  return {
    currentStreak,
    longestStreak,
    totalDaysActive: activeKeys.length,
    monthDaysActive,
  };
}

function formatValue(val: unknown): string {
  if (val === undefined) return 'undefined';
  try {
    return JSON.stringify(val);
  } catch {
    return String(val);
  }
}

function formatArgs(args: unknown[]): string {
  return args.map((a) => formatValue(a)).join(', ');
}

function extractFunctionName(starterCode: string): string {
  const m = starterCode.match(/function\s+([a-zA-Z_$][\w$]*)\s*\(/);
  return m ? m[1] : 'solve';
}

function getAllTopics(): string[] {
  const seen = new Set(TOPICS);
  const extra: string[] = [];
  for (const p of PROBLEMS) {
    if (p.topic && !seen.has(p.topic)) {
      seen.add(p.topic);
      extra.push(p.topic);
    }
  }
  return [...TOPICS, ...extra];
}

function getLeaderboardUsers(state: PrepHubState): LeaderboardRow[] {
  const solvedCount = Object.keys(state.solved).length;
  const { totalDaysActive } = computeStreaks(state.activityDates);
  const currentUser = {
    name: state.userName || 'You',
    score: state.score,
    solvedCount,
    daysActive: totalDaysActive,
    isCurrentUser: true,
  };

  const merged = [
    ...SAMPLE_LEADERBOARD.map((u) => ({ ...u, isCurrentUser: false })),
    currentUser,
  ];

  merged.sort(
    (a, b) => b.score - a.score || b.solvedCount - a.solvedCount || b.daysActive - a.daysActive,
  );

  return merged.map((u, idx) => ({ ...u, rank: idx + 1 }));
}

function difficultyBadgeClass(diff: PrepDifficulty): string {
  if (diff === 'Easy') return 'bg-[#22c55e]/15 text-[#4ade80]';
  if (diff === 'Medium') return 'bg-[#f59e0b]/15 text-[#fbbf24]';
  return 'bg-[#ef4444]/15 text-[#f87171]';
}

export function CodingPrepHub({ defaultUserName = '', onAskMentor }: CodingPrepHubProps) {
  const initial = useMemo(() => loadInitialState(), []);
  const [state, setState] = useState<PrepHubState>(initial.state);
  const [notice, setNotice] = useState(initial.notice);
  const [view, setView] = useState<'problems' | 'problem' | 'profile' | 'leaderboard'>('problems');
  const [activeProblemId, setActiveProblemId] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | PrepDifficulty>('All');
  const [topicFilter, setTopicFilter] = useState('All');

  // Workspace state
  const [revealedHints, setRevealedHints] = useState(0);
  const [runOutcome, setRunOutcome] = useState<RunOutcome | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  // Modals
  const [nameModalOpen, setNameModalOpen] = useState(!initial.state.userName);
  const [nameDraft, setNameDraft] = useState(initial.state.userName || defaultUserName || '');
  const [resetModalOpen, setResetModalOpen] = useState(false);

  // Heatmap Tooltip
  const [heatTip, setHeatTip] = useState<{ text: string; x: number; y: number } | null>(null);

  const workerCleanupRef = useRef<(() => void) | null>(null);
  const activeRunTokenRef = useRef(0);

  useEffect(() => {
    if (!state.userName && defaultUserName && !nameDraft) {
      setNameDraft(defaultUserName);
    }
  }, [defaultUserName, state.userName, nameDraft]);

  useEffect(() => {
    return () => {
      if (workerCleanupRef.current) {
        workerCleanupRef.current();
        workerCleanupRef.current = null;
      }
    };
  }, []);

  function persistState(next: PrepHubState) {
    setState(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      setNotice('Unable to save progress to localStorage (storage may be full or restricted).');
    }
  }

  function runCodeInWorker(
    userCode: string,
    fnName: string,
    testCases: PrepTestCase[],
  ): Promise<{ fatalError?: string; results?: WorkerTestResult[] }> {
    if (workerCleanupRef.current) {
      workerCleanupRef.current();
      workerCleanupRef.current = null;
    }

    return new Promise((resolve) => {
      const workerSource = `
        function deepEqual(a, b) {
          if (a === b) return true;
          if (Number.isNaN(a) && Number.isNaN(b)) return true;
          if (a === null || b === null || typeof a !== "object" || typeof b !== "object") return false;
          if (Array.isArray(a) !== Array.isArray(b)) return false;
          if (Array.isArray(a)) {
            if (a.length !== b.length) return false;
            for (let i = 0; i < a.length; i++) if (!deepEqual(a[i], b[i])) return false;
            return true;
          }
          const ka = Object.keys(a), kb = Object.keys(b);
          if (ka.length !== kb.length) return false;
          for (const k of ka) {
            if (!Object.prototype.hasOwnProperty.call(b, k)) return false;
            if (!deepEqual(a[k], b[k])) return false;
          }
          return true;
        }

        function safeFormat(val) {
          if (val === undefined) return "undefined";
          if (typeof val === "function") return "[Function]";
          if (typeof val === "symbol") return String(val);
          try {
            const s = JSON.stringify(val);
            return s === undefined ? String(val) : s;
          } catch (_e) {
            return String(val);
          }
        }

        function extractLine(err, offset) {
          if (typeof err.lineNumber === "number") {
            const adj = err.lineNumber - offset;
            return adj > 0 ? adj : err.lineNumber;
          }
          const stack = String(err.stack || "");
          const patterns = [/<anonymous>:(\\d+):\\d+/, /Function:(\\d+):\\d+/, /eval:(\\d+):\\d+/, /:(\\d+):\\d+/];
          for (const p of patterns) {
            const m = stack.match(p);
            if (m) {
              const raw = parseInt(m[1], 10);
              const adj = raw - offset;
              if (adj > 0) return adj;
            }
          }
          return null;
        }

        self.onmessage = function(ev) {
          const { code, fnName, testCases } = ev.data;
          const LINE_OFFSET = 2;
          let userFn;
          try {
            const factory = new Function(code + "\\n; return (typeof " + fnName + " === 'function' ? " + fnName + " : null);");
            userFn = factory();
          } catch (err) {
            const line = extractLine(err, LINE_OFFSET);
            const prefix = line ? ("Error on line " + line + ": ") : "Error: ";
            self.postMessage({ fatalError: prefix + (err.message || String(err)) });
            return;
          }

          if (typeof userFn !== "function") {
            self.postMessage({ fatalError: "Function '" + fnName + "' is not defined. Keep the starter function name." });
            return;
          }

          const results = [];
          for (let i = 0; i < testCases.length; i++) {
            const tc = testCases[i];
            const clonedArgs = JSON.parse(JSON.stringify(tc.input));
            try {
              const actual = userFn.apply(null, clonedArgs);
              const passed = deepEqual(actual, tc.expected);
              results.push({ index: i, passed, actualText: safeFormat(actual), error: null });
            } catch (err) {
              const line = extractLine(err, LINE_OFFSET);
              const prefix = line ? ("Error on line " + line + ": ") : "Runtime error: ";
              results.push({ index: i, passed: false, actualText: "undefined", error: prefix + (err.message || String(err)) });
            }
          }
          self.postMessage({ results });
        };
      `;

      const blob = new Blob([workerSource], { type: 'application/javascript' });
      const blobUrl = URL.createObjectURL(blob);
      const worker = new Worker(blobUrl);

      let finished = false;
      const cleanup = () => {
        if (!finished) {
          finished = true;
          window.clearTimeout(timer);
          worker.terminate();
          URL.revokeObjectURL(blobUrl);
          if (workerCleanupRef.current === cleanup) {
            workerCleanupRef.current = null;
          }
        }
      };
      workerCleanupRef.current = cleanup;

      const timer = window.setTimeout(() => {
        cleanup();
        resolve({
          fatalError:
            'Time limit exceeded (2 seconds). Check for infinite loops or very slow recursion.',
        });
      }, WORKER_TIMEOUT_MS);

      worker.onmessage = (e) => {
        cleanup();
        resolve(e.data as { fatalError?: string; results?: WorkerTestResult[] });
      };

      worker.onerror = (e) => {
        cleanup();
        const line = e.lineno ? `Error on line ${e.lineno}: ` : 'Error: ';
        resolve({ fatalError: line + (e.message || 'Execution error') });
      };

      worker.postMessage({ code: userCode, fnName, testCases });
    });
  }

  function openPage(nextView: 'problems' | 'profile' | 'leaderboard') {
    if (workerCleanupRef.current) {
      workerCleanupRef.current();
      setIsRunning(false);
    }
    setView(nextView);
    setHeatTip(null);
  }

  function openProblem(problemId: string) {
    if (workerCleanupRef.current) {
      workerCleanupRef.current();
      setIsRunning(false);
    }
    const prob = PROBLEMS.find((p) => p.id === problemId);
    if (!prob) return;
    setActiveProblemId(prob.id);
    setRevealedHints(0);
    setRunOutcome(null);
    setView('problem');
    setHeatTip(null);
    persistState({
      ...state,
      lastProblem: { id: prob.id, title: prob.title, date: getTodayKey() },
    });
  }

  const allTopics = useMemo(() => getAllTopics(), []);
  const activeProblem: PrepProblem | undefined = useMemo(
    () => PROBLEMS.find((p) => p.id === activeProblemId),
    [activeProblemId],
  );

  const totalSolved = Object.keys(state.solved).length;
  const streakStats = useMemo(() => computeStreaks(state.activityDates), [state.activityDates]);
  const leaderboard = useMemo(() => getLeaderboardUsers(state), [state]);

  const filteredProblems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PROBLEMS.filter((p) => {
      if (difficultyFilter !== 'All' && p.difficulty !== difficultyFilter) return false;
      if (topicFilter !== 'All' && p.topic !== topicFilter) return false;
      if (q && !p.title.toLowerCase().includes(q) && !p.topic.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [search, difficultyFilter, topicFilter]);

  const difficultyCounts = useMemo(() => {
    const counts = {
      Easy: { s: 0, t: 0 },
      Medium: { s: 0, t: 0 },
      Hard: { s: 0, t: 0 },
    };
    for (const p of PROBLEMS) {
      counts[p.difficulty].t++;
      if (state.solved[p.id]) counts[p.difficulty].s++;
    }
    return counts;
  }, [state.solved]);

  const heatmapData = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = addDays(today, -364);
    const startDow = start.getDay();

    const cells: Array<
      | { empty: true }
      | { empty: false; key: string; date: Date; count: number; level: string; tip: string }
    > = [];
    for (let pad = 0; pad < startDow; pad++) {
      cells.push({ empty: true });
    }
    for (let i = 0; i < 365; i++) {
      const d = addDays(start, i);
      const key = toDateKey(d);
      const count = state.activityDates[key] || 0;
      let level = 'bg-[#161d27]';
      if (count >= 4) level = 'bg-[#4ade80]';
      else if (count === 3) level = 'bg-[#22c55e]';
      else if (count === 2) level = 'bg-[#15803d]';
      else if (count === 1) level = 'bg-[#14532d]';
      const tip = `${formatDisplayDate(key)}: ${count} problem${count === 1 ? '' : 's'} solved`;
      cells.push({ empty: false, key, date: d, count, level, tip });
    }

    const totalWeeks = Math.ceil(cells.length / 7);
    const monthLabels: string[] = [];
    let lastMonth = -1;
    let lastLabelCol = -99;
    for (let w = 0; w < totalWeeks; w++) {
      const firstReal = cells.slice(w * 7, w * 7 + 7).find((c) => !c.empty);
      if (firstReal && !firstReal.empty) {
        const m = firstReal.date.getMonth();
        if (m !== lastMonth && w - lastLabelCol >= 3) {
          monthLabels.push(MONTHS_SHORT[m]);
          lastMonth = m;
          lastLabelCol = w;
        } else {
          monthLabels.push('');
        }
      } else {
        monthLabels.push('');
      }
    }

    const monthlyActive: Array<{ label: string; count: number }> = [];
    for (let offset = 11; offset >= 0; offset--) {
      const dt = new Date(today.getFullYear(), today.getMonth() - offset, 1);
      const ym = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const count = Object.keys(state.activityDates).filter(
        (k) => k.startsWith(ym) && state.activityDates[k] > 0,
      ).length;
      monthlyActive.push({ label: MONTHS_SHORT[dt.getMonth()], count });
    }

    return { cells, monthLabels, monthlyActive };
  }, [state.activityDates]);

  function handleCodeUpdate(probId: string, nextCode: string) {
    persistState({
      ...state,
      savedCode: { ...state.savedCode, [probId]: nextCode },
    });
  }

  async function executeSolution(prob: PrepProblem, isSubmit: boolean) {
    if (isRunning) return;
    const code =
      typeof state.savedCode[prob.id] === 'string' ? state.savedCode[prob.id] : prob.starterCode;
    const fnName = extractFunctionName(prob.starterCode);
    const runToken = ++activeRunTokenRef.current;

    const updatedBase: PrepHubState = {
      ...state,
      savedCode: { ...state.savedCode, [prob.id]: code },
      lastProblem: { id: prob.id, title: prob.title, date: getTodayKey() },
    };
    persistState(updatedBase);

    setIsRunning(true);
    const outcome = await runCodeInWorker(code, fnName, prob.testCases);

    if (activeRunTokenRef.current !== runToken) return;
    setIsRunning(false);

    if (outcome.fatalError) {
      setRunOutcome({
        passedCount: 0,
        results: null,
        errorMsg: outcome.fatalError,
        submitBanner: isSubmit
          ? {
              ok: false,
              title: `Wrong answer: 0 / ${prob.testCases.length} tests passed`,
              detail: outcome.fatalError,
            }
          : null,
      });
      return;
    }

    const results = outcome.results || [];
    const passedCount = results.filter((r) => r.passed).length;
    const firstErr = results.find((r) => r.error)?.error || '';
    let submitBanner: RunOutcome['submitBanner'] = null;

    if (isSubmit) {
      if (passedCount === prob.testCases.length) {
        const today = getTodayKey();
        const alreadySolved = Boolean(updatedBase.solved[prob.id]);
        const pts = POINTS_BY_DIFFICULTY[prob.difficulty] ?? 15;

        if (!alreadySolved) {
          const nextState: PrepHubState = {
            ...updatedBase,
            solved: { ...updatedBase.solved, [prob.id]: { date: today, points: pts } },
            score: updatedBase.score + pts,
            activityDates: {
              ...updatedBase.activityDates,
              [today]: (updatedBase.activityDates[today] || 0) + 1,
            },
            recentActivity: [
              {
                id: prob.id,
                title: prob.title,
                difficulty: prob.difficulty,
                date: today,
                displayDate: formatDisplayDate(today),
              },
              ...updatedBase.recentActivity,
            ].slice(0, 30),
          };
          persistState(nextState);
          submitBanner = {
            ok: true,
            title: `Accepted / Done! All ${prob.testCases.length} / ${prob.testCases.length} tests passed (+${pts} pts)`,
            detail: '',
          };
        } else {
          submitBanner = {
            ok: true,
            title: `Accepted / Done! All ${prob.testCases.length} / ${prob.testCases.length} tests passed`,
            detail: 'Already solved previously — points are only awarded once.',
          };
        }
      } else {
        submitBanner = {
          ok: false,
          title: `Wrong answer: ${passedCount} / ${prob.testCases.length} tests passed`,
          detail: firstErr || 'Check your logic against all visible and hidden test cases.',
        };
      }
    }

    setRunOutcome({
      passedCount,
      results,
      errorMsg: !isSubmit ? firstErr : '',
      submitBanner,
    });
  }

  // Donut SVG geometry
  const donutR = 62;
  const donutCirc = 2 * Math.PI * donutR;
  const safeTotal = Math.max(1, PROBLEMS.length);
  const easyLen = (difficultyCounts.Easy.s / safeTotal) * donutCirc;
  const medLen = (difficultyCounts.Medium.s / safeTotal) * donutCirc;
  const hardLen = (difficultyCounts.Hard.s / safeTotal) * donutCirc;

  const currentCode = activeProblem
    ? typeof state.savedCode[activeProblem.id] === 'string'
      ? state.savedCode[activeProblem.id]
      : activeProblem.starterCode
    : '';

  return (
    <div className="rounded-2xl border border-[#253041] bg-[#0b0f14] text-[#e6edf3] overflow-hidden shadow-xl">
      {/* Prep Hub Top Nav Bar */}
      <div className="border-b border-[#253041] bg-[#0e141c] px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => openPage('problems')}
              className="flex items-center gap-2.5 font-bold tracking-tight text-[#e6edf3] whitespace-nowrap"
            >
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#22c55e] font-mono text-xs font-extrabold text-[#052e16]">
                &lt;/&gt;
              </span>
              <span>Prep Hub</span>
            </button>

            <nav aria-label="Prep Hub navigation" className="flex items-center gap-1.5 ml-2">
              <button
                type="button"
                onClick={() => openPage('problems')}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  view === 'problems' || view === 'problem'
                    ? 'border-[#22c55e]/40 bg-[#22c55e]/15 text-[#22c55e]'
                    : 'border-transparent text-[#8b949e] hover:bg-[#121821] hover:text-[#e6edf3]'
                }`}
              >
                <Code2 className="h-3.5 w-3.5" />
                Problems
              </button>
              <button
                type="button"
                onClick={() => openPage('profile')}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  view === 'profile'
                    ? 'border-[#22c55e]/40 bg-[#22c55e]/15 text-[#22c55e]'
                    : 'border-transparent text-[#8b949e] hover:bg-[#121821] hover:text-[#e6edf3]'
                }`}
              >
                <User className="h-3.5 w-3.5" />
                Profile
              </button>
              <button
                type="button"
                onClick={() => openPage('leaderboard')}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  view === 'leaderboard'
                    ? 'border-[#22c55e]/40 bg-[#22c55e]/15 text-[#22c55e]'
                    : 'border-transparent text-[#8b949e] hover:bg-[#121821] hover:text-[#e6edf3]'
                }`}
              >
                <Trophy className="h-3.5 w-3.5" />
                Leaderboard
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-2.5 text-xs">
            <button
              type="button"
              onClick={() => {
                setNameDraft(state.userName || defaultUserName || '');
                setNameModalOpen(true);
              }}
              className="hidden sm:inline-block font-semibold text-[#e6edf3] hover:text-[#22c55e] transition-colors"
              title="Click to edit your Prep Hub display name"
            >
              {state.userName || 'Set Name'}
            </button>
            <span className="rounded-full bg-[#22c55e]/15 px-2.5 py-1 font-mono font-semibold text-[#22c55e] tabular-nums">
              {state.score} pts
            </span>
          </div>
        </div>
      </div>

      {/* Dismissible Notice Banner */}
      {notice && (
        <div className="px-4 pt-4 sm:px-6">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#f59e0b]/40 bg-[#f59e0b]/12 px-4 py-2.5 text-xs text-[#fcd34d]">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice('')}
              aria-label="Dismiss notice"
              className="rounded p-0.5 hover:bg-[#f59e0b]/20"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <div className="p-4 sm:p-6">
        {/* ======================== 1. PROBLEMS PAGE ======================== */}
        {view === 'problems' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-[#e6edf3]">
                  Practice Problems
                </h2>
                <p className="mt-0.5 text-xs text-[#8b949e]">
                  {totalSolved} / {PROBLEMS.length} solved · Easy 25 pts · Medium 20 pts · Hard 15
                  pts
                </p>
              </div>
              {state.lastProblem && (
                <button
                  type="button"
                  onClick={() => openProblem(state.lastProblem!.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#22c55e]/40 bg-[#22c55e]/12 px-3 py-1.5 text-xs font-semibold text-[#4ade80] hover:bg-[#22c55e]/20 transition-colors"
                >
                  Continue: {state.lastProblem.title}
                </button>
              )}
            </div>

            {/* Search & Filters */}
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#253041] bg-[#121821] p-3.5 md:grid-cols-12">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search problems by title or topic..."
                className="md:col-span-6 rounded-lg border border-[#253041] bg-[#0b0f14] px-3 py-2 text-sm text-[#e6edf3] placeholder-[#8b949e] focus:border-[#22c55e] focus:outline-none"
              />
              <select
                aria-label="Filter by difficulty"
                value={difficultyFilter}
                onChange={(e) => setDifficultyFilter(e.target.value as 'All' | PrepDifficulty)}
                className="md:col-span-3 rounded-lg border border-[#253041] bg-[#0b0f14] px-3 py-2 text-sm text-[#e6edf3] focus:border-[#22c55e] focus:outline-none"
              >
                <option value="All">All Difficulties</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
              <select
                aria-label="Filter by topic"
                value={topicFilter}
                onChange={(e) => setTopicFilter(e.target.value)}
                className="md:col-span-3 rounded-lg border border-[#253041] bg-[#0b0f14] px-3 py-2 text-sm text-[#e6edf3] focus:border-[#22c55e] focus:outline-none"
              >
                <option value="All">All Topics</option>
                {allTopics.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            {/* Topic Sections */}
            {filteredProblems.length === 0 ? (
              <div className="rounded-xl border border-[#253041] bg-[#121821] p-10 text-center text-sm text-[#8b949e]">
                No problems match your filters. Try clearing your search.
              </div>
            ) : (
              <div className="space-y-7">
                {allTopics.map((topic) => {
                  const allInTopic = PROBLEMS.filter((p) => p.topic === topic);
                  const visibleInTopic = filteredProblems.filter((p) => p.topic === topic);
                  if (visibleInTopic.length === 0) return null;
                  const solvedInTopic = allInTopic.filter((p) => Boolean(state.solved[p.id])).length;

                  return (
                    <section key={topic}>
                      <div className="mb-3 flex items-center justify-between border-b border-[#253041] pb-2">
                        <h3 className="text-sm font-semibold text-[#e6edf3]">{topic}</h3>
                        <span className="font-mono text-xs text-[#8b949e] tabular-nums">
                          {solvedInTopic} / {allInTopic.length} solved
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {visibleInTopic.map((p) => {
                          const isSolved = Boolean(state.solved[p.id]);
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => openProblem(p.id)}
                              className={`group flex flex-col justify-between gap-3 rounded-xl border p-4 text-left transition-all hover:-translate-y-0.5 hover:border-[#22c55e] hover:bg-[#18202c] ${
                                isSolved
                                  ? 'border-[#22c55e]/45 bg-[#121821]'
                                  : 'border-[#253041] bg-[#121821]'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <span className="text-sm font-semibold text-[#e6edf3] group-hover:text-white">
                                  {p.title}
                                </span>
                                {isSolved && (
                                  <span
                                    title="Solved"
                                    className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#22c55e]/15 text-[#22c55e]"
                                  >
                                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center justify-between text-xs">
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${difficultyBadgeClass(
                                    p.difficulty,
                                  )}`}
                                >
                                  {p.difficulty}
                                </span>
                                <span className="font-mono text-[#8b949e] tabular-nums">
                                  {POINTS_BY_DIFFICULTY[p.difficulty]} pts
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ======================== 2. PROBLEM WORKSPACE ======================== */}
        {view === 'problem' && activeProblem && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => openPage('problems')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#253041] bg-[#18202c] px-3 py-1.5 text-xs font-semibold text-[#e6edf3] hover:border-[#3f4f66]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                All Problems
              </button>

              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span className="text-[#8b949e]">{activeProblem.topic}</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-semibold ${difficultyBadgeClass(
                    activeProblem.difficulty,
                  )}`}
                >
                  {activeProblem.difficulty}
                </span>
                <span className="font-mono text-[#8b949e]">
                  {POINTS_BY_DIFFICULTY[activeProblem.difficulty]} pts
                </span>
                {state.solved[activeProblem.id] && (
                  <span
                    title="Solved"
                    className="grid h-5 w-5 place-items-center rounded-full bg-[#22c55e]/15 text-[#22c55e]"
                  >
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
              {/* Left Panel: Statement, Examples, Constraints, Hints */}
              <section className="lg:col-span-5 rounded-xl border border-[#253041] bg-[#121821] p-5 space-y-4">
                <h2 className="text-lg font-bold tracking-tight text-[#e6edf3]">
                  {activeProblem.title}
                </h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-[#d1d9e0]">
                  {activeProblem.statement}
                </p>

                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#8b949e]">
                    Examples
                  </p>
                  <div className="space-y-2">
                    {activeProblem.examples.map((ex, i) => (
                      <div
                        key={i}
                        className="rounded-lg border border-[#253041] bg-[#0b0f14] p-3 font-mono text-xs space-y-1"
                      >
                        <div>
                          <span className="text-[#8b949e]">Example {i + 1} Input:</span> {ex.input}
                        </div>
                        <div>
                          <span className="text-[#8b949e]">Output:</span> {ex.output}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#8b949e]">
                    Constraints
                  </p>
                  <ul className="list-disc pl-5 font-mono text-xs text-[#c9d1d9] space-y-1">
                    {activeProblem.constraints.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#8b949e]">
                    Hints ({revealedHints} / {activeProblem.hints.length})
                  </p>
                  <div className="space-y-2">
                    {activeProblem.hints.slice(0, revealedHints).map((hint, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-[#22c55e]/25 bg-[#22c55e]/10 p-3 text-xs text-[#dcfce7]"
                      >
                        <strong className="font-semibold">Hint {idx + 1}:</strong> {hint}
                      </div>
                    ))}
                  </div>
                  {revealedHints < activeProblem.hints.length && (
                    <button
                      type="button"
                      onClick={() =>
                        setRevealedHints((n) => Math.min(activeProblem.hints.length, n + 1))
                      }
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#253041] bg-[#18202c] px-3 py-1.5 text-xs font-semibold text-[#e6edf3] hover:border-[#22c55e]/60"
                    >
                      <Lightbulb className="h-3.5 w-3.5 text-[#22c55e]" />
                      Reveal Hint {revealedHints + 1}
                    </button>
                  )}
                </div>
              </section>

              {/* Right Panel: Code Editor + Test Case Results */}
              <section className="lg:col-span-7 rounded-xl border border-[#253041] bg-[#121821] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#e6edf3]">JavaScript Solution</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isRunning}
                      onClick={() => {
                        handleCodeUpdate(activeProblem.id, activeProblem.starterCode);
                        setRunOutcome(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#253041] bg-[#18202c] px-3 py-1.5 text-xs font-semibold text-[#e6edf3] hover:border-[#3f4f66] disabled:opacity-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset
                    </button>
                    {onAskMentor && (
                      <button
                        type="button"
                        onClick={() =>
                          onAskMentor(
                            `Review my JavaScript solution for "${activeProblem.title}" (${activeProblem.topic}, ${activeProblem.difficulty}). Explain bugs, time/space complexity, and edge cases in simple Tamil + English:\n\n\`\`\`javascript\n${currentCode}\n\`\`\``,
                            false,
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-[#253041] bg-[#18202c] px-3 py-1.5 text-xs font-semibold text-[#e6edf3] hover:border-[#3f4f66]"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        AI Review
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isRunning}
                      onClick={() => void executeSolution(activeProblem, false)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#253041] bg-[#18202c] px-3.5 py-1.5 text-xs font-semibold text-[#e6edf3] hover:border-[#3f4f66] disabled:opacity-50"
                    >
                      <Play className="h-3.5 w-3.5" />
                      {isRunning ? 'Running...' : 'Run'}
                    </button>
                    <button
                      type="button"
                      disabled={isRunning}
                      onClick={() => void executeSolution(activeProblem, true)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#22c55e] px-4 py-1.5 text-xs font-bold text-[#052e16] hover:bg-[#16a34a] disabled:opacity-50"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Submit
                    </button>
                  </div>
                </div>

                <textarea
                  spellCheck={false}
                  aria-label="JavaScript code editor"
                  value={currentCode}
                  onChange={(e) => handleCodeUpdate(activeProblem.id, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Tab') {
                      e.preventDefault();
                      const el = e.currentTarget;
                      const start = el.selectionStart;
                      const end = el.selectionEnd;
                      const nextVal = currentCode.slice(0, start) + '  ' + currentCode.slice(end);
                      handleCodeUpdate(activeProblem.id, nextVal);
                      window.requestAnimationFrame(() => {
                        el.selectionStart = el.selectionEnd = start + 2;
                      });
                    }
                  }}
                  className="min-h-[290px] w-full resize-y rounded-lg border border-[#253041] bg-[#080b0f] p-3.5 font-mono text-[13px] leading-relaxed text-[#e6edf3] focus:border-[#22c55e] focus:outline-none"
                />

                {/* Result / Error Banner */}
                {runOutcome?.submitBanner && (
                  <div
                    className={`rounded-lg border px-4 py-3 text-xs font-semibold ${
                      runOutcome.submitBanner.ok
                        ? 'border-[#22c55e]/45 bg-[#22c55e]/15 text-[#86efac]'
                        : 'border-[#ef4444]/45 bg-[#ef4444]/15 text-[#fca5a5]'
                    }`}
                  >
                    <div>{runOutcome.submitBanner.title}</div>
                    {runOutcome.submitBanner.detail && (
                      <div className="mt-1.5 font-mono font-normal whitespace-pre-wrap break-words">
                        {runOutcome.submitBanner.detail}
                      </div>
                    )}
                  </div>
                )}

                {runOutcome && !runOutcome.submitBanner && runOutcome.errorMsg && (
                  <div className="rounded-lg border border-[#ef4444]/45 bg-[#ef4444]/15 px-4 py-3 text-xs font-semibold text-[#fca5a5]">
                    <div>Execution Error</div>
                    <div className="mt-1.5 font-mono font-normal whitespace-pre-wrap break-words">
                      {runOutcome.errorMsg}
                    </div>
                  </div>
                )}

                {/* Test Case Summary & List */}
                <div>
                  <div className="flex items-center justify-between border-b border-[#253041] pb-2 text-xs font-semibold">
                    <span>Test Cases</span>
                    <span className="font-mono text-[#22c55e] tabular-nums">
                      {runOutcome ? runOutcome.passedCount : 0} / {activeProblem.testCases.length}{' '}
                      test cases passed
                    </span>
                  </div>

                  <div className="mt-2.5 space-y-2">
                    {activeProblem.testCases.map((tc, idx) => {
                      const isVisible = idx < 2;
                      const res = runOutcome?.results ? runOutcome.results[idx] : null;
                      const borderCls = res
                        ? res.passed
                          ? 'border-[#22c55e]/45'
                          : 'border-[#ef4444]/45'
                        : 'border-[#253041]';

                      if (!isVisible) {
                        return (
                          <div
                            key={idx}
                            className={`flex items-center justify-between rounded-lg border bg-[#0b0f14] px-3 py-2.5 text-xs ${borderCls}`}
                          >
                            <span className="font-semibold">Hidden Test #{idx + 1}</span>
                            <span
                              className={`font-mono font-bold ${
                                res
                                  ? res.passed
                                    ? 'text-[#4ade80]'
                                    : 'text-[#f87171]'
                                  : 'text-[#8b949e]'
                              }`}
                            >
                              {res ? (res.passed ? 'PASS' : 'FAIL') : 'NOT RUN'}
                            </span>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={idx}
                          className={`rounded-lg border bg-[#0b0f14] p-3 text-xs ${borderCls}`}
                        >
                          <div className="mb-1.5 flex items-center justify-between font-semibold">
                            <span>Sample Test #{idx + 1}</span>
                            <span
                              className={`font-mono font-bold ${
                                res
                                  ? res.passed
                                    ? 'text-[#4ade80]'
                                    : 'text-[#f87171]'
                                  : 'text-[#8b949e]'
                              }`}
                            >
                              {res ? (res.passed ? 'PASS' : 'FAIL') : 'NOT RUN'}
                            </span>
                          </div>
                          <div className="space-y-0.5 font-mono text-[11px] text-[#cbd5e1] break-words">
                            <div>
                              <span className="text-[#8b949e]">Input:</span> {formatArgs(tc.input)}
                            </div>
                            <div>
                              <span className="text-[#8b949e]">Expected:</span>{' '}
                              {formatValue(tc.expected)}
                            </div>
                            {res && (
                              <div>
                                <span className="text-[#8b949e]">Your Output:</span>{' '}
                                {res.error ? res.error : res.actualText}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}

        {/* ======================== 3. PROFILE PAGE ======================== */}
        {view === 'profile' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-[#e6edf3]">
                  {state.userName || 'Student'}&apos;s Profile
                </h2>
                <p className="mt-0.5 text-xs text-[#8b949e]">
                  Local coding practice stats, streaks, and 12-month heatmap
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(state.userName || defaultUserName || '');
                    setNameModalOpen(true);
                  }}
                  className="rounded-lg border border-[#253041] bg-[#18202c] px-3.5 py-1.5 text-xs font-semibold text-[#e6edf3] hover:border-[#3f4f66]"
                >
                  Edit Name
                </button>
                <button
                  type="button"
                  onClick={() => setResetModalOpen(true)}
                  className="rounded-lg border border-[#ef4444]/45 bg-[#ef4444]/15 px-3.5 py-1.5 text-xs font-semibold text-[#fca5a5] hover:bg-[#ef4444]/25"
                >
                  Reset Progress
                </button>
              </div>
            </div>

            {state.lastProblem && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#253041] bg-[#121821] px-4 py-3.5">
                <div className="text-sm">
                  Last worked on: <strong>{state.lastProblem.title}</strong> on{' '}
                  <span className="font-mono text-xs text-[#8b949e]">
                    {formatDisplayDate(state.lastProblem.date)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => openProblem(state.lastProblem!.id)}
                  className="rounded-lg bg-[#22c55e] px-4 py-1.5 text-xs font-bold text-[#052e16] hover:bg-[#16a34a]"
                >
                  Continue
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Donut Ring Meter */}
              <section className="lg:col-span-7 rounded-xl border border-[#253041] bg-[#121821] p-5">
                <h3 className="mb-4 text-sm font-semibold text-[#e6edf3]">Solved Progress</h3>
                <div className="flex flex-wrap items-center gap-6">
                  <div className="relative h-[156px] w-[156px] shrink-0">
                    <svg
                      width="156"
                      height="156"
                      viewBox="0 0 156 156"
                      aria-label="Solved problems donut chart"
                    >
                      <circle
                        cx="78"
                        cy="78"
                        r={donutR}
                        fill="none"
                        stroke="#1e293b"
                        strokeWidth="14"
                      />
                      <g transform="rotate(-90 78 78)">
                        <circle
                          cx="78"
                          cy="78"
                          r={donutR}
                          fill="none"
                          stroke="#22c55e"
                          strokeWidth="14"
                          strokeDasharray={`${easyLen} ${donutCirc}`}
                          strokeDashoffset="0"
                        />
                        <circle
                          cx="78"
                          cy="78"
                          r={donutR}
                          fill="none"
                          stroke="#f59e0b"
                          strokeWidth="14"
                          strokeDasharray={`${medLen} ${donutCirc}`}
                          strokeDashoffset={-easyLen}
                        />
                        <circle
                          cx="78"
                          cy="78"
                          r={donutR}
                          fill="none"
                          stroke="#ef4444"
                          strokeWidth="14"
                          strokeDasharray={`${hardLen} ${donutCirc}`}
                          strokeDashoffset={-(easyLen + medLen)}
                        />
                      </g>
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="font-mono text-2xl font-extrabold tabular-nums">
                        {totalSolved}/{PROBLEMS.length}
                      </span>
                      <span className="text-[11px] text-[#8b949e]">Solved</span>
                    </div>
                  </div>

                  <div className="flex-1 min-w-[180px] space-y-2.5">
                    <div className="flex items-center justify-between rounded-lg border border-[#253041] bg-[#0b0f14] px-3.5 py-2.5 text-xs">
                      <span className="font-semibold text-[#4ade80]">Easy</span>
                      <strong className="font-mono tabular-nums">
                        {difficultyCounts.Easy.s} / {difficultyCounts.Easy.t}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between rounded-lg border border-[#253041] bg-[#0b0f14] px-3.5 py-2.5 text-xs">
                      <span className="font-semibold text-[#fbbf24]">Medium</span>
                      <strong className="font-mono tabular-nums">
                        {difficultyCounts.Medium.s} / {difficultyCounts.Medium.t}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between rounded-lg border border-[#253041] bg-[#0b0f14] px-3.5 py-2.5 text-xs">
                      <span className="font-semibold text-[#f87171]">Hard</span>
                      <strong className="font-mono tabular-nums">
                        {difficultyCounts.Hard.s} / {difficultyCounts.Hard.t}
                      </strong>
                    </div>
                  </div>
                </div>
              </section>

              {/* Score & Streaks */}
              <section className="lg:col-span-5 rounded-xl border border-[#253041] bg-[#121821] p-5">
                <h3 className="mb-4 text-sm font-semibold text-[#e6edf3]">Score &amp; Streaks</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-[#253041] bg-[#0b0f14] p-3.5">
                    <div className="text-[11px] text-[#8b949e]">Total Score</div>
                    <div className="mt-1 font-mono text-xl font-extrabold text-[#22c55e] tabular-nums">
                      {state.score}
                    </div>
                    <div className="text-[11px] text-[#8b949e]">Points earned</div>
                  </div>
                  <div className="rounded-lg border border-[#253041] bg-[#0b0f14] p-3.5">
                    <div className="flex items-center gap-1 text-[11px] text-[#8b949e]">
                      <Flame className="h-3.5 w-3.5 text-[#f59e0b]" />
                      Current Streak
                    </div>
                    <div className="mt-1 font-mono text-xl font-extrabold tabular-nums">
                      {streakStats.currentStreak}d
                    </div>
                    <div className="text-[11px] text-[#8b949e]">
                      Longest: {streakStats.longestStreak} days
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#253041] bg-[#0b0f14] p-3.5">
                    <div className="text-[11px] text-[#8b949e]">Days Active (Total)</div>
                    <div className="mt-1 font-mono text-xl font-extrabold tabular-nums">
                      {streakStats.totalDaysActive}
                    </div>
                    <div className="text-[11px] text-[#8b949e]">Unique active days</div>
                  </div>
                  <div className="rounded-lg border border-[#253041] bg-[#0b0f14] p-3.5">
                    <div className="text-[11px] text-[#8b949e]">Days Active (This Month)</div>
                    <div className="mt-1 font-mono text-xl font-extrabold tabular-nums">
                      {streakStats.monthDaysActive}
                    </div>
                    <div className="text-[11px] text-[#8b949e]">
                      {MONTHS_SHORT[new Date().getMonth()]} {new Date().getFullYear()}
                    </div>
                  </div>
                </div>
              </section>
            </div>

            {/* 12-Month Calendar Heatmap */}
            <section className="rounded-xl border border-[#253041] bg-[#121821] p-5">
              <h3 className="mb-3.5 text-sm font-semibold text-[#e6edf3]">Submission Calendar</h3>
              <div className="overflow-x-auto pb-2">
                <div
                  className="mb-1.5 ml-8 grid grid-flow-col auto-cols-[14px] gap-[3px] text-[10px] text-[#8b949e] h-4"
                >
                  {heatmapData.monthLabels.map((lbl, idx) => (
                    <span key={idx}>{lbl}</span>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <div className="grid grid-rows-7 gap-[3px] text-[10px] text-[#8b949e] w-7 leading-[14px]">
                    <span />
                    <span>Mon</span>
                    <span />
                    <span>Wed</span>
                    <span />
                    <span>Fri</span>
                    <span />
                  </div>
                  <div className="grid grid-flow-col grid-rows-7 auto-cols-[14px] gap-[3px]">
                    {heatmapData.cells.map((c, idx) =>
                      c.empty ? (
                        <div key={`e-${idx}`} className="h-[14px] w-[14px] invisible" />
                      ) : (
                        <div
                          key={c.key}
                          onMouseEnter={(e) =>
                            setHeatTip({ text: c.tip, x: e.clientX + 12, y: e.clientY - 36 })
                          }
                          onMouseMove={(e) =>
                            setHeatTip({ text: c.tip, x: e.clientX + 12, y: e.clientY - 36 })
                          }
                          onMouseLeave={() => setHeatTip(null)}
                          className={`h-[14px] w-[14px] rounded-[3px] border border-white/5 cursor-pointer ${c.level}`}
                        />
                      ),
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8b949e]">
                <span>Last 12 months activity</span>
                <div className="flex items-center gap-1">
                  <span>Less</span>
                  <span className="inline-block h-3 w-3 rounded-[2px] bg-[#161d27]" />
                  <span className="inline-block h-3 w-3 rounded-[2px] bg-[#14532d]" />
                  <span className="inline-block h-3 w-3 rounded-[2px] bg-[#15803d]" />
                  <span className="inline-block h-3 w-3 rounded-[2px] bg-[#22c55e]" />
                  <span className="inline-block h-3 w-3 rounded-[2px] bg-[#4ade80]" />
                  <span>More</span>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#253041] pt-3">
                {heatmapData.monthlyActive.map((m, idx) => (
                  <span
                    key={`${m.label}-${idx}`}
                    className={`rounded-md border px-2 py-1 font-mono text-[11px] ${
                      m.count > 0
                        ? 'border-[#22c55e]/40 bg-[#0b0f14] text-[#86efac]'
                        : 'border-[#253041] bg-[#0b0f14] text-[#8b949e]'
                    }`}
                  >
                    {m.label}: {m.count}d
                  </span>
                ))}
              </div>
            </section>

            {/* Topic Progress + Recent Activity */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <section className="lg:col-span-6 rounded-xl border border-[#253041] bg-[#121821] p-5">
                <h3 className="mb-4 text-sm font-semibold text-[#e6edf3]">Topic Progress</h3>
                <div className="space-y-3">
                  {allTopics.map((topic) => {
                    const list = PROBLEMS.filter((p) => p.topic === topic);
                    const solved = list.filter((p) => Boolean(state.solved[p.id])).length;
                    const pct = list.length ? Math.round((solved / list.length) * 100) : 0;
                    return (
                      <div key={topic}>
                        <div className="mb-1 flex justify-between text-xs">
                          <span>{topic}</span>
                          <span className="font-mono text-[#8b949e] tabular-nums">
                            {solved} / {list.length}
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-[#0b0f14]">
                          <div
                            className="h-full rounded-full bg-[#22c55e] transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="lg:col-span-6 rounded-xl border border-[#253041] bg-[#121821] p-5">
                <h3 className="mb-4 text-sm font-semibold text-[#e6edf3]">Recent Activity</h3>
                {state.recentActivity.length === 0 ? (
                  <p className="text-xs text-[#8b949e]">
                    No solved problems yet. Pick a problem and pass all 5 test cases to log
                    activity.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {state.recentActivity.slice(0, 12).map((item, idx) => (
                      <li
                        key={`${item.id}-${idx}`}
                        className="flex items-center justify-between gap-2 rounded-lg border border-[#253041] bg-[#0b0f14] px-3 py-2.5 text-xs"
                      >
                        <span className="flex flex-wrap items-center gap-1.5">
                          <span>Solved</span>
                          <strong>{item.title}</strong>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${difficultyBadgeClass(
                              item.difficulty,
                            )}`}
                          >
                            {item.difficulty}
                          </span>
                        </span>
                        <span className="font-mono text-[11px] text-[#8b949e] whitespace-nowrap">
                          {item.displayDate || formatDisplayDate(item.date)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
        )}

        {/* ======================== 4. LEADERBOARD PAGE ======================== */}
        {view === 'leaderboard' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-[#e6edf3]">Leaderboard</h2>
              <p className="mt-0.5 text-xs text-[#8b949e]">
                Ranked by score, solved count, and days active (5 sample peers + your live local
                progress)
              </p>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#253041] bg-[#121821]">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#253041] bg-[#18202c] text-xs uppercase tracking-wider text-[#8b949e]">
                    <th className="w-20 px-4 py-3 text-right font-mono">Rank</th>
                    <th className="px-4 py-3 text-left">Name</th>
                    <th className="px-4 py-3 text-right font-mono">Score</th>
                    <th className="px-4 py-3 text-right font-mono">Solved</th>
                    <th className="px-4 py-3 text-right font-mono">Days Active</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.map((u) => (
                    <tr
                      key={`${u.name}-${u.rank}`}
                      className={`border-b border-[#253041] last:border-b-0 ${
                        u.isCurrentUser ? 'bg-[#22c55e]/12 font-bold text-[#dcfce7]' : ''
                      }`}
                    >
                      <td className="px-4 py-3 text-right font-mono">#{u.rank}</td>
                      <td className="px-4 py-3">
                        {u.name}
                        {u.isCurrentUser ? ' (You)' : ''}
                      </td>
                      <td className="px-4 py-3 text-right font-mono">{u.score}</td>
                      <td className="px-4 py-3 text-right font-mono">{u.solvedCount}</td>
                      <td className="px-4 py-3 text-right font-mono">{u.daysActive}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Heatmap Hover Tooltip */}
      {heatTip && (
        <div
          className="pointer-events-none fixed z-50 rounded-md border border-[#253041] bg-[#05080c] px-2.5 py-1.5 font-mono text-xs text-[#e6edf3] shadow-xl"
          style={{
            left: Math.min(window.innerWidth - 260, Math.max(12, heatTip.x)),
            top: Math.max(12, heatTip.y),
          }}
        >
          {heatTip.text}
        </div>
      )}

      {/* Welcome / Edit Name Modal */}
      {nameModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="prep-name-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-[#253041] bg-[#121821] p-6 text-[#e6edf3]">
            <h3 id="prep-name-modal-title" className="text-lg font-bold">
              {state.userName ? 'Edit Your Name' : 'Welcome to Prep Hub'}
            </h3>
            <p className="mt-1.5 text-xs text-[#8b949e]">
              Enter your name to track your solved problems, streaks, and leaderboard rank locally
              in this browser.
            </p>
            <form
              className="mt-4"
              onSubmit={(e) => {
                e.preventDefault();
                const cleaned = nameDraft.trim().slice(0, 40);
                if (!cleaned) return;
                persistState({ ...state, userName: cleaned });
                setNameModalOpen(false);
              }}
            >
              <input
                type="text"
                maxLength={40}
                required
                autoFocus
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                placeholder="e.g. Aarav / Priya"
                className="w-full rounded-lg border border-[#253041] bg-[#0b0f14] px-3 py-2 text-sm text-[#e6edf3] focus:border-[#22c55e] focus:outline-none"
              />
              <div className="mt-4 flex justify-end gap-2">
                {state.userName && (
                  <button
                    type="button"
                    onClick={() => setNameModalOpen(false)}
                    className="rounded-lg border border-[#253041] bg-[#18202c] px-4 py-2 text-xs font-semibold text-[#e6edf3]"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  className="rounded-lg bg-[#22c55e] px-4 py-2 text-xs font-bold text-[#052e16] hover:bg-[#16a34a]"
                >
                  Save Name
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Progress Confirmation Modal */}
      {resetModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="prep-reset-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-[#253041] bg-[#121821] p-6 text-[#e6edf3]">
            <h3 id="prep-reset-modal-title" className="text-lg font-bold">
              Reset All Progress?
            </h3>
            <p className="mt-1.5 text-xs text-[#8b949e]">
              This clears your solved problems, score, streaks, saved code, and activity history
              from localStorage. This cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                className="rounded-lg border border-[#253041] bg-[#18202c] px-4 py-2 text-xs font-semibold text-[#e6edf3]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  persistState(createFreshState(state.userName));
                  setRunOutcome(null);
                  setResetModalOpen(false);
                  setNotice('All progress has been reset.');
                }}
                className="rounded-lg border border-[#ef4444]/45 bg-[#ef4444]/20 px-4 py-2 text-xs font-semibold text-[#fca5a5] hover:bg-[#ef4444]/30"
              >
                Yes, Reset Everything
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
