#!/usr/bin/env node
/**
 * Automated Verification Suite: Vanguard & Hale LLP WordPress Brand Refresh
 * Zero-dependency Node.js verifier checking:
 *  1. Real WCAG 2.1 relative luminance & contrast ratios in brand-tokens.json
 *  2. WordPress theme.json v3 schema & editor lock integrity
 *  3. WordPress child theme style.css & PHP 8.1+ functions.php safety
 *  4. HTML preview & 1600x1200 slide geometry, noindex, asset presence, craft rules
 *  5. Global hygiene: zero em dashes, zero AI mentions, zero contact leaks
 *  6. Upwork portfolio copy limits (Title <= 70, Description <= 580, 5 skills)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

let passed = 0;
let failed = 0;
const failures = [];

function check(label, condition, detail = '') {
  if (condition) {
    passed += 1;
    console.log(`  PASS  ${label}`);
  } else {
    failed += 1;
    const msg = detail ? `${label} -> ${detail}` : label;
    failures.push(msg);
    console.error(`  FAIL  ${msg}`);
  }
}

function readRel(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function existsRel(relPath) {
  return fs.existsSync(path.join(ROOT, relPath));
}

function relativeLuminance(hex) {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    throw new Error(`Invalid hex color: ${hex}`);
  }
  const [r, g, b] = [0, 2, 4]
    .map((i) => parseInt(clean.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fg, bg) {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

console.log('\n1. WCAG 2.1 Contrast & Brand Token Verification');
const tokens = JSON.parse(readRel('wp-child-theme/vanguard-hale-refresh/brand-tokens.json'));
check('brand-tokens.json declares contrastPairs', Array.isArray(tokens.contrastPairs) && tokens.contrastPairs.length >= 10);

for (const pair of tokens.contrastPairs) {
  const computed = Number(contrastRatio(pair.foreground, pair.background).toFixed(2));
  const delta = Math.abs(computed - pair.declaredRatio);
  check(
    `WCAG exact match: ${pair.id} (${pair.foreground} on ${pair.background} = ${computed}:1)`,
    delta <= 0.02,
    `declared ${pair.declaredRatio}, computed ${computed}`
  );

  if (pair.category === 'body') {
    check(
      `WCAG AAA (>= 7.0:1) body pair: ${pair.id}`,
      computed >= 7.0,
      `computed ${computed}:1 < 7.0:1`
    );
  } else {
    check(
      `WCAG AA (>= 4.5:1) UI/accent pair: ${pair.id}`,
      computed >= 4.5,
      `computed ${computed}:1 < 4.5:1`
    );
  }
  check(
    `brand-tokens.json uses valid WCAG standard name (${pair.standard})`,
    pair.standard === 'WCAG AAA' || pair.standard === 'WCAG AA',
    `invalid standard "${pair.standard}"`
  );
}
check(
  'brand-tokens.json inkSecondary.usage avoids eyebrows/captions',
  !/eyebrow|caption/i.test(tokens.colors?.inkSecondary?.usage || '')
);

for (const legacy of tokens.legacyComparison || []) {
  const computed = Number(contrastRatio(legacy.foreground, legacy.background).toFixed(2));
  check(
    `Legacy failure accurately documented: ${legacy.id} (${computed}:1 < 4.5:1)`,
    Math.abs(computed - legacy.declaredRatio) <= 0.02 && computed < 4.5,
    `declared ${legacy.declaredRatio}, computed ${computed}`
  );
}

console.log('\n2. WordPress theme.json v3 Governance');
const themeJson = JSON.parse(readRel('wp-child-theme/vanguard-hale-refresh/theme.json'));
check('theme.json uses schema version 3', themeJson.version === 3);
check('theme.json disables custom color picker', themeJson.settings?.color?.custom === false);
check('theme.json disables default WordPress palette', themeJson.settings?.color?.defaultPalette === false);
check('theme.json disables default WordPress gradients', themeJson.settings?.color?.defaultGradients === false);
check('theme.json disables custom font sizes', themeJson.settings?.typography?.customFontSize === false);
const themePaletteHexes = new Set((themeJson.settings?.color?.palette || []).map((c) => c.color.toUpperCase()));
for (const [key, entry] of Object.entries(tokens.colors)) {
  check(
    `theme.json includes brand token ${key} (${entry.hex})`,
    themePaletteHexes.has(entry.hex.toUpperCase())
  );
}

console.log('\n3. Child Theme CSS & PHP 8.1+ Safety');
const styleCss = readRel('wp-child-theme/vanguard-hale-refresh/style.css');
check('style.css contains WordPress Theme Name header', /Theme Name:\s*Vanguard & Hale Brand Refresh/.test(styleCss));
check('style.css declares parent Template header', /Template:\s*twentytwentyfour/.test(styleCss));
check('style.css defines 4px editorial radius token', /--vh-radius:\s*4px;/.test(styleCss));
check('style.css defines :focus-visible with forced-colors transparent outline', styleCss.includes(':focus-visible') && styleCss.includes('outline: 2px solid transparent;') && !/outline:\s*none/i.test(styleCss));
check('style.css includes prefers-reduced-motion media query', styleCss.includes('prefers-reduced-motion: reduce'));
check('style.css themes ::selection and tabular-nums', styleCss.includes('::selection') && styleCss.includes('tabular-nums'));
check('style.css uses fluid clamp() typography', styleCss.includes('clamp('));

const functionsPhp = readRel('wp-child-theme/vanguard-hale-refresh/functions.php');
check('functions.php enables PHP 8.1+ strict_types', functionsPhp.includes('declare(strict_types=1);'));
check('functions.php guards against direct access (ABSPATH)', functionsPhp.includes("defined('ABSPATH')"));
check('functions.php enqueues brand fonts via enqueue_block_assets for editor parity', functionsPhp.includes("'enqueue_block_assets'"));
check('functions.php passes parent handle vh-parent-style in child stylesheet deps', functionsPhp.includes("'vh-parent-style'") && functionsPhp.includes('$child_deps'));
check('functions.php guards inline SVG favicon with has_site_icon()', functionsPhp.includes('has_site_icon()'));
check('functions.php guards OG output against Yoast, Rank Math, and AIOSEO', functionsPhp.includes("defined('WPSEO_VERSION')") && functionsPhp.includes("defined('RANK_MATH_VERSION')") && functionsPhp.includes("defined('AIOSEO_VERSION')"));
check('functions.php uses twitter:card summary when no og:image is set', functionsPhp.includes('content="summary"') && functionsPhp.includes('og:image'));
check('functions.php uses WP_HTML_Tag_Processor for inline style cleanup', functionsPhp.includes('WP_HTML_Tag_Processor') && functionsPhp.includes("class_exists('WP_HTML_Tag_Processor')") && functionsPhp.includes('get_updated_html()'));
check('functions.php avoids regex style= replacement and raw explode(";")', !/preg_replace_callback\s*\(\s*\$pattern/i.test(functionsPhp) && !/explode\s*\(\s*';'/.test(functionsPhp));
check('functions.php escapes head metadata attributes cleanly', functionsPhp.includes('esc_attr(') && functionsPhp.includes('esc_url('));
check(
  'functions.php never alters rewrite rules or permalinks',
  !/(flush_rewrite_rules|add_rewrite_rule|permalink_structure)/.test(functionsPhp)
);
check(
  'functions.php has zero unescaped superglobal echoes',
  !/echo\s+\$_(GET|POST|REQUEST|SERVER)/.test(functionsPhp)
);

console.log('\n4. Preview & 1600x1200 Slide Craft & Asset Checks');
const htmlFiles = [
  'preview/index.html',
  'slides/slide-1.html',
  'slides/slide-2.html',
  'slides/slide-3.html'
];

check('preview/assets/vanguard-hale-office.jpg exists', existsRel('preview/assets/vanguard-hale-office.jpg') && fs.statSync(path.join(ROOT, 'preview/assets/vanguard-hale-office.jpg')).size > 10000);
check('slides/assets/vanguard-hale-office.jpg exists', existsRel('slides/assets/vanguard-hale-office.jpg') && fs.statSync(path.join(ROOT, 'slides/assets/vanguard-hale-office.jpg')).size > 10000);
check('preview/assets/vanguard-hale-partners.jpg exists', existsRel('preview/assets/vanguard-hale-partners.jpg') && fs.statSync(path.join(ROOT, 'preview/assets/vanguard-hale-partners.jpg')).size > 10000);
check('slides/assets/vanguard-hale-partners.jpg exists', existsRel('slides/assets/vanguard-hale-partners.jpg') && fs.statSync(path.join(ROOT, 'slides/assets/vanguard-hale-partners.jpg')).size > 10000);
check('preview/assets/vanguard-hale-library.jpg exists', existsRel('preview/assets/vanguard-hale-library.jpg') && fs.statSync(path.join(ROOT, 'preview/assets/vanguard-hale-library.jpg')).size > 10000);
check('slides/assets/vanguard-hale-library.jpg exists', existsRel('slides/assets/vanguard-hale-library.jpg') && fs.statSync(path.join(ROOT, 'slides/assets/vanguard-hale-library.jpg')).size > 10000);

for (const file of htmlFiles) {
  const html = readRel(file);
  check(`${file} includes strict noindex robots meta`, /<meta\s+name="robots"\s+content="noindex,\s*nofollow,\s*noarchive,\s*nosnippet"\s*\/?>/i.test(html));
  check(`${file} avoids figcaption under photographs`, !/<figcaption/i.test(html));
  check(`${file} avoids backdrop-filter glass decoration`, !/backdrop-filter/i.test(html));
  check(`${file} avoids gradient text clip`, !/background-clip:\s*text/i.test(html));
  check(`${file} avoids one-sided border-left bars`, !/border-left\s*:/i.test(html));
  check(`${file} themes ::selection and tabular-nums`, html.includes('::selection') && html.includes('tabular-nums'));
  if (file === 'slides/slide-1.html') {
    check(`${file} locks 1600x1200 full-bleed overflow hidden cover`, html.includes('width: 1600px;') && html.includes('height: 1200px;') && html.includes('overflow: hidden;'));
  } else if (file.startsWith('slides/')) {
    check(`${file} locks 1600x1200 overflow hidden with 72px padding`, html.includes('width: 1600px;') && html.includes('height: 1200px;') && html.includes('overflow: hidden;') && html.includes('padding: 72px;'));
  }
}

const previewHtml = readRel('preview/index.html');
const slide1Html = readRel('slides/slide-1.html');
check('preview/index.html references ./assets/vanguard-hale-office.jpg', previewHtml.includes('./assets/vanguard-hale-office.jpg'));
check('preview/index.html references ./assets/vanguard-hale-partners.jpg', previewHtml.includes('./assets/vanguard-hale-partners.jpg'));
check('preview/index.html references ./assets/vanguard-hale-library.jpg', previewHtml.includes('./assets/vanguard-hale-library.jpg'));
check('slides/slide-1.html references ./assets/vanguard-hale-office.jpg', slide1Html.includes('./assets/vanguard-hale-office.jpg'));
check('slides/slide-1.html references ./assets/vanguard-hale-partners.jpg', slide1Html.includes('./assets/vanguard-hale-partners.jpg'));
check('slides/slide-1.html references ./assets/vanguard-hale-library.jpg', slide1Html.includes('./assets/vanguard-hale-library.jpg'));
check('preview/index.html includes After, Before, and Staging Handoff tabs', previewHtml.includes('id="panel-after"') && previewHtml.includes('id="panel-before"') && previewHtml.includes('id="panel-handoff"'));
check('preview/index.html uses proper WAI-ARIA tablist / tab / aria-controls / tabpanel', previewHtml.includes('role="tablist"') && previewHtml.includes('role="tab"') && previewHtml.includes('aria-controls="panel-after"') && previewHtml.includes('role="tabpanel"'));
check('preview/index.html preserves forced-colors focus outline (zero outline: none)', previewHtml.includes('outline: 2px solid transparent;') && !/outline:\s*none/i.test(previewHtml));
check('preview/index.html guards transitions & smooth scroll under prefers-reduced-motion', previewHtml.includes('prefers-reduced-motion: reduce') && previewHtml.includes('scroll-behavior: auto'));
check('preview/index.html includes discreet concept disclaimer in footer', previewHtml.includes('Concept brand-refresh specimen for a fictional law firm (Vanguard &amp; Hale LLP)'));

console.log('\n5. Global Hygiene: Em Dashes, AI Mentions, Contact Leaks, Honest Framing');
const allDeliverables = [
  'wp-child-theme/vanguard-hale-refresh/brand-tokens.json',
  'wp-child-theme/vanguard-hale-refresh/theme.json',
  'wp-child-theme/vanguard-hale-refresh/style.css',
  'wp-child-theme/vanguard-hale-refresh/functions.php',
  'preview/index.html',
  'slides/slide-1.html',
  'slides/slide-2.html',
  'slides/slide-3.html',
  'README.md',
  'UPWORK-COPY.md'
];

const forbiddenTerms = /\b(claude|codex|gemini|chatgpt|openai|anthropic|llm|ai-generated|odell contractors)\b/i;
const contactLeak = /(mailto:|tel:|\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b|\(\d{3}\)\s*\d{3}-\d{4}|\b\d{3}-\d{3}-\d{4}\b|github\.com|linkedin\.com|twitter\.com|instagram\.com|<form\b[^>]*action=["']https?:)/i;
const emojiPattern = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

for (const file of allDeliverables) {
  const content = readRel(file);
  check(`${file} has ZERO em dashes`, !/(\u2014|&mdash;|&#8212;)/i.test(content));
  check(`${file} has ZERO AI / forbidden mentions`, !forbiddenTerms.test(content));
  check(`${file} has ZERO contact / off-platform leaks`, !contactLeak.test(content));
  check(`${file} has ZERO emoji icons`, !emojiPattern.test(content));
  check(`${file} uses valid WCAG grade labels (no "AA+")`, !/\bAA\+/i.test(content));
}

const readme = readRel('README.md');
const upworkCopy = readRel('UPWORK-COPY.md');
check('README.md clearly frames specimen as fictional concept', /fictional/i.test(readme) && /concept/i.test(readme));
check('UPWORK-COPY.md clearly frames specimen as fictional concept', /fictional/i.test(upworkCopy) && /concept/i.test(upworkCopy));

console.log('\n6. UPWORK-COPY.md Platform Constraint Verification');
const titleMatch = upworkCopy.match(/^Title:\s*(.+)$/m);
const descMatch = upworkCopy.match(/## Description\s*\n+([\s\S]*?)\n+## Skills/);
const skillsMatch = upworkCopy.match(/## Skills\s*\n+([\s\S]*?)(?:\n+##|\s*$)/);

const titleText = titleMatch ? titleMatch[1].trim() : '';
const descText = descMatch ? descMatch[1].trim() : '';
const skillLines = skillsMatch
  ? skillsMatch[1]
      .split('\n')
      .map((l) => l.replace(/^[-*]\s*/, '').trim())
      .filter(Boolean)
  : [];

check(`UPWORK-COPY.md Title <= 70 chars (${titleText.length} chars)`, titleText.length > 0 && titleText.length <= 70, `"${titleText}"`);
check(`UPWORK-COPY.md Description <= 580 chars (${descText.length} chars)`, descText.length > 0 && descText.length <= 580, `${descText.length} chars`);
check(`UPWORK-COPY.md lists exactly 5 Upwork skills (${skillLines.length})`, skillLines.length === 5, skillLines.join(', '));

console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
if (failed > 0) {
  console.error('\nFailed assertions:');
  for (const f of failures) {
    console.error(`  - ${f}`);
  }
  process.exit(1);
}
process.exit(0);
