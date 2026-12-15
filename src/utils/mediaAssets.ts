import avatarArun from '../assets/images/avatar_engineer_arun_1797260117987.jpg';
import avatarKarthik from '../assets/images/avatar_founder_karthik_1797260119149.jpg';
import avatarKishore from '../assets/images/avatar_student_kishore_1797297770641.jpg';
import avatarPriya from '../assets/images/avatar_student_priya_1797260118043.jpg';
import bannerCampus from '../assets/images/banner_tn_tech_hub_1797260118281.jpg';

const ASSET_MAP: Record<string, string> = {
  '/src/assets/images/avatar_student_kishore_1797297770641.jpg': avatarKishore,
  '/src/assets/images/avatar_engineer_arun_1797260117987.jpg': avatarArun,
  '/src/assets/images/avatar_founder_karthik_1797260119149.jpg': avatarKarthik,
  '/src/assets/images/avatar_student_priya_1797260118043.jpg': avatarPriya,
  '/src/assets/images/banner_tn_tech_hub_1797260118281.jpg': bannerCampus,
};

export const BUNDLED_BANNER_CAMPUS = bannerCampus;
export const BUNDLED_AVATAR_KISHORE = avatarKishore;

export function resolveBundledAsset(src: string | undefined | null): string {
  if (!src) return '';
  return ASSET_MAP[src] ?? src;
}
