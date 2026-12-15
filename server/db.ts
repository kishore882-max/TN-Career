import fs from 'fs';
import { createRequire } from 'module';
import os from 'os';
import path from 'path';
import initSqlJs, { type Database, type SqlValue } from 'sql.js';
import type {
  AptitudeModule,
  CommunityPost,
  DsaProblem,
  EducationStatus,
  GenderOption,
  GenderTag,
  Opportunity,
  OpportunityCategory,
  UserProfile,
} from '../src/types.ts';

const require = createRequire(import.meta.url);
const CURRENT_SCHEMA_VERSION = '2';

const KISHORE_AVATAR = '/src/assets/images/avatar_student_kishore_1797297770641.jpg';
const ARUN_AVATAR = '/src/assets/images/avatar_engineer_arun_1797260117987.jpg';
const PRIYA_AVATAR = '/src/assets/images/avatar_student_priya_1797260118043.jpg';
const KARTHIK_AVATAR = '/src/assets/images/avatar_founder_karthik_1797260119149.jpg';

function resolveWritableDbPath(): { dir: string; file: string } {
  const candidates = [
    path.resolve(process.cwd(), 'data'),
    path.join(os.tmpdir(), 'tn-career-hub-data'),
  ];
  for (const dir of candidates) {
    try {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.accessSync(dir, fs.constants.W_OK);
      return { dir, file: path.join(dir, 'tn_career_hub.sqlite') };
    } catch {
      // Try next writable directory
    }
  }
  const fallbackDir = os.tmpdir();
  return { dir: fallbackDir, file: path.join(fallbackDir, 'tn_career_hub.sqlite') };
}

const { dir: DB_DIR, file: DB_PATH } = resolveWritableDbPath();

let dbInstance: Database | null = null;

function persistDb(db: Database): void {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    const binaryArray = db.export();
    fs.writeFileSync(DB_PATH, Buffer.from(binaryArray));
  } catch (err) {
    console.warn(
      'SQLite disk persist skipped (running in-memory):',
      err instanceof Error ? err.message : err,
    );
  }
}

function queryAll<T extends Record<string, unknown>>(
  db: Database,
  sql: string,
  params: SqlValue[] = [],
): T[] {
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params);
    const rows: T[] = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject() as T);
    }
    return rows;
  } finally {
    stmt.free();
  }
}

function queryOne<T extends Record<string, unknown>>(
  db: Database,
  sql: string,
  params: SqlValue[] = [],
): T | null {
  const rows = queryAll<T>(db, sql, params);
  return rows.length > 0 ? rows[0] : null;
}

function runStatement(db: Database, sql: string, params: SqlValue[] = []): void {
  const stmt = db.prepare(sql);
  try {
    stmt.run(params);
  } finally {
    stmt.free();
  }
  persistDb(db);
}

