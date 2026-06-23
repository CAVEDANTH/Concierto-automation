/**
 * Records structured run results into reports/pipeline/results.json so the
 * post-run PDF report can summarise each module (Discovery / Assessment /
 * Mobilize) with server tables and selected configs. Best-effort — never throws
 * into the test flow. Each call shallow-merges into the named section.
 */
import * as fs from 'fs';
import * as path from 'path';

const RESULTS_FILE = path.resolve(__dirname, '../../reports/pipeline/results.json');

export function recordRunResult(section: string, data: Record<string, unknown>): void {
    try {
        fs.mkdirSync(path.dirname(RESULTS_FILE), { recursive: true });
        let all: Record<string, any> = {};
        try { all = JSON.parse(fs.readFileSync(RESULTS_FILE, 'utf8')); } catch { all = {}; }
        all[section] = { ...(all[section] || {}), ...data };
        all.updatedAt = new Date().toISOString();
        fs.writeFileSync(RESULTS_FILE, JSON.stringify(all, null, 2));
    } catch { /* best effort — reporting must never fail the run */ }
}
