import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  GenderTag,
  Opportunity,
  OpportunityCategory,
  RoleRecommendation,
  UserProfile,
} from '../src/types.ts';

export class GeminiRouteError extends Error {
  status: number;
  code: 'MISSING_KEY' | 'API_KEY_INVALID' | 'QUOTA_PAID_REQUIRED' | 'OVERLOADED' | 'UPSTREAM_ERROR';

  constructor(message: string, status: number, code: GeminiRouteError['code']) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new GeminiRouteError(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets (or Vercel Environment Variables).',
      500,
      'MISSING_KEY',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`TIMEOUT: ${label} exceeded ${ms}ms`));
    }, ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

function isTransientOverload(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('TIMEOUT') ||
    msg.includes('overloaded') ||
    msg.includes('high demand') ||
    msg.includes('ECONNRESET') ||
    msg.includes('fetch failed')
  );
}

function classifyGeminiError(err: unknown, modelUsed: string): GeminiRouteError {
  if (err instanceof GeminiRouteError) return err;
  const raw = err instanceof Error ? err.message : String(err);

  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return new GeminiRouteError(
      'Gemini API key is invalid or unauthorized. Please check your GEMINI_API_KEY in Settings > Secrets.',
      403,
      'API_KEY_INVALID',
    );
  }

  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED') || raw.includes('quota')) {
    if (modelUsed === 'gemini-4-carbon') {
      return new GeminiRouteError(
        'Deep Thinking Mode (gemini-4-carbon) requires a billing-enabled Gemini API key in Settings > Secrets. Click "Retry with Fast Chat" below to continue immediately.',
        429,
        'QUOTA_PAID_REQUIRED',
      );
    }
    return new GeminiRouteError(
      'Gemini API rate limit reached temporarily. Please wait a few seconds and retry, or select a billing-enabled key in Settings > Secrets.',
      429,
      'QUOTA_PAID_REQUIRED',
    );
  }

  if (isTransientOverload(err)) {
    return new GeminiRouteError(
      'Gemini is temporarily busy. Please click Retry with Fast Chat in a moment.',
      503,
      'OVERLOADED',
    );
  }

  return new GeminiRouteError(
    'Unable to complete the Gemini request right now. Please try again.',
    502,
    'UPSTREAM_ERROR',
  );
}

export interface AgentChatTurn {
  role: 'user' | 'model';
  text: string;
}

export async function runCareerAgentChat(params: {
  messages: AgentChatTurn[];
  thinkingMode: boolean;
  languagePreference: 'bilingual' | 'tamil' | 'english';
  profile: UserProfile;
  opportunities: Opportunity[];
  roleMatches: RoleRecommendation[];
}): Promise<{ text: string; modelUsed: string }> {
  const ai = getAiClient();

  const languageDirective =
    params.languagePreference === 'tamil'
      ? 'Respond primarily in natural, clear Tamil (keep technical terms, code, and URLs in English).'
      : params.languagePreference === 'english'
        ? 'Respond in crisp, clear English with brief Tamil takeaways where helpful.'
        : 'Respond in clear, friendly Tamil + Tanglish + English (keep code, role titles, and URLs in English).';

  const verifiedContext = params.opportunities
    .slice(0, 8)
    .map(
      (o) =>
        `- [${o.category}] ${o.title} (${o.organization}) | Skills: ${o.required_skills.join(', ')} | PwD: ${o.pwd_eligible ? 'Yes' : 'No'} | Link: ${o.direct_link}`,
    )
    .join('\n');

  const roleContext = params.roleMatches
    .slice(0, 3)
    .map(
      (r) =>
        `- ${r.role} (${r.match_percent}% match; gaps: ${r.missing_skills.slice(0, 3).join(', ') || 'None'})`,
    )
    .join('\n');

  const systemInstruction = `You are the Senior Full-Stack & Career AI Mentor inside "TN Career, Startup & Prep Hub" for Tamil Nadu college students, graduates, job seekers, and startup founders (NO K-12 content).

User Profile:
- Name: ${params.profile.name} | Status: ${params.profile.education_status} (${params.profile.college_or_org})
- Gender: ${params.profile.gender} | PwD: ${params.profile.is_pwd ? 'Yes (highlight PwD scholarships, 4% TNPSC quota, inclusive hiring)' : 'No'}
- Skills: ${params.profile.skills.join(', ') || 'Not listed'}

Top Role Matches:
${roleContext}

Verified Platform Links (cite ONLY these links; never invent URLs or dates):
${verifiedContext}

Rules:
1. ${languageDirective}
2. Keep replies crisp (around 100-180 words unless asked for a deep roadmap), structured with short bullet points, and directly actionable for interviews and applications.`;

  const contents = params.messages.map((m) => ({
    role: m.role,
    parts: [{ text: m.text }],
  }));

  // Deep Thinking Mode: gemini-4-carbon with ThinkingLevel.HIGH and NO maxOutputTokens
  if (params.thinkingMode) {
    const modelUsed = 'gemini-4-carbon';
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: modelUsed,
          contents,
          config: {
            systemInstruction,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.HIGH,
            },
          },
        }),
        22_000,
        modelUsed,
      );
      return {
        text: (response.text ?? '').trim() || 'Unable to generate a response right now.',
        modelUsed,
      };
    } catch (err) {
      throw classifyGeminiError(err, modelUsed);
    }
  }

  // Fast Chat: gemini-3.5-flash-lite first for reliable low-latency replies, with gemini-4-hydrogen (ThinkingLevel.LOW) fallback
  const fastCandidates: Array<{
    model: 'gemini-3.5-flash-lite' | 'gemini-4-hydrogen';
    thinkingLevel?: ThinkingLevel;
  }> = [
    { model: 'gemini-3.5-flash-lite' },
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
  ];

  let lastErr: unknown;
  for (const candidate of fastCandidates) {
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: candidate.model,
          contents,
          config: {
            systemInstruction,
            ...(candidate.thinkingLevel
              ? { thinkingConfig: { thinkingLevel: candidate.thinkingLevel } }
              : {}),
          },
        }),
        25_000,
        candidate.model,
      );
      return {
        text: (response.text ?? '').trim() || 'Unable to generate a response right now.',
        modelUsed: candidate.model,
      };
    } catch (err) {
      lastErr = err;
      if (!isTransientOverload(err)) {
        throw classifyGeminiError(err, candidate.model);
      }
    }
  }

  throw classifyGeminiError(lastErr, fastCandidates[0].model);
}