function createSchema(db: Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      gender TEXT NOT NULL,
      is_pwd INTEGER NOT NULL DEFAULT 0,
      skills TEXT NOT NULL,
      education_status TEXT NOT NULL,
      college_or_org TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      avatar_url TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      author_name TEXT NOT NULL,
      author_role TEXT NOT NULL,
      author_avatar TEXT NOT NULL,
      post_type TEXT NOT NULL DEFAULT 'Build Update',
      content TEXT NOT NULL,
      project_link TEXT NOT NULL DEFAULT '',
      link_label TEXT NOT NULL DEFAULT 'View Resource',
      likes INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS opportunities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      organization TEXT NOT NULL,
      location TEXT NOT NULL,
      summary_english TEXT NOT NULL,
      summary_tamil TEXT NOT NULL,
      category TEXT NOT NULL,
      required_skills TEXT NOT NULL,
      gender_tag TEXT NOT NULL DEFAULT 'all_genders',
      pwd_eligible INTEGER NOT NULL DEFAULT 1,
      pwd_only INTEGER NOT NULL DEFAULT 0,
      eligible_stages TEXT NOT NULL DEFAULT '["College Student","Graduate","Job Seeker","Startup Founder"]',
      is_job_opening INTEGER NOT NULL DEFAULT 0,
      pwd_benefit_note TEXT NOT NULL DEFAULT '',
      direct_link TEXT NOT NULL,
      link_label TEXT NOT NULL DEFAULT 'Open Official Portal',
      fallback_link TEXT NOT NULL DEFAULT '',
      portal_note TEXT NOT NULL DEFAULT '',
      source_name TEXT NOT NULL,
      last_date TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS prep_modules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      module_type TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      title_tamil TEXT NOT NULL,
      payload_json TEXT NOT NULL
    );
  `);
}

function getColumnNames(db: Database, tableName: string): Set<string> {
  const rows = queryAll<{ name: string }>(db, `PRAGMA table_info(${tableName})`);
  return new Set(rows.map((r) => String(r.name)));
}

function ensureMigrations(db: Database): boolean {
  const oppCols = getColumnNames(db, 'opportunities');
  if (!oppCols.has('pwd_only')) {
    db.exec('ALTER TABLE opportunities ADD COLUMN pwd_only INTEGER NOT NULL DEFAULT 0;');
  }
  if (!oppCols.has('eligible_stages')) {
    db.exec(
      `ALTER TABLE opportunities ADD COLUMN eligible_stages TEXT NOT NULL DEFAULT '["College Student","Graduate","Job Seeker","Startup Founder"]';`,
    );
  }
  if (!oppCols.has('is_job_opening')) {
    db.exec('ALTER TABLE opportunities ADD COLUMN is_job_opening INTEGER NOT NULL DEFAULT 0;');
  }
  if (!oppCols.has('link_label')) {
    db.exec(
      `ALTER TABLE opportunities ADD COLUMN link_label TEXT NOT NULL DEFAULT 'Open Official Portal';`,
    );
  }
  if (!oppCols.has('fallback_link')) {
    db.exec(`ALTER TABLE opportunities ADD COLUMN fallback_link TEXT NOT NULL DEFAULT '';`);
  }
  if (!oppCols.has('portal_note')) {
    db.exec(`ALTER TABLE opportunities ADD COLUMN portal_note TEXT NOT NULL DEFAULT '';`);
  }

  const postCols = getColumnNames(db, 'posts');
  if (!postCols.has('link_label')) {
    db.exec(`ALTER TABLE posts ADD COLUMN link_label TEXT NOT NULL DEFAULT 'View Resource';`);
  }

  const versionRow = queryOne<{ value: string }>(
    db,
    'SELECT value FROM app_meta WHERE key = ?',
    ['schema_version'],
  );
  return versionRow?.value !== CURRENT_SCHEMA_VERSION;
}

function getSeedOpportunities() {
  return [
    {
      title: 'Software Developer — Freshers & Campus Track',
      organization: 'Zoho Corporation',
      location: 'Chennai / Tenkasi / Madurai',
      summary_english:
        'Engineering track for college students and recent graduates strong in C, C++, Java, and core DSA problem solving. Focuses on practical coding rounds over GPA cutoffs.',
      summary_tamil:
        'கல்லூரி மாணவர்கள் மற்றும் பட்டதாரிகளுக்கான Zoho மென்பொருள் பொறியாளர் வாய்ப்பு. C, C++, Java மற்றும் DSA திறன் உள்ளவர்கள் Careers தளம் வழியாக விண்ணப்பிக்கலாம்.',
      category: 'Product Company / MNC' as OpportunityCategory,
      required_skills: ['C', 'C++', 'Java', 'DSA', 'SQL'],
      gender_tag: 'all_genders' as GenderTag,
      pwd_eligible: 1,
      pwd_only: 0,
      eligible_stages: ['College Student', 'Graduate', 'Job Seeker'] as EducationStatus[],
      is_job_opening: 1,
      pwd_benefit_note:
        'Inclusive campus & off-campus assessment accommodations available upon request.',
      direct_link: 'https://careers.zohocorp.com/jobs/Careers',
      link_label: 'View Careers Page',
      fallback_link: 'https://www.zohocorp.com/careers/',
      portal_note: '',
      source_name: 'Zoho Official Careers',
      last_date: 'Rolling Applications',
      created_at: '2026-12-10',
    },
    {
      title: 'Associate Software Engineer — Frontend & Full-Stack (0–2 Yrs)',
      organization: 'Freshworks',
      location: 'Chennai (Global Infocity)',
      summary_english:
        'Full-time SaaS engineering role building React, TypeScript, and Node.js interfaces for global customers. Suited for graduates and early-career job seekers.',
      summary_tamil:
        'சென்னை Freshworks நிறுவனத்தில் பட்டதாரிகளுக்கான Frontend மற்றும் Full-Stack பொறியாளர் வேலைவாய்ப்பு. React, JavaScript, TypeScript மற்றும் Node.js அறிவு முக்கியம்.',
      category: 'Product Company / MNC' as OpportunityCategory,
      required_skills: ['JavaScript', 'React', 'TypeScript', 'Node.js', 'SQL'],
      gender_tag: 'all_genders' as GenderTag,
      pwd_eligible: 1,
      pwd_only: 0,
      eligible_stages: ['Graduate', 'Job Seeker'] as EducationStatus[],
      is_job_opening: 1,
      pwd_benefit_note:
        'Equal opportunity employer with accessible Chennai campus and hybrid flexibility.',
      direct_link: 'https://www.freshworks.com/company/careers/',
      link_label: 'View Careers Page',
      fallback_link: '',
      portal_note: '',
      source_name: 'Freshworks Careers',
      last_date: 'Rolling Applications',
      created_at: '2026-12-11',
    },
    {
      title: 'Engineering Intern & Junior Backend Developer',
      organization: 'Chargebee',
      location: 'Chennai / Hybrid',
      summary_english:
        'Join Chennai’s subscription-billing SaaS engineering team working on Python/Java backend services, relational SQL databases, and core DSA optimization.',
      summary_tamil:
        'சென்னை Chargebee SaaS நிறுவனத்தில் Backend மற்றும் கல்லூரி இன்டர்ன்ஷிப் வாய்ப்பு. Python, Java, SQL மற்றும் DSA அடிப்படை வலுவாக உள்ளவர்களுக்கு ஏற்றது.',
      category: 'Company Careers' as OpportunityCategory,
      required_skills: ['Python', 'Java', 'SQL', 'DSA', 'Git'],
      gender_tag: 'all_genders' as GenderTag,
      pwd_eligible: 1,
      pwd_only: 0,
      eligible_stages: ['College Student', 'Graduate', 'Job Seeker'] as EducationStatus[],
      is_job_opening: 1,
      pwd_benefit_note: 'Remote-friendly interview process with assistive technology support.',
      direct_link: 'https://www.chargebee.com/company/careers/',
      link_label: 'View Careers Page',
      fallback_link: '',
      portal_note: '',
      source_name: 'Chargebee Careers',
      last_date: 'Rolling Applications',
      created_at: '2026-12-09',
    },
    {
      title: 'StartupTN — Tamil Nadu Startup Ecosystem & Talent Connect',
      organization: 'StartupTN (Tamil Nadu Startup & Innovation Mission)',
      location: 'Chennai / Coimbatore / Trichy / Madurai',
      summary_english:
        'Official Tamil Nadu government startup portal connecting college innovators, founders, and graduates with state-backed startups, incubators, and TanSeed cohorts.',
      summary_tamil:
        'தமிழ்நாடு அரசின் StartupTN அதிகாரப்பூர்வ தளம் வழியாக ஸ்டார்ட்அப் நிறுவனங்கள், கல்லூரி புத்தாக்கத் திட்டங்கள் மற்றும் தொழில்முனைவோர் நிதியுதவி விவரங்கள்.',
      category: 'Govt Startup Portal' as OpportunityCategory,
      required_skills: ['Python', 'JavaScript', 'React', 'Git', 'SQL'],
      gender_tag: 'all_genders' as GenderTag,
      pwd_eligible: 1,
      pwd_only: 0,
      eligible_stages: ['College Student', 'Graduate', 'Startup Founder'] as EducationStatus[],
      is_job_opening: 0,
      pwd_benefit_note:
        'Dedicated StartupTN inclusion tracks for women founders, SC/ST founders, and differently-abled entrepreneurs.',
      direct_link: 'https://startuptn.in/',
      link_label: 'Visit StartupTN Portal',
      fallback_link: '',
      portal_note: '',
      source_name: 'StartupTN Official Portal',
      last_date: 'Ongoing Cohorts',
      created_at: '2026-12-12',
    },
    {
      title: 'Naan Mudhalvan — Tamil Nadu Industry Skill & Placement Portal',
      organization: 'Tamil Nadu Skill Development Corporation (TNSDC)',
      location: 'All Tamil Nadu Colleges',
      summary_english:
        'Official state skill portal offering free certified courses in Python, Web Development, Cloud, and Aptitude alongside campus placement drives for TN college students.',
      summary_tamil:
        'தமிழ்நாடு கல்லூரி மாணவர்களுக்கான நான் முதல்வன் திறன் மேம்பாட்டுத் தளம். Python, Web, Cloud மற்றும் Placement பயிற்சிகள் இலவசமாகக் கிடைக்கும்.',
      category: 'Govt Skill Portal' as OpportunityCategory,
      required_skills: ['Python', 'HTML/CSS', 'JavaScript', 'Aptitude'],
      gender_tag: 'all_genders' as GenderTag,
      pwd_eligible: 1,
      pwd_only: 0,
      eligible_stages: ['College Student'] as EducationStatus[],
      is_job_opening: 0,
      pwd_benefit_note:
        'Accessible digital modules and dedicated inclusive placement fairs across Tamil Nadu districts.',
      direct_link: 'https://naanmudhalvan.tn.gov.in/',
      link_label: 'Open Skill Portal',
      fallback_link: '',
      portal_note: '',
      source_name: 'Naan Mudhalvan Official',
      last_date: 'Semester-wise Enrollment',
      created_at: '2026-12-12',
    },
    {
      title: 'TNPSC Combined Civil & Technical Services Examination Portal',
      organization: 'Tamil Nadu Public Service Commission (TNPSC)',
      location: 'Tamil Nadu State-wide',
      summary_english:
        'Official TNPSC annual exam planner and recruitment portal for degree holders applying to Group I, Group II/IIA, and Technical Services (CSE / IT) posts.',
      summary_tamil:
        'பட்டதாரிகளுக்கான TNPSC குரூப் I, குரூப் II மற்றும் தொழில்நுட்ப சேவை தேர்வு அறிவிப்புகள். தமிழ் தகுதித் தாள் மற்றும் கணித திறனறிவு தயாரிப்பு முக்கியம்.',
      category: 'TN Exam' as OpportunityCategory,
      required_skills: ['Aptitude', 'Tamil Eligibility', 'Computer Science', 'SQL'],
      gender_tag: 'all_genders' as GenderTag,
      pwd_eligible: 1,
      pwd_only: 0,
      eligible_stages: ['Graduate', 'Job Seeker'] as EducationStatus[],
      is_job_opening: 0,
      pwd_benefit_note:
        '4% horizontal PwD reservation under RPwD Act 2016 + fee exemption & scribe/extra-time facility.',
      direct_link: 'https://www.tnpsc.gov.in/',
      link_label: 'Open TNPSC Portal',
      fallback_link: '',
      portal_note: '',
      source_name: 'TNPSC Official Website',
      last_date: 'Check Annual Planner',
      created_at: '2026-12-13',
    },
    {
      title: 'Tamil Nadu Higher Education Scholarships (UMIS / Tamizh Pudhalvan)',
      organization: 'Higher Education Department, Govt. of Tamil Nadu',
      location: 'Tamil Nadu Higher Education Institutions',
      summary_english:
        'Unified state scholarship registration via UMIS covering First Graduate tuition fee concession, Post-Matric scholarships, and Tamizh Pudhalvan monthly college support.',
      summary_tamil:
        'தமிழ்நாடு கல்லூரி மாணவர்களுக்கான முதல் பட்டதாரி கட்டணச் சலுகை, Post-Matric கல்வி உதவித்தொகை மற்றும் தமிழ்ப் புதல்வன் திட்ட விண்ணப்பத் தளம் (UMIS).',
      category: 'TN Scholarship' as OpportunityCategory,
      required_skills: ['College Student', 'Higher Education'],
      gender_tag: 'all_genders' as GenderTag,
      pwd_eligible: 1,
      pwd_only: 0,
      eligible_stages: ['College Student'] as EducationStatus[],
      is_job_opening: 0,
      pwd_benefit_note:
        'Integrated state verification for first-generation and differently-abled college students.',
      direct_link: 'https://umis.tn.gov.in/',
      link_label: 'Open UMIS Portal',
      fallback_link: 'https://www.tn.gov.in/',
      portal_note:
        'Tamil Nadu state portal (umis.tn.gov.in) may occasionally experience maintenance downtime or slow response outside India.',
      source_name: 'TN UMIS Official Portal',
      last_date: 'Academic Year Verification',
      created_at: '2026-12-10',
    },
    {
      title: 'Pudhumai Penn — Higher Education Financial Assistance Scheme',
      organization: 'Department of Social Welfare & Women Empowerment, Govt. of TN',
      location: 'Tamil Nadu Colleges & Universities',
      summary_english:
        'Monthly Rs. 1,000 direct bank assistance exclusively for eligible female students pursuing undergraduate, diploma, or engineering degrees in Tamil Nadu.',
      summary_tamil:
        'தமிழ்நாட்டில் கல்லூரி மற்றும் பொறியியல் உயர்கல்வி பயிலும் மாணவிகளுக்கு மட்டும் மாதம் ரூ. 1,000 உதவித்தொகை வழங்கும் புதுமைப் பெண் திட்டம்.',
      category: 'TN Scholarship' as OpportunityCategory,
      required_skills: ['College Student', 'Higher Education'],
      gender_tag: 'women_specific' as GenderTag,
      pwd_eligible: 1,
      pwd_only: 0,
      eligible_stages: ['College Student'] as EducationStatus[],
      is_job_opening: 0,
      pwd_benefit_note:
        'Women students with disabilities are fully eligible alongside state disability assistance.',
      direct_link: 'https://www.pudhumaipenn.tn.gov.in/',
      link_label: 'Open Official Portal',
      fallback_link: 'https://www.tn.gov.in/scheme/data_view/87414',
      portal_note:
        'TN govt portal (pudhumaipenn.tn.gov.in) may temporarily be unreachable during scheduled maintenance or from non-Indian IPs.',
      source_name: 'Pudhumai Penn Official Portal',
      last_date: 'Academic Year Portal Open',
      created_at: '2026-12-11',
    },
    {
      title: 'National Scholarship for Students with Disabilities (Post-Matric & Top Class)',
      organization: 'DEPwD — Ministry of Social Justice & Empowerment',
      location: 'Tamil Nadu & All India Colleges',
      summary_english:
        'Dedicated scholarships covering tuition, maintenance allowance, book/computer grants, and assistive software strictly for college/engineering students holding a valid UDID / >=40% disability certificate.',
      summary_tamil:
        'மாற்றுத்திறனாளி (PwD >=40% UDID) கல்லூரி மற்றும் பொறியியல் மாணவர்களுக்கான மத்திய அரசின் உயர்கல்வி உதவித்தொகை. கல்விக்கட்டணம் மற்றும் உதவி உபகரண நிதியுதவி NSP தளத்தில் கிடைக்கும்.',
      category: 'PwD Opportunity' as OpportunityCategory,
      required_skills: ['College Student', 'Higher Education'],
      gender_tag: 'all_genders' as GenderTag,
      pwd_eligible: 1,
      pwd_only: 1,
      eligible_stages: ['College Student', 'Graduate'] as EducationStatus[],
      is_job_opening: 0,
      pwd_benefit_note:
        'Dedicated PwD scheme (>=40% UDID certificate required) covering tuition, assistive device allowance, and stipend via NSP.',
      direct_link: 'https://scholarships.gov.in/',
      link_label: 'Open NSP Portal',
      fallback_link: 'https://depwd.gov.in/',
      portal_note: '',
      source_name: 'National Scholarship Portal (NSP)',
      last_date: 'Annual NSP Cycle',
      created_at: '2026-12-13',
    },
    {
      title: 'TN Welfare of Differently Abled — Higher Ed Grants & Assistive Tech',
      organization: 'Commissionerate for Welfare of Differently Abled, Govt. of TN',
      location: 'All Districts of Tamil Nadu',
      summary_english:
        'State-level scholarship supplements, assistive devices, scribe allowances, and IT skill grants exclusively for differently-abled students and graduates in Tamil Nadu.',
      summary_tamil:
        'தமிழ்நாடு மாற்றுத்திறனாளிகள் நல ஆணையத்தின் உயர்கல்வி உதவித்தொகை, உதவி உபகரணங்கள் மற்றும் திறன் மேம்பாட்டுப் பயிற்சித் திட்டங்கள் (PwD-க்கு மட்டும்).',
      category: 'PwD Opportunity' as OpportunityCategory,
      required_skills: ['College Student', 'Python', 'HTML/CSS'],
      gender_tag: 'all_genders' as GenderTag,
      pwd_eligible: 1,
      pwd_only: 1,
      eligible_stages: ['College Student', 'Graduate', 'Job Seeker'] as EducationStatus[],
      is_job_opening: 0,
      pwd_benefit_note:
        'State-exclusive PwD welfare portal with district-level DDRO support across Tamil Nadu.',
      direct_link: 'https://scd.tn.gov.in/',
      link_label: 'Open Official Portal',
      fallback_link: 'https://www.tn.gov.in/department/33',
      portal_note:
        'TN govt server (scd.tn.gov.in) may occasionally experience downtime or require an Indian network; use the alternate TN.gov.in department page if needed.',
      source_name: 'TN Differently Abled Welfare Portal',
      last_date: 'Open Year-Round',
      created_at: '2026-12-12',
    },
    {
      title: 'Vapasi & Women in Tech — Inclusive Engineering Program',
      organization: 'Thoughtworks India',
      location: 'Chennai / Coimbatore / Bengaluru',
      summary_english:
        'Dedicated engineering hiring cohort for women technologists returning to tech or launching early software careers across Java, Python, JavaScript, and QA.',
      summary_tamil:
        'பெண் மென்பொருள் வல்லுநர்களுக்கான Thoughtworks Vapasi உள்ளடக்கிய வேலைவாய்ப்புத் திட்டம். சென்னை மற்றும் கோவையில் வாய்ப்புகள் உள்ளன.',
      category: 'Company Careers' as OpportunityCategory,
      required_skills: ['Java', 'Python', 'JavaScript', 'DSA', 'Git'],
      gender_tag: 'women_specific' as GenderTag,
      pwd_eligible: 1,
      pwd_only: 0,
      eligible_stages: ['Graduate', 'Job Seeker'] as EducationStatus[],
      is_job_opening: 1,
      pwd_benefit_note:
        'Dedicated workplace accessibility team, flexible interview formats, and inclusive engineering cohorts.',
      direct_link: 'https://www.thoughtworks.com/en-in/careers',
      link_label: 'View Careers Page',
      fallback_link: '',
      portal_note: '',
      source_name: 'Thoughtworks Official Careers',
      last_date: 'Rolling Cohorts',
      created_at: '2026-12-11',
    },
    {
      title: 'National Career Service — Special Employment Exchange for PwD',
      organization: 'Ministry of Labour & Employment (NCS India)',
      location: 'Tamil Nadu & National',
      summary_english:
        'Government employment exchange providing dedicated Persons with Disabilities (PwD) vacancies, PSU listings, and accessible career counseling for graduates.',
      summary_tamil:
        'மாற்றுத்திறனாளி (PwD) பட்டதாரிகளுக்கான மத்திய அரசின் சிறப்பு வேலைவாய்ப்புப் பிரிவு (NCS). அரசு மற்றும் தனியார் நிறுவனங்களின் சரிபார்க்கப்பட்ட பணியிடங்கள்.',
      category: 'PwD Opportunity' as OpportunityCategory,
      required_skills: ['Aptitude', 'SQL', 'Python'],
      gender_tag: 'all_genders' as GenderTag,
      pwd_eligible: 1,
      pwd_only: 1,
      eligible_stages: ['Graduate', 'Job Seeker'] as EducationStatus[],
      is_job_opening: 1,
      pwd_benefit_note:
        'Dedicated government portal strictly highlighting Persons with Disabilities (PwD) reserved and accessible roles.',
      direct_link: 'https://www.ncs.gov.in/',
      link_label: 'Open NCS Portal',
      fallback_link: '',
      portal_note: '',
      source_name: 'NCS Official Government Portal',
      last_date: 'Updated Daily',
      created_at: '2026-12-10',
    },
  ];
}

function getSeedPosts() {
  return [
    {
      user_id: 2,
      author_name: 'Priya Dharshini',
      author_role: 'Final Year B.E. CSE · CEG Anna University',
      author_avatar: PRIYA_AVATAR,
      post_type: 'Prep Note',
      content:
        'Cleared Zoho Round 2 (C/Java Problem Solving) this week! Tip for 1st & 2nd year TN students: focus deeply on Arrays, Strings, Two Pointers, and writing clean edge-case logic without relying on built-in library shortcuts.',
      project_link: 'https://www.geeksforgeeks.org/top-50-array-coding-problems-for-interviews/',
      link_label: 'Arrays & Two Pointers Guide',
      likes: 42,
      created_at: '2 hours ago',
    },
    {
      user_id: 3,
      author_name: 'Karthik Sundaram',
      author_role: 'Co-Founder · VelTech SaaS Lab, Chennai',
      author_avatar: KARTHIK_AVATAR,
      post_type: 'Referral Open',
      content:
        'We are building a developer-tools SaaS product in Chennai and exploring college interns comfortable with React, TypeScript, and SQL. We welcome all genders and PwD applicants (remote-friendly). Check out Chennai startup internship listings here.',
      project_link: 'https://wellfound.com/location/chennai',
      link_label: 'Chennai Startup Roles',
      likes: 31,
      created_at: '6 hours ago',
    },
    {
      user_id: 4,
      author_name: 'Arun Prakash',
      author_role: 'Backend Engineer · Coimbatore',
      author_avatar: ARUN_AVATAR,
      post_type: 'Build Update',
      content:
        'Just shipped an open-source Tamil + English TNPSC Aptitude revision tracker using SQLite and REST APIs. Consistency beats cramming — 15 aptitude MCQs + 1 DSA problem daily compounds massively by 3rd year.',
      project_link: 'https://www.tnpsc.gov.in/English/syllabus.html',
      link_label: 'TNPSC Aptitude Syllabus',
      likes: 27,
      created_at: '1 day ago',
    },
  ];
}

function seedInitialData(db: Database, forceUpgradeSeeds: boolean): void {
  const existingUsers = queryOne<{ count: number }>(db, 'SELECT COUNT(*) as count FROM users');
  if (!existingUsers || existingUsers.count === 0) {
    db.run(
      `INSERT INTO users (name, gender, is_pwd, skills, education_status, college_or_org, bio, avatar_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'Kishore Kumar',
        'Male',
        0,
        JSON.stringify(['Python', 'JavaScript', 'C', 'SQL', 'HTML/CSS', 'DSA', 'Git']),
        'College Student',
        '1st Year B.E. CSE, Anna University Affiliated College',
        'Building full-stack web apps, practicing DSA & aptitude daily, and exploring Tamil Nadu tech companies.',
        KISHORE_AVATAR,
      ],
    );
  } else if (forceUpgradeSeeds) {
    // Give Kishore Kumar his own distinct portrait instead of reusing Arun Prakash's portrait
    db.run(
      `UPDATE users SET avatar_url = ? WHERE id = (SELECT id FROM users ORDER BY id ASC LIMIT 1) AND (avatar_url = ? OR avatar_url = '')`,
      [KISHORE_AVATAR, ARUN_AVATAR],
    );
  }

  const existingOpps = queryOne<{ count: number }>(
    db,
    'SELECT COUNT(*) as count FROM opportunities',
  );
  if (!existingOpps || existingOpps.count === 0 || forceUpgradeSeeds) {
    if (forceUpgradeSeeds) {
      db.exec('DELETE FROM opportunities;');
    }
    for (const opp of getSeedOpportunities()) {
      db.run(
        `INSERT INTO opportunities (
          title, organization, location, summary_english, summary_tamil,
          category, required_skills, gender_tag, pwd_eligible, pwd_only,
          eligible_stages, is_job_opening, pwd_benefit_note,
          direct_link, link_label, fallback_link, portal_note,
          source_name, last_date, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          opp.title,
          opp.organization,
          opp.location,
          opp.summary_english,
          opp.summary_tamil,
          opp.category,
          JSON.stringify(opp.required_skills),
          opp.gender_tag,
          opp.pwd_eligible,
          opp.pwd_only,
          JSON.stringify(opp.eligible_stages),
          opp.is_job_opening,
          opp.pwd_benefit_note,
          opp.direct_link,
          opp.link_label,
          opp.fallback_link,
          opp.portal_note,
          opp.source_name,
          opp.last_date,
          opp.created_at,
        ],
      );
    }
  }

  const existingPosts = queryOne<{ count: number }>(db, 'SELECT COUNT(*) as count FROM posts');
  if (!existingPosts || existingPosts.count === 0 || forceUpgradeSeeds) {
    if (forceUpgradeSeeds) {
      // Preserve any custom user-created posts (user_id = 1) while refreshing seeded sample posts (user_id IN (2,3,4))
      db.exec('DELETE FROM posts WHERE user_id IN (2, 3, 4);');
    }
    for (const p of getSeedPosts()) {
      db.run(
        `INSERT INTO posts (user_id, author_name, author_role, author_avatar, post_type, content, project_link, link_label, likes, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          p.user_id,
          p.author_name,
          p.author_role,
          p.author_avatar,
          p.post_type,
          p.content,
          p.project_link,
          p.link_label,
          p.likes,
          p.created_at,
        ],
      );
    }
  }

  const existingPrep = queryOne<{ count: number }>(db, 'SELECT COUNT(*) as count FROM prep_modules');
  if (!existingPrep || existingPrep.count === 0) {
    const aptitudeModules: Omit<AptitudeModule, 'id'>[] = [
      {
        slug: 'quant-percentages-ratios',
        title: 'Percentages, Profit & Loss, and Ratios',
        title_tamil: 'சதவீதம், லாபம்-நட்டம் மற்றும் விகிதம்',
        duration_minutes: 8,
        difficulty: 'Foundation',
        tutorial_markdown:
          'Key Formulas for Placements & TNPSC:\n• Percentage Change = ((New − Old) / Old) × 100\n• Successive Percentage Change (a%, b%) = a + b + (ab / 100)\n• Selling Price (SP) = Cost Price (CP) × (100 + Profit%) / 100\n• Always convert fractions quickly: 1/8 = 12.5%, 1/6 = 16.67%, 1/3 = 33.33%.',
        tutorial_tamil:
          'முக்கிய சூத்திரங்கள்:\n• சதவீத மாற்றம் = ((புதிய மதிப்பு − பழைய மதிப்பு) / பழைய மதிப்பு) × 100\n• தொடர் சதவீத மாற்றம் = a + b + (ab / 100)\n• லாப சதவீதம் எப்போதும் அடக்க விலையை (Cost Price) அடிப்படையாகக் கொண்டது.',
        questions: [
          {
            id: 'q1',
            question:
              'A laptop priced at Rs. 40,000 is first discounted by 10% and then by an additional 20% for college students. What is the final price?',
            question_tamil:
              'ரூ. 40,000 மதிப்புள்ள மடிக்கணினிக்கு முதலில் 10% மற்றும் பின்னர் 20% தள்ளுபடி வழங்கப்பட்டால், இறுதி விலை என்ன?',
            options: ['Rs. 28,000', 'Rs. 28,800', 'Rs. 30,000', 'Rs. 29,200'],
            correct_index: 1,
            explanation:
              'After 10% off: 40,000 × 0.9 = 36,000. After 20% off: 36,000 × 0.8 = Rs. 28,800 (net discount is 28%, not 30%).',
          },
          {
            id: 'q2',
            question:
              'The ratio of CSE to ECE students in a hackathon is 5 : 3. If there are 40 CSE students, how many total students participated?',
            question_tamil:
              'ஒரு ஹேக்கத்தானில் CSE மற்றும் ECE மாணவர்களின் விகிதம் 5 : 3. CSE மாணவர்கள் 40 பேர் எனில், மொத்த மாணவர்கள் எத்தனை பேர்?',
            options: ['64', '56', '72', '48'],
            correct_index: 0,
            explanation:
              '5 parts = 40 ⇒ 1 part = 8. Total parts = 5 + 3 = 8 parts ⇒ 8 × 8 = 64 students.',
          },
          {
            id: 'q3',
            question:
              'A shopkeeper buys a textbook for Rs. 500 and sells it for Rs. 625. What is the profit percentage?',
            question_tamil:
              'ஒரு புத்தகத்தை ரூ. 500-க்கு வாங்கி ரூ. 625-க்கு விற்றால் லாப சதவீதம் என்ன?',
            options: ['20%', '22.5%', '25%', '30%'],
            correct_index: 2,
            explanation: 'Profit = 625 − 500 = 125. Profit% = (125 / 500) × 100 = 25%.',
          },
          {
            id: 'q4',
            question:
              'If the salary of an intern increases by 25%, by what percentage must it be reduced to bring it back to the original amount?',
            question_tamil:
              'ஒரு ஊதியம் 25% உயர்த்தப்பட்டால், பழைய அளவிற்கு கொண்டு வர எத்தனை சதவீதம் குறைக்க வேண்டும்?',
            options: ['25%', '20%', '16.67%', '22%'],
            correct_index: 1,
            explanation:
              'If original = 100, new = 125. Reduction required = 25 / 125 × 100 = 20%.',
          },
        ],
      },
      {
        slug: 'time-work-speed',
        title: 'Time & Work and Speed, Time & Distance',
        title_tamil: 'நேரம்-வேலை மற்றும் வேகம்-தூரம்',
        duration_minutes: 10,
        difficulty: 'Intermediate',
        tutorial_markdown:
          'High-Frequency TCS, Zoho & TNPSC Tricks:\n• If A finishes a task in x days and B in y days, together they take (x × y) / (x + y) days.\n• Convert km/hr to m/s by multiplying by 5/18 (and m/s to km/hr by 18/5).\n• Average Speed for equal distances at speeds u and v = (2uv) / (u + v).',
        tutorial_tamil:
          'வேகமான கணக்கீட்டு முறைகள்:\n• A ஒரு வேலையை x நாட்களிலும், B அதை y நாட்களிலும் முடித்தால், இருவரும் சேர்ந்து (xy)/(x+y) நாட்களில் முடிப்பார்கள்.\n• km/hr-ஐ m/s ஆக மாற்ற 5/18-ஆல் பெருக்கவும்.',
        questions: [
          {
            id: 'tw1',
            question:
              'Developer A can build a module in 12 days and Developer B in 6 days. Working together, how many days will they take?',
            question_tamil:
              'A ஒரு வேலையை 12 நாட்களிலும், B அதே வேலையை 6 நாட்களிலும் முடித்தால், இருவரும் இணைந்து எத்தனை நாட்களில் முடிப்பார்கள்?',
            options: ['3 days', '4 days', '4.5 days', '5 days'],
            correct_index: 1,
            explanation: 'Together = (12 × 6) / (12 + 6) = 72 / 18 = 4 days.',
          },
          {
            id: 'tw2',
            question:
              'A Vande Bharat train running at 90 km/hr crosses an electric pole in 12 seconds. What is the length of the train?',
            question_tamil:
              '90 km/hr வேகத்தில் செல்லும் ரயில் ஒரு மின்கம்பத்தை 12 வினாடிகளில் கடந்தால், ரயிலின் நீளம் என்ன?',
            options: ['250 m', '280 m', '300 m', '360 m'],
            correct_index: 2,
            explanation: 'Speed = 90 × (5/18) = 25 m/s. Length = 25 × 12 = 300 meters.',
          },
          {
            id: 'tw3',
            question:
              'Arun travels from Chennai to Vellore at 60 km/hr and returns along the same route at 40 km/hr. What is his average speed?',
            question_tamil:
              'அருண் சென்னையிலிருந்து வேலூருக்கு 60 km/hr வேகத்திலும், திரும்ப 40 km/hr வேகத்திலும் வந்தால் சராசரி வேகம் என்ன?',
            options: ['50 km/hr', '48 km/hr', '46 km/hr', '52 km/hr'],
            correct_index: 1,
            explanation: 'Average speed = (2 × 60 × 40) / (60 + 40) = 4800 / 100 = 48 km/hr.',
          },
          {
            id: 'tw4',
            question:
              '15 engineers finish a sprint in 8 days. How many days will 20 engineers take at the same efficiency?',
            question_tamil:
              '15 பொறியாளர்கள் ஒரு திட்டத்தை 8 நாட்களில் முடித்தால், 20 பொறியாளர்கள் எத்தனை நாட்களில் முடிப்பார்கள்?',
            options: ['5 days', '6 days', '6.5 days', '7 days'],
            correct_index: 1,
            explanation: 'M1 × D1 = M2 × D2 ⇒ 15 × 8 = 20 × D2 ⇒ D2 = 120 / 20 = 6 days.',
          },
        ],
      },
      {
        slug: 'logical-reasoning-series',
        title: 'Number Series, Coding-Decoding & Logical Deduction',
        title_tamil: 'எண் தொடர் மற்றும் தர்க்கரீதியான பகுத்தறிவு',
        duration_minutes: 8,
        difficulty: 'Placement Ready',
        tutorial_markdown:
          'Logical Pattern Checklist:\n• Check first differences (d1) and second differences (d2) immediately.\n• Look for squares (n² ± 1), cubes (n³ ± n), prime numbers, or alternating twin series.\n• In coding-decoding, assign A=1…Z=26 and check constant shifts (+k) or opposite pairs (A↔Z, sum = 27).',
        tutorial_tamil:
          'தர்க்கரீதியான குறிப்புகள்:\n• எண் தொடரில் முதலில் அடுத்தடுத்த எண்களின் வித்தியாசத்தைக் கணக்கிடவும்.\n• வர்க்கங்கள் (n²), கனங்கள் (n³), பகா எண்கள் (Prime Numbers) ஆகியவற்றைச் சரிபார்க்கவும்.',
        questions: [
          {
            id: 'lr1',
            question: 'Find the next number in the series: 3, 7, 15, 31, 63, ?',
            question_tamil: 'அடுத்த எண்ணைக் கண்டறிக: 3, 7, 15, 31, 63, ?',
            options: ['125', '127', '129', '121'],
            correct_index: 1,
            explanation: 'Each term follows (2n + 1): 63 × 2 + 1 = 127.',
          },
          {
            id: 'lr2',
            question: 'If CODE is written as DPEF, how is PREP written in the same code?',
            question_tamil: 'CODE என்பது DPEF என எழுதப்பட்டால், PREP எவ்வாறு எழுதப்படும்?',
            options: ['QSFQ', 'QRFG', 'OSDO', 'QSEQ'],
            correct_index: 0,
            explanation: 'Each letter shifts +1 forward: P→Q, R→S, E→F, P→Q ⇒ QSFQ.',
          },
          {
            id: 'lr3',
            question: 'Find the odd number out: 16, 25, 36, 48, 64',
            question_tamil: 'பொருந்தாத எண்ணைத் தேர்ந்தெடுக்கவும்: 16, 25, 36, 48, 64',
            options: ['25', '36', '48', '64'],
            correct_index: 2,
            explanation: '16, 25, 36, and 64 are perfect squares (4², 5², 6², 8²), whereas 48 is not.',
          },
          {
            id: 'lr4',
            question: 'Complete the series: 2, 6, 12, 20, 30, ?',
            question_tamil: 'தொடரை நிறைவு செய்க: 2, 6, 12, 20, 30, ?',
            options: ['38', '40', '42', '44'],
            correct_index: 2,
            explanation: 'Differences are +4, +6, +8, +10, so next is +12 ⇒ 30 + 12 = 42 (also n(n+1) for n=6).',
          },
        ],
      },
    ];

    for (const mod of aptitudeModules) {
      db.run(
        `INSERT INTO prep_modules (module_type, slug, title, title_tamil, payload_json)
         VALUES (?, ?, ?, ?, ?)`,
        ['aptitude', mod.slug, mod.title, mod.title_tamil, JSON.stringify(mod)],
      );
    }

    const dsaProblems: Omit<DsaProblem, 'id'>[] = [
      {
        slug: 'two-sum-indices',
        title: 'Two Sum Indices',
        title_tamil: 'இரு எண்களின் கூட்டுத்தொகை குறியீடுகள்',
        difficulty: 'Easy',
        company_tags: ['Zoho', 'Freshworks', 'TCS Digital'],
        statement:
          'Given an integer target on the first line and a space-separated array of integers on the second line, print the two 0-based indices (i j, with i < j) whose values add up to target. Exactly one valid pair is guaranteed.',
        statement_tamil:
          'முதல் வரியில் target எண்ணும், இரண்டாவது வரியில் எண்களின் வரிசையும் கொடுக்கப்படும். கூட்டுத்தொகை target ஆக வரும் இரண்டு எண்களின் 0-based குறியீடுகளை (i j) அச்சிடவும்.',
        input_format: 'Line 1: target integer\nLine 2: space-separated integers',
        output_format: 'Two space-separated 0-based indices: i j',
        constraints: ['2 <= array length <= 10^4', 'Aim for O(n) time complexity using a Hash Map'],
        starter_code: {
          javascript: `// Read stdin passed as \`input\` string and print using console.log
const lines = input.trim().split(/\\r?\\n/);
const target = Number(lines[0]);
const nums = lines[1].trim().split(/\\s+/).map(Number);

const seen = new Map();
for (let i = 0; i < nums.length; i++) {
  const complement = target - nums[i];
  if (seen.has(complement)) {
    console.log(\`\${seen.get(complement)} \${i}\`);
    break;
  }
  seen.set(nums[i], i);
}`,
          python: `import sys
lines = sys.stdin.read().strip().splitlines()
target = int(lines[0])
nums = list(map(int, lines[1].split()))

seen = {}
for i, val in enumerate(nums):
    comp = target - val
    if comp in seen:
        print(f"{seen[comp]} {i}")
        break
    seen[val] = i`,
          cpp: `#include <iostream>
#include <vector>
#include <unordered_map>
using namespace std;

int main() {
    int target;
    if (!(cin >> target)) return 0;
    vector<int> nums;
    int x;
    while (cin >> x) nums.push_back(x);
    unordered_map<int, int> seen;
    for (int i = 0; i < (int)nums.size(); i++) {
        int comp = target - nums[i];
        if (seen.count(comp)) {
            cout << seen[comp] << " " << i << endl;
            return 0;
        }
        seen[nums[i]] = i;
    }
    return 0;
}`,
          java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int target = sc.nextInt();
        List<Integer> nums = new ArrayList<>();
        while (sc.hasNextInt()) nums.add(sc.nextInt());
        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < nums.size(); i++) {
            int comp = target - nums.get(i);
            if (seen.containsKey(comp)) {
                System.out.println(seen.get(comp) + " " + i);
                return;
            }
            seen.put(nums.get(i), i);
        }
    }
}`,
          c: `#include <stdio.h>

int main() {
    int target, n = 0, nums[10005];
    if (scanf("%d", &target) != 1) return 0;
    while (scanf("%d", &nums[n]) == 1) n++;
    for (int i = 0; i < n; i++) {
        for (int j = i + 1; j < n; j++) {
            if (nums[i] + nums[j] == target) {
                printf("%d %d\\n", i, j);
                return 0;
            }
        }
    }
    return 0;
}`,
        },
        test_cases: [
          { input: '9\n2 7 11 15', expected: '0 1', hidden: false },
          { input: '6\n3 2 4', expected: '1 2', hidden: false },
          { input: '10\n1 4 5 6 9', expected: '1 3', hidden: true },
        ],
      },
      {
        slug: 'max-subarray-kadane',
        title: 'Maximum Subarray Sum (Kadane)',
        title_tamil: 'அதிகபட்ச துணை-வரிசை கூட்டுத்தொகை',
        difficulty: 'Medium',
        company_tags: ['Zoho', 'Chargebee', 'Amazon Chennai'],
        statement:
          'Given a single line of space-separated integers (including possible negative numbers), find the contiguous subarray with the largest sum and print that maximum sum.',
        statement_tamil:
          'கொடுக்கப்பட்ட எண்களின் வரிசையில் (எதிர்மறை எண்கள் உட்பட), தொடர்ச்சியான துணை-வரிசையின் அதிகபட்ச கூட்டுத்தொகையை Kadane அல்காரிதம் மூலம் கண்டறிந்து அச்சிடவும்.',
        input_format: 'Single line of space-separated integers',
        output_format: 'Single integer representing maximum subarray sum',
        constraints: ['1 <= N <= 10^5', 'Target O(n) time and O(1) auxiliary space'],
        starter_code: {
          javascript: `const nums = input.trim().split(/\\s+/).map(Number);
let best = nums[0];
let current = nums[0];
for (let i = 1; i < nums.length; i++) {
  current = Math.max(nums[i], current + nums[i]);
  best = Math.max(best, current);
}
console.log(best);`,
          python: `import sys
nums = list(map(int, sys.stdin.read().strip().split()))
best = current = nums[0]
for x in nums[1:]:
    current = max(x, current + x)
    best = max(best, current)
print(best)`,
          cpp: `#include <iostream>
#include <algorithm>
using namespace std;

int main() {
    long long x, best, cur;
    if (!(cin >> x)) return 0;
    best = cur = x;
    while (cin >> x) {
        cur = max(x, cur + x);
        best = max(best, cur);
    }
    cout << best << endl;
    return 0;
}`,
          java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        long best = sc.nextLong();
        long cur = best;
        while (sc.hasNextLong()) {
            long x = sc.nextLong();
            cur = Math.max(x, cur + x);
            best = Math.max(best, cur);
        }
        System.out.println(best);
    }
}`,
          c: `#include <stdio.h>

int main() {
    long long x, best, cur;
    if (scanf("%lld", &x) != 1) return 0;
    best = cur = x;
    while (scanf("%lld", &x) == 1) {
        cur = (x > cur + x) ? x : (cur + x);
        if (cur > best) best = cur;
    }
    printf("%lld\\n", best);
    return 0;
}`,
        },
        test_cases: [
          { input: '-2 1 -3 4 -1 2 1 -5 4', expected: '6', hidden: false },
          { input: '5 4 -1 7 8', expected: '23', hidden: false },
          { input: '-8 -3 -6 -2 -5', expected: '-2', hidden: true },
        ],
      },
      {
        slug: 'balanced-brackets',
        title: 'Balanced Parentheses Validator',
        title_tamil: 'சமநிலையான அடைப்புக்குறிகள் சரிபார்ப்பு',
        difficulty: 'Easy',
        company_tags: ['Freshworks', 'Thoughtworks', 'Zoho'],
        statement:
          'Given a string containing only bracket characters (), {}, and [], print VALID if every opening bracket is closed in the exact reverse order, otherwise print INVALID.',
        statement_tamil:
          '(), {}, [] ஆகிய அடைப்புக்குறிகளைக் கொண்ட சரம் சரியாகத் திறந்து மூடப்பட்டிருந்தால் VALID எனவும், இல்லையெனில் INVALID எனவும் அச்சிடவும்.',
        input_format: 'Single string of bracket characters',
        output_format: 'VALID or INVALID',
        constraints: ['1 <= length <= 10^4', 'Solve in O(n) using a Stack'],
        starter_code: {
          javascript: `const s = input.trim();
const stack = [];
const pairs = { ')': '(', ']': '[', '}': '{' };
let ok = true;
for (const ch of s) {
  if (ch === '(' || ch === '[' || ch === '{') {
    stack.push(ch);
  } else if (pairs[ch]) {
    if (stack.pop() !== pairs[ch]) {
      ok = false;
      break;
    }
  }
}
console.log(ok && stack.length === 0 ? 'VALID' : 'INVALID');`,
          python: `import sys
s = sys.stdin.read().strip()
stack = []
pairs = {')': '(', ']': '[', '}': '{'}
ok = True
for ch in s:
    if ch in '([{':
        stack.append(ch)
    elif ch in pairs:
        if not stack or stack.pop() != pairs[ch]:
            ok = False
            break
print('VALID' if ok and not stack else 'INVALID')`,
          cpp: `#include <iostream>
#include <stack>
#include <string>
using namespace std;

int main() {
    string s;
    if (!(cin >> s)) return 0;
    stack<char> st;
    for (char c : s) {
        if (c == '(' || c == '[' || c == '{') st.push(c);
        else {
            if (st.empty()) { cout << "INVALID" << endl; return 0; }
            char top = st.top(); st.pop();
            if ((c == ')' && top != '(') || (c == ']' && top != '[') || (c == '}' && top != '{')) {
                cout << "INVALID" << endl; return 0;
            }
        }
    }
    cout << (st.empty() ? "VALID" : "INVALID") << endl;
    return 0;
}`,
          java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.nextLine().trim();
        Deque<Character> st = new ArrayDeque<>();
        for (char c : s.toCharArray()) {
            if (c == '(' || c == '[' || c == '{') st.push(c);
            else {
                if (st.isEmpty()) { System.out.println("INVALID"); return; }
                char top = st.pop();
                if ((c == ')' && top != '(') || (c == ']' && top != '[') || (c == '}' && top != '{')) {
                    System.out.println("INVALID"); return;
                }
            }
        }
        System.out.println(st.isEmpty() ? "VALID" : "INVALID");
    }
}`,
          c: `#include <stdio.h>
