import { useCallback, useEffect, useState } from 'react';
import { AiMentorPanel } from './components/AiMentorPanel';
import { FeedView } from './components/FeedView';
import { PrepHubView } from './components/PrepHubView';
import { ProfileView } from './components/ProfileView';
import { TnPortalView } from './components/TnPortalView';
import type {
  AptitudeModule,
  ChatMessage,
  CommunityPost,
  DsaProblem,
  Opportunity,
  RoleRecommendation,
  UserProfile,
} from './types';

type ActiveTab = 'feed' | 'portal' | 'prep' | 'mentor' | 'profile';

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'feed', label: 'Feed' },
  { id: 'portal', label: 'TN Portal' },
  { id: 'prep', label: 'Prep Hub' },
  { id: 'mentor', label: 'AI Mentor' },
  { id: 'profile', label: 'Profile' },
];

async function parseJsonSafely<T>(res: Response): Promise<T> {
  const raw = await res.text();
  try {
    return JSON.parse(raw) as T;
  } catch {
    if (res.status === 504 || res.status === 502 || res.status === 503) {
      throw new Error(
        'The server took too long to respond. Please click "Retry with Fast Chat" below.',
      );
    }
    throw new Error(`Unexpected server response (HTTP ${res.status}). Please try again.`);
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('feed');
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Core App Data from SQLite Backend
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [roles, setRoles] = useState<RoleRecommendation[]>([]);
  const [aptitudeModules, setAptitudeModules] = useState<AptitudeModule[]>([]);
  const [dsaProblems, setDsaProblems] = useState<DsaProblem[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Shared Multi-Turn Gemini AI Mentor State
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [thinkingMode, setThinkingMode] = useState(false);
  const [languagePreference, setLanguagePreference] = useState<'bilingual' | 'tamil' | 'english'>(
    'bilingual',
  );
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');

  const loadWorkspaceData = useCallback(async () => {
    try {
      setLoadError('');
      const [oppRes, postRes, roleRes, prepRes] = await Promise.all([
        fetch('/api/opportunities'),
        fetch('/api/posts'),
        fetch('/api/roles/match'),
        fetch('/api/prep'),
      ]);

      if (!oppRes.ok || !postRes.ok || !roleRes.ok || !prepRes.ok) {
        throw new Error('Failed to load workspace data from server.');
      }

      const oppData = (await oppRes.json()) as {
        opportunities: Opportunity[];
        profile: UserProfile;
      };
      const postData = (await postRes.json()) as { posts: CommunityPost[] };
      const roleData = (await roleRes.json()) as { roles: RoleRecommendation[] };
      const prepData = (await prepRes.json()) as {
        aptitude: AptitudeModule[];
        dsa: DsaProblem[];
      };

      setProfile(oppData.profile);
      setOpportunities(oppData.opportunities);
      setPosts(postData.posts);
      setRoles(roleData.roles);
      setAptitudeModules(prepData.aptitude);
      setDsaProblems(prepData.dsa);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to reach backend server.');
    } finally {
      setLoadingInitial(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  async function handleSaveProfile(updates: Omit<UserProfile, 'id' | 'avatar_url'>) {
    const res = await fetch('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    const data = (await res.json()) as UserProfile & { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Failed to update profile.');
    }
    setProfile(data);
    await loadWorkspaceData();
  }

  async function handleCreatePost(payload: {
    post_type: CommunityPost['post_type'];
    content: string;
    project_link: string;
  }) {
    const res = await fetch('/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { post?: CommunityPost; error?: string };
    if (!res.ok || !data.post) {
      throw new Error(data.error || 'Failed to publish post.');
    }
    setPosts((prev) => [data.post!, ...prev]);
  }

  async function handleLikePost(id: number) {
    const res = await fetch(`/api/posts/${id}/like`, { method: 'POST' });
    const data = (await res.json()) as { post?: CommunityPost };
    if (res.ok && data.post) {
      setPosts((prev) => prev.map((p) => (p.id === id ? data.post! : p)));
    }
  }

  async function handleBroadcastTelegram(opportunityId: number): Promise<string> {
    const res = await fetch('/api/telegram/broadcast', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ opportunityId }),
    });
    const data = (await res.json()) as { message?: string; error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Telegram broadcast failed.');
    }
    return data.message || 'Published to Telegram channel.';
  }

  const sendChatMessage = useCallback(
    async (text: string, overrideThinking?: boolean) => {
      const useThinking = overrideThinking ?? thinkingMode;
      const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text,
        timestamp: now,
      };

      const nextHistory = [...chatMessages, userMsg];
      setChatMessages(nextHistory);
      setChatLoading(true);
      setChatError('');

      try {
        const res = await fetch('/api/agent/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
            thinkingMode: useThinking,
            languagePreference,
          }),
        });
        const data = await parseJsonSafely<{
          text?: string;
          modelUsed?: string;
          error?: string;
        }>(res);
        if (!res.ok || !data.text) {
          throw new Error(data.error || 'AI Career Mentor could not respond.');
        }

        const replyMsg: ChatMessage = {
          id: `m-${Date.now()}`,
          role: 'model',
          text: data.text,
          modelUsed: data.modelUsed,
          thinkingMode: useThinking,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setChatMessages((prev) => [...prev, replyMsg]);
      } catch (err) {
        setChatError(err instanceof Error ? err.message : 'Unable to reach Gemini AI Mentor.');
      } finally {
        setChatLoading(false);
      }
    },
    [chatMessages, thinkingMode, languagePreference],
  );

  function handleAskMentorFromContext(prompt: string, deepThinking = false) {
    setThinkingMode(deepThinking);
    if (activeTab !== 'mentor') {
      setDrawerOpen(true);
    }
    void sendChatMessage(prompt, deepThinking);
  }

  function handleRetryFastChat() {
    const lastUser = [...chatMessages].reverse().find((m) => m.role === 'user');
    setThinkingMode(false);
    setChatError('');
    if (!lastUser) return;
    const historyToRetry = chatMessages.map((m) => ({ role: m.role, text: m.text }));
    setChatLoading(true);
    void fetch('/api/agent/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: historyToRetry,
        thinkingMode: false,
        languagePreference,
      }),
    })
      .then(async (res) => {
        const data = await parseJsonSafely<{
          text?: string;
          modelUsed?: string;
          error?: string;
        }>(res);
        if (!res.ok || !data.text) {
          throw new Error(data.error || 'AI Career Mentor could not respond.');
        }
        setChatMessages((prev) => [
          ...prev,
          {
            id: `m-${Date.now()}`,
            role: 'model',
            text: data.text!,
            modelUsed: data.modelUsed,
            thinkingMode: false,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      })
      .catch((err) => {
        setChatError(err instanceof Error ? err.message : 'Unable to reach Gemini AI Mentor.');
      })
      .finally(() => setChatLoading(false));
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('feed')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            TN Career Hub
          </button>

          {/* Zone 2: 5 Single-line Text Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-5 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-slate-900'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#1D4ED8]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                if (activeTab === 'mentor') {
                  setThinkingMode((v) => !v);
                } else {
                  setDrawerOpen(true);
                }
              }}
              className="rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
            >
              Ask AI Mentor
            </button>
          </div>
        </div>

        {/* Compact Mobile Navigation Row */}
        <nav
          aria-label="Mobile navigation"
          className="flex items-center gap-1 overflow-x-auto border-t border-slate-100 px-3 py-1.5 md:hidden"
        >
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                activeTab === item.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Main Content Area */}
      {loadingInitial ? (
        <div className="mx-auto max-w-[1380px] px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white lg:col-span-3" />
            <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-white lg:col-span-6" />
            <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white lg:col-span-3" />
          </div>
        </div>
      ) : loadError || !profile ? (
        <div className="mx-auto max-w-lg px-4 py-16 text-center">
          <div className="rounded-xl border border-slate-200 bg-white p-8">
            <h2 className="text-base font-semibold text-slate-900">Unable to load workspace</h2>
            <p className="mt-2 text-xs text-slate-600">{loadError || 'Profile unavailable.'}</p>
            <button
              type="button"
              onClick={() => void loadWorkspaceData()}
              className="mt-4 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E40AF]"
            >
              Retry Connection
            </button>
          </div>
        </div>
      ) : (
        <>
          {activeTab === 'feed' && (
            <FeedView
              profile={profile}
              opportunities={opportunities}
              posts={posts}
              roles={roles}
              onCreatePost={handleCreatePost}
              onLikePost={handleLikePost}
              onAskMentor={handleAskMentorFromContext}
              onBroadcastTelegram={handleBroadcastTelegram}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'portal' && (
            <TnPortalView
              profile={profile}
              opportunities={opportunities}
              onOpportunityAdded={() => {
                void loadWorkspaceData();
              }}
              onAskMentor={handleAskMentorFromContext}
              onBroadcastTelegram={handleBroadcastTelegram}
            />
          )}

          {activeTab === 'prep' && (
            <PrepHubView
              aptitudeModules={aptitudeModules}
              dsaProblems={dsaProblems}
              defaultUserName={profile.name}
              onAskMentor={handleAskMentorFromContext}
            />
          )}

          {activeTab === 'mentor' && (
            <AiMentorPanel
              profile={profile}
              messages={chatMessages}
              thinkingMode={thinkingMode}
              onToggleThinkingMode={setThinkingMode}
              languagePreference={languagePreference}
              onChangeLanguagePreference={setLanguagePreference}
              loading={chatLoading}
              error={chatError}
              onSendMessage={(text) => sendChatMessage(text)}
              onRetryFastChat={handleRetryFastChat}
              onClearChat={() => {
                setChatMessages([]);
                setChatError('');
              }}
              mode="page"
            />
          )}

          {activeTab === 'profile' && (
            <ProfileView profile={profile} onSaveProfile={handleSaveProfile} />
          )}

          {/* Slide-Over AI Career Mentor Drawer (accessible from any screen) */}
          {drawerOpen && activeTab !== 'mentor' && (
            <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-[1px]">
              <div
                className="fixed inset-0"
                aria-hidden="true"
                onClick={() => setDrawerOpen(false)}
              />
              <div className="relative z-10 h-full w-full max-w-xl border-l border-slate-200 bg-white shadow-2xl">
                <AiMentorPanel
                  profile={profile}
                  messages={chatMessages}
                  thinkingMode={thinkingMode}
                  onToggleThinkingMode={setThinkingMode}
                  languagePreference={languagePreference}
                  onChangeLanguagePreference={setLanguagePreference}
                  loading={chatLoading}
                  error={chatError}
                  onSendMessage={(text) => sendChatMessage(text)}
                  onRetryFastChat={handleRetryFastChat}
                  onClearChat={() => {
                    setChatMessages([]);
                    setChatError('');
                  }}
                  mode="drawer"
                  onCloseDrawer={() => setDrawerOpen(false)}
                />
              </div>
            </div>
          )}
        </>
      )}

      {/* Quiet Editorial Footer */}
      {activeTab !== 'mentor' && (
        <footer className="mt-12 border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-[1380px] flex-col items-start justify-between gap-3 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
            <p>
              TN Career, Startup & Prep Hub — Built for College Students, Graduates, Job Seekers & Founders in Tamil Nadu.
            </p>
            <p>Inclusive across all genders and Persons with Disabilities (PwD).</p>
          </div>
        </footer>
      )}
    </div>
  );
}
