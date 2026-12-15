import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookmarkCheck,
  MessageSquare,
  Search,
  Send,
  ThumbsUp,
} from 'lucide-react';
import type {
  CommunityPost,
  Opportunity,
  OpportunityCategory,
  RoleRecommendation,
  UserProfile,
} from '../types';
import { toSafeExternalUrl } from '../utils/safeUrl';
import { SafeImage } from './SafeImage';

interface FeedViewProps {
  profile: UserProfile;
  opportunities: Opportunity[];
  posts: CommunityPost[];
  roles: RoleRecommendation[];
  onCreatePost: (payload: {
    post_type: CommunityPost['post_type'];
    content: string;
    project_link: string;
  }) => Promise<void>;
  onLikePost: (id: number) => Promise<void>;
  onAskMentor: (prompt: string, deepThinking?: boolean) => void;
  onBroadcastTelegram: (opportunityId: number) => Promise<string>;
  onNavigate: (tab: 'feed' | 'portal' | 'prep' | 'mentor' | 'profile') => void;
}

const CATEGORIES: Array<'All' | OpportunityCategory> = [
  'All',
  'Product Company / MNC',
  'Company Careers',
  'Govt Startup Portal',
  'Govt Skill Portal',
  'TN Exam',
  'TN Scholarship',
  'PwD Opportunity',
];