#include <string.h>

int main() {
    char s[10005], st[10005];
    int top = -1;
    if (scanf("%10000s", s) != 1) return 0;
    for (int i = 0; s[i]; i++) {
        char c = s[i];
        if (c == '(' || c == '[' || c == '{') st[++top] = c;
        else {
            if (top < 0) { printf("INVALID\\n"); return 0; }
            char t = st[top--];
            if ((c == ')' && t != '(') || (c == ']' && t != '[') || (c == '}' && t != '{')) {
                printf("INVALID\\n"); return 0;
            }
        }
    }
    printf("%s\\n", top == -1 ? "VALID" : "INVALID");
    return 0;
}`,
        },
        test_cases: [
          { input: '({[]})', expected: 'VALID', hidden: false },
          { input: '([)]', expected: 'INVALID', hidden: false },
          { input: '{[()()]()}', expected: 'VALID', hidden: true },
        ],
      },
      {
        slug: 'palindrome-clean-string',
        title: 'Valid Alphanumeric Palindrome',
        title_tamil: 'சரியான பாலிண்ட்ரோம் சரம்',
        difficulty: 'Easy',
        company_tags: ['Zoho', 'CTS', 'Infosys SP'],
        statement:
          'Given a line of text, ignore spaces, punctuation, and letter casing. Print YES if the remaining alphanumeric characters read the same forward and backward, else print NO.',
        statement_tamil:
          'கொடுக்கப்பட்ட வாக்கியத்தில் இடைவெளி மற்றும் குறியீடுகளைத் தவிர்த்து, எழுத்துகள் முன்னும் பின்னும் ஒரே மாதிரி இருந்தால் YES எனவும், இல்லையெனில் NO எனவும் அச்சிடவும்.',
        input_format: 'Single line of text',
        output_format: 'YES or NO',
        constraints: ['1 <= length <= 10^5', 'Use Two Pointers in O(n) time'],
        starter_code: {
          javascript: `const cleaned = input.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
