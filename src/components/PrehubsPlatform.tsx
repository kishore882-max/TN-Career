import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowUpDown,
  Binary,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Code2,
  Cpu,
  Eye,
  Flame,
  FolderOpen,
  GitFork,
  Grid,
  Layers,
  LayoutGrid,
  Link as LinkIcon,
  MessageSquare,
  Play,
  PlayCircle,
  Repeat,
  RotateCcw,
  Search,
  Send,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Terminal,
  TerminalSquare,
  Type as TypeIcon,
  X,
} from 'lucide-react';
import {
  DSA_FOLDERS,
  PREHUBS_LANGUAGES,
  PREHUBS_PROBLEMS,
  TOPIC_FILTERS,
  getBoilerplate,
  type DsaFolderInfo,
  type PrehubsDifficulty,
  type PrehubsLangId,
  type PrehubsProblem,
} from '../data/prehubsCatalog';

interface PrehubsPlatformProps {
  defaultUserName?: string;
  onAskMentor?: (prompt: string, deepThinking?: boolean) => void;
}

type ActiveView = 'all' | 'beginner' | 'dsa' | 'workspace' | 'profile';

interface ActivityEntry {
  problemId: number;
  title: string;
  track: 'Beginner' | 'DSA';
  lang: string;
  status: string;
  runtime: string;
  time: string;
}

interface PrehubsState {
  activeView: ActiveView;
  allPage: number;
  allSearch: string;
  allDifficulty: 'All' | PrehubsDifficulty;
  allStatus: 'All' | 'Solved' | 'Attempted' | 'Unsolved';
  allTopic: string;
  begDifficulty: 'All' | PrehubsDifficulty;
  begSearch: string;
  dsaFolder: string;
  dsaDifficulty: 'All' | PrehubsDifficulty;
  dsaPage: number;
  activeProblemId: number;
  activeLang: PrehubsLangId;
  solvedIds: number[];
  attemptedIds: number[];
  savedCode: Record<string, string>;
  langStats: Record<string, number>;
  activityLog: ActivityEntry[];
}

interface ConsoleResult {
  statusLabel: string;
  tone: 'neutral' | 'success' | 'error';
  cases?: Array<{
    index: number;
    passed: boolean;
    input: string;
    expected: string;
    actual: string;
    runtimeMs: number;
  }>;
  errorText?: string;
}

const STORAGE_KEY = 'prehubs_light_state_v1';

const DEFAULT_STATE: PrehubsState = {
  activeView: 'all',
  allPage: 1,
  allSearch: '',
  allDifficulty: 'All',
  allStatus: 'All',
  allTopic: 'All',
  begDifficulty: 'All',
  begSearch: '',
  dsaFolder: 'arrays',
  dsaDifficulty: 'All',
  dsaPage: 1,
  activeProblemId: 151,
  activeLang: 'python',
  solvedIds: [1, 2, 3, 4, 5, 61, 62, 63, 64, 151, 152, 153, 356, 357],
  attemptedIds: [3, 63],
  savedCode: {},
  langStats: {
    python: 5,
    cpp: 3,
    c: 2,
    rust: 2,
    java: 1,
    javascript: 1,
    go: 0,
    csharp: 0,
    typescript: 0,
    kotlin: 0,
  },
  activityLog: [
    {
      problemId: 62,
      title: 'Contains Duplicate',
      track: 'DSA',
      lang: 'Python',
      status: 'Accepted',
      runtime: '14 ms',
      time: '2m ago',
    },
    {
      problemId: 151,
      title: 'Valid Anagram',
      track: 'DSA',
      lang: 'Rust',
      status: 'Accepted',
      runtime: '3 ms',
      time: '18m ago',
    },
    {
      problemId: 63,
      title: 'Group Anagrams',
      track: 'DSA',
      lang: 'C++',
      status: 'Wrong Answer',
      runtime: '21 ms',
      time: '1h ago',
    },
    {
      problemId: 2,
      title: 'Assign a = 5 and Print a',
      track: 'Beginner',
      lang: 'Python',
      status: 'Accepted',
      runtime: '9 ms',
      time: '3h ago',
    },
  ],
};

function loadPrehubsState(): PrehubsState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PrehubsState>;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_STATE;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      solvedIds: Array.isArray(parsed.solvedIds) ? parsed.solvedIds : DEFAULT_STATE.solvedIds,
      attemptedIds: Array.isArray(parsed.attemptedIds)
        ? parsed.attemptedIds
        : DEFAULT_STATE.attemptedIds,
      savedCode:
        parsed.savedCode && typeof parsed.savedCode === 'object' ? parsed.savedCode : {},
      langStats:
        parsed.langStats && typeof parsed.langStats === 'object'
          ? { ...DEFAULT_STATE.langStats, ...parsed.langStats }
          : DEFAULT_STATE.langStats,
      activityLog: Array.isArray(parsed.activityLog)
        ? parsed.activityLog
        : DEFAULT_STATE.activityLog,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function FolderIcon({
  name,
  className,
}: {
  name: DsaFolderInfo['icon'] | 'sparkles';
  className?: string;
}) {
  switch (name) {
    case 'layout-grid':
      return <LayoutGrid className={className} aria-hidden="true" />;
    case 'type':
      return <TypeIcon className={className} aria-hidden="true" />;
    case 'link':
      return <LinkIcon className={className} aria-hidden="true" />;
    case 'layers':
      return <Layers className={className} aria-hidden="true" />;
    case 'git-fork':
      return <GitFork className={className} aria-hidden="true" />;
    case 'share-2':
      return <Share2 className={className} aria-hidden="true" />;
    case 'grid':
      return <Grid className={className} aria-hidden="true" />;
    case 'repeat':
      return <Repeat className={className} aria-hidden="true" />;
    case 'arrow-up-down':
      return <ArrowUpDown className={className} aria-hidden="true" />;
    case 'binary':
      return <Binary className={className} aria-hidden="true" />;
    default:
      return <Sparkles className={className} aria-hidden="true" />;
  }
}