export interface SummarizedOpportunityDraft {
  summary_english: string;
  summary_tamil: string;
  category: OpportunityCategory;
  required_skills: string[];
  gender_tag: GenderTag;
  pwd_eligible: boolean;
  pwd_benefit_note: string;
}

export async function summarizeAndTagOpportunity(input: {
  title: string;
  organization: string;
  location: string;
  rawDescription: string;
}): Promise<SummarizedOpportunityDraft> {
  const ai = getAiClient();

  const prompt = `Analyze the following verified career, startup, scholarship, or Tamil Nadu exam notification for college students, graduates, job seekers, and founders.
Return a strict JSON object with:
- summary_english: 2 concise, factual sentences in English.
- summary_tamil: 2 crisp, accurate, natural sentences in Tamil summarizing who can apply and what it offers.
- category: one of "Product Company / MNC", "Company Careers", "Govt Startup Portal", "Govt Skill Portal", "TN Exam", "TN Scholarship", "PwD Opportunity".
- required_skills: array of 2 to 6 concise skill/eligibility keywords (e.g., "Python", "React", "SQL", "DSA", "Aptitude", "College Student").
- gender_tag: "women_specific" ONLY if restricted to or specifically targeted at women, otherwise "all_genders".
- pwd_eligible: boolean (true unless explicitly excluded).
- pwd_benefit_note: 1 short sentence describing accessibility, reservation, or PwD support (or standard equal-opportunity note).

Title: ${input.title}
Organization: ${input.organization}
Location: ${input.location}
Details:
${input.rawDescription}`;

  const schemaConfig = {
    responseMimeType: 'application/json',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        summary_english: { type: Type.STRING },
        summary_tamil: { type: Type.STRING },
        category: { type: Type.STRING },
        required_skills: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        gender_tag: { type: Type.STRING },
        pwd_eligible: { type: Type.BOOLEAN },
        pwd_benefit_note: { type: Type.STRING },
      },
      required: [
        'summary_english',
        'summary_tamil',
        'category',
        'required_skills',
        'gender_tag',
        'pwd_eligible',
        'pwd_benefit_note',
      ],
    },
  };

  const candidates: Array<{
    model: 'gemini-3.5-flash-lite' | 'gemini-4-hydrogen';
    thinkingLevel?: ThinkingLevel;
  }> = [
    { model: 'gemini-3.5-flash-lite' },
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
  ];

  let responseText = '{}';
  let lastErr: unknown;

  for (const candidate of candidates) {
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: candidate.model,
          contents: prompt,
          config: {
            ...schemaConfig,
            ...(candidate.thinkingLevel
              ? { thinkingConfig: { thinkingLevel: candidate.thinkingLevel } }
              : {}),
          },
        }),
        12_000,
        candidate.model,
      );
      responseText = (response.text ?? '{}').trim();
      lastErr = null;
      break;
    } catch (err) {
      lastErr = err;
      if (!isTransientOverload(err)) {
        throw classifyGeminiError(err, candidate.model);
      }
    }
  }

  if (lastErr) {
    throw classifyGeminiError(lastErr, candidates[0].model);
  }

  const parsed = JSON.parse(responseText) as Partial<SummarizedOpportunityDraft>;

  const validCategories: OpportunityCategory[] = [
    'Product Company / MNC',
    'Company Careers',
    'Govt Startup Portal',
    'Govt Skill Portal',
    'TN Exam',
    'TN Scholarship',
    'PwD Opportunity',
  ];
  const category = validCategories.includes(parsed.category as OpportunityCategory)
    ? (parsed.category as OpportunityCategory)
    : 'Company Careers';

  const genderTag: GenderTag =
    parsed.gender_tag === 'women_specific' ? 'women_specific' : 'all_genders';

  return {
    summary_english: String(parsed.summary_english || input.rawDescription).slice(0, 420),
    summary_tamil: String(
      parsed.summary_tamil ||
        `${input.organization} வழங்கும் ${input.title} வாய்ப்பு. அதிகாரப்பூர்வ இணைப்பு மூலம் விண்ணப்பிக்கலாம்.`,
    ).slice(0, 460),
    category,
    required_skills: Array.isArray(parsed.required_skills)
      ? parsed.required_skills
          .map((s) => String(s).trim())
          .filter(Boolean)
          .slice(0, 6)
      : ['Problem Solving'],
    gender_tag: genderTag,
    pwd_eligible: Boolean(parsed.pwd_eligible ?? true),
    pwd_benefit_note: String(
      parsed.pwd_benefit_note || 'Check official portal for accessibility and PwD accommodations.',
    ).slice(0, 220),
  };
}