let l = 0, r = cleaned.length - 1, ok = true;
while (l < r) {
  if (cleaned[l] !== cleaned[r]) { ok = false; break; }
  l++; r--;
}
console.log(ok ? 'YES' : 'NO');`,
          python: `import sys
s = ''.join(ch.lower() for ch in sys.stdin.read().strip() if ch.isalnum())
print('YES' if s == s[::-1] else 'NO')`,
          cpp: `#include <iostream>
#include <string>
#include <cctype>
using namespace std;

int main() {
    string line, clean;
    getline(cin, line);
    for (char c : line) if (isalnum((unsigned char)c)) clean.push_back((char)tolower((unsigned char)c));
    int l = 0, r = (int)clean.size() - 1;
    while (l < r) {
        if (clean[l++] != clean[r--]) { cout << "NO" << endl; return 0; }
    }
    cout << "YES" << endl;
    return 0;
}`,
          java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String line = sc.hasNextLine() ? sc.nextLine() : "";
        String clean = line.toLowerCase().replaceAll("[^a-z0-9]", "");
        String rev = new StringBuilder(clean).reverse().toString();
        System.out.println(clean.equals(rev) ? "YES" : "NO");
    }
}`,
          c: `#include <stdio.h>
#include <ctype.h>

int main() {
    char line[10005], clean[10005];
    int n = 0;
    if (!fgets(line, sizeof(line), stdin)) return 0;
    for (int i = 0; line[i]; i++) {
        if (isalnum((unsigned char)line[i])) clean[n++] = (char)tolower((unsigned char)line[i]);
    }
    for (int l = 0, r = n - 1; l < r; l++, r--) {
        if (clean[l] != clean[r]) { printf("NO\\n"); return 0; }
    }
    printf("YES\\n");
    return 0;
}`,
        },
        test_cases: [
          { input: 'A man, a plan, a canal: Panama', expected: 'YES', hidden: false },
          { input: 'Chennai Startup Hub', expected: 'NO', hidden: false },
          { input: 'Madam, in Eden, I am Adam', expected: 'YES', hidden: true },
        ],
      },
    ];

    for (const prob of dsaProblems) {
      db.run(
        `INSERT INTO prep_modules (module_type, slug, title, title_tamil, payload_json)
         VALUES (?, ?, ?, ?, ?)`,
        ['dsa', prob.slug, prob.title, prob.title_tamil, JSON.stringify(prob)],
      );
    }
  }

  db.run('INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)', [
    'schema_version',
    CURRENT_SCHEMA_VERSION,
  ]);

  persistDb(db);
}

