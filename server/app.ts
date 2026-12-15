import 'dotenv/config';
import express, { type Express } from 'express';
import vm from 'vm';
import {
  getActiveProfile,
  getAllOpportunities,
  getAllPosts,
  getDb,
  getDsaProblemById,
  getOpportunityById,
  getPrepModules,
  incrementPostLike,
  insertOpportunity,
  insertPost,
  updateActiveProfile,
} from './db.ts';
import {
  GeminiRouteError,
  runCareerAgentChat,
  summarizeAndTagOpportunity,
  type AgentChatTurn,
} from './gemini.ts';
import { computeRoleRecommendations, enrichOpportunitiesForUser } from './matcher.ts';
import type {
  CodeRunResponse,
  CodeTestResult,
  EducationStatus,
  GenderOption,
  SupportedLanguage,
} from '../src/types.ts';

function isSafeHttpUrl(rawUrl: string): boolean {
  if (!rawUrl || rawUrl.length > 500) return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

const COMPILER_MAP: Record<SupportedLanguage, string> = {
  python: 'python-3.14',
  javascript: 'nodejs-20',
  cpp: 'g++-13',
  java: 'openjdk-21',
  c: 'gcc-13',
};

async function runViaOnlineCompiler(
  language: SupportedLanguage,
  code: string,
  stdin: string,
  apiKey: string,
): Promise<{ output: string; error?: string; runtimeMs: number }> {
  const start = Date.now();
  const response = await fetch('https://api.onlinecompiler.io/api/v2/run-code/', {
    method: 'POST',
    headers: {
      Authorization: apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      compiler: COMPILER_MAP[language],
      code,
      input: stdin,
    }),
  });

  const runtimeMs = Date.now() - start;
  const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;

  if (!response.ok) {
    return {
      output: '',
      error: String(payload.message || payload.error || `Compiler returned HTTP ${response.status}`),
      runtimeMs,
    };
  }

  const stderr = typeof payload.error === 'string' ? payload.error.trim() : '';
  const stdout = typeof payload.output === 'string' ? payload.output.trim() : '';
  return {
    output: stdout,
    error: stderr || undefined,
    runtimeMs,
  };
}

function runJsInIsolatedSandbox(
  code: string,
  stdin: string,
): { output: string; error?: string; runtimeMs: number } {
  const start = Date.now();
  const logs: string[] = [];
  const safeConsole = Object.freeze({
    log: (...args: unknown[]) => {
      logs.push(args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' '));
    },
  });

  const sandbox = Object.assign(Object.create(null), {
    input: stdin,
    console: safeConsole,
    Math,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Map,
    Set,
    JSON,
    parseInt,
    parseFloat,
    isNaN,
    RegExp,
  });

  try {
    const context = vm.createContext(sandbox, {
      codeGeneration: { strings: false, wasm: false },
    });
    const script = new vm.Script(`"use strict";\n${code}`);
    script.runInContext(context, { timeout: 800 });
    return {
      output: logs.join('\n').trim(),
      runtimeMs: Date.now() - start,
    };
  } catch (err) {
    return {
      output: logs.join('\n').trim(),
      error: err instanceof Error ? err.message : 'Runtime error in sandbox',
      runtimeMs: Date.now() - start,
    };
  }
}

