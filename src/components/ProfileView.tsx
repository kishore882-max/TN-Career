import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import type { EducationStatus, GenderOption, UserProfile } from '../types';
import { SafeImage } from './SafeImage';

interface ProfileViewProps {
  profile: UserProfile;
  onSaveProfile: (updates: Omit<UserProfile, 'id' | 'avatar_url'>) => Promise<void>;
}

const SUGGESTED_SKILLS = [
  'Python',
  'JavaScript',
  'TypeScript',
  'React',
  'Node.js',
  'C',
  'C++',
  'Java',
  'SQL',
  'DSA',
  'Git',
  'HTML/CSS',
  'Aptitude',
  'System Design',
  'Tamil Eligibility',
  'Computer Science',
];

export function ProfileView({ profile, onSaveProfile }: ProfileViewProps) {
  const [name, setName] = useState(profile.name);
  const [gender, setGender] = useState<GenderOption>(profile.gender);
  const [isPwd, setIsPwd] = useState(profile.is_pwd);
  const [educationStatus, setEducationStatus] = useState<EducationStatus>(
    profile.education_status,
  );
  const [collegeOrOrg, setCollegeOrOrg] = useState(profile.college_or_org);
  const [bio, setBio] = useState(profile.bio);
  const [skills, setSkills] = useState<string[]>(profile.skills);
  const [newSkill, setNewSkill] = useState('');

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  function addSkill(raw: string) {
    const trimmed = raw.trim();
    if (!trimmed) return;
    if (!skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setSkills((prev) => [...prev, trimmed]);
    }
    setNewSkill('');
  }

  function removeSkill(target: string) {
    setSkills((prev) => prev.filter((s) => s !== target));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback('');
    setError('');
    try {
      await onSaveProfile({
        name: name.trim(),
        gender,
        is_pwd: isPwd,
        skills,
        education_status: educationStatus,
        college_or_org: collegeOrOrg.trim(),
        bio: bio.trim(),
      });
      setFeedback('Profile saved to SQLite. Feed role matches and inclusive filters are updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1160px] px-4 py-6 sm:px-6 lg:px-8 space-y-8">
      <div className="border-b border-slate-200 pb-5">
        <p className="text-xs font-medium text-slate-500">
          Personalization & Inclusive Auto-Matching
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          Career Profile & Platform Architecture
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Update your skills, higher-education status, gender, and PwD preferences to personalize job role recommendations, Tamil Nadu scholarships, and AI Mentor replies.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Profile Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-5"
        >
          <div className="flex items-center gap-4 border-b border-slate-100 pb-4">
            <SafeImage
              src={profile.avatar_url}
              alt={profile.name}
              className="h-14 w-14 rounded-full object-cover"
            />
            <div>
              <h2 className="text-base font-semibold text-slate-900">{name || profile.name}</h2>
              <p className="text-xs text-slate-500">
                {educationStatus} · {gender}
                {isPwd ? ' · PwD Inclusive Mode Enabled' : ''}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Current Status (Strictly Post-School)
              </label>
              <select
                value={educationStatus}
                onChange={(e) => setEducationStatus(e.target.value as EducationStatus)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              >
                <option value="College Student">College Student</option>
                <option value="Graduate">Graduate</option>
                <option value="Job Seeker">Job Seeker</option>
                <option value="Startup Founder">Startup Founder</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              College / University / Startup Name
            </label>
            <input
              type="text"
              value={collegeOrOrg}
              onChange={(e) => setCollegeOrOrg(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Gender (Inclusive Matching)
              </label>
              <div className="mt-1 inline-flex w-full items-center gap-1 rounded-lg bg-slate-100 p-1">
                {(['Male', 'Female', 'Other'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGender(g)}
                    className={`flex-1 rounded-md py-1.5 text-xs font-medium transition-colors ${
                      gender === g
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Person with Disability (PwD / Differently-Abled)
              </label>
              <button
                type="button"
                onClick={() => setIsPwd((v) => !v)}
                className={`mt-1 flex w-full items-center justify-between rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                  isPwd
                    ? 'border-[#15803D] bg-[#15803D]/5 text-[#15803D]'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>{isPwd ? 'Enabled — Priority PwD Matching' : 'Not Selected'}</span>
                <span className="font-mono">{isPwd ? 'ON' : 'OFF'}</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Short Bio</label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 p-3 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          {/* Interactive Skills Manager */}
          <div className="space-y-2.5 border-t border-slate-100 pt-4">
            <label className="block text-xs font-semibold text-slate-900">
              Your Technical & Exam Skills ({skills.length})
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSkill(newSkill);
                  }
                }}
                placeholder="Add a skill (e.g., React, Python, SQL, Aptitude)"
                className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => addSkill(newSkill)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>

            {/* Active Removable Skill Controls */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {skills.map((skill) => (
                <button
                  key={skill}
                  type="button"
                  onClick={() => removeSkill(skill)}
                  title={`Remove ${skill}`}
                  className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-700"
                >
                  {skill}
                  <X className="h-3 w-3" />
                </button>
              ))}
            </div>

            {/* Quick-Add Suggestions */}
            <div className="pt-1">
              <p className="text-[11px] text-slate-500">Quick add:</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {SUGGESTED_SKILLS.filter(
                  (s) => !skills.some((u) => u.toLowerCase() === s.toLowerCase()),
                ).map((skill) => (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => addSkill(skill)}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-100"
                  >
                    + {skill}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-50"
            >
              {saving ? 'Saving to SQLite...' : 'Save Profile Changes'}
            </button>
            {feedback && <p className="text-xs text-[#15803D]">{feedback}</p>}
            {error && <p className="text-xs text-[#B91C1C]">{error}</p>}
          </div>
        </form>

        {/* System Architecture & CSE Interview Reference */}
        <aside className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            System Architecture Reference (CSE Interview Guide)
          </h2>
          <p className="text-xs leading-relaxed text-slate-600">
            How the 5 layers of TN Career, Startup & Prep Hub work together in production:
          </p>

          <ol className="space-y-3.5 text-xs leading-relaxed text-slate-600">
            <li>
              <p className="font-semibold text-slate-900">01. SQLite Relational Schema</p>
              <p className="mt-0.5">
                Persists <code className="font-mono text-slate-800">users</code>,{' '}
                <code className="font-mono text-slate-800">posts</code>,{' '}
                <code className="font-mono text-slate-800">opportunities</code>, and{' '}
                <code className="font-mono text-slate-800">prep_modules</code> using parameterized queries so every Tamil summary and eligibility tag is served cache-first.
              </p>
            </li>
            <li>
              <p className="font-semibold text-slate-900">02. Deterministic Role & Inclusion Matcher</p>
              <p className="mt-0.5">
                Reads your skills, gender, and PwD status from SQLite to compute exact role skill-overlap percentages, skill gaps, and priority TN reservation/scholarship listings.
              </p>
            </li>
            <li>
              <p className="font-semibold text-slate-900">03. Server-Side Gemini AI Layer</p>
              <p className="mt-0.5">
                Exposes <code className="font-mono text-slate-800">/api/agent/chat</code> (multi-turn context + Deep Thinking mode) and{' '}
                <code className="font-mono text-slate-800">/api/opportunities/summarize</code> (structured JSON Tamil summarization) without ever exposing API keys to the browser.
              </p>
            </li>
            <li>
              <p className="font-semibold text-slate-900">04. Sandboxed & Remote Code Execution</p>
              <p className="mt-0.5">
                <code className="font-mono text-slate-800">/api/code/run</code> forwards C, C++, Java, Python, and JavaScript test cases to OnlineCompiler via server environment variables, with an isolated JavaScript fallback sandbox for instant testing.
              </p>
            </li>
            <li>
              <p className="font-semibold text-slate-900">05. Verified Telegram Broadcasts</p>
              <p className="mt-0.5">
                <code className="font-mono text-slate-800">/api/telegram/broadcast</code> formats verified SQLite records into Tamil + English channel alerts using server-configured Bot credentials.
              </p>
            </li>
          </ol>
        </aside>
      </div>
    </div>
  );
}