export async function getDb(): Promise<Database> {
  if (dbInstance) return dbInstance;

  let wasmPath: string;
  try {
    wasmPath = require.resolve('sql.js/dist/sql-wasm.wasm');
  } catch {
    wasmPath = path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm');
  }
  const SQL = await initSqlJs({
    locateFile: () => wasmPath,
  });
  let db: Database;

  if (fs.existsSync(DB_PATH)) {
    try {
      const fileBuffer = fs.readFileSync(DB_PATH);
      db = new SQL.Database(fileBuffer);
    } catch {
      db = new SQL.Database();
    }
  } else {
    db = new SQL.Database();
  }

  createSchema(db);
  const needsUpgrade = ensureMigrations(db);
  seedInitialData(db, needsUpgrade);
  dbInstance = db;
  return db;
}

function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function getActiveProfile(): Promise<UserProfile> {
  const db = await getDb();
  const row = queryOne<Record<string, unknown>>(db, 'SELECT * FROM users ORDER BY id ASC LIMIT 1');
  if (!row) {
    throw new Error('Default profile missing');
  }
  return {
    id: Number(row.id),
    name: String(row.name),
    gender: row.gender as GenderOption,
    is_pwd: Number(row.is_pwd) === 1,
    skills: safeJsonParse<string[]>(String(row.skills), []),
    education_status: row.education_status as EducationStatus,
    college_or_org: String(row.college_or_org || ''),
    bio: String(row.bio || ''),
    avatar_url: String(row.avatar_url || KISHORE_AVATAR),
  };
}

