/**
 * CLAUDOG - The Enthusiastic Web Bug Hunter
 *
 * "Every bug found is a treat earned!" - Claudog
 *
 * Claudog visits websites using Playwright, clicking every link,
 * sniffing out bugs, and collecting credits. He logs on every hour
 * hoping to beat his personal best!
 */

import { chromium, Browser, Page, BrowserContext } from 'playwright';
import { randomUUID } from 'crypto';
import {
  Bug,
  BugType,
  HuntSession,
  HuntConfig,
  DEFAULT_CONFIG,
  CREDIT_VALUES,
  ClaudogStats,
} from './types.js';
import { BugDetector } from './detectors/index.js';
import { ScoreKeeper } from './utils/scorekeeper.js';
import { Reporter } from './utils/reporter.js';

export class Claudog {
  private browser: Browser | null = null;
  private context: BrowserContext | null = null;
  private page: Page | null = null;
  private config: HuntConfig;
  private detector: BugDetector;
  private scoreKeeper: ScoreKeeper;
  private reporter: Reporter;
  private currentSession: HuntSession | null = null;
  private visitedUrls: Set<string> = new Set();
  private urlQueue: string[] = [];

  // Claudog's personality traits
  private readonly barks = [
    'Woof! Found something suspicious!',
    'Arf arf! This doesn\'t smell right!',
    '*sniff sniff* Bug detected!',
    'Bark! Gotcha, bug!',
    '*tail wag* Another one for the collection!',
  ];

  private readonly celebrations = [
    '*happy spin* New record!',
    'WOOF WOOF WOOF! Best hunt ever!',
    '*zoomies* I did it!',
    'Arf! Who\'s a good bug hunter? I am!',
  ];

  constructor(config: Partial<HuntConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.detector = new BugDetector();
    this.scoreKeeper = new ScoreKeeper();
    this.reporter = new Reporter();
  }

  /**
   * Start a bug hunting session
   */
  async hunt(targetUrl: string): Promise<HuntSession> {
    this.reporter.greet();
    this.reporter.announceHunt(targetUrl);

    // Initialize session
    this.currentSession = {
      id: randomUUID(),
      startTime: new Date(),
      targetUrl,
      pagesVisited: 0,
      linksClicked: 0,
      bugsFound: [],
      totalCredits: 0,
      isNewRecord: false,
    };

    this.visitedUrls.clear();
    this.urlQueue = [targetUrl];

    try {
      // Launch browser
      this.browser = await chromium.launch({
        headless: this.config.headless,
      });
      this.context = await this.browser.newContext({
        viewport: { width: 1920, height: 1080 },
        userAgent: 'Claudog/1.0 (Bug Hunter Extraordinaire)',
      });
      this.page = await this.context.newPage();

      // Set up console error listener
      this.page.on('console', (msg) => {
        if (msg.type() === 'error') {
          this.reportBug({
            type: 'console_error',
            description: `Console error: ${msg.text()}`,
            url: this.page?.url() || targetUrl,
          });
        }
      });

      // Set up request failure listener
      this.page.on('requestfailed', (request) => {
        const failure = request.failure();
        if (failure) {
          this.reportBug({
            type: 'broken_link',
            description: `Request failed: ${request.url()} - ${failure.errorText}`,
            url: this.page?.url() || targetUrl,
          });
        }
      });

      // Start the hunt!
      await this.exploreUrls();

    } catch (error) {
      this.reporter.error(`Hunt interrupted: ${error}`);
    } finally {
      await this.cleanup();
    }

    // Finalize session
    this.currentSession.endTime = new Date();
    this.currentSession.isNewRecord = await this.scoreKeeper.checkRecord(
      this.currentSession.totalCredits
    );

    // Save and report
    await this.scoreKeeper.saveSession(this.currentSession);
    this.reporter.sessionSummary(this.currentSession);

    if (this.currentSession.isNewRecord) {
      this.reporter.celebrate(this.randomChoice(this.celebrations));
    }

    return this.currentSession;
  }

  /**
   * Explore all URLs in the queue
   */
  private async exploreUrls(): Promise<void> {
    while (
      this.urlQueue.length > 0 &&
      this.currentSession!.pagesVisited < this.config.maxPages
    ) {
      const url = this.urlQueue.shift()!;

      if (this.visitedUrls.has(url)) continue;
      this.visitedUrls.add(url);

      await this.explorePage(url);
    }
  }

