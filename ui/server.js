/**
 * ============================================================================
 * CONCIERTO MIGRATE — CONTROL PANEL SERVER
 * ============================================================================
 *
 * Zero-dependency Node HTTP server that powers the control-panel UI:
 *   - Reads/writes data/ssp/assessment.json, data/ssp/migrationPreparation.json,
 *     and the root .env.ssp (only the fields the UI exposes; everything else is
 *     preserved).
 *   - Starts the E2E migration run (bddgen + the exact headed Playwright command)
 *     and streams its output to the browser via Server-Sent Events.
 *   - Serves the live sanity-pipeline dashboard (reports/pipeline/index.html).
 *
 * Run:  npm run ui   →   http://localhost:4100
 */

'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const PUBLIC = path.join(__dirname, 'public');
const ASSESS = path.join(ROOT, 'data', 'ssp', 'assessment.json');
const PREP = path.join(ROOT, 'data', 'ssp', 'migrationPreparation.json');
const ENV_FILE = path.join(ROOT, '.env.ssp');
const PIPELINE = path.join(ROOT, 'reports', 'pipeline', 'index.html');
const PORT = process.env.UI_PORT || 4100;

// New-replication-server SSH key upload. The uploaded PEM is always saved here, matching
// migrationPreparation.json's newReplicationServer.sshKeyFilePath ("uploads/ssh-keys/lab_JH.txt").
const SSH_KEYS_DIR = path.join(ROOT, 'uploads', 'ssh-keys');
const SSH_KEY_TARGET = path.join(SSH_KEYS_DIR, 'lab_JH.txt');

// Ephemeral run-container mode (single-EC2 / Docker host). When RUNNER_IMAGE is set, each
// "Start" launches a `docker run --rm` runner container that executes headless and removes
// itself — instead of spawning a local `playwright test` child. RUNNER_SHARED_DIR is the
// HOST path bind-mounted into both the UI and runner containers, so the runner reads the
// UI-saved config and writes reports back to the same place. Unset (local dev) → in-process.
const RUNNER_IMAGE = process.env.RUNNER_IMAGE || '';
const RUNNER_SHARED_DIR = process.env.RUNNER_SHARED_DIR || ROOT;

const ENV_KEYS = ['BASE_URL', 'TENANT_NAME', 'STANDARD_USERNAME', 'STANDARD_PASSWORD', 'CAB_APPROVER_USERNAME', 'CAB_APPROVER_PASSWORD'];

const USERS_FILE = path.join(__dirname, 'users.json');
const AUDIT_FILE = path.join(__dirname, 'audit-log.json');
// Local-mode (non-container) fallback paths — a single shared pipeline/report.
const RESULTS_FILE = path.join(ROOT, 'reports', 'pipeline', 'results.json');
const REPORT_PDF = path.join(ROOT, 'reports', 'pipeline', 'report.pdf');

// ── Concurrent run engine ─────────────────────────────────────────────────────
// Each run is isolated: its own ephemeral container, config + creds snapshot, reports
// dir, log buffer and SSE subscribers. A cap + FIFO queue bound how many run at once
// (one box only has so much RAM; the SSP app is single-session PER credential set, so
// concurrent runs only make sense when each uses different SSP creds).
const RUNS_DIR = path.join(ROOT, 'runs');                       // per-run isolated dirs
const MAX_CONCURRENT = parseInt(process.env.MAX_CONCURRENT_RUNS || '3', 10);
const runs = new Map();   // runId -> run object (see makeRun)
const runQueue = [];      // runIds waiting for a free slot

// ── Auth / RBAC ──────────────────────────────────────────────────────────────
// Roles: admin (run + see all audit), runner (run + see own audit), viewer (read-only).
const sessions = new Map();  // token -> { user, role }
const loadUsers = () => { try { return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8')); } catch { return {}; } };
const cookieToken = (req) => { const m = (req.headers.cookie || '').match(/cp_session=([^;]+)/); return m ? m[1] : null; };
const sessionOf = (req) => { const t = cookieToken(req); return t ? sessions.get(t) : null; };

// ── Audit log ────────────────────────────────────────────────────────────────
const loadAudit = () => { try { return JSON.parse(fs.readFileSync(AUDIT_FILE, 'utf8')); } catch { return []; } };
const saveAudit = (a) => { try { fs.writeFileSync(AUDIT_FILE, JSON.stringify(a, null, 2)); } catch { /* best effort */ } };

function recordRunStart(run) {
    const all = loadAudit();
    all.unshift({ runId: run.runId, user: run.user, role: run.role, startedAt: new Date(run.startedAt).toISOString(), endedAt: null, durationMs: null, status: 'running', failedStep: null, errorMessage: null });
    saveAudit(all.slice(0, 500));
}
function finalizeRun(run, status, log) {
    const { failedStep, errorMessage } = status === 'passed' ? {} : parseFailure(log);
    const all = loadAudit();
    const entry = all.find((e) => e.runId === run.runId);
    if (entry) {
        entry.status = status;
        entry.endedAt = new Date().toISOString();
        entry.durationMs = Date.now() - run.startedAt;
        entry.failedStep = failedStep || null;
        entry.errorMessage = errorMessage || null;
        saveAudit(all);
    }
}
/** Pull the failing Gherkin step + first error line out of captured Playwright output. */
function parseFailure(log) {
    const text = log || '';
    let failedStep = null, errorMessage = null;
    const stepM = text.match(/^\s*\d+\)\s+\[[^\]]+\][^\n]*›\s*([^\n]+?)\s*$/m); // "1) [migrate] › … › <step>"
    if (stepM) failedStep = stepM[1].trim();
    const errM = text.match(/\n\s*((?:TimeoutError|Error|AssertionError)[^\n]*)/);
    if (errM) errorMessage = errM[1].trim();
    return { failedStep, errorMessage };
}

