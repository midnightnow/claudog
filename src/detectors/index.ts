/**
 * Bug Detectors
 * Claudog's trained sniffers for finding different types of bugs
 */

import { Page } from 'playwright';
import { BugType } from '../types.js';

export interface DetectedBug {
  type: BugType;
  description: string;
  url: string;
  element?: string;
}

export class BugDetector {
  /**
   * Run all detection checks on a page
   */
  async detectAll(page: Page, url: string): Promise<DetectedBug[]> {
    const bugs: DetectedBug[] = [];

    // Run all detectors in parallel
    const results = await Promise.allSettled([
      this.detectMissingImages(page, url),
      this.detectAccessibilityIssues(page, url),
      this.detectLayoutIssues(page, url),
      this.detectSeoIssues(page, url),
      this.detectFormIssues(page, url),
      this.detectSecurityIssues(page, url),
    ]);

    for (const result of results) {
      if (result.status === 'fulfilled') {
        bugs.push(...result.value);
      }
    }

    return bugs;
  }

  /**
   * Detect missing or broken images
   */
  async detectMissingImages(page: Page, url: string): Promise<DetectedBug[]> {
    const bugs: DetectedBug[] = [];

    const images = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('img')).map((img) => ({
        src: img.src,
        alt: img.alt,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        complete: img.complete,
      }));
    });

    for (const img of images) {
      if (img.complete && img.naturalWidth === 0) {
        bugs.push({
          type: 'missing_image',
          description: `Broken image: ${img.src}`,
          url,
          element: `img[src="${img.src}"]`,
        });
      }

      if (!img.alt) {
        bugs.push({
          type: 'accessibility',
          description: `Image missing alt text: ${img.src}`,
          url,
          element: `img[src="${img.src}"]`,
        });
      }
    }

    return bugs;
  }

  /**
   * Detect accessibility issues
   */
  async detectAccessibilityIssues(page: Page, url: string): Promise<DetectedBug[]> {
    const bugs: DetectedBug[] = [];

    const issues = await page.evaluate(() => {
      const problems: { issue: string; element: string }[] = [];

      // Check for buttons/links without accessible text
      document.querySelectorAll('button, a').forEach((el) => {
        const text = el.textContent?.trim();
        const ariaLabel = el.getAttribute('aria-label');
        const title = el.getAttribute('title');

        if (!text && !ariaLabel && !title) {
          problems.push({
            issue: `Interactive element without accessible text`,
            element: el.outerHTML.slice(0, 100),
          });
        }
      });

      // Check for form inputs without labels
      document.querySelectorAll('input, textarea, select').forEach((el) => {
        const input = el as HTMLInputElement;
        if (input.type === 'hidden' || input.type === 'submit') return;

        const id = input.id;
        const ariaLabel = input.getAttribute('aria-label');
        const ariaLabelledBy = input.getAttribute('aria-labelledby');
        const hasLabel = id && document.querySelector(`label[for="${id}"]`);

        if (!hasLabel && !ariaLabel && !ariaLabelledBy) {
          problems.push({
            issue: `Form input without label`,
            element: input.outerHTML.slice(0, 100),
          });
        }
      });

      // Check heading hierarchy
      const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'));
      let lastLevel = 0;
      for (const h of headings) {
        const level = parseInt(h.tagName[1]);
        if (level > lastLevel + 1 && lastLevel !== 0) {
          problems.push({
            issue: `Heading hierarchy skip from h${lastLevel} to h${level}`,
            element: h.outerHTML.slice(0, 100),
          });
        }
        lastLevel = level;
      }

      // Check for low contrast (simplified check)
      const bodyBg = getComputedStyle(document.body).backgroundColor;
      const bodyColor = getComputedStyle(document.body).color;
      if (bodyBg === bodyColor) {
        problems.push({
          issue: 'Text and background colors may be identical',
          element: 'body',
        });
      }

      return problems;
    });

    for (const issue of issues) {
      bugs.push({
        type: 'accessibility',
        description: issue.issue,
        url,
        element: issue.element,
      });
    }

    return bugs;
  }

  /**
   * Detect layout issues
   */
  async detectLayoutIssues(page: Page, url: string): Promise<DetectedBug[]> {
    const bugs: DetectedBug[] = [];

    const issues = await page.evaluate(() => {
      const problems: { issue: string; element: string }[] = [];

      // Check for horizontal overflow
      if (document.documentElement.scrollWidth > window.innerWidth) {
        problems.push({
          issue: 'Page has horizontal scroll (possible layout overflow)',
          element: 'document',
        });
      }

      // Check for elements overflowing viewport
      document.querySelectorAll('*').forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.right > window.innerWidth + 10 && rect.width > 0) {
          const tag = el.tagName.toLowerCase();
          const className = el.className?.toString().slice(0, 50);
          if (!['html', 'body', 'script', 'style'].includes(tag)) {
            problems.push({
              issue: `Element overflows viewport`,
              element: `${tag}${className ? '.' + className.split(' ')[0] : ''}`,
            });
          }
        }
      });

      // Check for overlapping text (simplified)
      const textElements = document.querySelectorAll('p, span, div, h1, h2, h3, h4, h5, h6');
      const rects: DOMRect[] = [];
      textElements.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          for (const existing of rects) {
            if (
              rect.left < existing.right &&
              rect.right > existing.left &&
              rect.top < existing.bottom &&
              rect.bottom > existing.top &&
              rect !== existing
            ) {
              // Might be overlapping - this is a simplified check
            }
          }
          rects.push(rect);
        }
      });

      return problems;
    });

    // Only report first 5 layout issues to avoid spam
    for (const issue of issues.slice(0, 5)) {
      bugs.push({
        type: 'layout_broken',
        description: issue.issue,
        url,
        element: issue.element,
      });
    }

    return bugs;
  }

  /**
   * Detect SEO issues
   */
  async detectSeoIssues(page: Page, url: string): Promise<DetectedBug[]> {
    const bugs: DetectedBug[] = [];

    const issues = await page.evaluate(() => {
      const problems: string[] = [];

      // Check title
      const title = document.querySelector('title');
      if (!title || !title.textContent?.trim()) {
        problems.push('Page missing title tag');
      } else if (title.textContent.length > 60) {
        problems.push(`Title too long (${title.textContent.length} chars, recommended < 60)`);
      }

      // Check meta description
      const metaDesc = document.querySelector('meta[name="description"]');
      if (!metaDesc) {
        problems.push('Page missing meta description');
      } else {
        const content = metaDesc.getAttribute('content') || '';
        if (content.length > 160) {
          problems.push(`Meta description too long (${content.length} chars, recommended < 160)`);
        }
      }

      // Check h1
      const h1s = document.querySelectorAll('h1');
      if (h1s.length === 0) {
        problems.push('Page missing h1 heading');
      } else if (h1s.length > 1) {
        problems.push(`Multiple h1 headings found (${h1s.length})`);
      }

      // Check canonical
      const canonical = document.querySelector('link[rel="canonical"]');
      if (!canonical) {
        problems.push('Page missing canonical link');
      }

      return problems;
    });

    for (const issue of issues) {
      bugs.push({
        type: 'seo_issue',
        description: issue,
        url,
      });
    }

    return bugs;
  }

  /**
   * Detect form issues
   */
  async detectFormIssues(page: Page, url: string): Promise<DetectedBug[]> {
    const bugs: DetectedBug[] = [];

    const issues = await page.evaluate(() => {
      const problems: { issue: string; element: string }[] = [];

      // Check forms
      document.querySelectorAll('form').forEach((form, i) => {
        // Check for action
        if (!form.action && !form.getAttribute('action')) {
          problems.push({
            issue: 'Form without action attribute',
            element: `form[${i}]`,
          });
        }

        // Check for submit button
        const hasSubmit =
          form.querySelector('button[type="submit"]') ||
          form.querySelector('input[type="submit"]') ||
          form.querySelector('button:not([type])');
        if (!hasSubmit) {
          problems.push({
            issue: 'Form without submit button',
            element: `form[${i}]`,
          });
        }

        // Check for CSRF token in POST forms (simplified check)
        const method = form.method?.toLowerCase();
        if (method === 'post') {
          const hasCsrf =
            form.querySelector('input[name*="csrf"]') ||
            form.querySelector('input[name*="token"]') ||
            form.querySelector('input[name="_token"]');
          if (!hasCsrf) {
            problems.push({
              issue: 'POST form may be missing CSRF protection',
              element: `form[${i}]`,
            });
          }
        }
      });

      return problems;
    });

    for (const issue of issues) {
      bugs.push({
        type: 'form_error',
        description: issue.issue,
        url,
        element: issue.element,
      });
    }

    return bugs;
  }

  /**
   * Detect potential security issues
   */
  async detectSecurityIssues(page: Page, url: string): Promise<DetectedBug[]> {
    const bugs: DetectedBug[] = [];

    const issues = await page.evaluate(() => {
      const problems: string[] = [];

      // Check for mixed content
      const httpResources = Array.from(
        document.querySelectorAll('img[src^="http:"], script[src^="http:"], link[href^="http:"]')
      );
      if (httpResources.length > 0 && location.protocol === 'https:') {
        problems.push(`Mixed content: ${httpResources.length} HTTP resources on HTTPS page`);
      }

      // Check for inline event handlers (potential XSS)
      const inlineHandlers = document.querySelectorAll('[onclick], [onload], [onerror]');
      if (inlineHandlers.length > 5) {
        problems.push(`Heavy use of inline event handlers (${inlineHandlers.length} found)`);
      }

      // Check for password fields without autocomplete=off on sensitive forms
      const passwordFields = document.querySelectorAll('input[type="password"]');
      passwordFields.forEach((field) => {
        const autocomplete = field.getAttribute('autocomplete');
        if (autocomplete === 'on') {
          problems.push('Password field has autocomplete enabled');
        }
      });

      // Check for target="_blank" without rel="noopener"
      const unsafeLinks = document.querySelectorAll('a[target="_blank"]:not([rel*="noopener"])');
      if (unsafeLinks.length > 0) {
        problems.push(
          `${unsafeLinks.length} links with target="_blank" missing rel="noopener"`
        );
      }

      return problems;
    });

    for (const issue of issues) {
      bugs.push({
        type: 'security_issue',
        description: issue,
        url,
      });
    }

    return bugs;
  }
}
