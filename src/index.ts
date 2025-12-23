/**
 * Claudog - The Enthusiastic Web Bug Hunter
 *
 * Export all the pieces for programmatic use
 */

export { Claudog } from './claudog.js';
export { BugDetector } from './detectors/index.js';
export { ScoreKeeper } from './utils/scorekeeper.js';
export { Reporter } from './utils/reporter.js';
export * from './types.js';

// Default export is the main Claudog class
export { Claudog as default } from './claudog.js';