// ── file helpers ─────────────────────────────────────────────────────────────
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const writeJson = (p, o) => fs.writeFileSync(p, JSON.stringify(o, null, 2) + '\n', 'utf8');

function parseEnv() {
    const out = {}; ENV_KEYS.forEach((k) => (out[k] = ''));
    if (!fs.existsSync(ENV_FILE)) return out;
    for (const line of fs.readFileSync(ENV_FILE, 'utf8').split(/\r?\n/)) {
        const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/);
        if (m && out.hasOwnProperty(m[1])) out[m[1]] = m[2].trim();
    }
    return out;
}

function writeEnv(values) {
    let lines = fs.existsSync(ENV_FILE) ? fs.readFileSync(ENV_FILE, 'utf8').split(/\r?\n/) : [];
    const seen = new Set();
    lines = lines.map((line) => {
        const m = line.match(/^\s*([A-Z0-9_]+)\s*=/);
        if (m && values.hasOwnProperty(m[1]) && values[m[1]] !== undefined) {
            seen.add(m[1]);
            return `${m[1]}=${values[m[1]]}`;
        }
        return line;
    });
    ENV_KEYS.forEach((k) => {
        if (!seen.has(k) && values[k] !== undefined) lines.push(`${k}=${values[k]}`);
    });
    fs.writeFileSync(ENV_FILE, lines.join('\n'), 'utf8');
}

function getConfig() {
    const a = readJson(ASSESS);
    const p = readJson(PREP);
    return {
        assessment: {
            ownerName: a.create?.ownerName ?? '',
            businessFunction: a.create?.businessFunction ?? '',
            applicationName: a.create?.applicationName ?? '',
            environmentName: a.review?.environmentName ?? '',
            region: a.review?.cloud?.region ?? '',
            instanceType: a.review?.cloud?.instanceType ?? '',
            landingZoneName: a.landingZone?.landingZoneName ?? '',
            templateName: a.landingZone?.templateName ?? '',
            location: a.csvMetadata?.location ?? '',
            appFunctionality: a.csvMetadata?.appFunctionality ?? '',
            appId: a.csvMetadata?.appId ?? '',
            appGroup: a.csvMetadata?.appGroup ?? '',
            appCriticality: a.csvMetadata?.appCriticality ?? '',
            datacenter: a.csvMetadata?.datacenter ?? '',
            businessUnit: a.csvMetadata?.businessUnit ?? '',
            businessService: a.csvMetadata?.businessService ?? '',
        },
        prep: {
            scopeNamePrefix: p.basicDetails?.ipAddress?.scopeNamePrefix ?? '',
            migrationLeadName: p.basicDetails?.ipAddress?.migrationLeadName ?? '',
            migrationLeadEmail: p.basicDetails?.ipAddress?.migrationLeadEmail ?? '',
            description: p.basicDetails?.ipAddress?.description ?? '',
            targetEnvironment: p.sourceAndTargetEnvironment?.targetEnvironment ?? 'AWS',
            accountName: p.sourceAndTargetEnvironment?.accountName ?? '',
            targetAwsRegion: p.sourceAndTargetEnvironment?.targetAwsRegion ?? '',
            replIpAddress: p.newReplicationServer?.ipAddress ?? '',
            replUsername: p.newReplicationServer?.username ?? '',
            windowsCredentialName: p.credentials?.windowsCredentialName ?? '',
            linuxCredentialName: p.credentials?.linuxCredentialName ?? '',
            vms: Array.isArray(p.sourceVms?.vms)
                ? p.sourceVms.vms.map((v) => ({ osType: v.osType || 'Windows', privateIpAddress: v.privateIpAddress || '', instanceType: v.instanceType || '' }))
                : [],
        },
        env: parseEnv(),
    };
}

