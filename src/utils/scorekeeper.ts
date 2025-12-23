/**
 * ScoreKeeper
 * Tracks Claudog's credits, records, and progression
 */

import { readFile, writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { HuntSession, ClaudogStats, ClaudogRank } from '../types.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '../../data');
const STATS_FILE = join(DATA_DIR, 'stats.json');
const SESSIONS_FILE = join(DATA_DIR, 'sessions.json');

interface StoredStats {
  totalSessions: number;
  totalBugsFound: number;
  totalCredits: number;
  bestSession: number;
  currentStreak: number;
  lastHuntDate?: string;
  huntingGrounds: Record<string, number>;
}

const DEFAULT_STATS: StoredStats = {
  totalSessions: 0,
  totalBugsFound: 0,
  totalCredits: 0,
  bestSession: 0,
  currentStreak: 0,
  huntingGrounds: {},
};

export class ScoreKeeper {
  private stats: StoredStats = DEFAULT_STATS;
  private initialized = false;

  /**
   * Initialize and load stats from disk
   */
  private async init(): Promise<void> {
    if (this.initialized) return;

    try {
      if (!existsSync(DATA_DIR)) {
        await mkdir(DATA_DIR, { recursive: true });
      }

      if (existsSync(STATS_FILE)) {
        const data = await readFile(STATS_FILE, 'utf-8');
        this.stats = { ...DEFAULT_STATS, ...JSON.parse(data) };
      }
    } catch (error) {
      console.error('Failed to load stats:', error);
    }

    this.initialized = true;
  }

  /**
   * Check if this would be a new record
   */
  async checkRecord(credits: number): Promise<boolean> {
    await this.init();
    return credits > this.stats.bestSession;
  }

  /**
   * Save a completed hunt session
   */
  async saveSession(session: HuntSession): Promise<void> {
    await this.init();

    // Update stats
    this.stats.totalSessions++;
    this.stats.totalBugsFound += session.bugsFound.length;
    this.stats.totalCredits += session.totalCredits;

    if (session.totalCredits > this.stats.bestSession) {
      this.stats.bestSession = session.totalCredits;
    }

    // Track hunting ground
    const domain = new URL(session.targetUrl).hostname;
    this.stats.huntingGrounds[domain] =
      (this.stats.huntingGrounds[domain] || 0) + session.bugsFound.length;

    // Update streak
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();

    if (this.stats.lastHuntDate === yesterday) {
      this.stats.currentStreak++;
    } else if (this.stats.lastHuntDate !== today) {
      this.stats.currentStreak = 1;
    }
    this.stats.lastHuntDate = today;

    // Save to disk
    await writeFile(STATS_FILE, JSON.stringify(this.stats, null, 2));

    // Also save session details
    await this.appendSession(session);
  }

  /**
   * Append session to session history
   */
  private async appendSession(session: HuntSession): Promise<void> {
    let sessions: HuntSession[] = [];

    try {
      if (existsSync(SESSIONS_FILE)) {
        const data = await readFile(SESSIONS_FILE, 'utf-8');
        sessions = JSON.parse(data);
      }
    } catch {
      sessions = [];
    }

    // Keep last 100 sessions
    sessions.push(session);
    if (sessions.length > 100) {
      sessions = sessions.slice(-100);
    }

    await writeFile(SESSIONS_FILE, JSON.stringify(sessions, null, 2));
  }

  /**
   * Get Claudog's stats with rank
   */
  async getStats(): Promise<ClaudogStats> {
    await this.init();

    // Find favorite hunting ground
    let favoriteGround: string | undefined;
    let maxBugs = 0;
    for (const [domain, bugs] of Object.entries(this.stats.huntingGrounds)) {
      if (bugs > maxBugs) {
        maxBugs = bugs;
        favoriteGround = domain;
      }
    }

    return {
      totalSessions: this.stats.totalSessions,
      totalBugsFound: this.stats.totalBugsFound,
      totalCredits: this.stats.totalCredits,
      bestSession: this.stats.bestSession,
      currentStreak: this.stats.currentStreak,
      favoriteHuntingGround: favoriteGround,
      rank: this.calculateRank(this.stats.totalCredits),
    };
  }

  /**
   * Calculate Claudog's rank based on total credits
   */
  private calculateRank(credits: number): ClaudogRank {
    if (credits >= 10000) return 'Legendary Claudog';
    if (credits >= 5000) return 'Alpha Hunter';
    if (credits >= 1000) return 'Debug Retriever';
    if (credits >= 500) return 'Quality Hound';
    if (credits >= 100) return 'Bug Sniffer';
    return 'Puppy Tester';
  }

  /**
   * Get recent sessions
   */
  async getRecentSessions(count = 10): Promise<HuntSession[]> {
    try {
      if (existsSync(SESSIONS_FILE)) {
        const data = await readFile(SESSIONS_FILE, 'utf-8');
        const sessions: HuntSession[] = JSON.parse(data);
        return sessions.slice(-count).reverse();
      }
    } catch {
      // ignore
    }
    return [];
  }

  /**
   * Get the leaderboard (for future multiplayer mode)
   */
  async getLeaderboard(): Promise<{ rank: ClaudogRank; credits: number }> {
    await this.init();
    return {
      rank: this.calculateRank(this.stats.totalCredits),
      credits: this.stats.totalCredits,
    };
  }
}