  /**
   * Explore a single page
   */
  private async explorePage(url: string): Promise<void> {
    if (!this.page || !this.currentSession) return;

    this.reporter.sniffing(url);

    try {
      const startTime = Date.now();
      const response = await this.page.goto(url, {
        timeout: this.config.timeout,
        waitUntil: 'domcontentloaded',
      });
      const loadTime = Date.now() - startTime;

      this.currentSession.pagesVisited++;

      // Check response
      if (!response) {
        this.reportBug({
          type: 'broken_link',
          description: 'No response received',
          url,
        });
        return;
      }

      if (response.status() >= 400) {
        this.reportBug({
          type: 'broken_link',
          description: `HTTP ${response.status()}: ${response.statusText()}`,
          url,
        });
      }

      // Performance check
      if (loadTime > 3000) {
        this.reportBug({
          type: 'slow_load',
          description: `Page took ${(loadTime / 1000).toFixed(1)}s to load`,
          url,
        });
      }

      // Wait for network to settle
      await this.page.waitForLoadState('networkidle').catch(() => {});

      // Run all detectors
      const bugs = await this.detector.detectAll(this.page, url);
      for (const bug of bugs) {
        this.reportBug(bug);
      }

      // Collect links for further exploration
      await this.collectLinks(url);

    } catch (error) {
      if (error instanceof Error) {
        if (error.message.includes('timeout')) {
          this.reportBug({
            type: 'slow_load',
            description: 'Page load timeout',
            url,
          });
        } else {
          this.reportBug({
            type: 'broken_link',
            description: error.message,
            url,
          });
        }
      }
    }
  }

  /**
   * Collect links from the current page
   */
  private async collectLinks(currentUrl: string): Promise<void> {
    if (!this.page || !this.currentSession) return;

    const baseUrl = new URL(currentUrl).origin;

    const links = await this.page.evaluate(() => {
      return Array.from(document.querySelectorAll('a[href]'))
        .map((a) => (a as HTMLAnchorElement).href)
        .filter((href) => href.startsWith('http'));
    });

    for (const link of links) {
      this.currentSession.linksClicked++;

      // Only follow internal links unless configured otherwise
      if (!this.config.followExternalLinks && !link.startsWith(baseUrl)) {
        continue;
      }

      // Check depth
      const depth = this.getUrlDepth(link, baseUrl);
      if (depth <= this.config.maxDepth && !this.visitedUrls.has(link)) {
        this.urlQueue.push(link);
      }
    }
  }

  /**
   * Report a discovered bug
   */
  private reportBug(bugInfo: {
    type: BugType;
    description: string;
    url: string;
    element?: string;
  }): void {
    if (!this.currentSession) return;

    const credits = CREDIT_VALUES[bugInfo.type];

    const bug: Bug = {
      id: randomUUID(),
      type: bugInfo.type,
      severity: this.getSeverity(bugInfo.type),
      url: bugInfo.url,
      element: bugInfo.element,
      description: bugInfo.description,
      timestamp: new Date(),
      credits,
    };

    this.currentSession.bugsFound.push(bug);
    this.currentSession.totalCredits += credits;

    this.reporter.bugFound(bug, this.randomChoice(this.barks));
  }

  /**
   * Get severity based on bug type
   */
  private getSeverity(type: BugType): Bug['severity'] {
    const severityMap: Record<BugType, Bug['severity']> = {
      security_issue: 'critical',
      form_error: 'major',
      console_error: 'major',
      broken_link: 'major',
      accessibility: 'major',
      layout_broken: 'minor',
      slow_load: 'minor',
      responsive_fail: 'minor',
      missing_image: 'cosmetic',
      seo_issue: 'cosmetic',
    };
    return severityMap[type];
  }

  /**
   * Calculate URL depth from base
   */
  private getUrlDepth(url: string, baseUrl: string): number {
    try {
      const path = new URL(url).pathname;
      return path.split('/').filter(Boolean).length;
    } catch {
      return 999;
    }
  }

  /**
   * Clean up browser resources
   */
  private async cleanup(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      this.context = null;
      this.page = null;
    }
  }

  /**
   * Get Claudog's lifetime stats
   */
  async getStats(): Promise<ClaudogStats> {
    return this.scoreKeeper.getStats();
  }

  /**
   * Random choice helper
   */
  private randomChoice<T>(arr: T[]): T {
    return arr[Math.floor(Math.random() * arr.length)];
  }
}

export default Claudog;