export function FeedView({
  profile,
  opportunities,
  posts,
  roles,
  onCreatePost,
  onLikePost,
  onAskMentor,
  onBroadcastTelegram,
  onNavigate,
}: FeedViewProps) {
  const [subTab, setSubTab] = useState<'opportunities' | 'community' | 'roles'>('opportunities');
  const [selectedCategory, setSelectedCategory] = useState<'All' | OpportunityCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [inclusiveOnly, setInclusiveOnly] = useState(false);
  const [summaryLang, setSummaryLang] = useState<'both' | 'tamil' | 'english'>('both');

  // Community post composer state
  const [postType, setPostType] = useState<CommunityPost['post_type']>('Build Update');
  const [postContent, setPostContent] = useState('');
  const [projectLink, setProjectLink] = useState('');
  const [posting, setPosting] = useState(false);
  const [postError, setPostError] = useState('');

  // Per-opportunity Telegram feedback
  const [tgNotice, setTgNotice] = useState<Record<number, string>>({});
  const [tgBusyId, setTgBusyId] = useState<number | null>(null);

  const filteredOpportunities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return opportunities.filter((opp) => {
      if (selectedCategory !== 'All' && opp.category !== selectedCategory) return false;
      if (inclusiveOnly) {
        const matchesUserInclusion =
          (profile.is_pwd && (opp.category === 'PwD Opportunity' || opp.pwd_eligible)) ||
          (profile.gender === 'Female' && opp.gender_tag === 'women_specific') ||
          (!profile.is_pwd && profile.gender !== 'Female' && opp.pwd_eligible);
        if (!matchesUserInclusion) return false;
      }
      if (!q) return true;
      return (
        opp.title.toLowerCase().includes(q) ||
        opp.organization.toLowerCase().includes(q) ||
        opp.location.toLowerCase().includes(q) ||
        opp.summary_english.toLowerCase().includes(q) ||
        opp.summary_tamil.toLowerCase().includes(q) ||
        opp.required_skills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [opportunities, selectedCategory, inclusiveOnly, searchQuery, profile.is_pwd, profile.gender]);

  const inclusiveHighlights = useMemo(() => {
    return opportunities
      .filter((o) => {
        if (profile.is_pwd) return o.category === 'PwD Opportunity' || o.category === 'TN Scholarship';
        if (profile.gender === 'Female') return o.gender_tag === 'women_specific' || o.category === 'TN Scholarship';
        return o.category === 'TN Scholarship' || o.category === 'PwD Opportunity';
      })
      .slice(0, 4);
  }, [opportunities, profile.is_pwd, profile.gender]);

  async function handlePublishPost(e: React.FormEvent) {
    e.preventDefault();
    setPostError('');
    if (!postContent.trim()) {
      setPostError('Write an update about what you are building, studying, or hiring for.');
      return;
    }
    setPosting(true);
    try {
      await onCreatePost({
        post_type: postType,
        content: postContent.trim(),
        project_link: projectLink.trim(),
      });
      setPostContent('');
      setProjectLink('');
    } catch (err) {
      setPostError(err instanceof Error ? err.message : 'Unable to publish post.');
    } finally {
      setPosting(false);
    }
  }

  async function handleTelegram(id: number) {
    setTgBusyId(id);
    try {
      const msg = await onBroadcastTelegram(id);
      setTgNotice((prev) => ({ ...prev, [id]: msg }));
    } catch (err) {
      setTgNotice((prev) => ({
        ...prev,
        [id]: err instanceof Error ? err.message : 'Telegram alert failed.',
      }));
    } finally {
      setTgBusyId(null);
    }
  }

  return (
    <div className="mx-auto max-w-[1380px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT SIDEBAR: Profile Summary + Live Skill-to-Job Role Matcher */}
        <aside className="space-y-6 lg:col-span-3">
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-start gap-3.5">
              <SafeImage
                src={profile.avatar_url}
                alt={profile.name}
                className="h-12 w-12 shrink-0 rounded-full object-cover"
              />
              <div className="min-w-0">
                <h2 className="truncate text-base font-semibold text-slate-900">{profile.name}</h2>
                <p className="text-xs text-slate-600">{profile.education_status}</p>
                <p className="mt-0.5 truncate text-xs text-slate-500">{profile.college_or_org}</p>
              </div>
            </div>

            <div className="mt-4 border-t border-slate-100 pt-3.5 text-xs text-slate-600 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Inclusive Filter</span>
                <span className="font-medium text-slate-800">
                  {profile.gender}
                  {profile.is_pwd ? ' · PwD Active' : ''}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Tracked Skills</span>
                <span className="font-mono font-medium text-slate-800 tabular-nums">
                  {profile.skills.length}
                </span>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              {profile.skills.join(' · ') || 'Add skills in Profile to unlock role matching.'}
            </p>

            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="mt-4 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
            >
              Update Skills & PwD Preferences
            </button>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Skill-to-Role Matches</h3>
              <button
                type="button"
                onClick={() => setSubTab('roles')}
                className="text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
              >
                View all
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Computed live from your SQLite profile skills.
            </p>

            <div className="mt-4 divide-y divide-slate-100">
              {roles.slice(0, 3).map((r) => (
                <div key={r.role} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-900 leading-snug">{r.role}</p>
                    <span className="font-mono text-xs font-semibold text-[#1D4ED8] tabular-nums shrink-0">
                      {r.match_percent}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#1D4ED8] transition-all duration-300"
                      style={{ width: `${Math.max(8, r.match_percent)}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    {r.missing_skills.length > 0
                      ? `Next to learn: ${r.missing_skills.slice(0, 2).join(', ')}`
                      : 'Strong skill alignment ready for interviews'}
                  </p>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                onAskMentor(
                  `Based on my current skills (${profile.skills.join(', ')}), create a step-by-step 90-day Tamil + English roadmap to close my skill gaps for Chennai startups like Zoho and Freshworks.`,
                  false,
                )
              }
              className="mt-4 w-full rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
            >
              Generate 90-Day Gap Plan
            </button>
          </section>
        </aside>

        {/* CENTER FEED: Editorial Banner + Opportunities / Community / Role Matches */}
        <main className="space-y-6 lg:col-span-6">
          {/* Hero Campus Banner */}
          <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
            <SafeImage
              src="/src/assets/images/banner_tn_tech_hub_1797260118281.jpg"
              alt="Modern software engineering and startup innovation campus in Chennai"
              variant="banner"
              fallbackLabel="Tamil Nadu Startup & Engineering Campus"
              className="h-44 w-full object-cover sm:h-48"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/15" />
            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
              <p className="text-xs font-medium text-slate-200">
                College Students · Graduates · Job Seekers · Startups
              </p>
              <h1 className="mt-1 text-xl font-bold tracking-tight text-white sm:text-2xl">
                Verified Tamil Nadu Careers, Referrals & Inclusive Schemes
              </h1>
              <p className="mt-1 text-xs text-slate-200/90">
                அதிகாரப்பூர்வ இணைப்புகளுடன் தமிழ்நாடு வேலைவாய்ப்புகள், ஸ்டார்ட்அப் வாய்ப்புகள் மற்றும் பயிற்சிகள்.
              </p>
            </div>
          </div>

          {/* Segmented Feed Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <div
              role="tablist"
              aria-label="Feed sections"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={subTab === 'opportunities'}
                onClick={() => setSubTab('opportunities')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  subTab === 'opportunities'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Verified Feed ({opportunities.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={subTab === 'community'}
                onClick={() => setSubTab('community')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  subTab === 'community'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Community Posts ({posts.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={subTab === 'roles'}
                onClick={() => setSubTab('roles')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  subTab === 'roles'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Role Matcher
              </button>
            </div>

            {subTab === 'opportunities' && (
              <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                {(['both', 'tamil', 'english'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setSummaryLang(lang)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      summaryLang === lang
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {lang === 'both' ? 'தமிழ் + EN' : lang === 'tamil' ? 'தமிழ்' : 'English'}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* SUB-TAB 1: VERIFIED OPPORTUNITIES FEED */}
          {subTab === 'opportunities' && (
            <div className="space-y-4">
              {/* Search + Category Controls */}
              <div className="space-y-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search Zoho, TNPSC, PwD scholarship, Python, Chennai..."
                      className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setInclusiveOnly((v) => !v)}
                    className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      inclusiveOnly
                        ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {inclusiveOnly ? 'Profile Inclusive Filter: On' : 'Auto-Filter for My Profile'}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        selectedCategory === cat
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Opportunities Stream */}
              {filteredOpportunities.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
                  <p className="text-sm font-medium text-slate-900">
                    No matching opportunities found.
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Try clearing your search filter or add a new verified link via the TN Portal AI Summarizer.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('All');
                      setInclusiveOnly(false);
                    }}
                    className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                  {filteredOpportunities.map((opp) => {
                    const safeHref = toSafeExternalUrl(opp.direct_link);
                    return (
                      <article key={opp.id} className="p-5 transition-colors hover:bg-slate-50/60">
                        {/* Clean unboxed 1-line metadata kicker (Zero-Pill Discipline) */}
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-slate-800">{opp.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{opp.organization}</span>
                            <span aria-hidden="true">·</span>
                            <span>{opp.location}</span>
                          </div>
                          {typeof opp.match_score === 'number' && (
                            <span className="font-mono text-xs font-semibold text-[#1D4ED8] tabular-nums">
                              {opp.match_score}% skill match
                            </span>
                          )}
                        </div>

                        <h2 className="mt-2 text-base font-semibold text-slate-900 leading-snug">
                          {opp.title}
                        </h2>

                        {/* Bilingual Summaries */}
                        <div className="mt-2.5 space-y-2">
                          {(summaryLang === 'both' || summaryLang === 'tamil') && (
                            <p className="text-sm leading-relaxed text-slate-800">
                              {opp.summary_tamil}
                            </p>
                          )}
                          {(summaryLang === 'both' || summaryLang === 'english') && (
                            <p className="text-sm leading-relaxed text-slate-600">
                              {opp.summary_english}
                            </p>
                          )}
                        </div>

                        {/* Inclusive / PwD & Skills Metadata as clean text */}
                        <div className="mt-3 space-y-1 text-xs text-slate-500">
                          <p>
                            <span className="font-medium text-slate-700">Skills / Eligibility:</span>{' '}
                            {opp.required_skills.join(' · ')}
                          </p>
                          <p>
                            <span className="font-medium text-slate-700">Inclusion:</span>{' '}
                            {opp.gender_tag === 'women_specific'
                              ? 'Women-Specific Initiative'
                              : 'Open to All Genders'}{' '}
                            ·{' '}
                            <span className="font-medium text-[#15803D]">
                              {opp.pwd_eligible ? 'PwD Eligible' : 'Check Official Rules'}
                            </span>
                            {opp.pwd_benefit_note ? ` — ${opp.pwd_benefit_note}` : ''}
                          </p>
                          <p className="tabular-nums">
                            <span className="font-medium text-slate-700">Deadline / Cycle:</span>{' '}
                            {opp.last_date} · <span className="font-medium text-slate-700">Source:</span>{' '}
                            {opp.source_name}
                          </p>
                        </div>

                        {/* Action Bar */}
                        <div className="mt-4 flex flex-wrap items-center gap-3 pt-1">
                          {safeHref && (
                            <a
                              href={safeHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
                            >
                              Official Source / Apply
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              onAskMentor(
                                `Explain step-by-step in simple Tamil & English how I should prepare and apply for "${opp.title}" at ${opp.organization}, considering my current skills (${profile.skills.join(', ')}).`,
                                false,
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            Ask AI Mentor
                          </button>
                          <button
                            type="button"
                            disabled={tgBusyId === opp.id}
                            onClick={() => handleTelegram(opp.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50 whitespace-nowrap shrink-0"
                          >
                            <Send className="h-3.5 w-3.5" />
                            {tgBusyId === opp.id ? 'Sending...' : 'Telegram Alert'}
                          </button>
                        </div>

                        {tgNotice[opp.id] && (
                          <p className="mt-2.5 text-xs text-slate-600">{tgNotice[opp.id]}</p>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* SUB-TAB 2: LINKEDIN-STYLE COMMUNITY POSTS */}
          {subTab === 'community' && (
            <div className="space-y-5">
              <form
                onSubmit={handlePublishPost}
                className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Share a Build, Startup Referral, or Prep Note
                  </h2>
                  <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                    {(['Build Update', 'Referral Open', 'Prep Note', 'Startup Launch'] as const).map(
                      (t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setPostType(t)}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            postType === t
                              ? 'bg-white text-slate-900 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {t}
                        </button>
                      ),
                    )}
                  </div>
                </div>

                <textarea
                  rows={3}
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                  placeholder="What are you building in college or hiring for in your Tamil Nadu startup?"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/50 p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                />

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    type="url"
                    value={projectLink}
                    onChange={(e) => setProjectLink(e.target.value)}
                    placeholder="Optional verified GitHub / demo / apply URL (https://...)"
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={posting}
                    className="rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    {posting ? 'Publishing...' : 'Publish Post'}
                  </button>
                </div>

                {postError && <p className="text-xs text-[#B91C1C]">{postError}</p>}
              </form>

              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                {posts.map((post) => {
                  const safeLink = toSafeExternalUrl(post.project_link);
                  return (
                    <article key={post.id} className="p-5">
                      <div className="flex items-start gap-3">
                        <SafeImage
                          src={post.author_avatar}
                          alt={post.author_name}
                          className="h-10 w-10 shrink-0 rounded-full object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-slate-900">
                              {post.author_name}
                            </p>
                            <span className="text-xs text-slate-500">
                              {post.post_type} · {post.created_at}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500">{post.author_role}</p>
                        </div>
                      </div>

                      <p className="mt-3 text-sm leading-relaxed text-slate-700">{post.content}</p>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => onLikePost(post.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-[#1D4ED8]"
                        >
                          <ThumbsUp className="h-3.5 w-3.5" />
                          <span className="tabular-nums">Endorse ({post.likes})</span>
                        </button>
                        {safeLink && (
                          <a
                            href={safeLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline"
                          >
                            View Link
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* SUB-TAB 3: FULL SKILL-TO-ROLE MATCHER */}
          {subTab === 'roles' && (
            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {roles.map((r) => (
                <div key={r.role} className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">{r.role}</h3>
                      <p className="text-xs text-slate-500">{r.tamil_title}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-mono text-lg font-semibold text-[#1D4ED8] tabular-nums">
                        {r.match_percent}%
                      </span>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {r.openings_count} live openings
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                    <div>
                      <p className="font-medium text-[#15803D]">Matched Skills</p>
                      <p className="mt-1 text-slate-600">
                        {r.matched_skills.length > 0 ? r.matched_skills.join(' · ') : 'None yet'}
                      </p>
                    </div>
                    <div>
                      <p className="font-medium text-[#B45309]">Skill Gaps to Close</p>
                      <p className="mt-1 text-slate-600">
                        {r.missing_skills.length > 0
                          ? r.missing_skills.join(' · ')
                          : 'All core skills matched'}
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-slate-600">
                    <span className="font-medium text-slate-800">Prep Focus:</span>{' '}
                    {r.recommended_prep}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    <span className="font-medium text-slate-700">Hiring Ecosystem:</span>{' '}
                    {r.sample_companies.join(' · ')}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        onAskMentor(
                          `Guide me in Tamil + English to become job-ready for "${r.role}". My matched skills are ${r.matched_skills.join(', ') || 'basic'} and I need to learn ${r.missing_skills.join(', ') || 'advanced system design'}.`,
                          false,
                        )
                      }
                      className="text-xs font-medium text-[#1D4ED8] hover:underline"
                    >
                      Build Roadmap with AI Mentor
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('prep')}
                      className="text-xs font-medium text-slate-700 hover:text-slate-900 hover:underline"
                    >
                      Practice DSA & Aptitude
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>

        {/* RIGHT SIDEBAR: Inclusive Highlights & Prep Quick Links */}
        <aside className="space-y-6 lg:col-span-3">
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                {profile.is_pwd
                  ? 'PwD Priority Updates'
                  : profile.gender === 'Female'
                    ? 'Women & Inclusive Schemes'
                    : 'TN Scholarships & PwD Portal'}
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('portal')}
                className="text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
              >
                Open Portal
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Auto-curated for {profile.gender}
              {profile.is_pwd ? ' · PwD / Differently-Abled' : ''} college & graduate profiles.
            </p>

            <div className="mt-4 divide-y divide-slate-100">
              {inclusiveHighlights.map((item) => {
                const safeHref = toSafeExternalUrl(item.direct_link);
                return (
                  <div key={item.id} className="py-3 first:pt-0 last:pb-0">
                    <p className="text-[11px] font-medium text-slate-500">
                      {item.category} · {item.last_date}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-slate-900 leading-snug">
                      {item.title}
                    </p>
                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-600">
                      {item.summary_tamil}
                    </p>
                    {safeHref && (
                      <a
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#1D4ED8] hover:underline"
                      >
                        Official Portal
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-slate-900">Daily Placement Sprint</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Solve 1 Zoho/Freshworks DSA problem and 1 timed Aptitude MCQ set directly in the browser.
            </p>
            <div className="mt-4 space-y-2 text-xs text-slate-600">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span>DSA Coding Problems</span>
                <span className="font-mono font-medium text-slate-900 tabular-nums">4 Active</span>
              </div>
              <div className="flex items-center justify-between pb-1">
                <span>Timed Aptitude Tests</span>
                <span className="font-mono font-medium text-slate-900 tabular-nums">3 Modules</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('prep')}
              className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              <BookmarkCheck className="h-3.5 w-3.5 text-[#1D4ED8]" />
              Launch Prep Hub
            </button>
          </section>
        </aside>
      </div>
    </div>
  );
}
