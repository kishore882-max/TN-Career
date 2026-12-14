import type { Opportunity, RoleRecommendation, UserProfile } from '../src/types.ts';

interface RoleBlueprint {
  role: string;
  tamil_title: string;
  core_skills: string[];
  recommended_prep: string;
  sample_companies: string[];
}

const ROLE_BLUEPRINTS: RoleBlueprint[] = [
  {
    role: 'Full-Stack Software Engineer',
    tamil_title: 'முழு-அடுக்கு மென்பொருள் பொறியாளர்',
    core_skills: ['JavaScript', 'React', 'Node.js', 'SQL', 'Git', 'HTML/CSS'],
    recommended_prep: 'Practice REST API design, SQL joins, and Medium DSA problems (Arrays + Hash Maps).',
    sample_companies: ['Freshworks', 'Zoho', 'StartupTN SaaS Teams'],
  },
  {
    role: 'Backend & API Developer (Python / Java)',
    tamil_title: 'பின்புல (Backend) மென்பொருள் பொறியாளர்',
    core_skills: ['Python', 'Java', 'SQL', 'DSA', 'Git', 'System Design'],
    recommended_prep: 'Focus on database indexing, authentication security, and Kadane/Stack DSA patterns.',
    sample_companies: ['Chargebee', 'Zoho', 'Thoughtworks'],
  },
  {
    role: 'Core Software Developer (C / C++ / DSA)',
    tamil_title: 'அடிப்படை மென்பொருள் & அல்காரிதம் பொறியாளர்',
    core_skills: ['C', 'C++', 'Java', 'DSA', 'SQL'],
    recommended_prep: 'Master Zoho-style Round 2 coding without heavy library shortcuts and sharpen Aptitude speed.',
    sample_companies: ['Zoho', 'Kissflow', 'Embedded Chennai Hubs'],
  },
  {
    role: 'Frontend & Accessible UI Engineer',
    tamil_title: 'முன்புல (Frontend) மற்றும் அணுகல்தன்மை பொறியாளர்',
    core_skills: ['HTML/CSS', 'JavaScript', 'React', 'TypeScript', 'Git'],
    recommended_prep: 'Build WCAG-accessible React interfaces and practice DOM state performance.',
    sample_companies: ['Freshworks', 'Thoughtworks', 'Chargebee'],
  },
  {
    role: 'TN Govt Technical / IT Officer & Exam Track',
    tamil_title: 'தமிழ்நாடு அரசு தொழில்நுட்ப & TNPSC தேர்வு பாதை',
    core_skills: ['Aptitude', 'SQL', 'Python', 'Tamil Eligibility', 'Computer Science'],
    recommended_prep: 'Complete daily timed Aptitude MCQ tests alongside TNPSC Tamil eligibility & CS core syllabus.',
    sample_companies: ['TNPSC Technical Services', 'Naan Mudhalvan', 'NCS PSU Roles'],
  },
];

function normalizeSkill(skill: string): string {
  return skill.trim().toLowerCase();
}

export function enrichOpportunitiesForUser(
  opportunities: Opportunity[],
  profile: UserProfile,
): Opportunity[] {
  const userSkillsSet = new Set(profile.skills.map(normalizeSkill));
  if (profile.education_status === 'College Student') {
    userSkillsSet.add('college student');
    userSkillsSet.add('higher education');
  }

  return opportunities.map((opp) => {
    const reqSkills = opp.required_skills || [];
    const matched = reqSkills.filter((s) => userSkillsSet.has(normalizeSkill(s)));
    const missing = reqSkills.filter((s) => !userSkillsSet.has(normalizeSkill(s)));
    const matchScore =
      reqSkills.length > 0 ? Math.round((matched.length / reqSkills.length) * 100) : 50;

    const matchesGender =
      opp.gender_tag === 'all_genders' ||
      (opp.gender_tag === 'women_specific' && profile.gender === 'Female');

    const inclusiveRecommended =
      (profile.is_pwd && (opp.category === 'PwD Opportunity' || opp.pwd_eligible)) ||
      (profile.gender === 'Female' && opp.gender_tag === 'women_specific') ||
      (matchesGender && matchScore >= 40);

    return {
      ...opp,
      match_score: matchScore,
      matched_skills: matched,
      missing_skills: missing,
      inclusive_recommended: inclusiveRecommended,
    };
  });
}

export function computeRoleRecommendations(
  profile: UserProfile,
  opportunities: Opportunity[],
): RoleRecommendation[] {
  const userSkillsSet = new Set(profile.skills.map(normalizeSkill));

  return ROLE_BLUEPRINTS.map((bp) => {
    const matched = bp.core_skills.filter((s) => userSkillsSet.has(normalizeSkill(s)));
    const missing = bp.core_skills.filter((s) => !userSkillsSet.has(normalizeSkill(s)));
    const matchPercent = Math.round((matched.length / bp.core_skills.length) * 100);

    const bpSet = new Set(bp.core_skills.map(normalizeSkill));
    const matchingOpenings = opportunities.filter((opp) =>
      opp.required_skills.some((rs) => bpSet.has(normalizeSkill(rs))),
    ).length;

    return {
      role: bp.role,
      tamil_title: bp.tamil_title,
      match_percent: matchPercent,
      matched_skills: matched,
      missing_skills: missing,
      recommended_prep: bp.recommended_prep,
      openings_count: matchingOpenings,
      sample_companies: bp.sample_companies,
    };
  }).sort((a, b) => b.match_percent - a.match_percent);
}
