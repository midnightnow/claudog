#!/usr/bin/env node
/**
 * Claudog CLI
 * The command-line interface for the bug hunting agent
 *
 * Usage:
 *   claudog hunt <url>    - Start hunting bugs on a website
 *   claudog stats         - View your lifetime stats
 *   claudog help          - Show help
 */

import { Claudog } from './claudog.js';
import { Reporter } from './utils/reporter.js';
import { ScoreKeeper } from './utils/scorekeeper.js';
import { HuntConfig, DEFAULT_CONFIG } from './types.js';

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const reporter = new Reporter();

  if (args.length === 0 || args[0] === 'help' || args[0] === '--help') {
    reporter.showHelp();
    return;
  }

  const command = args[0];

  switch (command) {
    case 'hunt':
      await runHunt(args.slice(1), reporter);
      break;

    case 'stats':
      await showStats(reporter);
      break;

    case 'woof':
      // Easter egg
      console.log('\n🐕 WOOF WOOF WOOF! *happy tail wag*\n');
      break;

    default:
      // Assume it's a URL if it starts with http
      if (command.startsWith('http')) {
        await runHunt(args, reporter);
      } else {
        reporter.error(`Unknown command: ${command}`);
        reporter.showHelp();
      }
  }
}

async function runHunt(args: string[], reporter: Reporter): Promise<void> {
  if (args.length === 0) {
    reporter.error('Please provide a URL to hunt!');
    reporter.showHelp();
    return;
  }

  const url = args[0];

  // Validate URL
  try {
    new URL(url);
  } catch {
    reporter.error(`Invalid URL: ${url}`);
    return;
  }

  // Parse options
  const config: Partial<HuntConfig> = {};

  for (let i = 1; i < args.length; i++) {
    const arg = args[i];

    switch (arg) {
      case '--max-pages':
        config.maxPages = parseInt(args[++i], 10) || DEFAULT_CONFIG.maxPages;
        break;

      case '--max-depth':
        config.maxDepth = parseInt(args[++i], 10) || DEFAULT_CONFIG.maxDepth;
        break;

      case '--timeout':
        config.timeout = parseInt(args[++i], 10) || DEFAULT_CONFIG.timeout;
        break;

      case '--headless':
        config.headless = true;
        break;

      case '--external':
        config.followExternalLinks = true;
        break;

      case '--no-a11y':
        config.checkAccessibility = false;
        break;

      case '--no-perf':
        config.checkPerformance = false;
        break;

      case '--no-screenshots':
        config.screenshotOnBug = false;
        break;
    }
  }

  // Let's hunt!
  const claudog = new Claudog(config);

  try {
    await claudog.hunt(url);
  } catch (error) {
    reporter.error(`Hunt failed: ${error}`);
    process.exit(1);
  }
}

async function showStats(reporter: Reporter): Promise<void> {
  const scoreKeeper = new ScoreKeeper();
  const stats = await scoreKeeper.getStats();
  reporter.showStats(stats);
}

// Run the CLI
main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
