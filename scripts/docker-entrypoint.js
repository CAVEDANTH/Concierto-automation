#!/usr/bin/env node
/**
 * Container entrypoint for the Concierto Migrate E2E runner.
 *
 * Applies per-runner overrides from ENV onto the JSON config (so one image can
 * serve many parallel runs with different servers/creds), then generates the BDD
 * specs and runs the suite headless.
 *
 * Credentials (BASE_URL, TENANT_NAME, STANDARD_USERNAME/PASSWORD, CAB_*,
 * account-id assertions, …) are read straight from process.env by EnvLoader —
 * no .env file needed. See DOCKER.md for the full ENV reference.
 *
 * Per-runner data overrides handled here:
 *   RUN_INDEX     – unique suffix appended to generated scope names (parallel-safe)
 *   SCOPE_PREFIX  – scope name prefix (e.g. "LOAD3")
 *   SOURCE_VMS    – JSON array of { osType, privateIpAddress, instanceType }
 *   REPL_IP       – new replication server IP
 *   REPL_USERNAME – new replication server username
 *   TARGET_GREP   – tag filter to run (default "@e2e")
 *   TARGET_SPEC   – explicit generated spec path (overrides TARGET_GREP)
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const PREP = path.join(ROOT, 'data', 'ssp', 'migrationPreparation.json');

function patchJson(file, fn) {
    try {
        const obj = JSON.parse(fs.readFileSync(file, 'utf8'));
        fn(obj);
        fs.writeFileSync(file, JSON.stringify(obj, null, 2));
    } catch (e) {
        console.warn(`[entrypoint] could not patch ${path.relative(ROOT, file)}: ${e.message}`);
    }
}

console.log(`[entrypoint] Concierto Migrate runner — RUN_INDEX=${process.env.RUN_INDEX || 'none'}, grep=${process.env.TARGET_GREP || '@e2e'}`);

// ── Per-runner data overrides ────────────────────────────────────────────────
if (process.env.SOURCE_VMS) {
    try {
        const vms = JSON.parse(process.env.SOURCE_VMS);
        if (Array.isArray(vms) && vms.length) {
            patchJson(PREP, (p) => { p.sourceVms = p.sourceVms || {}; p.sourceVms.vms = vms; });
            console.log(`[entrypoint] applied ${vms.length} source VM(s) from SOURCE_VMS`);
        }
    } catch (e) {
        console.warn('[entrypoint] SOURCE_VMS is not valid JSON:', e.message);
    }
}

if (process.env.REPL_IP || process.env.REPL_USERNAME) {
    patchJson(PREP, (p) => {
        p.newReplicationServer = p.newReplicationServer || {};
        if (process.env.REPL_IP) p.newReplicationServer.ipAddress = process.env.REPL_IP;
        if (process.env.REPL_USERNAME) p.newReplicationServer.username = process.env.REPL_USERNAME;
    });
    console.log('[entrypoint] applied replication server overrides');
}

if (process.env.SCOPE_PREFIX) {
    patchJson(PREP, (p) => {
        p.basicDetails = p.basicDetails || {};
        for (const k of ['ipAddress', 'fileScope']) {
            if (p.basicDetails[k]) p.basicDetails[k].scopeNamePrefix = process.env.SCOPE_PREFIX;
        }
    });
    console.log(`[entrypoint] scope prefix set to "${process.env.SCOPE_PREFIX}"`);
}

// ── Run ──────────────────────────────────────────────────────────────────────
function run(cmd, args) {
    console.log(`[entrypoint] $ ${cmd} ${args.join(' ')}`);
    return spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit', shell: true, env: process.env }).status === 0;
}

let ok = run('npx', ['bddgen']);
if (ok) {
    const testArgs = ['playwright', 'test', '--project=migrate'];
    if (process.env.TARGET_SPEC) testArgs.push(`"${process.env.TARGET_SPEC}"`);
    else testArgs.push('--grep', process.env.TARGET_GREP || '@e2e');
    ok = run('npx', testArgs);
}

console.log(`[entrypoint] run ${ok ? 'PASSED' : 'FAILED'}`);
process.exit(ok ? 0 : 1);
