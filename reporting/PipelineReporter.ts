/**
 * ============================================================================
 * PIPELINE REPORTER — live, per-module sanity pipeline dashboard
 * ============================================================================
 *
 * Renders an attractive horizontal pipeline per module (one row of stage nodes
 * that turn green as they pass) with a completion % bar. Writes a self-contained
 * HTML to reports/pipeline/index.html and rewrites it after every stage change.
 * While the run is in progress the page auto-refreshes (meta refresh), so you can
 * open it and watch stages light up live. On completion the refresh stops.
 *
 * Stages come from reporting/pipeline-map.ts (mapped to the manager's PDF rows).
 *
 * Wired in playwright.config.ts:
 *   ['./reporting/PipelineReporter.ts', { outputDir: 'reports/pipeline' }]
 */

import type {
    FullConfig, FullResult, Reporter, Suite, TestCase, TestResult, TestStep,
} from '@playwright/test/reporter';
import * as fs from 'fs';
import * as path from 'path';
import { PIPELINE_MODULES, PipelineModule } from './pipeline-map';

type StageStatus = 'pending' | 'running' | 'passed' | 'failed';

interface StageState { id: string; title: string; status: StageStatus; }
interface ModuleState {
    key: string;
    module: string;
    feature: string;
    stages: StageState[];
    active: boolean;
    startedAt?: number;
    endedAt?: number;
}

export default class PipelineReporter implements Reporter {
    private outDir: string;
    private htmlPath: string;
    private modules: ModuleState[] = [];
    private running = true;

    constructor(options: { outputDir?: string } = {}) {
        this.outDir = path.resolve(process.cwd(), options.outputDir || 'reports/pipeline');
        this.htmlPath = path.join(this.outDir, 'index.html');
    }

    onBegin(_config: FullConfig, suite: Suite): void {
        fs.mkdirSync(this.outDir, { recursive: true });
        this.modules = PIPELINE_MODULES.map((m) => ({
            key: m.key,
            module: m.module,
            feature: m.feature,
            stages: m.stages.map((s) => ({ id: s.id, title: s.title, status: 'pending' as StageStatus })),
            active: false,
        }));
        // Activate modules that actually appear in this run.
        for (const t of suite.allTests()) {
            const tp = t.titlePath().join(' › ');
            for (const m of this.modules) {
                if (tp.includes(m.feature)) m.active = true;
            }
        }
        this.render();
    }

    private mapDef(key: string): PipelineModule {
        return PIPELINE_MODULES.find((m) => m.key === key)!;
    }

    private moduleForTest(test: TestCase): ModuleState | undefined {
        const tp = test.titlePath().join(' › ');
        return this.modules.find((m) => tp.includes(m.feature));
    }

    /**
     * Find the stage whose step substrings match this Gherkin step title.
     * Returns the first still-open (pending/running) match, so when the same step
     * text repeats across phases (E2E reuses e.g. "complete notify team from
     * config") it advances to the next unfinished stage instead of re-matching an
     * already-passed one. If every match is already passed/failed, returns
     * undefined (no-op — keeps re-logins and repeated checks idempotent).
     */
    private findStage(mod: ModuleState, stepTitle: string): { state: StageState; lastSub: string } | undefined {
        const def = this.mapDef(mod.key);
        const title = stepTitle.toLowerCase();
        for (let i = 0; i < def.stages.length; i++) {
            const sdef = def.stages[i];
            const state = mod.stages[i];
            if ((state.status === 'pending' || state.status === 'running')
                && sdef.steps.some((sub) => title.includes(sub.toLowerCase()))) {
                return { state, lastSub: sdef.steps[sdef.steps.length - 1].toLowerCase() };
            }
        }
        return undefined;
    }

    onStepBegin(test: TestCase, _result: TestResult, step: TestStep): void {
        if (step.category !== 'test.step') return;
        const mod = this.moduleForTest(test);
        if (!mod) return;
        if (!mod.startedAt) mod.startedAt = Date.now();
        const found = this.findStage(mod, step.title);
        if (found && found.state.status === 'pending') {
            found.state.status = 'running';
            this.render();
        }
    }

