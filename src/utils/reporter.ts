/**
 * Reporter
 * Claudog's voice - handles all the fun output with personality
 */

import { Bug, HuntSession, ClaudogStats, CREDIT_VALUES } from '../types.js';

// ANSI color codes for terminal output
const colors = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  bgRed: '\x1b[41m',
  bgGreen: '\x1b[42m',
  bgYellow: '\x1b[43m',
  bgBlue: '\x1b[44m',
};

const c = colors;

export class Reporter {
  private startTime: number = Date.now();

  /**
   * Claudog's greeting when starting
   */
  greet(): void {
    console.log(`
${c.cyan}${c.bold}
    __________________________________________
   /                                          \\
  |   ${c.yellow}       /\\_/\\           ${c.cyan}                  |
  |   ${c.yellow}      ( o.o )          ${c.cyan}                  |
  |   ${c.yellow}       > ^ <           ${c.cyan}                  |
  |   ${c.white}      CLAUDOG${c.cyan}                            |
  |   ${c.dim}  Bug Hunter Extraordinaire${c.reset}${c.cyan}            |
  |                                          |
   \\__________________________________________/
${c.reset}
${c.dim}*stretches and wags tail*${c.reset}
${c.white}Ready to hunt some bugs! Let's do this!${c.reset}
`);
    this.startTime = Date.now();
  }

  /**
   * Announce the target for hunting
   */
  announceHunt(url: string): void {
    console.log(`
${c.blue}${c.bold}TARGET ACQUIRED${c.reset}
${c.cyan}>${c.reset} ${url}
${c.dim}*sniff sniff* I smell bugs already...${c.reset}
`);
  }

  /**
   * Show current sniffing progress
   */
  sniffing(url: string): void {
    const shortUrl = url.length > 60 ? url.slice(0, 57) + '...' : url;
    process.stdout.write(
      `${c.dim}[sniffing]${c.reset} ${shortUrl}                    \r`
    );
  }

  /**
   * Report a found bug with excitement!
   */
  bugFound(bug: Bug, bark: string): void {
    const severityColors: Record<string, string> = {
      critical: `${c.bgRed}${c.white}${c.bold}`,
      major: `${c.red}${c.bold}`,
      minor: `${c.yellow}`,
      cosmetic: `${c.dim}`,
    };

    const typeEmojis: Record<string, string> = {
      broken_link: '🔗',
      console_error: '💥',
      missing_image: '🖼️',
      slow_load: '🐌',
      accessibility: '♿',
      layout_broken: '📐',
      form_error: '📝',
      security_issue: '🔒',
      seo_issue: '🔍',
      responsive_fail: '📱',
    };

    const emoji = typeEmojis[bug.type] || '🐛';
    const severityStyle = severityColors[bug.severity];

    console.log(`
${c.green}${c.bold}${bark}${c.reset}
${emoji} ${severityStyle}[${bug.severity.toUpperCase()}]${c.reset} ${c.bold}${bug.type.replace('_', ' ')}${c.reset}
   ${c.dim}${bug.description}${c.reset}
   ${c.cyan}+${bug.credits} credit${bug.credits > 1 ? 's' : ''}${c.reset}
`);
  }

  /**
   * Celebrate a new record!
   */
  celebrate(message: string): void {
    console.log(`
${c.bgYellow}${c.bold}                                        ${c.reset}
${c.bgYellow}${c.bold}  🏆 NEW PERSONAL BEST! 🏆               ${c.reset}
${c.bgYellow}${c.bold}                                        ${c.reset}

${c.yellow}${c.bold}${message}${c.reset}
`);
  }

  /**
   * Session summary at the end of a hunt
   */
  sessionSummary(session: HuntSession): void {
    const duration = session.endTime
      ? Math.round((session.endTime.getTime() - session.startTime.getTime()) / 1000)
      : 0;
    const minutes = Math.floor(duration / 60);
    const seconds = duration % 60;

    const bugsByType: Record<string, number> = {};
    for (const bug of session.bugsFound) {
      bugsByType[bug.type] = (bugsByType[bug.type] || 0) + 1;
    }

    console.log(`
${c.cyan}${c.bold}════════════════════════════════════════${c.reset}
${c.cyan}${c.bold}         HUNT SESSION COMPLETE          ${c.reset}
${c.cyan}${c.bold}════════════════════════════════════════${c.reset}

${c.white}${c.bold}Duration:${c.reset} ${minutes}m ${seconds}s
${c.white}${c.bold}Pages Visited:${c.reset} ${session.pagesVisited}
${c.white}${c.bold}Links Sniffed:${c.reset} ${session.linksClicked}

${c.green}${c.bold}BUGS FOUND: ${session.bugsFound.length}${c.reset}
${c.yellow}${c.bold}TOTAL CREDITS: ${session.totalCredits}${c.reset}
`);

    if (Object.keys(bugsByType).length > 0) {
      console.log(`${c.white}${c.bold}Bug Breakdown:${c.reset}`);
      for (const [type, count] of Object.entries(bugsByType).sort((a, b) => b[1] - a[1])) {
        const credits = CREDIT_VALUES[type as keyof typeof CREDIT_VALUES] || 1;
        console.log(`  ${c.dim}•${c.reset} ${type.replace('_', ' ')}: ${count} (${count * credits} credits)`);
      }
    }

    console.log(`
${c.dim}*pants happily* Good hunt! Time for a treat!${c.reset}
`);
  }