export async function updateActiveProfile(
  updates: Omit<UserProfile, 'id' | 'avatar_url'>,
): Promise<UserProfile> {
  const db = await getDb();
  const current = await getActiveProfile();
  runStatement(
    db,
    `UPDATE users
     SET name = ?, gender = ?, is_pwd = ?, skills = ?, education_status = ?, college_or_org = ?, bio = ?
     WHERE id = ?`,
    [
      updates.name,
      updates.gender,
      updates.is_pwd ? 1 : 0,
      JSON.stringify(updates.skills),
      updates.education_status,
      updates.college_or_org,
      updates.bio,
      current.id,
    ],
  );
  return getActiveProfile();
}

function mapOpportunityRow(row: Record<string, unknown>): Opportunity {
  return {
    id: Number(row.id),
    title: String(row.title),
    organization: String(row.organization),
    location: String(row.location),
    summary_english: String(row.summary_english),
    summary_tamil: String(row.summary_tamil),
    category: row.category as OpportunityCategory,
    required_skills: safeJsonParse<string[]>(String(row.required_skills), []),
    gender_tag: (row.gender_tag as GenderTag) || 'all_genders',
    pwd_eligible: Number(row.pwd_eligible) === 1,
    pwd_only: Number(row.pwd_only) === 1,
    eligible_stages: safeJsonParse<EducationStatus[]>(
      String(row.eligible_stages || '["College Student","Graduate","Job Seeker","Startup Founder"]'),
      ['College Student', 'Graduate', 'Job Seeker', 'Startup Founder'],
    ),
    is_job_opening: Number(row.is_job_opening) === 1,
    pwd_benefit_note: String(row.pwd_benefit_note || ''),
    direct_link: String(row.direct_link),
    link_label: String(row.link_label || 'Open Official Portal'),
    fallback_link: String(row.fallback_link || ''),
    portal_note: String(row.portal_note || ''),
    source_name: String(row.source_name),
    last_date: String(row.last_date),
    created_at: String(row.created_at),
  };
}