    onStepEnd(test: TestCase, _result: TestResult, step: TestStep): void {
        if (step.category !== 'test.step') return;
        const mod = this.moduleForTest(test);
        if (!mod) return;
        const found = this.findStage(mod, step.title);
        if (!found) return;
        if (step.error) {
            found.state.status = 'failed';
        } else if (step.title.toLowerCase().includes(found.lastSub)) {
            found.state.status = 'passed';
        } else if (found.state.status !== 'failed') {
            found.state.status = 'running';
        }
        this.render();
    }

    onTestEnd(test: TestCase, result: TestResult): void {
        const mod = this.moduleForTest(test);
        if (!mod) return;
        mod.endedAt = Date.now();
        if (result.status !== 'passed') {
            const running = mod.stages.find((s) => s.status === 'running');
            if (running) running.status = 'failed';
        }
        this.render();
    }

    onEnd(_result: FullResult): void {
        this.running = false;
        this.render();
    }

    private render(): void {
        try {
            fs.writeFileSync(this.htmlPath, renderHtml(this.modules, this.running), 'utf8');
        } catch {
            /* best-effort; never fail the run because of the dashboard */
        }
    }
}

// ── HTML rendering ───────────────────────────────────────────────────────────

const COLORS: Record<StageStatus, string> = {
    passed: '#22c55e',
    failed: '#ef4444',
    running: '#f59e0b',
    pending: '#475569',
};