  /**
   * Display Claudog's stats
   */
  showStats(stats: ClaudogStats): void {
    const rankColors: Record<string, string> = {
      'Puppy Tester': c.dim,
      'Bug Sniffer': c.white,
      'Quality Hound': c.yellow,
      'Debug Retriever': c.cyan,
      'Alpha Hunter': c.magenta,
      'Legendary Claudog': `${c.bold}${c.yellow}`,
    };

    const rankColor = rankColors[stats.rank] || c.white;

    console.log(`
${c.cyan}${c.bold}════════════════════════════════════════${c.reset}
${c.cyan}${c.bold}          CLAUDOG'S STATS               ${c.reset}
${c.cyan}${c.bold}════════════════════════════════════════${c.reset}

${rankColor}🏅 Rank: ${stats.rank}${c.reset}

${c.white}📊 Lifetime Stats:${c.reset}
   ${c.dim}•${c.reset} Total Sessions: ${c.bold}${stats.totalSessions}${c.reset}
   ${c.dim}•${c.reset} Total Bugs Found: ${c.bold}${stats.totalBugsFound}${c.reset}
   ${c.dim}•${c.reset} Total Credits: ${c.yellow}${c.bold}${stats.totalCredits}${c.reset}
   ${c.dim}•${c.reset} Best Session: ${c.green}${c.bold}${stats.bestSession}${c.reset} credits
   ${c.dim}•${c.reset} Current Streak: ${c.magenta}${stats.currentStreak}${c.reset} day${stats.currentStreak !== 1 ? 's' : ''}
${stats.favoriteHuntingGround ? `   ${c.dim}•${c.reset} Favorite Hunting Ground: ${c.cyan}${stats.favoriteHuntingGround}${c.reset}` : ''}

${c.dim}*tail wag* Keep hunting to level up!${c.reset}

${c.dim}Next Ranks:${c.reset}
   ${c.dim}• Bug Sniffer: 100 credits${c.reset}
   ${c.dim}• Quality Hound: 500 credits${c.reset}
   ${c.dim}• Debug Retriever: 1000 credits${c.reset}
   ${c.dim}• Alpha Hunter: 5000 credits${c.reset}
   ${c.dim}• Legendary Claudog: 10000 credits${c.reset}
`);
  }

  /**
   * Show help message
   */
  showHelp(): void {
    console.log(`
${c.cyan}${c.bold}CLAUDOG - Bug Hunter Extraordinaire${c.reset}

${c.white}${c.bold}Usage:${c.reset}
  claudog hunt <url>     Start a bug hunting session
  claudog stats          View your lifetime stats
  claudog help           Show this help message

${c.white}${c.bold}Options:${c.reset}
  --max-pages <n>        Maximum pages to visit (default: 50)
  --max-depth <n>        Maximum link depth (default: 3)
  --headless             Run in headless mode
  --external             Follow external links
  --no-a11y              Skip accessibility checks
  --no-perf              Skip performance checks

${c.white}${c.bold}Examples:${c.reset}
  claudog hunt https://example.com
  claudog hunt https://mysite.com --max-pages 100
  claudog stats

${c.dim}*woof* Happy hunting!${c.reset}
`);
  }

  /**
   * Error message
   */
  error(message: string): void {
    console.log(`
${c.red}${c.bold}Woof! Something went wrong!${c.reset}
${c.red}${message}${c.reset}
`);
  }

  /**
   * Warning message
   */
  warn(message: string): void {
    console.log(`${c.yellow}*whine* ${message}${c.reset}`);
  }

  /**
   * Info message
   */
  info(message: string): void {
    console.log(`${c.cyan}*pant* ${message}${c.reset}`);
  }
}
