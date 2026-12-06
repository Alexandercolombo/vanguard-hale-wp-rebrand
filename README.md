# Vanguard & Hale LLP: WordPress Brand Refresh Specimen

**Honest Concept Notice:** Vanguard & Hale LLP is a fictional commercial and civil litigation practice created specifically as a portfolio concept specimen. All partner profiles, practice descriptions, and before/after layouts exist to demonstrate staging-first WordPress rebranding methodology, token governance, and deliverable craft.

## What This Specimen Demonstrates

Many law firms and professional service practices outgrow an older WordPress look but cannot afford broken permalinks, dropped search rankings, or weeks of content migration. This specimen shows how to execute a faithful brand-guide refresh inside an isolated WordPress child theme while keeping 100% of existing URLs, navigation menus, canonical metadata, and page copy intact.

### Included Deliverables

1. **WordPress Child Theme & Brand Token Kit (`wp-child-theme/vanguard-hale-refresh/`):**
   - `brand-tokens.json`: Machine-readable palette tokens (`#F7F8F9` cool alabaster ground, `#FFFFFF` surface, `#0E2433` deep maritime slate ink, `#2F4452` weathered slate secondary ink, `#0E6E6E` refined coastal teal accent, `#0B5858` deep coastal teal AAA link, `#0E2433` to `#135D66` maritime gradient band), typography scale, and verified WCAG 2.1 contrast ratios.
   - `theme.json`: WordPress v3 configuration that disables custom color pickers, default WordPress palettes, and arbitrary font sizes so editors can only apply approved brand presets.
   - `style.css`: Clean child theme stylesheet defining CSS custom properties, fluid `clamp()` typography, `4px` editorial border geometry, coastal teal gradient bands, `:focus-visible` keyboard rings, and legacy page-builder color normalization.
   - `functions.php`: PHP 8.1+ (`declare(strict_types=1);`) theme setup enqueuing Google Fonts across frontend and block editor (`enqueue_block_assets`), loading child styles after the parent handle, outputting a Site-Icon-guarded SVG favicon and SEO-plugin-guarded OpenGraph tags, and filtering outdated inline page-builder hex colors safely via `WP_HTML_Tag_Processor` without modifying database copy or rewrite rules.

2. **Interactive Static Preview (`preview/index.html`):**
   - Self-contained browser preview (`noindex, nofollow, noarchive, nosnippet`) featuring an interactive mode bar:
     - **After: Refreshed Brand** (default): Editorial broadsheet hero (`Newsreader` display headline spanning above the wide framed conference room photograph), maritime gradient metric strip, structured practice-area index rows, fictional partner directory, and accessible FAQ accordion.
     - **Before: Legacy Site:** Realistic pre-refresh WordPress snapshot with the same four preserved routes (`/practice-areas/`, `/attorneys/`, `/insights/`, `/firm-overview/`), demonstrating the dated crimson/grey styling and failing contrast ratios replaced by the child theme.
     - **Staging Handoff & WCAG:** Live real-time WCAG 2.1 relative luminance and contrast ratio calculator, full 15-row verified contrast matrix, and interactive plain-English client staging sign-off checklist.

3. **Three `1600x1200` Portfolio Gallery Slides (`slides/`):**
   - `slides/slide-1.html`: Cover showcase comparing Before vs. After side by side with preserved URL telemetry.
   - `slides/slide-2.html`: Brand token system, editorial typography specimen, computed WCAG 2.1 luminance table, and `theme.json` v3 lock preview.
   - `slides/slide-3.html`: Four-stage staging-first rebrand process, URL/SEO preservation audit, multi-viewport QA summary, and rollback guarantee.

4. **Automated Verification Suite (`tests/verify.mjs`):**
   - Zero-dependency Node.js verifier that computes exact WCAG 2.1 contrast ratios from `brand-tokens.json`, validates `theme.json` v3 locks, inspects PHP escaping and permalink safety, checks HTML slide dimensions and `noindex` tags, and enforces strict copy hygiene.

## Run Verification Locally

```bash
node tests/verify.mjs
```

All checks execute locally using Node.js built-in modules with zero external package installations required.