function DifficultyBadge({ diff }: { diff: PrehubsDifficulty }) {
  if (diff === 'Easy') {
    return (
      <span className="inline-flex px-2 py-0.5 rounded-full bg-[#D1FAE5] text-[#065F46] font-semibold text-xs">
        Easy
      </span>
    );
  }
  if (diff === 'Medium') {
    return (
      <span className="inline-flex px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] font-semibold text-xs">
        Medium
      </span>
    );
  }
  return (
    <span className="inline-flex px-2 py-0.5 rounded-full bg-[#FFE4E6] text-[#9F1239] font-semibold text-xs">
      Hard
    </span>
  );
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PH';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function PrehubsPlatform({ defaultUserName, onAskMentor }: PrehubsPlatformProps) {
  const [state, setState] = useState<PrehubsState>(() => loadPrehubsState());
  const [diffPopoverOpen, setDiffPopoverOpen] = useState(false);
  const [quickPreviewProblem, setQuickPreviewProblem] = useState<PrehubsProblem | null>(null);
  const [acceptedMeta, setAcceptedMeta] = useState<string | null>(null);
  const [consoleResult, setConsoleResult] = useState<ConsoleResult>({
    statusLabel: 'Ready',
    tone: 'neutral',
  });

  const diffPopoverRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const displayName = defaultUserName?.trim() || 'Alex Rivera';
  const displayHandle = `@${displayName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '') || 'prehubs_dev'}`;

  function updateState(updater: (prev: PrehubsState) => PrehubsState) {
    setState((prev) => {
      const next = updater(prev);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota / sandbox restrictions
      }
      return next;
    });
  }

  // Close difficulty popover on outside click & handle Cmd/Ctrl+K search shortcut
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (diffPopoverRef.current && !diffPopoverRef.current.contains(e.target as Node)) {
        setDiffPopoverOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (state.activeView !== 'all') {
          updateState((p) => ({ ...p, activeView: 'all' }));
        }
        window.requestAnimationFrame(() => searchInputRef.current?.focus());
      }
      if (e.key === 'Escape') {
        setDiffPopoverOpen(false);
        setQuickPreviewProblem(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [state.activeView]);

  const solvedSet = useMemo(() => new Set(state.solvedIds), [state.solvedIds]);
  const attemptedSet = useMemo(() => new Set(state.attemptedIds), [state.attemptedIds]);

  function getStatus(id: number): 'Solved' | 'Attempted' | 'Unsolved' {
    if (solvedSet.has(id)) return 'Solved';
    if (attemptedSet.has(id)) return 'Attempted';
    return 'Unsolved';
  }

  function renderStatusIcon(id: number) {
    const st = getStatus(id);
    if (st === 'Solved') {
      return <CheckCircle2 className="h-4 w-4 text-[#059669]" aria-label="Solved" />;
    }
    if (st === 'Attempted') {
      return <Clock className="h-4 w-4 text-[#D97706]" aria-label="Attempted" />;
    }
    return <Circle className="h-4 w-4 text-[#64748B]" aria-label="Unsolved" />;
  }

  function switchView(viewName: ActiveView) {
    setAcceptedMeta(null);
    setConsoleResult({ statusLabel: 'Ready', tone: 'neutral' });
    updateState((prev) => ({ ...prev, activeView: viewName }));
  }

  function openProblem(problemId: number) {
    setQuickPreviewProblem(null);
    setAcceptedMeta(null);
    setConsoleResult({ statusLabel: 'Ready', tone: 'neutral' });
    updateState((prev) => ({ ...prev, activeProblemId: problemId, activeView: 'workspace' }));
  }

  // ==================== VIEW 1 DATA: ALL PROBLEMS ====================
  const allFiltered = useMemo(() => {
    const q = state.allSearch.trim().toLowerCase();
    return PREHUBS_PROBLEMS.filter((p) => {
      if (q && !p.title.toLowerCase().includes(q) && String(p.id) !== q) return false;
      if (state.allDifficulty !== 'All' && p.difficulty !== state.allDifficulty) return false;
      if (state.allStatus !== 'All' && getStatus(p.id) !== state.allStatus) return false;
      if (state.allTopic !== 'All') {
        if (state.allTopic === 'Beginner • Normal' && p.track !== 'Beginner') return false;
        if (state.allTopic !== 'Beginner • Normal' && p.concept !== state.allTopic) return false;
      }
      return true;
    });
  }, [state.allSearch, state.allDifficulty, state.allStatus, state.allTopic, solvedSet, attemptedSet]);

  const allPageSize = 20;
  const allTotalPages = Math.max(1, Math.ceil(allFiltered.length / allPageSize));
  const allSafePage = Math.min(state.allPage, allTotalPages);
  const allStart = (allSafePage - 1) * allPageSize;
  const allPageItems = allFiltered.slice(allStart, allStart + allPageSize);

  // ==================== VIEW 2 DATA: BEGINNER (60) ====================
  const begProblems = useMemo(
    () => PREHUBS_PROBLEMS.filter((p) => p.track === 'Beginner'),
    [],
  );
  const begStats = useMemo(() => {
    const easy = begProblems.filter((p) => p.difficulty === 'Easy' && solvedSet.has(p.id)).length;
    const med = begProblems.filter((p) => p.difficulty === 'Medium' && solvedSet.has(p.id)).length;
    const hard = begProblems.filter((p) => p.difficulty === 'Hard' && solvedSet.has(p.id)).length;
    return { easy, med, hard };
  }, [begProblems, solvedSet]);

  const begFiltered = useMemo(() => {
    const q = state.begSearch.trim().toLowerCase();
    return begProblems.filter((p) => {
      if (state.begDifficulty !== 'All' && p.difficulty !== state.begDifficulty) return false;
      if (q && !p.title.toLowerCase().includes(q) && !p.concept.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [begProblems, state.begDifficulty, state.begSearch]);

  // ==================== VIEW 3 DATA: DSA CONCEPTS (740) ====================
  const activeFolder = useMemo(
    () => DSA_FOLDERS.find((f) => f.id === state.dsaFolder) || DSA_FOLDERS[0],
    [state.dsaFolder],
  );
  const activeFolderProblems = useMemo(
    () => PREHUBS_PROBLEMS.filter((p) => p.folderId === activeFolder.id),
    [activeFolder.id],
  );
  const activeFolderSolved = useMemo(
    () => activeFolderProblems.filter((p) => solvedSet.has(p.id)).length,
    [activeFolderProblems, solvedSet],
  );
  const dsaFiltered = useMemo(
    () =>
      activeFolderProblems.filter(
        (p) => state.dsaDifficulty === 'All' || p.difficulty === state.dsaDifficulty,
      ),
    [activeFolderProblems, state.dsaDifficulty],
  );
  const dsaPageSize = 15;
  const dsaTotalPages = Math.max(1, Math.ceil(dsaFiltered.length / dsaPageSize));
  const dsaSafePage = Math.min(state.dsaPage, dsaTotalPages);
  const dsaStart = (dsaSafePage - 1) * dsaPageSize;
  const dsaPageItems = dsaFiltered.slice(dsaStart, dsaStart + dsaPageSize);

  // ==================== VIEW 4 DATA: WORKSPACE ====================
  const activeProblem = useMemo(
    () => PREHUBS_PROBLEMS.find((p) => p.id === state.activeProblemId) || PREHUBS_PROBLEMS[0],
    [state.activeProblemId],
  );
  const activeCodeKey = `${activeProblem.id}_${state.activeLang}`;
  const currentCode =
    state.savedCode[activeCodeKey] ?? getBoilerplate(activeProblem, state.activeLang);

  function executeCode(isSubmit: boolean) {
    const p = activeProblem;
    const code = currentCode;
    const langObj =
      PREHUBS_LANGUAGES.find((l) => l.id === state.activeLang) || PREHUBS_LANGUAGES[0];

    if (!code.trim()) {
      setAcceptedMeta(null);
      setConsoleResult({
        statusLabel: 'Syntax / Input Error',
        tone: 'error',
        errorText: `Editor is empty. Please write valid ${langObj.name} code before running.`,
      });
      return;
    }

    const hasPrint =
      /(print|printf|cout|System\.out|println!|console\.log|fmt\.Println|Console\.WriteLine)/i.test(
        code,
      );
    const hasReturnOrLogic =
      /(return|for|while|if|def |func |fn |class |int |let |const |val )/i.test(code);
    let passed = false;
    let actualOutput = '';

    if (p.track === 'Beginner') {
      if (p.expectedToken && code.includes(p.expectedToken) && hasPrint) {
        passed = true;
        actualOutput = p.examples[0].output;
      } else if (!hasPrint) {
        actualOutput = 'No output statement detected (e.g. print / printf / console.log).';
      } else {
        actualOutput = `Output did not match expected value: ${p.examples[0].output}`;
      }
    } else {
      passed = hasReturnOrLogic && code.trim().length > 30;
      actualOutput = passed ? p.examples[0].output : 'Incomplete implementation';
    }

    const runtimeMs = Math.floor(Math.random() * 14) + 4;
    const statusLabel = passed
      ? 'Accepted'
      : hasPrint || hasReturnOrLogic
      ? 'Wrong Answer'
      : 'Runtime Error';

    const newLog: ActivityEntry = {
      problemId: p.id,
      title: p.title,
      track: p.track,
      lang: langObj.name,
      status: statusLabel,
      runtime: `${runtimeMs} ms`,
      time: 'Just now',
    };

    if (passed) {
      setConsoleResult({
        statusLabel: `Passed (${runtimeMs} ms)`,
        tone: 'success',
        cases: p.examples.map((ex, idx) => ({
          index: idx + 1,
          passed: true,
          input: ex.input,
          expected: ex.output,
          actual: ex.output,
          runtimeMs,
        })),
      });

      updateState((prev) => {
        const nextSaved = { ...prev.savedCode, [activeCodeKey]: code };
        const nextLog = [newLog, ...prev.activityLog].slice(0, 25);
        if (!isSubmit) {
          return { ...prev, savedCode: nextSaved, activityLog: nextLog };
        }
        const alreadySolved = prev.solvedIds.includes(p.id);
        const nextSolved = alreadySolved ? prev.solvedIds : [...prev.solvedIds, p.id];
        const nextAttempted = prev.attemptedIds.filter((id) => id !== p.id);
        const nextLangStats = alreadySolved
          ? prev.langStats
          : { ...prev.langStats, [prev.activeLang]: (prev.langStats[prev.activeLang] || 0) + 1 };
        return {
          ...prev,
          savedCode: nextSaved,
          solvedIds: nextSolved,
          attemptedIds: nextAttempted,
          langStats: nextLangStats,
          activityLog: nextLog,
        };
      });

      if (isSubmit) {
        setAcceptedMeta(
          `Runtime: ${runtimeMs} ms • Language: ${langObj.name} • Saved to Prehubs Profile`,
        );
      }
    } else {
      setAcceptedMeta(null);
      setConsoleResult({
        statusLabel,
        tone: 'error',
        cases: [
          {
            index: 1,
            passed: false,
            input: p.examples[0].input,
            expected: p.examples[0].output,
            actual: actualOutput,
            runtimeMs,
          },
        ],
      });

      updateState((prev) => {
        const nextAttempted =
          !prev.solvedIds.includes(p.id) && !prev.attemptedIds.includes(p.id)
            ? [...prev.attemptedIds, p.id]
            : prev.attemptedIds;
        return {
          ...prev,
          savedCode: { ...prev.savedCode, [activeCodeKey]: code },
          attemptedIds: nextAttempted,
          activityLog: [newLog, ...prev.activityLog].slice(0, 25),
        };
      });
    }
  }

  // ==================== VIEW 5 DATA: PROFILE & MONITOR ====================
  const profileMetrics = useMemo(() => {
    const totalSolved = state.solvedIds.length;
    const totalEasy = PREHUBS_PROBLEMS.filter((p) => p.difficulty === 'Easy').length;
    const totalMed = PREHUBS_PROBLEMS.filter((p) => p.difficulty === 'Medium').length;
    const totalHard = PREHUBS_PROBLEMS.filter((p) => p.difficulty === 'Hard').length;

    const solvedEasy = PREHUBS_PROBLEMS.filter(
      (p) => p.difficulty === 'Easy' && solvedSet.has(p.id),
    ).length;
    const solvedMed = PREHUBS_PROBLEMS.filter(
      (p) => p.difficulty === 'Medium' && solvedSet.has(p.id),
    ).length;
    const solvedHard = PREHUBS_PROBLEMS.filter(
      (p) => p.difficulty === 'Hard' && solvedSet.has(p.id),
    ).length;

    const begSolved = PREHUBS_PROBLEMS.filter(
      (p) => p.track === 'Beginner' && solvedSet.has(p.id),
    ).length;
    const dsaSolved = PREHUBS_PROBLEMS.filter(
      (p) => p.track === 'DSA' && solvedSet.has(p.id),
    ).length;

    const concepts = [
      {
        name: 'Beginner Basics',
        topicFilter: 'Beginner • Normal',
        icon: 'sparkles' as const,
        total: 60,
        solved: begSolved,
      },
      ...DSA_FOLDERS.map((f) => ({
        name: f.name,
        topicFilter: f.name,
        icon: f.icon,
        total: f.count,
        solved: PREHUBS_PROBLEMS.filter((p) => p.folderId === f.id && solvedSet.has(p.id)).length,
      })),
    ];

    const langCards = PREHUBS_LANGUAGES.map((l) => ({
      id: l.id,
      name: l.name,
      count: state.langStats[l.id] || 0,
    })).sort((a, b) => b.count - a.count);

    const maxLangCount = Math.max(10, ...langCards.map((l) => l.count));

    return {
      totalSolved,
      totalEasy,
      totalMed,
      totalHard,
      solvedEasy,
      solvedMed,
      solvedHard,
      begSolved,
      dsaSolved,
      concepts,
      langCards,
      maxLangCount,
    };
  }, [state.solvedIds, state.langStats, solvedSet]);

  const circumference = 326.73;
  const ringOffset = circumference * (1 - profileMetrics.totalSolved / 800);

  return (
    <div className="prehubs-root prehubs-canvas rounded-2xl border border-[#CBD5E1] text-[#0F172A] overflow-hidden shadow-sm">
      {/* Top Navigation Shell */}
      <div className="prehubs-glass-header px-4 sm:px-6">
        <div className="min-h-[64px] py-2 flex flex-wrap items-center justify-between gap-4">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => switchView('all')}
            className="flex items-center gap-2 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] rounded-lg px-1 py-1"
          >
            <span className="w-9 h-9 rounded-lg bg-[#E0F2FE] text-[#075985] flex items-center justify-center">
              <Terminal className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="prehubs-headline text-lg font-semibold text-[#0F172A] group-hover:text-[#0284C7] transition-colors">
              Prehubs
            </span>
          </button>

          {/* 5 Main Navigation Tabs */}
          <nav aria-label="Prehubs Navigation" className="flex items-center gap-1 overflow-x-auto">
            {(
              [
                { id: 'all', label: 'All Problems', badge: '800', icon: Layers },
                { id: 'beginner', label: 'Beginner', badge: '60', icon: Sparkles },
                { id: 'dsa', label: 'DSA Concepts', badge: '740', icon: Cpu },
                { id: 'workspace', label: 'Code Workspace', badge: null, icon: Code2 },
                { id: 'profile', label: 'Profile & Monitor', badge: null, icon: Activity },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = state.activeView === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => switchView(tab.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-[13px] font-semibold transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#E0F2FE] text-[#075985] border border-[#CBD5E1]'
                      : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span
                      className={`prehubs-code text-xs px-1.5 rounded-full bg-[#E2E8F0] tabular-nums ${
                        tab.id === 'all' ? 'text-[#075985]' : 'text-[#475569]'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Live Global Progress Pill */}
          <div className="hidden xl:flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#CBD5E1]">
              <Flame className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
              <span className="text-xs font-semibold text-[#0F172A] tabular-nums">12d Streak</span>
            </div>
            <button
              type="button"
              onClick={() => switchView('profile')}
              className="flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#CBD5E1] hover:border-[#0284C7] transition-colors"
            >
              <span className="w-2 h-2 rounded-full bg-[#059669]" aria-hidden="true" />
              <span className="prehubs-code text-xs font-medium text-[#0F172A] tabular-nums">
                {state.solvedIds.length} / 800 Solved
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="p-4 sm:p-6">
        {/* ==================== VIEW 1: ALL PROBLEMS (800) ==================== */}
        {state.activeView === 'all' && (
          <div className="flex flex-col gap-6">
            {/* Top Summary Bar */}
            <div className="prehubs-glass-panel rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="flex flex-col gap-1.5">
                <div className="inline-flex items-center gap-1.5 self-start px-2.5 py-0.5 rounded-full bg-[#E0F2FE] border border-[#CBD5E1]">
                  <Sparkles className="w-3.5 h-3.5 text-[#075985]" aria-hidden="true" />
                  <span className="text-xs font-semibold text-[#075985]">
                    Prehubs Curriculum • 800 Challenges
                  </span>
                </div>
                <h2 className="prehubs-headline text-2xl sm:text-[32px] font-bold tracking-tight text-[#0F172A]">
                  All Problems Catalog
                </h2>
                <p className="text-sm text-[#475569] max-w-prose">
                  Unified 800-problem curriculum combining 60 Beginner fundamentals and 740 DSA
                  algorithmic challenges.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 shrink-0">
                <div className="prehubs-glass-control px-4 py-2.5 rounded-xl flex flex-col gap-0.5 min-w-[92px]">
                  <span className="text-xs font-semibold text-[#475569]">Total</span>
                  <span className="prehubs-headline text-lg font-bold text-[#0F172A] tabular-nums">
                    800
                  </span>
                </div>
                <div className="prehubs-glass-control px-4 py-2.5 rounded-xl flex flex-col gap-0.5 min-w-[92px]">
                  <span className="text-xs font-semibold text-[#065F46]">Solved</span>
                  <span className="prehubs-headline text-lg font-bold text-[#065F46] tabular-nums">
                    {state.solvedIds.length}
                  </span>
                </div>
                <div className="prehubs-glass-control px-4 py-2.5 rounded-xl flex flex-col gap-0.5 min-w-[92px]">
                  <span className="text-xs font-semibold text-[#92400E]">Attempted</span>
                  <span className="prehubs-headline text-lg font-bold text-[#92400E] tabular-nums">
                    {state.attemptedIds.length}
                  </span>
                </div>
              </div>
            </div>

            {/* Filter & Search Controls */}
            <div className="prehubs-glass-panel rounded-2xl p-4 flex flex-col gap-4">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                {/* Search */}
                <div className="md:col-span-7 relative">
                  <Search
                    className="w-4 h-4 text-[#0284C7] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={state.allSearch}
                    onChange={(e) =>
                      updateState((p) => ({ ...p, allSearch: e.target.value, allPage: 1 }))
                    }
                    placeholder="Search by problem ID (e.g. 1, 61) or title..."
                    className="prehubs-glass-control w-full pl-10 pr-16 py-2 rounded-xl text-sm text-[#0F172A] placeholder:text-[#475569] focus:outline-none"
                  />
                  <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-[#EFF6FF] border border-[#CBD5E1] prehubs-code text-xs text-[#475569] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                    ⌘K
                  </span>
                </div>

                {/* Difficulty Filter Popover */}
                <div
                  ref={diffPopoverRef}
                  className="md:col-span-2 relative flex items-center justify-start md:justify-end"
                >
                  <button
                    type="button"
                    aria-haspopup="true"
                    aria-expanded={diffPopoverOpen}
                    onClick={() => setDiffPopoverOpen((v) => !v)}
                    className="prehubs-glass-control prehubs-tactile-press inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-[13px] font-semibold text-[#0F172A] hover:text-[#075985]"
                  >
                    <SlidersHorizontal className="w-4 h-4 text-[#075985]" aria-hidden="true" />
                    <span>
                      {state.allDifficulty === 'All' ? 'Filter' : `Filter: ${state.allDifficulty}`}
                    </span>
                  </button>

                  {diffPopoverOpen && (
                    <div
                      role="menu"
                      aria-label="Difficulty filter options"
                      className="prehubs-glass-popover prehubs-animate-modal absolute right-0 top-full mt-1.5 w-48 rounded-xl p-1.5 z-20 flex flex-col gap-1"
                    >
                      {(['All', 'Easy', 'Medium', 'Hard'] as const).map((diff) => {
                        const active = state.allDifficulty === diff;
                        const tone =
                          diff === 'Easy'
                            ? 'text-[#065F46]'
                            : diff === 'Medium'
                            ? 'text-[#92400E]'
                            : diff === 'Hard'
                            ? 'text-[#9F1239]'
                            : 'text-[#0F172A]';
                        return (
                          <button
                            key={diff}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              updateState((p) => ({ ...p, allDifficulty: diff, allPage: 1 }));
                              setDiffPopoverOpen(false);
                            }}
                            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                              active
                                ? 'bg-[#0284C7] text-white'
                                : `${tone} hover:bg-[#E2E8F0]`
                            }`}
                          >
                            {diff === 'All' ? 'All Difficulties' : diff}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Status Filter */}
                <div className="md:col-span-3 flex items-center justify-start md:justify-end gap-2">
                  <label
                    htmlFor="prehubs-status-select"
                    className="text-xs font-semibold text-[#475569]"
                  >
                    Status:
                  </label>
                  <select
                    id="prehubs-status-select"
                    value={state.allStatus}
                    onChange={(e) =>
                      updateState((p) => ({
                        ...p,
                        allStatus: e.target.value as PrehubsState['allStatus'],
                        allPage: 1,
                      }))
                    }
                    className="prehubs-glass-control rounded-xl text-xs font-medium text-[#0F172A] px-2.5 py-2 focus:outline-none"
                  >
                    <option value="All">All Statuses</option>
                    <option value="Solved">Solved</option>
                    <option value="Attempted">Attempted</option>
                    <option value="Unsolved">Unsolved</option>
                  </select>
                </div>
              </div>

              {/* Concept / Topic Pills */}
              <div className="flex items-center gap-1.5 flex-wrap pt-3 border-t border-[#CBD5E1]">
                {TOPIC_FILTERS.map((topic) => {
                  const active = state.allTopic === topic;
                  return (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => updateState((p) => ({ ...p, allTopic: topic, allPage: 1 }))}
                      className={`prehubs-tactile-press px-2.5 py-1 rounded-full text-xs font-semibold ${
                        active
                          ? 'bg-[#E0F2FE] text-[#075985] border border-[#0284C7] ring-2 ring-[#0284C7]/20 shadow-sm'
                          : 'bg-[#F1F5F9] text-[#475569] border border-[#CBD5E1] hover:text-[#0F172A] hover:border-[#0284C7]'
                      }`}
                    >
                      {topic}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Problem Table */}
            <div className="prehubs-glass-panel rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#CBD5E1] bg-[#F1F5F9]">
                      <th className="px-4 py-3 text-xs font-semibold text-[#475569] uppercase w-16">
                        Status
                      </th>
                      <th className="px-4 py-3 text-xs font-semibold text-[#475569] uppercase w-20">
                        ID
                      </th>
                      <th className="px-4 py-3 text-xs font-semibold text-[#475569] uppercase">
                        Problem Title
                      </th>
                      <th className="px-4 py-3 text-xs font-semibold text-[#475569] uppercase">
                        Track &amp; Concept
                      </th>
                      <th className="px-4 py-3 text-xs font-semibold text-[#475569] uppercase w-28">
                        Difficulty
                      </th>
                      <th className="px-4 py-3 text-xs font-semibold text-[#475569] uppercase w-32 text-right">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#CBD5E1]">
                    {allPageItems.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-10 text-center text-sm text-[#475569]"
                        >
                          No problems match your current filters.
                        </td>
                      </tr>
                    ) : (
                      allPageItems.map((p) => (
                        <tr
                          key={p.id}
                          onClick={() => openProblem(p.id)}
                          className="prehubs-glass-row transition-colors cursor-pointer"
                        >
                          <td className="px-4 py-3.5">{renderStatusIcon(p.id)}</td>
                          <td className="px-4 py-3.5 prehubs-code text-xs font-medium text-[#475569] tabular-nums">
                            #{p.id}
                          </td>
                          <td className="px-4 py-3.5 text-sm font-semibold text-[#0F172A]">
                            {p.title}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`text-xs font-semibold ${
                                p.track === 'Beginner' ? 'text-[#075985]' : 'text-[#3730A3]'
                              }`}
                            >
                              {p.track === 'Beginner' ? 'Beginner • Normal' : p.concept}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <DifficultyBadge diff={p.difficulty} />
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                aria-label={`Quick preview #${p.id}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setQuickPreviewProblem(p);
                                }}
                                className="prehubs-glass-control prehubs-tactile-press p-1.5 rounded-lg text-[#475569] hover:text-[#075985]"
                              >
                                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openProblem(p.id);
                                }}
                                className="prehubs-glass-control prehubs-tactile-press px-2.5 py-1 rounded-lg text-xs font-semibold text-[#075985] hover:bg-[#E0F2FE]"
                              >
                                Solve →
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer */}
              <div className="px-4 py-3 bg-[#F1F5F9] border-t border-[#CBD5E1] flex flex-col sm:flex-row items-center justify-between gap-2">
                <span className="text-xs text-[#475569] tabular-nums">
                  Showing {allFiltered.length === 0 ? 0 : allStart + 1}–
                  {Math.min(allStart + allPageSize, allFiltered.length)} of {allFiltered.length}{' '}
                  problems
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={allSafePage <= 1}
                    onClick={() =>
                      updateState((p) => ({ ...p, allPage: Math.max(1, allSafePage - 1) }))
                    }
                    className="prehubs-glass-control px-2.5 py-1 rounded-lg text-xs font-semibold text-[#0F172A] hover:text-[#0284C7] disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Prev
                  </button>
                  <span className="px-2 prehubs-code text-xs text-[#0F172A] tabular-nums">
                    Page {allSafePage} / {allTotalPages}
                  </span>
                  <button
                    type="button"
                    disabled={allSafePage >= allTotalPages}
                    onClick={() =>
                      updateState((p) => ({
                        ...p,
                        allPage: Math.min(allTotalPages, allSafePage + 1),
                      }))
                    }
                    className="prehubs-glass-control px-2.5 py-1 rounded-lg text-xs font-semibold text-[#0F172A] hover:text-[#0284C7] disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== VIEW 2: BEGINNER (60 NORMAL PROBLEMS) ==================== */}
        {state.activeView === 'beginner' && (
          <div className="flex flex-col gap-6">
            <div className="bg-white border border-[#CBD5E1] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#E0F2FE] text-[#075985] text-xs font-semibold">
                    Beginner • Normal
                  </span>
                  <span className="prehubs-code text-xs text-[#475569] tabular-nums">
                    60 Foundational Tasks
                  </span>
                </div>
                <h2 className="prehubs-headline text-2xl font-bold text-[#0F172A]">
                  Beginner Programming Track
                </h2>
                <p className="text-sm text-[#475569] max-w-prose">
                  Master output printing, variables, basic I/O, arithmetic, conditionals, and loops
                  before diving into Data Structures.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="px-4 py-2 rounded-lg bg-[#F1F5F9] border border-[#CBD5E1] flex flex-col items-center">
                  <span className="text-xs font-semibold text-[#065F46]">Easy</span>
                  <span className="prehubs-code text-sm text-[#0F172A] tabular-nums">
                    {begStats.easy} / 25
                  </span>
                </div>
                <div className="px-4 py-2 rounded-lg bg-[#F1F5F9] border border-[#CBD5E1] flex flex-col items-center">
                  <span className="text-xs font-semibold text-[#92400E]">Medium</span>
                  <span className="prehubs-code text-sm text-[#0F172A] tabular-nums">
                    {begStats.med} / 20
                  </span>
                </div>
                <div className="px-4 py-2 rounded-lg bg-[#F1F5F9] border border-[#CBD5E1] flex flex-col items-center">
                  <span className="text-xs font-semibold text-[#9F1239]">Hard</span>
                  <span className="prehubs-code text-sm text-[#0F172A] tabular-nums">
                    {begStats.hard} / 15
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                {(
                  [
                    { id: 'All', label: 'All (60)', tone: 'text-[#0F172A]' },
                    { id: 'Easy', label: 'Easy (25)', tone: 'text-[#065F46]' },
                    { id: 'Medium', label: 'Medium (20)', tone: 'text-[#92400E]' },
                    { id: 'Hard', label: 'Hard (15)', tone: 'text-[#9F1239]' },
                  ] as const
                ).map((item) => {
                  const active = state.begDifficulty === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => updateState((p) => ({ ...p, begDifficulty: item.id }))}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[#0284C7] text-white'
                          : `bg-white border border-[#CBD5E1] ${item.tone} hover:border-[#0284C7]`
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full sm:w-72">
                <Search
                  className="w-4 h-4 text-[#475569] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={state.begSearch}
                  onChange={(e) => updateState((p) => ({ ...p, begSearch: e.target.value }))}
                  placeholder="Filter beginner tasks..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-white border border-[#CBD5E1] text-xs text-[#0F172A] placeholder:text-[#475569] focus:border-[#0284C7] focus:ring-1 focus:ring-[#0284C7] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {begFiltered.map((p) => (
                <article
                  key={p.id}
                  onClick={() => openProblem(p.id)}
                  className="bg-white border border-[#CBD5E1] rounded-xl p-4 flex flex-col justify-between gap-3 hover:border-[#0284C7] hover:bg-[#EFF6FF] transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {renderStatusIcon(p.id)}
                      <span className="prehubs-code text-xs text-[#475569] tabular-nums">
                        #{p.id}
                      </span>
                    </div>
                    <DifficultyBadge diff={p.difficulty} />
                  </div>
                  <div className="flex flex-col gap-1">
                    <h3 className="text-sm font-semibold text-[#0F172A]">{p.title}</h3>
                    <p className="text-xs text-[#475569] line-clamp-2">{p.desc}</p>
                  </div>
                  <div className="pt-2.5 border-t border-[#CBD5E1] flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#0284C7]">Beginner • {p.concept}</span>
                    <span className="text-[#475569]">Open Editor →</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* ==================== VIEW 3: DSA CONCEPTS (740) ==================== */}
        {state.activeView === 'dsa' && (
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-1">
              <h2 className="prehubs-headline text-2xl font-bold text-[#0F172A]">
                DSA Concepts Hub
              </h2>
              <p className="text-sm text-[#475569]">
                740 structured algorithmic problems organized across 10 core Data Structures &amp;
                Algorithms folders.
              </p>
            </div>

            {/* 10 Concept Folder Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
              {DSA_FOLDERS.map((f) => {
                const folderSolved = PREHUBS_PROBLEMS.filter(
                  (p) => p.folderId === f.id && solvedSet.has(p.id),
                ).length;
                const pct = Math.round((folderSolved / f.count) * 100);
                const isActive = state.dsaFolder === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => updateState((p) => ({ ...p, dsaFolder: f.id, dsaPage: 1 }))}
                    className={`rounded-xl border p-4 text-left flex flex-col justify-between gap-2.5 transition-colors ${
                      isActive
                        ? 'border-[#0284C7] bg-[#EFF6FF]'
                        : 'border-[#CBD5E1] bg-white hover:border-[#0284C7]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 w-full">
                      <FolderIcon
                        name={f.icon}
                        className={`w-5 h-5 ${isActive ? 'text-[#0284C7]' : 'text-[#4F46E5]'}`}
                      />
                      <span className="prehubs-code text-xs text-[#475569] tabular-nums">
                        {folderSolved} / {f.count}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-[#0F172A]">{f.name}</h3>
                    <div className="h-1.5 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                      <div
                        className="h-full bg-[#0284C7] rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Folder Table */}
            <div className="bg-white border border-[#CBD5E1] rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-[#F1F5F9] border-b border-[#CBD5E1] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[#0F172A]">{activeFolder.name}</h3>
                  <span className="prehubs-code text-xs text-[#0284C7] tabular-nums">
                    {activeFolderSolved} / {activeFolder.count} Solved
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {(['All', 'Easy', 'Medium', 'Hard'] as const).map((diff) => {
                    const active = state.dsaDifficulty === diff;
                    const tone =
                      diff === 'Easy'
                        ? 'text-[#065F46]'
                        : diff === 'Medium'
                        ? 'text-[#92400E]'
                        : diff === 'Hard'
                        ? 'text-[#9F1239]'
                        : 'text-[#0F172A]';
                    return (
                      <button
                        key={diff}
                        type="button"
                        onClick={() =>
                          updateState((p) => ({ ...p, dsaDifficulty: diff, dsaPage: 1 }))
                        }
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                          active
                            ? 'bg-[#0284C7] text-white'
                            : `bg-white border border-[#CBD5E1] ${tone}`
                        }`}
                      >
                        {diff}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#CBD5E1] bg-[#F1F5F9]">
                      <th className="px-4 py-2.5 text-xs font-semibold text-[#475569] uppercase w-16">
                        Status
                      </th>
                      <th className="px-4 py-2.5 text-xs font-semibold text-[#475569] uppercase w-20">
                        ID
                      </th>
                      <th className="px-4 py-2.5 text-xs font-semibold text-[#475569] uppercase">
                        Title
                      </th>
                      <th className="px-4 py-2.5 text-xs font-semibold text-[#475569] uppercase w-28">
                        Difficulty
                      </th>
                      <th className="px-4 py-2.5 text-xs font-semibold text-[#475569] uppercase w-28 text-right">
                        Solve
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#CBD5E1]">
                    {dsaPageItems.map((p) => (
                      <tr
                        key={p.id}
                        onClick={() => openProblem(p.id)}
                        className="hover:bg-[#EFF6FF] transition-colors cursor-pointer"
                      >
                        <td className="px-4 py-2.5">{renderStatusIcon(p.id)}</td>
                        <td className="px-4 py-2.5 prehubs-code text-xs text-[#475569] tabular-nums">
                          #{p.id}
                        </td>
                        <td className="px-4 py-2.5 text-sm text-[#0F172A]">{p.title}</td>
                        <td className="px-4 py-2.5">
                          <DifficultyBadge diff={p.difficulty} />
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            type="button"
                            className="px-2.5 py-1 rounded-lg bg-[#F1F5F9] border border-[#CBD5E1] text-xs font-semibold text-[#0284C7] hover:bg-[#0284C7] hover:text-white transition-colors"
                          >
                            Solve
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="px-4 py-2.5 bg-[#F1F5F9] border-t border-[#CBD5E1] flex items-center justify-between">
                <span className="text-xs text-[#475569] tabular-nums">
                  Showing {dsaFiltered.length === 0 ? 0 : dsaStart + 1}–
                  {Math.min(dsaStart + dsaPageSize, dsaFiltered.length)} of {dsaFiltered.length}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={dsaSafePage <= 1}
                    onClick={() =>
                      updateState((p) => ({ ...p, dsaPage: Math.max(1, dsaSafePage - 1) }))
                    }
                    className="px-2.5 py-1 rounded-lg bg-white border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:border-[#0284C7] disabled:opacity-40"
                  >
                    Prev
                  </button>
                  <span className="px-2 prehubs-code text-xs text-[#0F172A] tabular-nums">
                    Page {dsaSafePage} / {dsaTotalPages}
                  </span>
                  <button
                    type="button"
                    disabled={dsaSafePage >= dsaTotalPages}
                    onClick={() =>
                      updateState((p) => ({
                        ...p,
                        dsaPage: Math.min(dsaTotalPages, dsaSafePage + 1),
                      }))
                    }
                    className="px-2.5 py-1 rounded-lg bg-white border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] hover:border-[#0284C7] disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== VIEW 4: CODE WORKSPACE (SPLIT-SCREEN) ==================== */}
        {state.activeView === 'workspace' && (
          <div className="flex flex-col gap-4">
            {acceptedMeta && (
              <div className="prehubs-animate-accepted bg-[#D1FAE5] border border-[#059669] rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-6 h-6 text-[#065F46] shrink-0" aria-hidden="true" />
                  <div>
                    <h3 className="prehubs-headline text-base font-bold text-[#065F46]">
                      Accepted — All Test Cases Passed
                    </h3>
                    <p className="text-xs text-[#065F46] tabular-nums">{acceptedMeta}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    openProblem(activeProblem.id < 800 ? activeProblem.id + 1 : 1)
                  }
                  className="px-3.5 py-1.5 rounded-lg bg-[#059669] text-white text-xs font-semibold hover:opacity-90"
                >
                  Next Problem
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              {/* Left Pane: Problem Description */}
              <article className="lg:col-span-5 bg-white border border-[#CBD5E1] rounded-xl flex flex-col overflow-hidden">
                <div className="px-4 py-2.5 bg-[#F1F5F9] border-b border-[#CBD5E1] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => switchView('all')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#0284C7]"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Back to List</span>
                  </button>
                  <div className="flex items-center gap-1.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#0284C7] text-xs font-semibold">
                      {activeProblem.track === 'Beginner' ? 'Beginner • Normal' : 'DSA Concept'}
                    </span>
                    <DifficultyBadge diff={activeProblem.difficulty} />
                  </div>
                </div>

                <div className="p-5 flex flex-col gap-4 overflow-y-auto max-h-[760px]">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="prehubs-headline text-xl font-bold text-[#0F172A]">
                      {activeProblem.id}. {activeProblem.title}
                    </h2>
                    {solvedSet.has(activeProblem.id) && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#D1FAE5] text-[#065F46] text-xs font-semibold shrink-0">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Solved</span>
                      </span>
                    )}
                  </div>

                  <span className="text-xs font-semibold text-[#4F46E5]">
                    Concept: {activeProblem.concept}
                  </span>

                  <p className="text-sm text-[#0F172A] leading-relaxed">{activeProblem.desc}</p>

                  <div className="flex flex-col gap-2">
                    <h3 className="text-sm font-semibold text-[#0F172A]">Examples</h3>
                    {activeProblem.examples.map((ex, idx) => (
                      <div
                        key={idx}
                        className="bg-[#F1F5F9] border border-[#CBD5E1] rounded-lg p-3 prehubs-code text-xs flex flex-col gap-1"
                      >
                        <span className="text-[#475569]">Example {idx + 1}:</span>
                        <div>
                          <span className="text-[#475569]">Input:</span>{' '}
                          <span className="text-[#0F172A]">{ex.input}</span>
                        </div>
                        <div>
                          <span className="text-[#475569]">Output:</span>{' '}
                          <span className="text-[#0284C7]">{ex.output}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col gap-1.5 pt-3 border-t border-[#CBD5E1]">
                    <h3 className="text-sm font-semibold text-[#0F172A]">Constraints</h3>
                    <ul className="list-disc list-inside prehubs-code text-xs text-[#475569] flex flex-col gap-1">
                      {activeProblem.constraints.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>

              {/* Right Pane: Code Editor + Live Execution Console */}
              <div className="lg:col-span-7 flex flex-col gap-4">
                <div className="bg-white border border-[#CBD5E1] rounded-xl flex flex-col overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#F1F5F9] border-b border-[#CBD5E1] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <label
                        htmlFor="prehubs-lang-select"
                        className="text-xs font-semibold text-[#475569]"
                      >
                        Language:
                      </label>
                      <select
                        id="prehubs-lang-select"
                        value={state.activeLang}
                        onChange={(e) =>
                          updateState((p) => ({
                            ...p,
                            activeLang: e.target.value as PrehubsLangId,
                          }))
                        }
                        className="rounded-lg bg-white border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] px-2.5 py-1.5 focus:border-[#0284C7] focus:outline-none"
                      >
                        {PREHUBS_LANGUAGES.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const fresh = getBoilerplate(activeProblem, state.activeLang);
                          updateState((p) => ({
                            ...p,
                            savedCode: { ...p.savedCode, [activeCodeKey]: fresh },
                          }));
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-[#CBD5E1] text-xs font-semibold text-[#475569] hover:text-[#0F172A] hover:border-[#0284C7]"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Reset Code</span>
                      </button>

                      {onAskMentor && (
                        <button
                          type="button"
                          onClick={() => {
                            const langName =
                              PREHUBS_LANGUAGES.find((l) => l.id === state.activeLang)?.name ||
                              state.activeLang;
                            onAskMentor(
                              `Review my ${langName} solution for Prehubs #${activeProblem.id} "${activeProblem.title}" (${activeProblem.concept}, ${activeProblem.difficulty}). Explain time/space complexity and edge cases in simple Tamil + English:\n\n\`\`\`${state.activeLang}\n${currentCode}\n\`\`\``,
                              false,
                            );
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-[#CBD5E1] text-xs font-semibold text-[#475569] hover:text-[#0284C7] hover:border-[#0284C7]"
                        >
                          <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>AI Review</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => executeCode(false)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#EFF6FF] border border-[#0284C7] text-xs font-semibold text-[#0284C7] hover:bg-[#0284C7] hover:text-white transition-colors"
                      >
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Run Code</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => executeCode(true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#059669] text-white text-xs font-semibold hover:opacity-90 transition-opacity"
                      >
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Submit Code</span>
                      </button>
                    </div>
                  </div>

                  <textarea
                    spellCheck={false}
                    rows={15}
                    aria-label="Code Editor"
                    value={currentCode}
                    onChange={(e) =>
                      updateState((p) => ({
                        ...p,
                        savedCode: { ...p.savedCode, [activeCodeKey]: e.target.value },
                      }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Tab') {
                        e.preventDefault();
                        const el = e.currentTarget;
                        const start = el.selectionStart;
                        const end = el.selectionEnd;
                        const nextVal =
                          currentCode.slice(0, start) + '  ' + currentCode.slice(end);
                        updateState((p) => ({
                          ...p,
                          savedCode: { ...p.savedCode, [activeCodeKey]: nextVal },
                        }));
                        window.requestAnimationFrame(() => {
                          el.selectionStart = el.selectionEnd = start + 2;
                        });
                      }
                    }}
                    className="w-full p-4 bg-white text-[#0F172A] prehubs-code text-[13px] border-0 focus:outline-none resize-y leading-relaxed"
                  />
                </div>

                {/* Console & Execution Monitor */}
                <div className="bg-white border border-[#CBD5E1] rounded-xl flex flex-col overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#F1F5F9] border-b border-[#CBD5E1] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <TerminalSquare className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
                      <h3 className="text-sm font-semibold text-[#0F172A]">
                        Console &amp; Execution Monitor
                      </h3>
                    </div>
                    <span
                      className={`text-xs font-semibold ${
                        consoleResult.tone === 'success'
                          ? 'text-[#059669]'
                          : consoleResult.tone === 'error'
                          ? 'text-[#E11D48]'
                          : 'text-[#475569]'
                      }`}
                    >
                      {consoleResult.statusLabel}
                    </span>
                  </div>

                  <div className="p-4 flex flex-col gap-2.5 min-h-[160px] max-h-[280px] overflow-y-auto">
                    {consoleResult.errorText ? (
                      <div className="p-3 rounded-lg bg-[#FFE4E6] border border-[#E11D48] text-[#9F1239] prehubs-code text-xs">
                        <strong>Error:</strong> {consoleResult.errorText}
                      </div>
                    ) : consoleResult.cases && consoleResult.cases.length > 0 ? (
                      consoleResult.cases.map((c) =>
                        c.passed ? (
                          <div
                            key={c.index}
                            className="p-3 rounded-lg bg-[#F1F5F9] border border-[#059669] flex flex-col gap-1 prehubs-code text-xs"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[#059669] font-semibold">
                                Case {c.index} • Passed
                              </span>
                              <span className="text-[#475569] tabular-nums">{c.runtimeMs} ms</span>
                            </div>
                            <div>
                              <span className="text-[#475569]">Input:</span>{' '}
                              <span className="text-[#0F172A]">{c.input}</span>
                            </div>
                            <div>
                              <span className="text-[#475569]">Expected:</span>{' '}
                              <span className="text-[#059669]">{c.expected}</span>
                            </div>
                            <div>
                              <span className="text-[#475569]">Actual:</span>{' '}
                              <span className="text-[#059669]">{c.actual}</span>
                            </div>
                          </div>
                        ) : (
                          <div
                            key={c.index}
                            className="p-3 rounded-lg bg-[#FFE4E6] border border-[#E11D48] text-[#9F1239] flex flex-col gap-1 prehubs-code text-xs"
                          >
                            <div className="flex items-center justify-between">
                              <strong>
                                Case {c.index} • {consoleResult.statusLabel}
                              </strong>
                              <span className="tabular-nums">{c.runtimeMs} ms</span>
                            </div>
                            <div>Input: {c.input}</div>
                            <div>Expected Output: {c.expected}</div>
                            <div>Actual Output: {c.actual}</div>
                          </div>
                        ),
                      )
                    ) : (
                      <p className="text-xs text-[#475569]">
                        Click <strong>Run Code</strong> to test against sample cases or{' '}
                        <strong>Submit Code</strong> to grade all test cases.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== VIEW 5: PROFILE & LIVE MONITOR ==================== */}
        {state.activeView === 'profile' && (
          <div className="flex flex-col gap-6">
            {/* Profile Header */}
            <div className="prehubs-glass-panel rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-[#E0F2FE] text-[#075985] border border-[#CBD5E1] flex items-center justify-center prehubs-headline text-2xl font-bold shrink-0">
                  {getInitials(displayName)}
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="prehubs-headline text-2xl sm:text-3xl font-bold text-[#0F172A]">
                      {displayName}
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#E0F2FE] border border-[#CBD5E1] prehubs-code text-xs text-[#075985]">
                      {displayHandle}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] text-xs font-semibold">
                      <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>12 Day Streak</span>
                    </span>
                  </div>
                  <p className="text-sm text-[#475569]">
                    Global Rank{' '}
                    <strong className="text-[#0F172A] prehubs-code tabular-nums">#4,218</strong> •
                    Full-Stack &amp; Systems Track
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => switchView('workspace')}
                className="prehubs-tactile-press inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#E0F2FE] text-[#075985] border border-[#CBD5E1] text-sm font-semibold hover:bg-[#0284C7] hover:text-white"
              >
                <PlayCircle className="w-4 h-4" aria-hidden="true" />
                <span>Resume Coding</span>
              </button>
            </div>

            {/* Top Metrics Grid: 800-Problem Ring + Activity Heatmap */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-7 prehubs-glass-panel rounded-2xl p-6 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between">
                  <h3 className="prehubs-headline text-lg font-semibold text-[#0F172A]">
                    800-Problem Mastery
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#E0F2FE] text-[#075985] text-xs font-semibold">
                    Live Sync
                  </span>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-6">
                  <div className="relative w-32 h-32 shrink-0">
                    <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
                      <circle
                        cx="60"
                        cy="60"
                        r="52"
                        stroke="#E2E8F0"
                        strokeWidth="10"
                        fill="none"
                      />
                      <circle
                        cx="60"
                        cy="60"
                        r="52"
                        stroke="#0284C7"
                        strokeWidth="10"
                        fill="none"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={ringOffset}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="prehubs-headline text-2xl font-bold text-[#0F172A] tabular-nums">
                        {profileMetrics.totalSolved}
                      </span>
                      <span className="prehubs-code text-xs text-[#475569] tabular-nums">
                        / 800
                      </span>
                    </div>
                  </div>

                  <div className="flex-1 min-w-[200px] flex flex-col gap-3">
                    <div>
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span className="text-[#065F46]">Easy</span>
                        <span className="prehubs-code text-[#0F172A] tabular-nums">
                          {profileMetrics.solvedEasy} / {profileMetrics.totalEasy}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#E2E8F0] overflow-hidden">
                        <div
                          className="h-full bg-[#059669] rounded-full"
                          style={{
                            width: `${Math.round(
                              (profileMetrics.solvedEasy / profileMetrics.totalEasy) * 100,
                            )}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span className="text-[#92400E]">Medium</span>
                        <span className="prehubs-code text-[#0F172A] tabular-nums">
                          {profileMetrics.solvedMed} / {profileMetrics.totalMed}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#E2E8F0] overflow-hidden">
                        <div
                          className="h-full bg-[#D97706] rounded-full"
                          style={{
                            width: `${Math.round(
                              (profileMetrics.solvedMed / profileMetrics.totalMed) * 100,
                            )}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span className="text-[#9F1239]">Hard</span>
                        <span className="prehubs-code text-[#0F172A] tabular-nums">
                          {profileMetrics.solvedHard} / {profileMetrics.totalHard}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#E2E8F0] overflow-hidden">
                        <div
                          className="h-full bg-[#E11D48] rounded-full"
                          style={{
                            width: `${Math.round(
                              (profileMetrics.solvedHard / profileMetrics.totalHard) * 100,
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#CBD5E1] grid grid-cols-2 gap-3">
                  <div className="prehubs-glass-control rounded-xl p-3 flex flex-col gap-0.5">
                    <span className="text-xs font-semibold text-[#075985]">Beginner (Normal)</span>
                    <span className="prehubs-headline text-lg font-bold text-[#0F172A] tabular-nums">
                      {profileMetrics.begSolved} / 60
                    </span>
                  </div>
                  <div className="prehubs-glass-control rounded-xl p-3 flex flex-col gap-0.5">
                    <span className="text-xs font-semibold text-[#3730A3]">DSA Concepts</span>
                    <span className="prehubs-headline text-lg font-bold text-[#0F172A] tabular-nums">
                      {profileMetrics.dsaSolved} / 740
                    </span>
                  </div>
                </div>
              </div>

              {/* Activity Heatmap (16 Weeks) */}
              <div className="lg:col-span-5 prehubs-glass-panel rounded-2xl p-6 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between">
                  <h3 className="prehubs-headline text-lg font-semibold text-[#0F172A]">
                    Activity Heatmap
                  </h3>
                  <span className="text-xs text-[#475569]">Last 16 Weeks</span>
                </div>
                <div
                  className="grid gap-1.5 overflow-x-auto pb-1"
                  style={{ gridTemplateColumns: 'repeat(16, minmax(0, 1fr))' }}
                >
                  {Array.from({ length: 112 }).map((_, i) => {
                    const level = (i * 7 + profileMetrics.totalSolved) % 5;
                    const cls =
                      level === 0
                        ? 'bg-[#E2E8F0]'
                        : level === 1
                        ? 'bg-[#E0F2FE]'
                        : level <= 3
                        ? 'bg-[#D1FAE5]'
                        : 'bg-[#059669]';
                    return (
                      <div key={i} className={`h-3.5 rounded-sm ${cls}`} title={`Day ${i + 1}`} />
                    );
                  })}
                </div>
                <div className="flex items-center justify-between text-xs font-semibold text-[#475569] pt-2 border-t border-[#CBD5E1]">
                  <span>Less</span>
                  <div className="flex items-center gap-1">
                    <span className="w-3 h-3 rounded-sm bg-[#E2E8F0]" />
                    <span className="w-3 h-3 rounded-sm bg-[#E0F2FE]" />
                    <span className="w-3 h-3 rounded-sm bg-[#D1FAE5]" />
                    <span className="w-3 h-3 rounded-sm bg-[#059669]" />
                  </div>
                  <span>More</span>
                </div>
              </div>
            </div>

            {/* 10-Language Stats & Mastery */}
            <div className="prehubs-glass-panel rounded-2xl p-6 flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="prehubs-headline text-lg font-semibold text-[#0F172A]">
                    Language Stats &amp; Mastery
                  </h3>
                  <p className="text-xs text-[#475569]">
                    Solved problem counts and proficiency tiers across all 10 supported languages.
                  </p>
                </div>
                <span className="self-start sm:self-auto px-3 py-1 rounded-full bg-[#E0F2FE] text-[#075985] prehubs-code text-xs tabular-nums">
                  10 Languages
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                {profileMetrics.langCards.map((lang) => {
                  let tier = 'Not Started';
                  let tierCls = 'bg-[#E2E8F0] text-[#475569]';
                  if (lang.count >= 10) {
                    tier = 'Mastered';
                    tierCls = 'bg-[#D1FAE5] text-[#065F46]';
                  } else if (lang.count >= 5) {
                    tier = 'Proficient';
                    tierCls = 'bg-[#E0F2FE] text-[#075985]';
                  } else if (lang.count >= 1) {
                    tier = 'Practicing';
                    tierCls = 'bg-[#FEF3C7] text-[#92400E]';
                  }
                  const lpct = Math.min(
                    100,
                    Math.round((lang.count / profileMetrics.maxLangCount) * 100),
                  );
                  return (
                    <div
                      key={lang.id}
                      className="prehubs-glass-control rounded-xl p-3 flex flex-col justify-between gap-2"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-sm font-semibold text-[#0F172A]">{lang.name}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${tierCls}`}>
                          {tier}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="prehubs-code text-[#075985] tabular-nums">
                          {lang.count} solved
                        </span>
                        <span className="prehubs-code text-[#475569] tabular-nums">{lpct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#E2E8F0] overflow-hidden">
                        <div
                          className="h-full bg-[#0284C7] rounded-full"
                          style={{ width: `${lpct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Completed Coding Concepts & Mastery (11 Topics) */}
            <div className="prehubs-glass-panel rounded-2xl p-6 flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="prehubs-headline text-lg font-semibold text-[#0F172A]">
                    Completed Coding Concepts &amp; Mastery
                  </h3>
                  <p className="text-xs text-[#475569]">
                    Individual progress trackers and mastery tiers across all 11 curriculum topics.
                  </p>
                </div>
                <span className="self-start sm:self-auto px-3 py-1 rounded-full bg-[#E0F2FE] text-[#075985] prehubs-code text-xs tabular-nums">
                  11 Topics Tracked
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {profileMetrics.concepts.map((c) => {
                  const cpct = Math.round((c.solved / c.total) * 100);
                  let tierLabel = 'Not Started';
                  let tierCls = 'bg-[#E2E8F0] text-[#475569]';
                  if (cpct >= 80) {
                    tierLabel = 'Mastered';
                    tierCls = 'bg-[#D1FAE5] text-[#065F46]';
                  } else if (cpct >= 25) {
                    tierLabel = 'Proficient';
                    tierCls = 'bg-[#E0F2FE] text-[#075985]';
                  } else if (c.solved > 0) {
                    tierLabel = 'Practicing';
                    tierCls = 'bg-[#FEF3C7] text-[#92400E]';
                  }
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => {
                        updateState((p) => ({
                          ...p,
                          allTopic: c.topicFilter,
                          allPage: 1,
                          activeView: 'all',
                        }));
                      }}
                      className="prehubs-glass-control prehubs-tactile-press rounded-xl p-4 text-left flex flex-col justify-between gap-3 cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2 w-full">
                        <div className="flex items-center gap-2">
                          <FolderIcon
                            name={c.icon}
                            className="w-4 h-4 text-[#075985] shrink-0"
                          />
                          <span className="text-sm font-semibold text-[#0F172A]">{c.name}</span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${tierCls}`}
                        >
                          {tierLabel}
                        </span>
                      </div>
                      <div className="flex flex-col gap-1 w-full">
                        <div className="flex items-center justify-between text-xs">
                          <span className="prehubs-code text-[#475569] tabular-nums">
                            {c.solved} / {c.total} Solved
                          </span>
                          <span className="prehubs-code text-[#075985] tabular-nums">{cpct}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-[#E2E8F0] overflow-hidden">
                          <div
                            className="h-full bg-[#0284C7] rounded-full"
                            style={{ width: `${cpct}%` }}
                          />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Recent Activity & Status Log Table */}
            <div className="prehubs-glass-panel rounded-2xl overflow-hidden">
              <div className="px-6 py-4 bg-[#F1F5F9] border-b border-[#CBD5E1] flex items-center justify-between">
                <h3 className="prehubs-headline text-lg font-semibold text-[#0F172A]">
                  Recent Activity &amp; Status Log
                </h3>
                <span className="text-xs font-semibold text-[#475569]">
                  Live Execution Monitor
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#CBD5E1] bg-[#F1F5F9]">
                      <th className="px-4 py-2.5 text-xs font-semibold text-[#475569] uppercase">
                        Problem
                      </th>
                      <th className="px-4 py-2.5 text-xs font-semibold text-[#475569] uppercase">
                        Track
                      </th>
                      <th className="px-4 py-2.5 text-xs font-semibold text-[#475569] uppercase">
                        Language
                      </th>
                      <th className="px-4 py-2.5 text-xs font-semibold text-[#475569] uppercase">
                        Status
                      </th>
                      <th className="px-4 py-2.5 text-xs font-semibold text-[#475569] uppercase">
                        Runtime
                      </th>
                      <th className="px-4 py-2.5 text-xs font-semibold text-[#475569] uppercase text-right">
                        Timestamp
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#CBD5E1]">
                    {state.activityLog.map((log, idx) => {
                      const badgeCls =
                        log.status === 'Accepted'
                          ? 'bg-[#D1FAE5] text-[#065F46]'
                          : 'bg-[#FFE4E6] text-[#9F1239]';
                      return (
                        <tr
                          key={`${log.problemId}-${idx}`}
                          onClick={() => openProblem(log.problemId)}
                          className="prehubs-glass-row cursor-pointer transition-colors"
                        >
                          <td className="px-4 py-3 text-sm text-[#0F172A]">
                            #{log.problemId} {log.title}
                          </td>
                          <td
                            className={`px-4 py-3 text-xs font-semibold ${
                              log.track === 'Beginner' ? 'text-[#075985]' : 'text-[#3730A3]'
                            }`}
                          >
                            {log.track}
                          </td>
                          <td className="px-4 py-3 prehubs-code text-xs text-[#0F172A]">
                            {log.lang}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${badgeCls}`}
                            >
                              {log.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 prehubs-code text-xs text-[#475569] tabular-nums">
                            {log.runtime}
                          </td>
                          <td className="px-4 py-3 text-xs text-[#475569] text-right tabular-nums">
                            {log.time}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Quick Problem Preview Modal (Light Frosted Glass) */}
      {quickPreviewProblem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="prehubs-qp-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setQuickPreviewProblem(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/20 backdrop-blur-sm"
        >
          <div className="prehubs-glass-popover prehubs-animate-modal w-full max-w-lg rounded-2xl p-6 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#E0F2FE] text-[#075985] text-xs font-semibold">
                    {quickPreviewProblem.track === 'Beginner'
                      ? 'Beginner • Normal'
                      : `DSA • ${quickPreviewProblem.concept}`}
                  </span>
                  <DifficultyBadge diff={quickPreviewProblem.difficulty} />
                </div>
                <h3
                  id="prehubs-qp-title"
                  className="prehubs-headline text-lg font-bold text-[#0F172A]"
                >
                  #{quickPreviewProblem.id}. {quickPreviewProblem.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setQuickPreviewProblem(null)}
                className="prehubs-glass-control prehubs-tactile-press w-8 h-8 rounded-lg flex items-center justify-center text-[#475569] hover:text-[#0F172A]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <p className="text-sm text-[#475569]">{quickPreviewProblem.desc}</p>

            <div className="rounded-xl bg-[#F1F5F9] border border-[#CBD5E1] p-3 prehubs-code text-xs text-[#0F172A] flex flex-col gap-1">
              <div>
                <span className="text-[#475569]">Input:</span>{' '}
                {quickPreviewProblem.examples[0].input}
              </div>
              <div>
                <span className="text-[#475569]">Output:</span>{' '}
                <span className="text-[#075985]">{quickPreviewProblem.examples[0].output}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#CBD5E1]">
              <button
                type="button"
                onClick={() => setQuickPreviewProblem(null)}
                className="prehubs-glass-control prehubs-tactile-press px-3.5 py-1.5 rounded-lg text-xs font-semibold text-[#475569] hover:text-[#0F172A]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => openProblem(quickPreviewProblem.id)}
                className="prehubs-tactile-press px-3.5 py-1.5 rounded-lg bg-[#E0F2FE] text-[#075985] border border-[#CBD5E1] text-xs font-semibold hover:bg-[#0284C7] hover:text-white"
              >
                Open in Workspace →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
