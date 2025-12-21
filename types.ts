
export type ApplicantCategory = 'MANDARIN_APPLY' | 'MANDARIN_RESUME' | 'NON_MANDARIN_RESUME' | 'DROP' | 'OTHER';

export interface Applicant {
  id: string;
  email: string;
  name: string;
  appliedDate: string; // ISO string
  source: string;
  category: ApplicantCategory;
}

export interface Recruiter {
  id: string;
  name: string;
  avatar: string;
  applicants: Applicant[];
  weeklyCount: number;
  company: string;
  isBot?: boolean;
}

export interface CampaignConfig {
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
}
