import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  GenderTag,
  Opportunity,
  OpportunityCategory,
  RoleRecommendation,
  UserProfile,
} from '../src/types.ts';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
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
      ? 'Respond primarily in natural, clear Tamil (keeping technical terms, code snippets, and official portal names in English).'
      : params.languagePreference === 'english'
        ? 'Respond in crisp, clear English with brief Tamil headings or key takeaways where helpful.'
        : 'Respond in friendly, clear Tamil + Tanglish + English (explain concepts clearly in simple Tamil/Tanglish while keeping technical terms, role titles, and links clean in English).';

  const verifiedContext = params.opportunities
    .slice(0, 12)
    .map(
      (o) =>
        `- [${o.category}] ${o.title} (${o.organization}, ${o.location}) | Skills: ${o.required_skills.join(', ')} | Gender: ${o.gender_tag} | PwD Eligible: ${o.pwd_eligible ? 'Yes' : 'No'} (${o.pwd_benefit_note}) | Official Link: ${o.direct_link}`,
    )
    .join('\n');

  const roleContext = params.roleMatches
    .slice(0, 5)
    .map(
      (r) =>
        `- ${r.role} (${r.match_percent}% match) | Matched: ${r.matched_skills.join(', ') || 'None'} | Gaps: ${r.missing_skills.join(', ') || 'None'}`,
    )
    .join('\n');

  const systemInstruction = `You are the Senior Full-Stack, Career & Tamil Nadu Opportunities AI Mentor inside "TN Career, Startup & Prep Hub".
Target Audience: STRICTLY College Students, Graduates, Job Seekers, and Startup Founders in Tamil Nadu (NO K-12 / school content).

Active User Profile (from live SQLite database):
- Name: ${params.profile.name}
- Education / Role: ${params.profile.education_status} (${params.profile.college_or_org})
- Gender: ${params.profile.gender}
- Person with Disability (PwD): ${params.profile.is_pwd ? 'Yes — PROACTIVELY surface PwD scholarships (NSP DEPwD, TN Differently Abled Welfare), 4% TNPSC RPwD Act reservation, scribe/extra-time benefits, and inclusive employers.' : 'No (still keep advice inclusive if asked).'}
- Current Skills: ${params.profile.skills.join(', ') || 'Not listed yet'}

Top Computed Role Matches:
${roleContext}

Verified Opportunities Currently in Platform Database (NEVER hallucinate fake apply URLs, deadlines, or exam dates — cite ONLY verified links from this list or state that users should check the official portal):
${verifiedContext}

Rules:
1. ${languageDirective}
2. Keep recommendations actionable, structured with clean bullet points, and grounded in the user's real skills and inclusive eligibility.
3. For DSA/interview/architecture questions, teach step-by-step so a 1st-year B.E. CSE student can explain it confidently in interviews.
4. Never fabricate job links or fake dates.`;

  const contents = params.messages.map((m) => ({
    role: m.role,
    parts: [{ text: m.text }],
  }));

  if (params.thinkingMode) {
    const modelUsed = 'gemini-4-carbon';
    const response = await ai.models.generateContent({
      model: modelUsed,
      contents,
      config: {
        systemInstruction,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.HIGH,
        },
      },
    });
    return {
      text: (response.text ?? '').trim() || 'Unable to generate a response right now.',
      modelUsed,
    };
  }

  const modelUsed = 'gemini-4-hydrogen';
  const response = await ai.models.generateContent({
    model: modelUsed,
    contents,
    config: {
      systemInstruction,
    },
  });

  return {
    text: (response.text ?? '').trim() || 'Unable to generate a response right now.',
    modelUsed,
  };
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
- category: one of "Startup Job", "Company Referral", "TN Exam", "TN Scholarship", "PwD Opportunity".
- required_skills: array of 2 to 6 concise skill/eligibility keywords (e.g., "Python", "React", "SQL", "DSA", "Aptitude", "College Student").
- gender_tag: "women_specific" ONLY if restricted to or specifically targeted at women, otherwise "all_genders".
- pwd_eligible: boolean (true unless explicitly excluded).
- pwd_benefit_note: 1 short sentence describing accessibility, reservation, or PwD support (or standard equal-opportunity note).

Title: ${input.title}
Organization: ${input.organization}
Location: ${input.location}
Details:
${input.rawDescription}`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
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
    },
  });

  const rawJson = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawJson) as Partial<SummarizedOpportunityDraft>;

  const validCategories: OpportunityCategory[] = [
    'Startup Job',
    'Company Referral',
    'TN Exam',
    'TN Scholarship',
    'PwD Opportunity',
  ];
  const category = validCategories.includes(parsed.category as OpportunityCategory)
    ? (parsed.category as OpportunityCategory)
    : 'Startup Job';

  const genderTag: GenderTag =
    parsed.gender_tag === 'women_specific' ? 'women_specific' : 'all_genders';

  return {
    summary_english:
      String(parsed.summary_english || input.rawDescription).slice(0, 420),
    summary_tamil:
      String(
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