export async function createApiApp(): Promise<Express> {
  await getDb();

  const app = express();
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // 1. Integration configuration status (booleans only, never keys)
  app.get('/api/status', (_req, res) => {
    res.json({
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      compilerConfigured: Boolean(process.env.ONLINECOMPILER_API_KEY),
      telegramConfigured: Boolean(
        process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHANNEL_ID,
      ),
    });
  });

  // 2. Active User Profile
  app.get('/api/profile', async (_req, res) => {
    try {
      const profile = await getActiveProfile();
      res.json(profile);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load profile' });
    }
  });

  app.put('/api/profile', async (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const name = String(body.name || '').trim().slice(0, 80);
      if (!name) {
        res.status(400).json({ error: 'Name is required.' });
        return;
      }

      const validGenders: GenderOption[] = ['Male', 'Female', 'Other'];
      const gender: GenderOption = validGenders.includes(body.gender as GenderOption)
        ? (body.gender as GenderOption)
        : 'Male';

      const validEdu: EducationStatus[] = [
        'College Student',
        'Graduate',
        'Job Seeker',
        'Startup Founder',
      ];
      const education_status: EducationStatus = validEdu.includes(
        body.education_status as EducationStatus,
      )
        ? (body.education_status as EducationStatus)
        : 'College Student';

      const rawSkills = Array.isArray(body.skills) ? body.skills : [];
      const skills = Array.from(
        new Set(
          rawSkills
            .map((s) => String(s).trim().slice(0, 32))
            .filter(Boolean),
        ),
      ).slice(0, 20);

      const updated = await updateActiveProfile({
        name,
        gender,
        is_pwd: Boolean(body.is_pwd),
        skills,
        education_status,
        college_or_org: String(body.college_or_org || '').trim().slice(0, 120),
        bio: String(body.bio || '').trim().slice(0, 280),
      });

      res.json(updated);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Profile update failed' });
    }
  });

  // 3. Opportunities Feed + Inclusive & Skill-Match Filtering
  app.get('/api/opportunities', async (req, res) => {
    try {
      const profile = await getActiveProfile();
      const allOpps = await getAllOpportunities();
      let enriched = enrichOpportunitiesForUser(allOpps, profile);

      const category = typeof req.query.category === 'string' ? req.query.category : 'All';
      const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
      const pwdOnly = req.query.pwdOnly === 'true';
      const womenOnly = req.query.womenOnly === 'true';
      const inclusiveAuto = req.query.inclusiveAuto === 'true';

      if (category && category !== 'All') {
        enriched = enriched.filter((o) => o.category === category);
      }
      if (pwdOnly) {
        enriched = enriched.filter((o) => o.category === 'PwD Opportunity' || o.pwd_eligible);
      }
      if (womenOnly) {
        enriched = enriched.filter((o) => o.gender_tag === 'women_specific');
      }
      if (inclusiveAuto) {
        enriched = enriched.filter((o) => {
          if (profile.is_pwd && o.category === 'PwD Opportunity') return true;
          if (profile.gender === 'Female' && o.gender_tag === 'women_specific') return true;
          return o.pwd_eligible && (o.gender_tag === 'all_genders' || profile.gender === 'Female');
        });
      }
      if (search) {
        enriched = enriched.filter(
          (o) =>
            o.title.toLowerCase().includes(search) ||
            o.organization.toLowerCase().includes(search) ||
            o.location.toLowerCase().includes(search) ||
            o.summary_english.toLowerCase().includes(search) ||
            o.summary_tamil.toLowerCase().includes(search) ||
            o.required_skills.some((s) => s.toLowerCase().includes(search)),
        );
      }

      enriched.sort((a, b) => {
        const aBoost =
          (profile.is_pwd && a.category === 'PwD Opportunity' ? 100 : 0) +
          (profile.gender === 'Female' && a.gender_tag === 'women_specific' ? 80 : 0) +
          (a.match_score ?? 0);
        const bBoost =
          (profile.is_pwd && b.category === 'PwD Opportunity' ? 100 : 0) +
          (profile.gender === 'Female' && b.gender_tag === 'women_specific' ? 80 : 0) +
          (b.match_score ?? 0);
        return bBoost - aBoost;
      });

      res.json({ opportunities: enriched, profile });
    } catch (err) {
      res
        .status(500)
        .json({ error: err instanceof Error ? err.message : 'Failed to load opportunities' });
    }
  });

  // 4. AI Tamil Summarizer + Skill/Eligibility Extractor (Cache-First into SQLite)
  app.post('/api/opportunities/summarize', async (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const title = String(body.title || '').trim().slice(0, 140);
      const organization = String(body.organization || '').trim().slice(0, 100);
      const location = String(body.location || 'Tamil Nadu').trim().slice(0, 80);
      const rawDescription = String(body.rawDescription || '').trim().slice(0, 2500);
      const direct_link = String(body.direct_link || '').trim();
      const source_name = String(body.source_name || organization || 'Official Portal')
        .trim()
        .slice(0, 80);
      const last_date = String(body.last_date || 'Check Official Portal').trim().slice(0, 50);

      if (!title || !organization || !rawDescription) {
        res.status(400).json({ error: 'Title, organization, and notification text are required.' });
        return;
      }
      if (!isSafeHttpUrl(direct_link)) {
        res.status(400).json({
          error: 'A verified public https:// official source or apply link is mandatory.',
        });
        return;
      }

      const draft = await summarizeAndTagOpportunity({
        title,
        organization,
        location,
        rawDescription,
      });

      const saved = await insertOpportunity({
        title,
        organization,
        location,
        summary_english: draft.summary_english,
        summary_tamil: draft.summary_tamil,
        category: draft.category,
        required_skills: draft.required_skills,
        gender_tag: draft.gender_tag,
        pwd_eligible: draft.pwd_eligible,
        pwd_only: draft.category === 'PwD Opportunity',
        eligible_stages: ['College Student', 'Graduate', 'Job Seeker', 'Startup Founder'],
        is_job_opening:
          draft.category === 'Product Company / MNC' || draft.category === 'Company Careers',
        pwd_benefit_note: draft.pwd_benefit_note,
        direct_link,
        link_label: `Visit ${source_name}`,
        fallback_link: direct_link,
        portal_note: 'Verified official submission summarized with Gemini.',
        source_name,
        last_date,
      });

      res.status(201).json({ opportunity: saved });
    } catch (err) {
      if (err instanceof GeminiRouteError) {
        res.status(err.status).json({ error: err.message, errorCode: err.code });
        return;
      }
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Gemini Tamil summarization failed.',
      });
    }
  });

  // 5. Skill-to-Job Role Matcher
  app.get('/api/roles/match', async (_req, res) => {
    try {
      const profile = await getActiveProfile();
      const opportunities = await getAllOpportunities();
      const roles = computeRoleRecommendations(profile, opportunities);
      res.json({ roles, skills: profile.skills });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Role matching failed' });
    }
  });

  // 6. LinkedIn-Style Community Posts
  app.get('/api/posts', async (_req, res) => {
    try {
      const posts = await getAllPosts();
      res.json({ posts });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load posts' });
    }
  });

  app.post('/api/posts', async (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const content = String(body.content || '').trim().slice(0, 800);
      const projectLink = String(body.project_link || '').trim();
      const validTypes = ['Build Update', 'Referral Open', 'Prep Note', 'Startup Launch'] as const;
      const post_type = validTypes.includes(body.post_type as (typeof validTypes)[number])
        ? (body.post_type as (typeof validTypes)[number])
        : 'Build Update';

      if (!content) {
        res.status(400).json({ error: 'Post content cannot be empty.' });
        return;
      }
      if (projectLink && !isSafeHttpUrl(projectLink)) {
        res.status(400).json({ error: 'Project link must be a valid public http(s) URL.' });
        return;
      }

      const profile = await getActiveProfile();
      const created = await insertPost({
        user_id: profile.id,
        author_name: profile.name,
        author_role: `${profile.education_status}${profile.college_or_org ? ` · ${profile.college_or_org}` : ''}`,
        author_avatar: profile.avatar_url,
        post_type,
        content,
        project_link: projectLink,
        link_label: projectLink ? 'Open Verified Link' : '',
      });
      res.status(201).json({ post: created });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to create post' });
    }
  });

  app.post('/api/posts/:id/like', async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid post ID' });
        return;
      }
      const updated = await incrementPostLike(id);
      if (!updated) {
        res.status(404).json({ error: 'Post not found' });
        return;
      }
      res.json({ post: updated });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to like post' });
    }
  });

  // 7. Prep Hub Modules (Aptitude + DSA)
  app.get('/api/prep', async (_req, res) => {
    try {
      const modules = await getPrepModules();
      res.json(modules);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load prep modules' });
    }
  });

  // 8. DSA Automated Test-Case Runner (/api/code/run)
  app.post('/api/code/run', async (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const problemId = Number(body.problemId);
      const language = String(body.language || 'javascript') as SupportedLanguage;
      const code = String(body.code || '');

      if (!Number.isInteger(problemId) || problemId <= 0) {
        res.status(400).json({ error: 'Valid problemId is required.' });
        return;
      }
      if (!(language in COMPILER_MAP)) {
        res.status(400).json({ error: 'Unsupported language.' });
        return;
      }
      if (!code.trim() || code.length > 32_000) {
        res.status(400).json({ error: 'Code must be between 1 and 32,000 characters.' });
        return;
      }

      const problem = await getDsaProblemById(problemId);
      if (!problem) {
        res.status(404).json({ error: 'DSA problem not found.' });
        return;
      }

      const apiKey = process.env.ONLINECOMPILER_API_KEY;
      const results: CodeTestResult[] = [];

      if (apiKey) {
        for (let i = 0; i < problem.test_cases.length; i++) {
          const tc = problem.test_cases[i];
          const exec = await runViaOnlineCompiler(language, code, tc.input, apiKey);
          const passed = !exec.error && exec.output.trim() === tc.expected.trim();
          results.push({
            index: i + 1,
            hidden: tc.hidden,
            input: tc.hidden ? 'Hidden test case' : tc.input,
            expected: tc.hidden ? 'Hidden' : tc.expected,
            actual: tc.hidden ? (passed ? 'Matched expected output' : 'Output mismatch') : exec.output,
            passed,
            error: exec.error,
            runtimeMs: exec.runtimeMs,
          });
        }

        const passedCount = results.filter((r) => r.passed).length;
        const payload: CodeRunResponse = {
          engine: 'onlinecompiler.io',
          passedCount,
          totalCount: results.length,
          results,
        };
        res.json(payload);
        return;
      }

      if (language === 'javascript') {
        for (let i = 0; i < problem.test_cases.length; i++) {
          const tc = problem.test_cases[i];
          const exec = runJsInIsolatedSandbox(code, tc.input);
          const passed = !exec.error && exec.output.trim() === tc.expected.trim();
          results.push({
            index: i + 1,
            hidden: tc.hidden,
            input: tc.hidden ? 'Hidden test case' : tc.input,
            expected: tc.hidden ? 'Hidden' : tc.expected,
            actual: tc.hidden ? (passed ? 'Matched expected output' : 'Output mismatch') : exec.output,
            passed,
            error: exec.error,
            runtimeMs: exec.runtimeMs,
          });
        }
        const passedCount = results.filter((r) => r.passed).length;
        const payload: CodeRunResponse = {
          engine: 'local-js-sandbox',
          passedCount,
          totalCount: results.length,
          results,
          message:
            'Executed in local Node.js sandbox. Add ONLINECOMPILER_API_KEY in Environment Variables to also compile Python, C, C++, and Java.',
        };
        res.json(payload);
        return;
      }

      const payload: CodeRunResponse = {
        engine: 'unconfigured',
        passedCount: 0,
        totalCount: problem.test_cases.length,
        results: [],
        message: `To execute ${language.toUpperCase()} code remotely via onlinecompiler.io, add ONLINECOMPILER_API_KEY in Environment Variables (or switch to JavaScript to run immediately in the built-in sandbox).`,
      };
      res.json(payload);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Code execution failed.',
      });
    }
  });

  // 9. Multi-turn Gemini AI Career & Recommendation Agent (/api/agent/chat)
  app.post('/api/agent/chat', async (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const rawMessages = Array.isArray(body.messages) ? body.messages : [];
      const thinkingMode = Boolean(body.thinkingMode);
      const prefRaw = String(body.languagePreference || 'bilingual');
      const languagePreference =
        prefRaw === 'tamil' || prefRaw === 'english' ? prefRaw : 'bilingual';

      const messages: AgentChatTurn[] = rawMessages
        .filter(
          (m): m is Record<string, unknown> =>
            typeof m === 'object' &&
            m !== null &&
            (m.role === 'user' || m.role === 'model') &&
            typeof m.text === 'string' &&
            m.text.trim().length > 0,
        )
        .slice(-16)
        .map((m) => ({
          role: m.role as 'user' | 'model',
          text: String(m.text).slice(0, 4000),
        }));

      if (messages.length === 0 || messages[messages.length - 1].role !== 'user') {
        res.status(400).json({ error: 'Please send a user message.' });
        return;
      }

      const profile = await getActiveProfile();
      const opportunities = await getAllOpportunities();
      const roleMatches = computeRoleRecommendations(profile, opportunities);

      const reply = await runCareerAgentChat({
        messages,
        thinkingMode,
        languagePreference,
        profile,
        opportunities,
        roleMatches,
      });

      res.json(reply);
    } catch (err) {
      if (err instanceof GeminiRouteError) {
        res.status(err.status).json({ error: err.message, errorCode: err.code });
        return;
      }
      const msg = err instanceof Error ? err.message : 'AI Career Mentor request failed.';
      res.status(500).json({ error: msg });
    }
  });

  // 10. Verified Telegram Channel Broadcast (/api/telegram/broadcast)
  app.post('/api/telegram/broadcast', async (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const opportunityId = Number(body.opportunityId);
      if (!Number.isInteger(opportunityId) || opportunityId <= 0) {
        res.status(400).json({ error: 'Valid opportunityId is required.' });
        return;
      }

      const token = process.env.TELEGRAM_BOT_TOKEN;
      const channelId = process.env.TELEGRAM_CHANNEL_ID;
      if (!token || !channelId) {
        res.status(400).json({
          error:
            'TELEGRAM_BOT_TOKEN and TELEGRAM_CHANNEL_ID are not set in environment secrets yet. Configure them in Environment Variables to enable live Telegram channel broadcasts.',
        });
        return;
      }

      const opp = await getOpportunityById(opportunityId);
      if (!opp) {
        res.status(404).json({ error: 'Opportunity not found.' });
        return;
      }

      const text = [
        `TN Career, Startup & Prep Hub — Verified Alert`,
        `${opp.title} (${opp.organization})`,
        `Category: ${opp.category} | Location: ${opp.location}`,
        `Tamil Summary: ${opp.summary_tamil}`,
        opp.pwd_eligible ? `PwD / Inclusion: ${opp.pwd_benefit_note}` : '',
        `Deadline: ${opp.last_date}`,
        `Official Apply / Source: ${opp.direct_link}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const tgRes = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: channelId,
          text,
          disable_web_page_preview: false,
        }),
      });

      const tgJson = (await tgRes.json().catch(() => ({}))) as {
        ok?: boolean;
        description?: string;
      };
      if (!tgRes.ok || !tgJson.ok) {
        res.status(502).json({
          error: tgJson.description || `Telegram API returned HTTP ${tgRes.status}`,
        });
        return;
      }

      res.json({ ok: true, message: 'Alert published to Telegram channel.' });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Telegram broadcast failed.',
      });
    }
  });

  return app;
}