export async function getAllOpportunities(): Promise<Opportunity[]> {
  const db = await getDb();
  const rows = queryAll<Record<string, unknown>>(
    db,
    'SELECT * FROM opportunities ORDER BY id DESC',
  );
  return rows.map(mapOpportunityRow);
}

export async function getOpportunityById(id: number): Promise<Opportunity | null> {
  const db = await getDb();
  const row = queryOne<Record<string, unknown>>(db, 'SELECT * FROM opportunities WHERE id = ?', [
    id,
  ]);
  return row ? mapOpportunityRow(row) : null;
}

export async function insertOpportunity(
  opp: Omit<Opportunity, 'id' | 'created_at'>,
): Promise<Opportunity> {
  const db = await getDb();
  const createdAt = new Date().toISOString().slice(0, 10);
  runStatement(
    db,
    `INSERT INTO opportunities (
      title, organization, location, summary_english, summary_tamil,
      category, required_skills, gender_tag, pwd_eligible, pwd_only,
      eligible_stages, is_job_opening, pwd_benefit_note,
      direct_link, link_label, fallback_link, portal_note,
      source_name, last_date, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      opp.title,
      opp.organization,
      opp.location,
      opp.summary_english,
      opp.summary_tamil,
      opp.category,
      JSON.stringify(opp.required_skills),
      opp.gender_tag,
      opp.pwd_eligible ? 1 : 0,
      opp.pwd_only ? 1 : 0,
      JSON.stringify(opp.eligible_stages),
      opp.is_job_opening ? 1 : 0,
      opp.pwd_benefit_note,
      opp.direct_link,
      opp.link_label || 'Open Official Portal',
      opp.fallback_link || '',
      opp.portal_note || '',
      opp.source_name,
      opp.last_date,
      createdAt,
    ],
  );
  const inserted = queryOne<{ id: number }>(
    db,
    'SELECT id FROM opportunities ORDER BY id DESC LIMIT 1',
  );
  const full = inserted ? await getOpportunityById(Number(inserted.id)) : null;
  if (!full) throw new Error('Failed to insert opportunity');
  return full;
}

export async function getAllPosts(): Promise<CommunityPost[]> {
  const db = await getDb();
  const rows = queryAll<Record<string, unknown>>(db, 'SELECT * FROM posts ORDER BY id DESC');
  return rows.map((r) => ({
    id: Number(r.id),
    user_id: Number(r.user_id),
    author_name: String(r.author_name),
    author_role: String(r.author_role),
    author_avatar: String(r.author_avatar),
    post_type: r.post_type as CommunityPost['post_type'],
    content: String(r.content),
    project_link: String(r.project_link || ''),
    link_label: String(r.link_label || 'View Link'),
    likes: Number(r.likes || 0),
    created_at: String(r.created_at),
  }));
}

export async function insertPost(
  post: Omit<CommunityPost, 'id' | 'likes' | 'created_at'>,
): Promise<CommunityPost> {
  const db = await getDb();
  runStatement(
    db,
    `INSERT INTO posts (user_id, author_name, author_role, author_avatar, post_type, content, project_link, link_label, likes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      post.user_id,
      post.author_name,
      post.author_role,
      post.author_avatar,
      post.post_type,
      post.content,
      post.project_link,
      post.link_label || 'View Link',
      0,
      'Just now',
    ],
  );
  const rows = await getAllPosts();
  return rows[0];
}

