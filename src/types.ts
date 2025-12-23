/**
 * Claudog Types
 * The vocabulary of bug hunting
 */

export type BugSeverity = 'critical' | 'major' | 'minor' | 'cosmetic';

export interface Bug {
  id: string;
  type: BugType;
  severity: BugSeverity;
  url: string;
  element?: string;
  description: string;
  screenshot?: string;
  timestamp: Date;
  credits: number;
}

export type BugType =
  | 'broken_link'
  | 'console_error'
  | 'missing_image'
  | 'slow_load'
  | 'accessibility'
  | 'layout_broken'
  | 'form_error'
  | 'security_issue'
  | 'seo_issue'
  | 'responsive_fail';

export interface HuntSession {
  id: string;
  startTime: Date;
  endTime?: Date;
  targetUrl: string;
  pagesVisited: number;
  linksClicked: number;
  bugsFound: Bug[];
  totalCredits: number;
  isNewRecord: boolean;
}

export interface ClaudogStats {
  totalSessions: number;
  totalBugsFound: number;
  totalCredits: number;
  bestSession: number;
  currentStreak: number;
  favoriteHuntingGround?: string;
  rank: ClaudogRank;
}

export type ClaudogRank =
  | 'Puppy Tester'
  | 'Bug Sniffer'
  | 'Quality Hound'
  | 'Debug Retriever'
  | 'Alpha Hunter'
  | 'Legendary Claudog';

export interface HuntConfig {
  maxDepth: number;
  maxPages: number;
  timeout: number;
  screenshotOnBug: boolean;
  followExternalLinks: boolean;
  checkAccessibility: boolean;
  checkPerformance: boolean;
  headless: boolean;
}

export const DEFAULT_CONFIG: HuntConfig = {
  maxDepth: 3,
  maxPages: 50,
  timeout: 30000,
  screenshotOnBug: true,
  followExternalLinks: false,
  checkAccessibility: true,
  checkPerformance: true,
  headless: false,
};

export const CREDIT_VALUES: Record<BugType, number> = {
  broken_link: 1,
  console_error: 2,
  missing_image: 1,
  slow_load: 2,
  accessibility: 3,
  layout_broken: 2,
  form_error: 3,
  security_issue: 10,
  seo_issue: 1,
  responsive_fail: 2,
};
