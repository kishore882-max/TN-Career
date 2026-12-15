import React, { useMemo, useState } from 'react';
import { ArrowUpRight, MessageSquare, Send, Sparkles } from 'lucide-react';
import type { Opportunity, UserProfile } from '../types';
import { toSafeExternalUrl } from '../utils/safeUrl';

interface TnPortalViewProps {
  profile: UserProfile;
  opportunities: Opportunity[];
  onOpportunityAdded: (opp: Opportunity) => void;
  onAskMentor: (prompt: string, deepThinking?: boolean) => void;
  onBroadcastTelegram: (opportunityId: number) => Promise<string>;
}

type PortalFilter = 'all' | 'pwd' | 'women' | 'exams' | 'scholarships';

export function TnPortalView({
  profile,
  opportunities,
  onOpportunityAdded,
  onAskMentor,
  onBroadcastTelegram,
}: TnPortalViewProps) {
  const [filter, setFilter] = useState<PortalFilter>(profile.is_pwd ? 'pwd' : 'all');

  // AI Tamil Summarizer + Verifier Form State
  const [title, setTitle] = useState('');
  const [organization, setOrganization] = useState('');
  const [location, setLocation] = useState('Tamil Nadu');
  const [directLink, setDirectLink] = useState('');
  const [lastDate, setLastDate] = useState('');
  const [rawDescription, setRawDescription] = useState('');
  const [summarizing, setSummarizing] = useState(false);
  const [summaryError, setSummaryError] = useState('');
  const [summarySuccess, setSummarySuccess] = useState('');

  const [tgFeedback, setTgFeedback] = useState<Record<number, string>>({});
  const [tgLoadingId, setTgLoadingId] = useState<number | null>(null);

  const tnAndInclusiveItems = useMemo(() => {
    const portalBase = opportunities.filter(
      (o) =>
        o.category === 'TN Exam' ||
        o.category === 'TN Scholarship' ||
        o.category === 'PwD Opportunity' ||
        o.gender_tag === 'women_specific',
    );

    if (filter === 'pwd') {
      return opportunities.filter((o) => o.category === 'PwD Opportunity' || o.pwd_eligible);
    }
    if (filter === 'women') {
      return opportunities.filter(
        (o) => o.gender_tag === 'women_specific' || o.category === 'TN Scholarship',
      );
    }
    if (filter === 'exams') {
      return opportunities.filter((o) => o.category === 'TN Exam');
    }
    if (filter === 'scholarships') {
      return opportunities.filter(
        (o) => o.category === 'TN Scholarship' || o.category === 'PwD Opportunity',
      );
    }
    return portalBase;
  }, [opportunities, filter]);

  async function handleSummarizeSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSummaryError('');
    setSummarySuccess('');
    setSummarizing(true);

    try {
      const res = await fetch('/api/opportunities/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          organization,
          location,
          direct_link: directLink,
          last_date: lastDate || 'Check Official Portal',
          rawDescription,
        }),
      });
      const rawText = await res.text();
      let data: { opportunity?: Opportunity; error?: string } = {};
      try {
        data = JSON.parse(rawText) as { opportunity?: Opportunity; error?: string };
      } catch {
        throw new Error(`Unexpected server response (HTTP ${res.status}). Please retry.`);
      }
      if (!res.ok || !data.opportunity) {
        throw new Error(data.error || 'Could not summarize notification.');
      }

      onOpportunityAdded(data.opportunity);
      setSummarySuccess(
        `Saved to SQLite with Tamil summary & eligibility tags: "${data.opportunity.title}"`,
      );
      setTitle('');
      setOrganization('');
      setDirectLink('');
      setLastDate('');
      setRawDescription('');
    } catch (err) {
      setSummaryError(err instanceof Error ? err.message : 'Summarization failed.');
    } finally {
      setSummarizing(false);
    }
  }

  async function handleTelegram(id: number) {
    setTgLoadingId(id);
    try {
      const msg = await onBroadcastTelegram(id);
      setTgFeedback((prev) => ({ ...prev, [id]: msg }));
    } catch (err) {
      setTgFeedback((prev) => ({
        ...prev,
        [id]: err instanceof Error ? err.message : 'Broadcast failed.',
      }));
    } finally {
      setTgLoadingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-[1380px] px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Higher Education & Career Inclusion · Zero K-12 Content
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Tamil Nadu Exams, Scholarships & Inclusive Portal
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            தமிழ்நாடு அரசு தேர்வுகள் (TNPSC), உயர்கல்வி உதவித்தொகைகள், பெண்கள் மற்றும் மாற்றுத்திறனாளி (PwD) சிறப்பு வாய்ப்புகள்.
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(
            [
              ['all', 'All TN & Inclusive'],
              ['pwd', 'PwD & Quotas'],
              ['women', 'Women Higher Ed'],
              ['exams', 'TNPSC & Exams'],
              ['scholarships', 'Scholarships'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filter === id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Inclusive Summary Strip (Flat hairline structure, tabular counts) */}
      <div className="grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="p-4">
          <p className="text-xs text-slate-500">Active Profile Eligibility</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">
            {profile.education_status} · {profile.gender}
            {profile.is_pwd ? ' · PwD Priority On' : ''}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Auto-matching state quotas, UDID scholarships, and inclusive drives.
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">Verified Official Listings</p>
          <p className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
            {tnAndInclusiveItems.length}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Every entry links directly to an official government or company domain.
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">Statutory PwD Provision (TN)</p>
          <p className="mt-1 text-sm font-semibold text-[#15803D]">
            4% Horizontal Reservation (RPwD Act)
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Includes TNPSC fee exemption, scribe allowance, and NSP DEPwD grants.
          </p>
        </div>
      </div>

      {/* Main Split: Verified Listings (Left 7 cols) + AI Tamil Summarizer Ingestion (Right 5 cols) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <section className="lg:col-span-7 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {tnAndInclusiveItems.map((item) => {
            const safeHref = toSafeExternalUrl(item.direct_link);
            return (
              <article key={item.id} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>
                    <strong className="font-semibold text-slate-800">{item.category}</strong> ·{' '}
                    {item.organization} · {item.location}
                  </span>
                  <span className="font-mono tabular-nums">{item.last_date}</span>
                </div>

                <h2 className="mt-2 text-base font-semibold text-slate-900">{item.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-800">{item.summary_tamil}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {item.summary_english}
                </p>

                <div className="mt-3 text-xs text-slate-600 space-y-1">
                  <p>
                    <span className="font-medium text-slate-800">Inclusion & PwD Support:</span>{' '}
                    {item.gender_tag === 'women_specific' ? 'Women-Focused' : 'All Genders'} ·{' '}
                    {item.pwd_benefit_note}
                  </p>
                  <p>
                    <span className="font-medium text-slate-800">Official Source:</span>{' '}
                    {item.source_name}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  {safeHref && (
                    <a
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
                    >
                      Open Official Portal
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onAskMentor(
                        `Check my eligibility for "${item.title}" (${item.organization}) and explain required documents and application steps in clear Tamil.`,
                        false,
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Check Eligibility (Tamil)
                  </button>
                  <button
                    type="button"
                    disabled={tgLoadingId === item.id}
                    onClick={() => handleTelegram(item.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {tgLoadingId === item.id ? 'Broadcasting...' : 'Notify Telegram'}
                  </button>
                </div>

                {tgFeedback[item.id] && (
                  <p className="mt-2 text-xs text-slate-600">{tgFeedback[item.id]}</p>
                )}
              </article>
            );
          })}
        </section>

        {/* Cache-First Gemini Tamil Summarizer & Opportunity Ingestor */}
        <aside className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#1D4ED8]" />
            <h2 className="text-base font-semibold text-slate-900">
              AI Tamil Summarizer & Verifier
            </h2>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Paste any verified English TNPSC notice, scholarship circular, or startup JD with its official URL. Gemini summarizes it into crisp Tamil, extracts skills and PwD/gender tags, and caches it into SQLite so it loads instantly without repeated API calls.
          </p>

          <form onSubmit={handleSummarizeSubmit} className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Opportunity or Exam Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., TNPSC Technical Services — Junior Programmer"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">Organization</label>
                <input
                  type="text"
                  required
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="e.g., TNPSC / Zoho / StartupTN"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Location</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Chennai / Tamil Nadu"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Verified Official URL (Required)
                </label>
                <input
                  type="url"
                  required
                  value={directLink}
                  onChange={(e) => setDirectLink(e.target.value)}
                  placeholder="https://www.tnpsc.gov.in/"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Last Date / Cycle</label>
                <input
                  type="text"
                  value={lastDate}
                  onChange={(e) => setLastDate(e.target.value)}
                  placeholder="e.g., 31 Jan 2027"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                English Notification / Job Description
              </label>
              <textarea
                rows={4}
                required
                value={rawDescription}
                onChange={(e) => setRawDescription(e.target.value)}
                placeholder="Paste the official English job description, eligibility criteria, or scholarship circular..."
                className="mt-1 w-full rounded-lg border border-slate-200 p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={summarizing}
              className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
            >
              {summarizing
                ? 'Summarizing in Tamil & Caching to SQLite...'
                : 'Summarize in Tamil & Save to Database'}
            </button>

            {summaryError && <p className="text-xs text-[#B91C1C]">{summaryError}</p>}
            {summarySuccess && <p className="text-xs text-[#15803D]">{summarySuccess}</p>}
          </form>
        </aside>
      </div>
    </div>
  );
}