export async function incrementPostLike(id: number): Promise<CommunityPost | null> {
  const db = await getDb();
  runStatement(db, 'UPDATE posts SET likes = likes + 1 WHERE id = ?', [id]);
  const row = queryOne<Record<string, unknown>>(db, 'SELECT * FROM posts WHERE id = ?', [id]);
  if (!row) return null;
  return {
    id: Number(row.id),
    user_id: Number(row.user_id),
    author_name: String(row.author_name),
    author_role: String(row.author_role),
    author_avatar: String(row.author_avatar),
    post_type: row.post_type as CommunityPost['post_type'],
    content: String(row.content),
    project_link: String(row.project_link || ''),
    link_label: String(row.link_label || 'View Link'),
    likes: Number(row.likes || 0),
    created_at: String(row.created_at),
  };
}

export async function getPrepModules(): Promise<{
  aptitude: AptitudeModule[];
  dsa: DsaProblem[];
}> {
  const db = await getDb();
  const rows = queryAll<Record<string, unknown>>(
    db,
    'SELECT id, module_type, payload_json FROM prep_modules ORDER BY id ASC',
  );
  const aptitude: AptitudeModule[] = [];
  const dsa: DsaProblem[] = [];

  for (const row of rows) {
    const parsed = safeJsonParse<Record<string, unknown>>(String(row.payload_json), {});
    if (row.module_type === 'aptitude') {
      aptitude.push({ ...(parsed as unknown as Omit<AptitudeModule, 'id'>), id: Number(row.id) });
    } else if (row.module_type === 'dsa') {
      dsa.push({ ...(parsed as unknown as Omit<DsaProblem, 'id'>), id: Number(row.id) });
    }
  }
  return { aptitude, dsa };
}

export async function getDsaProblemById(id: number): Promise<DsaProblem | null> {
  const { dsa } = await getPrepModules();
  return dsa.find((p) => p.id === id) ?? null;
}
