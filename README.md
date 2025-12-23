# Claudog 🐕

**The Enthusiastic Web Bug Hunter**

Claudog is a Claude-powered web testing agent that uses Playwright to find bugs on websites. He gets paid per bug found and logs on every hour hoping to beat his record!

```
       /\_/\
      ( o.o )
       > ^ <
      CLAUDOG
  Bug Hunter Extraordinaire
```

## Features

- **Link Crawler**: Explores websites by clicking every link
- **Bug Detection**: Finds broken links, console errors, accessibility issues, and more
- **Credit System**: Earn credits for each bug discovered
- **Progression**: Level up from "Puppy Tester" to "Legendary Claudog"
- **Session Tracking**: Compare sessions and beat your record

## Bug Types & Credits

| Bug Type | Credits | Description |
|----------|---------|-------------|
| Security Issue | 10 | Mixed content, unsafe links, potential XSS |
| Accessibility | 3 | Missing alt text, unlabeled inputs, heading issues |
| Form Error | 3 | Missing actions, no submit buttons, CSRF issues |
| Console Error | 2 | JavaScript errors in the console |
| Slow Load | 2 | Pages taking >3 seconds to load |
| Layout Broken | 2 | Horizontal overflow, viewport issues |
| Responsive Fail | 2 | Mobile layout issues |
| Broken Link | 1 | 404s, failed requests |
| Missing Image | 1 | Images that fail to load |
| SEO Issue | 1 | Missing titles, descriptions, canonical links |

## Installation

```bash
npm install
npm run build
```

## Usage

### Hunt for bugs

```bash
# Basic hunt
npm start hunt https://example.com

# With options
npm start hunt https://example.com --max-pages 100 --max-depth 5

# Headless mode (no browser window)
npm start hunt https://example.com --headless
```

### View your stats

```bash
npm start stats
```

### Options

| Option | Description |
|--------|-------------|
| `--max-pages <n>` | Maximum pages to visit (default: 50) |
| `--max-depth <n>` | Maximum link depth (default: 3) |
| `--timeout <ms>` | Page load timeout (default: 30000) |
| `--headless` | Run without browser window |
| `--external` | Follow external links |
| `--no-a11y` | Skip accessibility checks |
| `--no-perf` | Skip performance checks |

## Ranks

Progress through the ranks by earning credits:

| Rank | Credits Required |
|------|-----------------|
| 🐶 Puppy Tester | 0 |
| 👃 Bug Sniffer | 100 |
| 🐕 Quality Hound | 500 |
| 🦮 Debug Retriever | 1,000 |
| 🐺 Alpha Hunter | 5,000 |
| 🏆 Legendary Claudog | 10,000 |

## Programmatic Usage

```typescript
import { Claudog } from 'claudog';

const claudog = new Claudog({
  maxPages: 100,
  maxDepth: 4,
  headless: true,
});

const session = await claudog.hunt('https://example.com');

console.log(`Found ${session.bugsFound.length} bugs!`);
console.log(`Earned ${session.totalCredits} credits!`);
```

## Architecture

```
src/
├── claudog.ts          # Main agent class
├── cli.ts              # Command-line interface
├── types.ts            # TypeScript types
├── detectors/
│   └── index.ts        # Bug detection modules
└── utils/
    ├── reporter.ts     # Output with personality
    └── scorekeeper.ts  # Credits & record tracking
```

## License

MIT

---

*Woof! Happy hunting!* 🐕
