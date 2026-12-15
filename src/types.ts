export type GenderOption = 'Male' | 'Female' | 'Other';
export type EducationStatus = 'College Student' | 'Graduate' | 'Job Seeker' | 'Startup Founder';

export type OpportunityCategory =
  | 'Product Company / MNC'
  | 'Company Careers'
  | 'Govt Startup Portal'
  | 'Govt Skill Portal'
  | 'TN Exam'
  | 'TN Scholarship'
  | 'PwD Opportunity';

export type GenderTag = 'all_genders' | 'women_specific';

export interface UserProfile {
  id: number;
  name: string;
  gender: GenderOption;
  is_pwd: boolean;
  skills: string[];
  education_status: EducationStatus;
  college_or_org: string;
  bio: string;
  avatar_url: string;
}

export interface Opportunity {
  id: number;
  title: string;
  organization: string;
  location: string;
  summary_english: string;
  summary_tamil: string;
  category: OpportunityCategory;
  required_skills: string[];
  gender_tag: GenderTag;
  pwd_eligible: boolean;
  pwd_only: boolean;
  eligible_stages: EducationStatus[];
  is_job_opening: boolean;
  pwd_benefit_note: string;
  direct_link: string;
  link_label: string;
  fallback_link: string;
  portal_note: string;
  source_name: string;
  last_date: string;
  created_at: string;
  eligible_for_profile?: boolean;
  eligibility_reason?: string;
  match_score?: number | null;
  matched_skills?: string[];
  missing_skills?: string[];
}

export interface CommunityPost {
  id: number;
  user_id: number;
  author_name: string;
  author_role: string;
  author_avatar: string;
  post_type: 'Build Update' | 'Referral Open' | 'Prep Note' | 'Startup Launch';
  content: string;
  project_link: string;
  link_label: string;
  likes: number;
  created_at: string;
}

export interface RoleRecommendation {
  role: string;
  tamil_title: string;
  match_percent: number;
  matched_skills: string[];
  missing_skills: string[];
  recommended_prep: string;
  openings_count: number;
  sample_companies: string[];
}

export interface AptitudeQuestion {
  id: string;
  question: string;
  question_tamil: string;
  options: string[];
  correct_index: number;
  explanation: string;
}

export interface AptitudeModule {
  id: number;
  slug: string;
  title: string;
  title_tamil: string;
  duration_minutes: number;
  difficulty: 'Foundation' | 'Intermediate' | 'Placement Ready';
  tutorial_markdown: string;
  tutorial_tamil: string;
  questions: AptitudeQuestion[];
}

export interface DsaTestCase {
  input: string;
  expected: string;
  hidden: boolean;
}

export type SupportedLanguage = 'javascript' | 'python' | 'cpp' | 'java' | 'c';

export interface DsaProblem {
  id: number;
  slug: string;
  title: string;
  title_tamil: string;
  difficulty: 'Easy' | 'Medium';
  company_tags: string[];
  statement: string;
  statement_tamil: string;
  input_format: string;
  output_format: string;
  constraints: string[];
  starter_code: Record<SupportedLanguage, string>;
  test_cases: DsaTestCase[];
}

export interface CodeTestResult {
  index: number;
  hidden: boolean;
  input: string;
  expected: string;
  actual: string;
  passed: boolean;
  error?: string;
  runtimeMs?: number;
}

export interface CodeRunResponse {
  engine: 'onlinecompiler.io' | 'local-js-sandbox' | 'unconfigured';
  passedCount: number;
  totalCount: number;
  results: CodeTestResult[];
  message?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  modelUsed?: string;
  thinkingMode?: boolean;
  timestamp: string;
}

export interface LinkHealthResult {
  reachable: boolean;
  status?: number;
  note: string;
  fallbackLink?: string;
}

export interface IntegrationStatus {
  geminiConfigured: boolean;
  compilerConfigured: boolean;
  telegramConfigured: boolean;
}
