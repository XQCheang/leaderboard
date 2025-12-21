import { Recruiter, CampaignConfig, Applicant, ApplicantCategory } from '../types';

const STORAGE_KEY = 'recruitment_race_data_v4';
const CONFIG_KEY = 'recruitment_race_config_v4';

const DEFAULT_RECRUITERS: Recruiter[] = [
  { id: 'r1', name: 'Alice Chen', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alice', applicants: [], company: 'Global Talent', weeklyCount: 0 },
  { id: 'r2', name: 'Bob Smith', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Bob', applicants: [], company: 'Global Talent', weeklyCount: 0 },
  { id: 'r3', name: 'Charlie Davis', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Charlie', applicants: [], company: 'Global Talent', weeklyCount: 0 }
];

export const getDefaultConfig = (): CampaignConfig => ({
  startDate: new Date().toISOString().split('T')[0],
  endDate: '2025-12-31'
});

export const saveLocalData = (recruiters: Recruiter[], config: CampaignConfig) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(recruiters));
    localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
};

export const getStoredData = (): Recruiter[] => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) return JSON.parse(stored);
  return DEFAULT_RECRUITERS;
};

export const getStoredConfig = (): CampaignConfig => {
  const stored = localStorage.getItem(CONFIG_KEY);
  if (stored) return JSON.parse(stored);
  return getDefaultConfig();
};

export const getRecruiterSplitScore = (recruiter: Recruiter, config: CampaignConfig) => {
    const apps = recruiter.applicants || [];
    const start = new Date(config.startDate).getTime();
    const end = new Date(config.endDate).setHours(23,59,59,999);
    
    const validApps = apps.filter(a => {
        const t = new Date(a.appliedDate).getTime();
        return t >= start && t <= end;
    });

    const drops = validApps.filter(a => a.category === 'DROP').length;
    const consentMandarin = validApps.filter(a => a.category === 'MANDARIN_RESUME').length;
    const consentNonMandarin = validApps.filter(a => a.category === 'NON_MANDARIN_RESUME').length;
    const mandarinApply = validApps.filter(a => a.category === 'MANDARIN_APPLY').length;

    return {
        drops,
        consentMandarin,
        consentNonMandarin,
        mandarinApply
    };
};

/**
 * Compact format for sharing:
 * [configStart, configEnd, [[recruiterName, avatar, drops, cM, cNM, mA], ...]]
 */
export const generateShareLink = (recruiters: Recruiter[], config: CampaignConfig): string => {
  const compressed = [
    config.startDate,
    config.endDate,
    recruiters.map(r => {
      const s = getRecruiterSplitScore(r, config);
      return [r.name, r.avatar, s.drops, s.consentMandarin, s.consentNonMandarin, s.mandarinApply];
    })
  ];
  
  const json = JSON.stringify(compressed);
  const encoded = btoa(unescape(encodeURIComponent(json)));
  const url = new URL(window.location.href);
  url.hash = `share=${encoded}`;
  return url.toString();
};

export const decodeShareData = (hash: string): { r: Recruiter[], c: CampaignConfig } | null => {
  try {
    const params = new URLSearchParams(hash.replace('#', ''));
    const encoded = params.get('share');
    if (!encoded) return null;
    
    const json = decodeURIComponent(escape(atob(encoded)));
    const data = JSON.parse(json);
    
    const config: CampaignConfig = { startDate: data[0], endDate: data[1] };
    const recruiters: Recruiter[] = data[2].map((raw: any, i: number) => {
      const [name, avatar, drops, cM, cNM, mA] = raw;
      
      const createBatch = (qty: number, cat: ApplicantCategory): Applicant[] => {
          return Array.from({ length: qty }).map((_, idx) => ({
              id: `sh-${cat}-${i}-${idx}`,
              email: 'v@v.com',
              name: 'Shared Candidate',
              appliedDate: config.startDate,
              source: 'Shared Link',
              category: cat
          }));
      };

      return {
        id: `rec-${i}`,
        name,
        avatar,
        company: 'Shared',
        weeklyCount: 0,
        applicants: [
            ...createBatch(drops, 'DROP'),
            ...createBatch(cM, 'MANDARIN_RESUME'),
            ...createBatch(cNM, 'NON_MANDARIN_RESUME'),
            ...createBatch(mA, 'MANDARIN_APPLY')
        ]
      };
    });

    return { r: recruiters, c: config };
  } catch (e) {
    console.error("Failed to decode share data", e);
    return null;
  }
};