// Apply the UI's assessment payload onto a base assessment.json object (only the exposed
// fields; everything else is preserved). Returns the mutated object.
function applyAssessment(a, A) {
    A = A || {};
    a.create = a.create || {}; a.review = a.review || {}; a.review.cloud = a.review.cloud || {}; a.landingZone = a.landingZone || {};
    a.create.ownerName = A.ownerName;
    a.create.businessFunction = A.businessFunction;
    a.create.applicationName = A.applicationName;
    a.review.applicationName = A.applicationName;   // keep create + review in sync
    a.review.environmentName = A.environmentName;
    a.review.cloud.region = A.region;
    a.review.cloud.instanceType = A.instanceType;
    a.landingZone.landingZoneName = A.landingZoneName;
    a.landingZone.templateName = A.templateName;
    a.csvMetadata = a.csvMetadata || {};
    a.csvMetadata.location = A.location;
    a.csvMetadata.appFunctionality = A.appFunctionality;
    a.csvMetadata.appId = A.appId;
    a.csvMetadata.appGroup = A.appGroup;
    a.csvMetadata.appCriticality = A.appCriticality;
    a.csvMetadata.datacenter = A.datacenter;
    a.csvMetadata.businessUnit = A.businessUnit;
    a.csvMetadata.businessService = A.businessService;
    return a;
}

// Apply the UI's migration-prep payload onto a base migrationPreparation.json object.
function applyPrep(p, P) {
    P = P || {};
    p.basicDetails = p.basicDetails || {}; p.basicDetails.ipAddress = p.basicDetails.ipAddress || {};
    Object.assign(p.basicDetails.ipAddress, {
        scopeNamePrefix: P.scopeNamePrefix, migrationLeadName: P.migrationLeadName,
        migrationLeadEmail: P.migrationLeadEmail, description: P.description,
    });
    p.sourceAndTargetEnvironment = p.sourceAndTargetEnvironment || {};
    Object.assign(p.sourceAndTargetEnvironment, {
        targetEnvironment: P.targetEnvironment, accountName: P.accountName, targetAwsRegion: P.targetAwsRegion,
    });
    p.newReplicationServer = p.newReplicationServer || {};
    Object.assign(p.newReplicationServer, { ipAddress: P.replIpAddress, username: P.replUsername });
    p.credentials = p.credentials || {};
    Object.assign(p.credentials, { windowsCredentialName: P.windowsCredentialName, linuxCredentialName: P.linuxCredentialName });
    p.sourceVms = p.sourceVms || {};
    p.sourceVms.vms = (P.vms || [])
        .filter((v) => v && v.privateIpAddress && String(v.privateIpAddress).trim())
        .map((v) => ({ osType: v.osType === 'Linux' ? 'Linux' : 'Windows', privateIpAddress: String(v.privateIpAddress).trim(), instanceType: String(v.instanceType || '').trim() }));
    return p;
}

// Write a fresh .env.ssp-style file with just the UI-exposed keys.
function writeEnvFile(file, values) {
    values = values || {};
    const lines = ENV_KEYS.filter((k) => values[k] !== undefined && values[k] !== '').map((k) => `${k}=${values[k]}`);
    fs.writeFileSync(file, lines.join('\n') + '\n', 'utf8');
}

// Save the UI config to the SHARED files (the editable defaults / local-dev source of truth).
function saveConfig(body) {
    writeJson(ASSESS, applyAssessment(readJson(ASSESS), body.assessment));
    writeJson(PREP, applyPrep(readJson(PREP), body.prep));
    writeEnv(body.env || {});
}

// Snapshot the posted config into an isolated per-run dir so concurrent runs never clobber
// each other. Copies the shared data tree (preserves non-exposed fields + extra files), then
// overlays this run's payload, and writes this run's creds to its own .env.ssp.
function writeRunConfig(runId, body) {
    body = body || {};
    const runDir = path.join(RUNS_DIR, runId);
    fs.cpSync(path.join(ROOT, 'data'), path.join(runDir, 'data'), { recursive: true });
    // Per-run uploads copy: the PEM key + the File-Based Discovery CSV that the run REGENERATES
    // (uploads/FileBasedDiscovery/CA_Auto.csv). Isolating it stops concurrent runs from
    // clobbering each other's CSV (run A must upload its OWN discovered hosts, not run B's).
    const srcUploads = path.join(ROOT, 'uploads');
    if (fs.existsSync(srcUploads)) fs.cpSync(srcUploads, path.join(runDir, 'uploads'), { recursive: true });
    fs.mkdirSync(path.join(runDir, 'reports', 'pipeline'), { recursive: true });
    const aPath = path.join(runDir, 'data', 'ssp', 'assessment.json');
    const pPath = path.join(runDir, 'data', 'ssp', 'migrationPreparation.json');
    writeJson(aPath, applyAssessment(readJson(aPath), body.assessment));
    writeJson(pPath, applyPrep(readJson(pPath), body.prep));
    writeEnvFile(path.join(runDir, '.env.ssp'), body.env);
    return runDir;
}

