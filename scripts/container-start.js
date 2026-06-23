#!/usr/bin/env node
/**
 * Container start dispatcher.
 *   RUN_MODE=ui      (default) → serve the control-panel UI (users run everything here)
 *   RUN_MODE=runner            → headless single run (for ECS/Jenkins load orchestration)
 */
'use strict';
const path = require('path');
const { spawn } = require('child_process');

const mode = (process.env.RUN_MODE || 'ui').toLowerCase();
const script = mode === 'runner' ? 'scripts/docker-entrypoint.js' : 'ui/server.js';

console.log(`[container] starting in '${mode}' mode → node ${script}`);
const child = spawn('node', [path.join(__dirname, '..', script)], { stdio: 'inherit', env: process.env });
child.on('close', (code) => process.exit(code === null ? 1 : code));