function esc(s: string): string {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function moduleCard(mod: ModuleState): string {
    const total = mod.stages.length;
    const passed = mod.stages.filter((s) => s.status === 'passed').length;
    const failed = mod.stages.some((s) => s.status === 'failed');
    const pct = total ? Math.round((passed / total) * 100) : 0;
    const barColor = failed ? 'linear-gradient(90deg,#ef4444,#f97316)' : 'linear-gradient(90deg,#22c55e,#16a34a)';

    const nodes = mod.stages.map((s, i) => {
        const c = COLORS[s.status];
        const icon = s.status === 'passed' ? '✓' : s.status === 'failed' ? '✕' : s.status === 'running' ? '' : '';
        const pulse = s.status === 'running' ? ' running' : '';
        const conn = i < mod.stages.length - 1
            ? `<div class="conn" style="background:${mod.stages[i].status === 'passed' ? '#22c55e' : '#334155'}"></div>`
            : '';
        return `
      <div class="stage${pulse}" style="--c:${c}">
        <div class="node">${icon || s.id}</div>
        <div class="label">${esc(s.title)}</div>
      </div>${conn}`;
    }).join('');

    const statusText = failed ? 'FAILED' : passed === total ? 'COMPLETE' : `${passed}/${total} stages`;

    return `
  <section class="card">
    <div class="card-head">
      <div class="card-title">${esc(mod.module)}</div>
      <div class="card-meta"><span class="pct">${pct}%</span><span class="sub">${statusText}</span></div>
    </div>
    <div class="bar"><div class="fill" style="width:${pct}%;background:${barColor}"></div></div>
    <div class="pipeline">${nodes}</div>
  </section>`;
}

function renderHtml(modules: ModuleState[], running: boolean): string {
    const active = modules.filter((m) => m.active);
    const shown = active.length ? active : modules;
    const refresh = running ? '<meta http-equiv="refresh" content="2">' : '';
    const now = new Date().toLocaleString();
    const statusBadge = running
        ? '<span class="badge run">● RUNNING</span>'
        : '<span class="badge done">● COMPLETE</span>';

    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${refresh}
<title>Concierto Migrate — Sanity Pipeline</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body { margin:0; font-family: 'Segoe UI', system-ui, sans-serif; background: radial-gradient(1200px 600px at 20% -10%, #1e293b, #0b1220 60%); color:#e2e8f0; min-height:100vh; }
  header { display:flex; align-items:center; justify-content:space-between; padding:22px 32px; border-bottom:1px solid #1e293b; position:sticky; top:0; backdrop-filter: blur(6px); background:rgba(11,18,32,.7); }
  .brand { font-size:20px; font-weight:700; letter-spacing:.3px; }
  .brand span { color:#38bdf8; }
  .right { display:flex; align-items:center; gap:16px; font-size:13px; color:#94a3b8; }
  .badge { font-weight:700; font-size:12px; padding:5px 12px; border-radius:999px; }
  .badge.run { color:#f59e0b; background:rgba(245,158,11,.12); animation:blink 1.4s ease-in-out infinite; }
  .badge.done { color:#22c55e; background:rgba(34,197,94,.12); }
  main { padding:28px 32px; display:flex; flex-direction:column; gap:22px; max-width:1500px; margin:0 auto; }
  .card { background:linear-gradient(180deg,#101a2e,#0d1626); border:1px solid #1e293b; border-radius:16px; padding:20px 22px; box-shadow:0 10px 30px rgba(0,0,0,.35); }
  .card-head { display:flex; align-items:flex-end; justify-content:space-between; margin-bottom:12px; }
  .card-title { font-size:16px; font-weight:600; }
  .card-meta { text-align:right; }
  .pct { font-size:26px; font-weight:800; color:#f8fafc; }
  .sub { display:block; font-size:11px; color:#94a3b8; text-transform:uppercase; letter-spacing:.6px; }
  .bar { height:9px; border-radius:999px; background:#1e293b; overflow:hidden; margin-bottom:18px; }
  .fill { height:100%; border-radius:999px; transition:width .5s ease; }
  .pipeline { display:flex; flex-wrap:wrap; align-items:flex-start; gap:6px; }
  .stage { display:flex; flex-direction:column; align-items:center; width:96px; text-align:center; }
  .node { width:38px; height:38px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:14px; color:#0b1220; background:var(--c); border:3px solid var(--c); box-shadow:0 0 0 4px rgba(255,255,255,.03); }
  .stage .label { margin-top:8px; font-size:11px; line-height:1.3; color:#cbd5e1; min-height:30px; }
  .stage.running .node { color:#fff; animation:pulse 1.2s ease-in-out infinite; }
  .conn { height:3px; width:18px; margin-top:18px; border-radius:2px; flex:0 0 auto; }
  .legend { display:flex; gap:18px; font-size:12px; color:#94a3b8; padding:0 32px 30px; max-width:1500px; margin:0 auto; }
  .legend span { display:inline-flex; align-items:center; gap:6px; }
  .dot { width:11px; height:11px; border-radius:50%; display:inline-block; }
  @keyframes pulse { 0%,100%{ box-shadow:0 0 0 0 rgba(245,158,11,.5);} 50%{ box-shadow:0 0 0 7px rgba(245,158,11,0);} }
  @keyframes blink { 0%,100%{opacity:1;} 50%{opacity:.45;} }
  .empty { color:#64748b; padding:40px; text-align:center; }
</style>
</head>
<body>
  <header>
    <div class="brand">Concierto <span>Migrate</span> — Sanity Pipeline</div>
    <div class="right">${statusBadge}<span>Updated ${esc(now)}</span></div>
  </header>
  <main>
    ${shown.length ? shown.map(moduleCard).join('\n') : '<div class="empty">No mapped modules in this run.</div>'}
  </main>
  <div class="legend">
    <span><i class="dot" style="background:${COLORS.passed}"></i>Passed</span>
    <span><i class="dot" style="background:${COLORS.running}"></i>Running</span>
    <span><i class="dot" style="background:${COLORS.failed}"></i>Failed</span>
    <span><i class="dot" style="background:${COLORS.pending}"></i>Pending</span>
  </div>
</body>
</html>`;
}