const stripAnsi = (s) => s.replace(/\x1B\[[0-9;]*[A-Za-z]/g, '');

// ── Concurrent run engine ─────────────────────────────────────────────────────
// A "run" owns its process, log buffer, SSE subscribers and (in container mode) an
// isolated config/reports dir. Runs above MAX_CONCURRENT wait in runQueue (FIFO).
function makeRun(session) {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const rand = crypto.randomBytes(2).toString('hex'); // unique even for same-second concurrent starts
    const runId = `run_${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}_${rand}`;
    // Container mode → isolated per-run reports dir; local dev → the single shared reports dir.
    const reportsDir = RUNNER_IMAGE ? path.join(RUNS_DIR, runId, 'reports') : path.join(ROOT, 'reports');
    return { runId, user: (session && session.user) || 'unknown', role: (session && session.role) || '-', status: 'queued', queuedAt: Date.now(), startedAt: null, endedAt: null, proc: null, logBuffer: [], sseClients: new Set(), reportsDir };
}

const runView = (r) => ({ runId: r.runId, user: r.user, role: r.role, status: r.status, queuedAt: r.queuedAt, startedAt: r.startedAt, endedAt: r.endedAt });
function visibleRuns(session) {
    const all = [...runs.values()].sort((a, b) => b.queuedAt - a.queuedAt);
    return (session.role === 'runner' ? all.filter((r) => r.user === session.user) : all).map(runView); // runners see own only
}
const activeCount = () => [...runs.values()].filter((r) => r.status === 'running').length;

function pushRunLog(run, text) {
    const clean = stripAnsi(text);
    run.logBuffer.push(clean);
    if (run.logBuffer.length > 5000) run.logBuffer = run.logBuffer.slice(-4000);
    const payload = `event: log\ndata: ${JSON.stringify({ text: clean })}\n\n`;
    for (const res of run.sseClients) { try { res.write(payload); } catch { /* gone */ } }
}
function pushRunStatus(run) {
    const payload = `event: status\ndata: ${JSON.stringify({ status: run.status, runId: run.runId })}\n\n`;
    for (const res of run.sseClients) { try { res.write(payload); } catch { /* gone */ } }
}

// Container mode → ephemeral `docker run --rm` mounting THIS run's isolated config/reports +
// its own .env.ssp creds (so concurrent runs with different creds never collide). Local dev →
// in-process runner against the shared repo (headed unless HEADLESS=1).
function buildRunCommand(run) {
    if (RUNNER_IMAGE) {
        const S = RUNNER_SHARED_DIR;
        const runHost = `${S}/runs/${run.runId}`;
        const tenantCode = process.env.TENANT_CODE ? ` -e TENANT_CODE=${process.env.TENANT_CODE}` : '';
        return [
            'docker run --rm',
            `--name ${run.runId}`,
            `-v "${runHost}/data:/app/data"`,
            `-v "${runHost}/reports:/app/reports"`,
            `-v "${runHost}/.env.ssp:/app/.env.ssp"`,
            `-v "${runHost}/uploads:/app/uploads"`,
            '-e RUN_MODE=runner -e ENV=ssp -e PROJECT=migrate -e HEADLESS=1',
            `-e TARGET_GREP=${process.env.TARGET_GREP || '@e2e'}` + tenantCode,
            RUNNER_IMAGE,
        ].join(' ');
    }
    const headedFlag = process.env.HEADLESS === '1' ? '' : ' --headed';
    return 'npx bddgen && npx cross-env PROJECT=migrate ENV=ssp npx playwright test ' +
        '--project=migrate "migrate/.features-gen/features/SSP/Migrate_SSP_E2E_Migration.feature.spec.js"' + headedFlag;
}

// Queue a run (snapshotting its config first), then dispatch if a slot is free. Returns runId.
function startRun(session, config) {
    const run = makeRun(session);
    runs.set(run.runId, run);
    try {
        if (RUNNER_IMAGE) writeRunConfig(run.runId, config); // isolated per-run snapshot
        else if (config) saveConfig(config);                 // local dev → shared files
    } catch (e) {
        run.status = 'failed'; run.endedAt = Date.now();
        pushRunLog(run, 'Config snapshot failed: ' + (e && e.message) + '\n');
        return run.runId;
    }
    recordRunStart({ runId: run.runId, user: run.user, role: run.role, startedAt: Date.now() });
    pushRunLog(run, `▶ Queued ${run.runId} (by ${run.user}).\n`);
    runQueue.push(run.runId);
    dispatch();
    return run.runId;
}

function dispatch() {
    while (activeCount() < MAX_CONCURRENT && runQueue.length) {
        const run = runs.get(runQueue.shift());
        if (run && run.status === 'queued') launchRun(run);
    }
}

function launchRun(run) {
    run.status = 'running';
    run.startedAt = Date.now();
    // Fresh results stub + clear any stale PDF in THIS run's pipeline dir.
    try {
        const pipeDir = path.join(run.reportsDir, 'pipeline');
        fs.mkdirSync(pipeDir, { recursive: true });
        fs.writeFileSync(path.join(pipeDir, 'results.json'), JSON.stringify({ runId: run.runId, startedAt: new Date().toISOString() }, null, 2));
        fs.rmSync(path.join(pipeDir, 'report.pdf'), { force: true });
    } catch { /* best effort */ }
    pushRunStatus(run);

    const line = buildRunCommand(run);
    pushRunLog(run, '$ ' + line + '\n');
    const proc = spawn(line, { cwd: ROOT, shell: true, env: { ...process.env } });
    run.proc = proc;
    proc.stdout.on('data', (d) => { process.stdout.write(d); pushRunLog(run, d.toString()); });
    proc.stderr.on('data', (d) => { process.stderr.write(d); pushRunLog(run, d.toString()); });
    proc.on('close', (code) => {
        run.status = code === 0 ? 'passed' : 'failed';
        run.endedAt = Date.now();
        run.proc = null;
        pushRunLog(run, `\n${run.status === 'passed' ? '✅ Run completed successfully' : '❌ Run finished with failures'} (exit ${code}).\n`);
        finalizeRun({ runId: run.runId, startedAt: run.startedAt }, run.status, run.logBuffer.join(''));
        pushRunStatus(run);
        generateReport(run).catch((e) => console.warn('[report] failed:', e && e.message));
        dispatch(); // a slot freed up — start the next queued run
    });
    proc.on('error', (err) => {
        run.status = 'failed'; run.endedAt = Date.now(); run.proc = null;
        pushRunLog(run, 'Spawn error: ' + err.message + '\n');
        pushRunStatus(run);
        dispatch();
    });
}

function stopRun(runId) {
    const run = runs.get(runId);
    if (!run || !run.proc) return false;
    pushRunLog(run, '\n⏹ Stopping run...\n');
    // Container mode: the child is the `docker run` client — stop the named container too.
    if (RUNNER_IMAGE) { try { spawn('docker', ['stop', run.runId], { shell: true }); } catch { /* best effort */ } }
    if (process.platform === 'win32') spawn('taskkill', ['/pid', String(run.proc.pid), '/T', '/F'], { shell: true });
    else run.proc.kill('SIGTERM');
    return true;
}

// ── PDF report ───────────────────────────────────────────────────────────────
const esc = (v) => String(v ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

function buildReportHtml(run, status, results, pipeImg) {
    const r = results || {};
    const stColor = status === 'passed' ? '#16a34a' : status === 'failed' ? '#dc2626' : '#6b7280';
    const stText = (status || 'unknown').toUpperCase();
    const prep = r.migrationPrep || {}; const disc = r.discovery || {}; const asmt = r.assessment || {}; const mob = r.mobilize || {}; const exec = r.execution || {};

    const moduleCard = (title, ok, body) => `
      <section class="mod">
        <div class="mod-h"><h2>${esc(title)}</h2><span class="badge" style="background:${ok ? '#dcfce7' : '#f3f4f6'};color:${ok ? '#166534' : '#6b7280'}">${ok ? 'COMPLETED' : 'NOT RUN'}</span></div>
        ${body}
      </section>`;

    const prepRows = (prep.validatedServers || []).map((s) => {
        const failed = s.status === 'failed';
        return `<tr><td>${esc(s.ip)}</td><td>${esc(s.osType || '')}</td><td style="color:${failed ? '#dc2626' : '#166534'};font-weight:700">${failed ? 'Failed' : 'Passed'}</td><td>${esc(failed ? (s.connection || '') : '')}</td></tr>`;
    }).join('');
    const prepPassed = prep.passed != null ? prep.passed : (prep.validatedServers || []).filter((s) => s.status !== 'failed').length;
    const prepBody = (prep.completed || (prep.validatedServers || []).length)
        ? `<p>Migration Preparation — <b>${prepPassed}</b> server(s) passed validation${prep.failed ? `, <b style="color:#dc2626">${prep.failed} failed</b>` : ''}. Scope: <b>${esc(prep.scopeName || '—')}</b>. Replication server: <b>${esc(prep.replicationServer || '—')}</b>.</p>
           <table><thead><tr><th>IP Address</th><th>OS</th><th>Validation</th><th>Detail</th></tr></thead><tbody>${prepRows || '<tr><td colspan=4>—</td></tr>'}</tbody></table>`
        : `<p class="muted">Migration Preparation did not complete in this run.</p>`;

    const discRows = (disc.servers || []).map((s) => `<tr><td>${esc(s.hostName)}</td><td>${esc(s.ip)}</td><td>${esc(s.ciType || '')}</td><td>${esc(s.osType || '')}</td></tr>`).join('');
    const discoveryBody = disc.completed
        ? `<p>Discovery Module completed successfully with <b>${esc(disc.count || (disc.servers || []).length)}</b> server(s). Details below:</p>
           <table><thead><tr><th>Host Name</th><th>IP Address</th><th>CI Type</th><th>OS</th></tr></thead><tbody>${discRows || '<tr><td colspan=4>—</td></tr>'}</tbody></table>`
        : `<p class="muted">Discovery did not complete in this run.</p>`;

    const asmtRows = (asmt.servers || []).map((s) => `<tr><td>${esc(s.hostName || s.ip)}</td><td>${esc(s.ip)}</td><td>${esc(s.instanceType)}</td></tr>`).join('');
    const assessmentBody = asmt.completed
        ? `<p>Assessment <b>${esc(asmt.assessmentName || '')}</b> for application <b>${esc(asmt.applicationName || '')}</b> (environment <b>${esc(asmt.environmentName || '')}</b>). Target instance type per server:</p>
           <table><thead><tr><th>Server</th><th>IP Address</th><th>Instance Type</th></tr></thead><tbody>${asmtRows || '<tr><td colspan=3>—</td></tr>'}</tbody></table>`
        : `<p class="muted">Assessment did not complete in this run.</p>`;

    const mobilizeBody = mob.completed || mob.landingZoneName || mob.stagingServerName
        ? `<table class="kv">
             <tr><td>Migration Wave Plan ID</td><td>${esc(mob.wavePlanId || '—')}</td></tr>
             <tr><td>Scope</td><td>${esc(mob.scopeName || '—')}</td></tr>
             <tr><td>Assessment</td><td>${esc(mob.assessmentName || '—')}</td></tr>
             <tr><td>Landing Zone</td><td>${esc(mob.landingZoneName || '—')}</td></tr>
             <tr><td>Target Template</td><td>${esc(mob.templateName || '—')}</td></tr>
             <tr><td>Staging Server</td><td>${esc(mob.stagingServerName || '—')}</td></tr>
             <tr><td>Move Group Servers</td><td>${esc(mob.moveGroupServerCount != null ? mob.moveGroupServerCount : '—')}</td></tr>
           </table>`
        : `<p class="muted">Mobilize did not complete in this run.</p>`;

    const execRows = (exec.servers || []).map((s) => `<tr><td>${esc(s.hostName || s.ip)}</td><td>${esc(s.ip)}</td><td>${esc(s.status || '')}</td></tr>`).join('');
    const executionBody = exec.completed || exec.started
        ? `<p>Execute Migration for plan <b>${esc(exec.wavePlanId || '—')}</b> — ${exec.started ? '<b>migration started</b>' : 'verified ready for migration'}; <b>${(exec.servers || []).length}</b> server(s).</p>
           <table><thead><tr><th>Host</th><th>IP Address</th><th>Status</th></tr></thead><tbody>${execRows || '<tr><td colspan=3>—</td></tr>'}</tbody></table>`
        : `<p class="muted">Migration Execution did not run.</p>`;

    return `<!doctype html><html><head><meta charset="utf-8"><style>
      *{box-sizing:border-box} body{font-family:'Segoe UI',system-ui,sans-serif;color:#0f172a;margin:0}
      .page{padding:8px 6px}
      header{display:flex;align-items:center;gap:14px;border-bottom:3px solid #0ea5e9;padding-bottom:14px;margin-bottom:20px}
      header img{height:46px;object-fit:contain}
      header .t{font-size:20px;font-weight:800} header .t b{color:#0ea5e9}
      header .meta{margin-left:auto;text-align:right;font-size:12px;color:#475569}
      .status{display:inline-block;font-weight:800;font-size:13px;color:#fff;padding:4px 14px;border-radius:999px;background:${stColor}}
      .mod{border:1px solid #e2e8f0;border-radius:12px;padding:16px 18px;margin-bottom:16px;break-inside:avoid}
      .mod-h{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
      .mod-h h2{margin:0;font-size:15px}
      .badge{font-size:11px;font-weight:800;padding:3px 10px;border-radius:999px;letter-spacing:.5px}
      table{width:100%;border-collapse:collapse;font-size:12px;margin-top:8px}
      th{background:#f1f5f9;text-align:left;padding:8px 10px;border:1px solid #e2e8f0;font-size:11px;text-transform:uppercase;letter-spacing:.4px;color:#475569}
      td{padding:8px 10px;border:1px solid #e2e8f0}
      table.kv td:first-child{width:240px;color:#475569;font-weight:600}
      p{font-size:13px;line-height:1.5} .muted{color:#94a3b8}
      .pipe-page{page-break-before:always;text-align:center}
      .pipe-page h2{font-size:15px;margin:6px 0 12px}
      .pipe-page img{width:100%;border:1px solid #e2e8f0;border-radius:10px}
    </style></head><body><div class="page">
      <header>
        <img src="http://localhost:${PORT}/download.jpg" alt="Concierto"/>
        <div class="t">Concierto <b>Migrate</b> — E2E Run Report</div>
        <div class="meta">
          <div class="status">${esc(stText)}</div><br/>
          <div style="margin-top:6px">Run ID: <b>${esc(run && run.runId || '—')}</b></div>
          <div>By: ${esc(run && run.user || '—')}</div>
          <div>${esc(new Date().toLocaleString())}</div>
        </div>
      </header>
      ${moduleCard('Migration Preparation', !!prep.completed, prepBody)}
      ${moduleCard('Discovery Module', !!disc.completed, discoveryBody)}
      ${moduleCard('Assessment Module', !!asmt.completed, assessmentBody)}
      ${moduleCard('Mobilize Module', !!(mob.completed || mob.landingZoneName || mob.stagingServerName), mobilizeBody)}
      ${moduleCard('Migration Execution', !!(exec.completed || exec.started), executionBody)}
      ${pipeImg ? `<div class="pipe-page"><h2>Sanity Pipeline</h2><img src="${pipeImg}"/></div>` : ''}
    </div></body></html>`;
}

async function generateReport(run) {
    let chromium;
    try { ({ chromium } = require('playwright')); }
    catch { try { ({ chromium } = require('@playwright/test')); } catch (e) { console.warn('[report] playwright unavailable:', e.message); return; } }
    const pipeDir = path.join(run.reportsDir, 'pipeline');
    const pdfPath = path.join(pipeDir, 'report.pdf');
    let results = {};
    try { results = JSON.parse(fs.readFileSync(path.join(pipeDir, 'results.json'), 'utf8')); } catch { /* empty */ }
    let browser;
    try {
        browser = await chromium.launch();
        const page = await browser.newPage({ viewport: { width: 1320, height: 920 } });
        let pipeImg = '';
        try {
            await page.goto(`http://localhost:${PORT}/pipeline?runId=${run.runId}`, { waitUntil: 'networkidle', timeout: 15000 });
            await page.waitForTimeout(800);
            pipeImg = 'data:image/png;base64,' + (await page.screenshot({ fullPage: true })).toString('base64');
        } catch (e) { console.warn('[report] pipeline screenshot failed:', e.message); }
        await page.setContent(buildReportHtml(run, run.status, results, pipeImg), { waitUntil: 'load' });
        fs.mkdirSync(pipeDir, { recursive: true });
        await page.pdf({ path: pdfPath, format: 'A4', printBackground: true, margin: { top: '14mm', bottom: '14mm', left: '12mm', right: '12mm' } });
        console.log(`[report] PDF generated → ${pdfPath}`);
        pushRunStatus(run); // nudge subscribers; PDF download becomes available
    } catch (e) {
        console.warn('[report] generation failed:', e.message);
    } finally {
        if (browser) await browser.close().catch(() => {});
    }
}

// ── HTTP plumbing ────────────────────────────────────────────────────────────
function sendJson(res, code, obj) { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); }
function sendFile(res, file, type) {
    fs.readFile(file, (err, buf) => {
        if (err) { res.writeHead(404); res.end('Not found'); return; }
        res.writeHead(200, { 'Content-Type': type });
        res.end(buf);
    });
}
function readBody(req) {
    return new Promise((resolve) => {
        let data = ''; req.on('data', (c) => (data += c)); req.on('end', () => { try { resolve(JSON.parse(data || '{}')); } catch { resolve({}); } });
    });
}

const server = http.createServer(async (req, res) => {
    const url = req.url.split('?')[0];
    const q = new URL(req.url, 'http://localhost').searchParams;
    try {
        if (req.method === 'GET' && (url === '/' || url === '/index.html')) {
            return sendFile(res, path.join(PUBLIC, 'index.html'), 'text/html; charset=utf-8');
        }
        // ── Auth ──
        if (req.method === 'POST' && url === '/api/login') {
            const { username, password } = await readBody(req);
            const users = loadUsers();
            const u = users[username];
            if (!u || u.password !== password) return sendJson(res, 401, { ok: false, error: 'Invalid username or password' });
            const token = crypto.randomBytes(18).toString('hex');
            sessions.set(token, { user: username, role: u.role });
            res.writeHead(200, { 'Content-Type': 'application/json', 'Set-Cookie': `cp_session=${token}; HttpOnly; SameSite=Lax; Path=/` });
            return res.end(JSON.stringify({ ok: true, user: username, role: u.role }));
        }
        if (req.method === 'POST' && url === '/api/logout') {
            const t = cookieToken(req); if (t) sessions.delete(t);
            res.writeHead(200, { 'Content-Type': 'application/json', 'Set-Cookie': 'cp_session=; Max-Age=0; Path=/' });
            return res.end(JSON.stringify({ ok: true }));
        }
        if (req.method === 'GET' && url === '/api/me') {
            const s = sessionOf(req);
            return s ? sendJson(res, 200, s) : sendJson(res, 401, { error: 'not authenticated' });
        }

        // Everything below requires a session
        const session = sessionOf(req);
        const needsAuth = url.startsWith('/api/');
        if (needsAuth && !session) return sendJson(res, 401, { error: 'not authenticated' });
        const canRun = session && (session.role === 'admin' || session.role === 'runner');

        if (req.method === 'GET' && url === '/api/config') {
            return sendJson(res, 200, getConfig());
        }
        if (req.method === 'GET' && url === '/api/report') {
            const run = runs.get(q.get('runId'));
            const pdf = run ? path.join(run.reportsDir, 'pipeline', 'report.pdf') : REPORT_PDF;
            if (!fs.existsSync(pdf)) return sendJson(res, 404, { error: 'No report yet — run the E2E first.' });
            res.writeHead(200, { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="concierto-e2e-${run ? run.runId : 'report'}.pdf"` });
            return fs.createReadStream(pdf).pipe(res);
        }
        if (req.method === 'GET' && url === '/api/runs') {
            return sendJson(res, 200, { role: session.role, max: MAX_CONCURRENT, active: activeCount(), queued: runQueue.length, runs: visibleRuns(session) });
        }
        if (req.method === 'GET' && url === '/api/audit') {
            let entries = loadAudit();
            if (session.role === 'runner') entries = entries.filter((e) => e.user === session.user); // runners see only their own
            return sendJson(res, 200, { role: session.role, entries });
        }
        if (req.method === 'POST' && url === '/api/save') {
            if (!canRun) return sendJson(res, 403, { ok: false, error: 'viewer role cannot save' });
            const body = await readBody(req); saveConfig(body); return sendJson(res, 200, { ok: true });
        }
        if (req.method === 'POST' && url === '/api/upload-ssh-key') {
            if (!canRun) return sendJson(res, 403, { ok: false, error: 'viewer role cannot upload files' });
            const { dataBase64, filename } = await readBody(req);
            if (!dataBase64) return sendJson(res, 400, { ok: false, error: 'No file data received' });
            // Accept raw base64 or a data: URL (FileReader.readAsDataURL produces the latter).
            const b64 = String(dataBase64).replace(/^data:[^;]*;base64,/, '');
            const buf = Buffer.from(b64, 'base64');
            if (!buf.length) return sendJson(res, 400, { ok: false, error: 'Uploaded file is empty' });
            fs.mkdirSync(SSH_KEYS_DIR, { recursive: true });
            fs.writeFileSync(SSH_KEY_TARGET, buf); // always saved/renamed to lab_JH.txt
            console.log(`[upload] SSH key "${filename || 'unnamed'}" (${buf.length} bytes) saved → uploads/ssh-keys/lab_JH.txt`);
            return sendJson(res, 200, { ok: true, savedAs: 'uploads/ssh-keys/lab_JH.txt', originalName: filename || null, bytes: buf.length });
        }
        if (req.method === 'POST' && url === '/api/start') {
            if (!canRun) return sendJson(res, 403, { ok: false, error: 'viewer role cannot start runs' });
            const body = await readBody(req);
            const runId = startRun(session, body && body.config);   // always accepted; queued if at cap
            const run = runs.get(runId);
            return sendJson(res, 200, { ok: true, runId, status: run ? run.status : 'queued', active: activeCount(), max: MAX_CONCURRENT });
        }
        if (req.method === 'POST' && url === '/api/stop') {
            if (!canRun) return sendJson(res, 403, { ok: false, error: 'viewer role cannot stop runs' });
            const { runId } = await readBody(req);
            const run = runs.get(runId);
            if (!run) return sendJson(res, 404, { ok: false, error: 'no such run' });
            if (session.role === 'runner' && run.user !== session.user) return sendJson(res, 403, { ok: false, error: 'not your run' });
            stopRun(runId); return sendJson(res, 200, { ok: true });
        }
        if (req.method === 'GET' && url === '/api/stream') {
            const run = runs.get(q.get('runId'));
            res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
            res.write('retry: 2000\n\n');
            if (run) {
                res.write(`event: status\ndata: ${JSON.stringify({ status: run.status, runId: run.runId })}\n\n`);
                if (run.logBuffer.length) res.write(`event: log\ndata: ${JSON.stringify({ text: run.logBuffer.join('') })}\n\n`);
                run.sseClients.add(res);
                req.on('close', () => run.sseClients.delete(res));
            } else {
                res.write(`event: status\ndata: ${JSON.stringify({ status: 'unknown' })}\n\n`);
            }
            return;
        }
        // Static assets from ui/public (logo, etc.) — safe, no path traversal
        if (req.method === 'GET' && url !== '/' && !url.startsWith('/api')) {
            const rel = path.normalize(decodeURIComponent(url)).replace(/^([/\\])+/, '');
            const file = path.join(PUBLIC, rel);
            if (file.startsWith(PUBLIC) && fs.existsSync(file) && fs.statSync(file).isFile()) {
                const types = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.gif': 'image/gif', '.ico': 'image/x-icon', '.css': 'text/css', '.js': 'text/javascript' };
                return sendFile(res, file, types[path.extname(file).toLowerCase()] || 'application/octet-stream');
            }
        }
        if (req.method === 'GET' && url === '/pipeline') {
            const run = runs.get(q.get('runId'));
            const file = run ? path.join(run.reportsDir, 'pipeline', 'index.html') : PIPELINE;
            if (fs.existsSync(file)) return sendFile(res, file, 'text/html; charset=utf-8');
            res.writeHead(200, { 'Content-Type': 'text/html' });
            return res.end('<body style="font-family:system-ui;background:#0b1220;color:#94a3b8;display:flex;align-items:center;justify-content:center;height:100vh;margin:0"><div>Waiting for the run to produce pipeline output…</div></body>');
        }
        res.writeHead(404); res.end('Not found');
    } catch (e) {
        sendJson(res, 500, { ok: false, error: String(e && e.message || e) });
    }
});

server.listen(PORT, () => {
    console.log(`\n  Concierto Migrate — Control Panel`);
    console.log(`  ▶ http://localhost:${PORT}\n`);
});
