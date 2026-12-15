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
    recommended_prep:
      'Practice REST API design, SQL joins, and Medium DSA problems (Arrays + Hash Maps).',
    sample_companies: ['Freshworks', 'Zoho', 'Chennai SaaS Teams'],
  },
  {
    role: 'Backend & API Developer (Python / Java)',
    tamil_title: 'பின்புல (Backend) மென்பொருள் பொறியாளர்',
    core_skills: ['Python', 'Java', 'SQL', 'DSA', 'Git', 'System Design'],
    recommended_prep:
      'Focus on database indexing, authentication security, and Kadane/Stack DSA patterns.',
    sample_companies: ['Chargebee', 'Zoho', 'Thoughtworks'],
  },
  {
    role: 'Core Software Developer (C / C++ / DSA)',
    tamil_title: 'அடிப்படை மென்பொருள் & அல்காரிதம் பொறியாளர்',
    core_skills: ['C', 'C++', 'Java', 'DSA', 'SQL'],
    recommended_prep:
      'Master Zoho-style Round 2 coding without heavy library shortcuts and sharpen Aptitude speed.',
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
    recommended_prep:
      'Complete daily timed Aptitude MCQ tests alongside TNPSC Tamil eligibility & CS core syllabus.',
    sample_companies: ['TNPSC Technical Services', 'Naan Mudhalvan', 'NCS PSU Roles'],
  },
];

function normalizeSkill(skill: string): string {
  return skill.trim().toLowerCase();
}

export function evaluateProfileEligibility(
  opp: Opportunity,
  profile: UserProfile,
): { eligible: boolean; reason: string } {
  if (opp.gender_tag === 'women_specific' && profile.gender !== 'Female') {
    return { eligible: false, reason: 'Women-only opportunity' };
  }
  if (opp.pwd_only && !profile.is_pwd) {
    return { eligible: false, reason: 'Requires PwD / UDID (>=40%) eligibility' };
  }
  if (
    Array.isArray(opp.eligible_stages) &&
    opp.eligible_stages.length > 0 &&
    !opp.eligible_stages.includes(profile.education_status)
  ) {
    return {
      eligible: false,
      reason: `For ${opp.eligible_stages.join(' / ')} profiles`,
    };
  }
  return { eligible: true, reason: 'Eligible for your profile' };
}

export function enrichOpportunitiesForUser(
  opportunities: Opportunity[],
  profile: UserProfile,
): Opportunity[] {
  const userSkillsSet = new Set(profile.skills.map(normalizeSkill));

  return opportunities.map((opp) => {
    const { eligible, reason } = evaluateProfileEligibility(opp, profile);
    const reqSkills = opp.required_skills || [];

    const matched = reqSkills.filter((s) => userSkillsSet.has(normalizeSkill(s)));
    const missing = reqSkills.filter((s) => !userSkillsSet.has(normalizeSkill(s)));

    // Strictly compute numeric skill match ONLY for eligible items that require technical skills
    // Never show misleading "100% skill match" on ineligible schemes or non-skill scholarships
    let matchScore: number | null = null;
    if (eligible && (opp.is_job_opening || opp.category === 'Govt Skill Portal' || opp.category === 'Govt Startup Portal')) {
      matchScore = reqSkills.length > 0 ? Math.round((matched.length / reqSkills.length) * 100) : null;
    }

    return {
      ...opp,
      eligible_for_profile: eligible,
      eligibility_reason: reason,
      match_score: matchScore,
      matched_skills: eligible ? matched : [],
      missing_skills: eligible ? missing : [],
    };
  });
}

export function computeRoleRecommendations(
  profile: UserProfile,
  opportunities: Opportunity[],
  strictProfileFilter = true,
): RoleRecommendation[] {
  const userSkillsSet = new Set(profile.skills.map(normalizeSkill));
  const enriched = enrichOpportunitiesForUser(opportunities, profile);

  // Count ONLY genuine job/career openings (exclude scholarships, exams, and general portals)
  const liveJobOpenings = enriched.filter(
    (opp) => opp.is_job_opening && (!strictProfileFilter || opp.eligible_for_profile),
  );

  return ROLE_BLUEPRINTS.map((bp) => {
    const matched = bp.core_skills.filter((s) => userSkillsSet.has(normalizeSkill(s)));
    const missing = bp.core_skills.filter((s) => !userSkillsSet.has(normalizeSkill(s)));
    const matchPercent = Math.round((matched.length / bp.core_skills.length) * 100);

    const bpSet = new Set(bp.core_skills.map(normalizeSkill));
    const matchingOpenings = liveJobOpenings.filter((opp) =>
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
