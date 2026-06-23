/// <reference types="node" />
/**
 * Post-processing script for playwright-smart-reporter HTML output.
 *
 * Problem: .test-item-title has text-overflow:ellipsis — long scenario names
 *          are truncated with no tooltip to show the full text.
 *
 * Previous attempt used CSS ::after which required overflow:visible on
 * .test-item-title, causing the full name to overflow the flex column and
 * overlap the badge/meta column (REGRESSION, FLAKY, SLOW tags).
 *
 * This version uses a JavaScript tooltip appended to <body> with
 * position:fixed, so it is never clipped by any ancestor and the original
 * overflow:hidden truncation stays intact.
 *
 * Usage (standalone):   npx ts-node scripts/patch-smart-report.ts
 * Usage (via npm):      npm run patch:report
 */

import fs from 'fs';
import path from 'path';

// ── Locate reports ─────────────────────────────────────────────────────────────

const REPORTS_ROOT = path.join(process.cwd(), 'reports');

function findSmartReports(dir: string): string[] {
    if (!fs.existsSync(dir)) return [];
    const results: string[] = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) results.push(...findSmartReports(full));
        else if (entry.name === 'smart-report.html') results.push(full);
    }
    return results;
}

// ── Injected tooltip script ────────────────────────────────────────────────────
//
// A single <div id="psr-tooltip"> is appended to <body> and repositioned on
// every mouseenter. position:fixed means no ancestor overflow can clip it.
// CSS variables from the reporter theme are read at runtime so dark/light/dim
// themes all work without hardcoding colours.

const TOOLTIP_INJECT = `
<style id="psr-title-tooltip-patch">
  /* Keep original truncation — DO NOT touch overflow on .test-item-title */
  #psr-tooltip {
    position: fixed;
    z-index: 99999;
    display: none;
    max-width: 540px;
    min-width: 160px;
    padding: 7px 11px;
    border-radius: 7px;
    font-size: 0.78rem;
    line-height: 1.5;
    white-space: normal;
    word-break: break-word;
    pointer-events: none;
    /* colours pulled from reporter CSS variables at runtime via JS */
    box-shadow: 0 8px 28px rgba(0,0,0,0.4);
  }
  /* Cursor hint so users know they can hover */
  .test-item-title[data-fullname] { cursor: help; }
</style>

<script id="psr-title-tooltip-patch-js">
(function () {
  'use strict';

  /* Create one shared tooltip node */
  var tip = document.createElement('div');
  tip.id = 'psr-tooltip';
  document.body.appendChild(tip);

  /* Apply theme colours once the page has painted */
  function applyTheme() {
    var cs = getComputedStyle(document.documentElement);
    tip.style.background  = cs.getPropertyValue('--bg-card').trim()  || '#1e1e2e';
    tip.style.color       = cs.getPropertyValue('--text-primary').trim() || '#e2e2e2';
    tip.style.border      = '1px solid ' + (cs.getPropertyValue('--border').trim() || 'rgba(255,255,255,0.13)');
  }

  var MARGIN = 8;   /* gap between cursor and tooltip box */
  var EDGE   = 12;  /* minimum distance from viewport edge */

  function show(e) {
    var el    = e.currentTarget;
    var title = el.getAttribute('data-fullname');
    if (!title) return;

    applyTheme();
    tip.textContent = title;
    tip.style.display = 'block';
    position(e);
  }

  function position(e) {
    /* Default: below and left-aligned with the element */
    var el   = e.currentTarget || e.target;
    var rect = el.getBoundingClientRect();
    var vw   = window.innerWidth;
    var vh   = window.innerHeight;

    tip.style.left = '-9999px';   /* off-screen to measure */
    tip.style.top  = '-9999px';
    var tw = tip.offsetWidth;
    var th = tip.offsetHeight;

    var left = rect.left;
    var top  = rect.bottom + MARGIN;

    /* Flip above if too close to bottom edge */
    if (top + th > vh - EDGE) top = rect.top - th - MARGIN;

    /* Clamp to right edge */
    if (left + tw > vw - EDGE) left = vw - tw - EDGE;

    /* Clamp to left edge */
    if (left < EDGE) left = EDGE;

    tip.style.left = left + 'px';
    tip.style.top  = top  + 'px';
  }

  function hide() {
    tip.style.display = 'none';
  }

  /* Wire up all existing titles, then watch for dynamically added rows */
  function wireAll() {
    document.querySelectorAll('.test-item-title[data-fullname]').forEach(function (el) {
      if (el.dataset.psrWired) return;
      el.dataset.psrWired = '1';
      el.addEventListener('mouseenter', show);
      el.addEventListener('mousemove',  position);
      el.addEventListener('mouseleave', hide);
    });
  }

  document.addEventListener('DOMContentLoaded', wireAll);

  /* Re-wire after filter/search re-renders the list */
  var obs = new MutationObserver(wireAll);
  document.addEventListener('DOMContentLoaded', function () {
    var container = document.querySelector('#tests-view') || document.body;
    obs.observe(container, { childList: true, subtree: true });
  });
}());
</script>
`;

// ── Patch logic ────────────────────────────────────────────────────────────────

function patch(reportPath: string): void {
    let html = fs.readFileSync(reportPath, 'utf8');

    // "Correct" patch = data-fullname is present (not title=).
    // Any earlier version (CSS-only, or JS with title=) is treated as stale and replaced.
    const isCorrectlyPatched = html.includes('data-fullname=');
    if (isCorrectlyPatched) {
        console.log(`  ⏭  Already patched (current version): ${reportPath}`);
        return;
    }

    // Strip every previous patch variant so we start clean.
    html = html.replace(/<style id="psr-title-tooltip-patch[^"]*">[\s\S]*?<\/style>\s*/g, '');
    html = html.replace(/<script id="psr-title-tooltip-patch[^"]*">[\s\S]*?<\/script>\s*/g, '');
    // Remove title= attrs added by old patches (browser native tooltip — causes double popup)
    html = html.replace(
        /<div class="test-item-title" title="([^"]*)">/g,
        '<div class="test-item-title">'
    );

    // 1. Add data-fullname="<full name>" to every .test-item-title <div>.
    //    Using data-* instead of title= prevents the browser's native tooltip
    //    from firing alongside our custom JS tooltip (no double tooltip).
    let patchCount = 0;
    html = html.replace(
        /<div class="test-item-title">([^<]*)<\/div>/g,
        (_match: string, content: string) => {
            patchCount++;
            return `<div class="test-item-title" data-fullname="${content}">${content}</div>`;
        }
    );

    // 2. Inject <style> + <script> just before </body> (after all existing scripts)
    html = html.replace('</body>', TOOLTIP_INJECT + '\n</body>');

    fs.writeFileSync(reportPath, html, 'utf8');
    console.log(`  ✅  Patched ${patchCount} test title(s): ${reportPath}`);
}

// ── Entry point ────────────────────────────────────────────────────────────────

const reports = findSmartReports(REPORTS_ROOT);

if (reports.length === 0) {
    console.warn(`⚠  No smart-report.html found under ${REPORTS_ROOT}. Run tests first.`);
    process.exit(0);
}

console.log(`\n🔧  Patching ${reports.length} smart report(s) with hover tooltips...\n`);
for (const r of reports) patch(r);
console.log('\nDone. Hover any truncated test name in the report to see the full title.\n');
