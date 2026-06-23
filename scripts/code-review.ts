/**
 * Pre-merge / pre-push automation gate for the Concierto framework.
 * Run: npm run review  |  npm run review:fast  (skips bddgen)
 *
 * Static checks only. For architectural & test-design review, use Cursor with
 * @automation-architect-reviewer (see .cursor/rules/automation-architect-reviewer.mdc).
 */

import { spawnSync } from 'child_process';
import * as path from 'path';

const root = path.resolve(__dirname, '..');

function run(name: string, command: string, args: string[]): boolean {
  const r = spawnSync(command, args, {
    cwd: root,
    stdio: 'inherit',
    shell: true,
    env: { ...process.env },
  });
  if (r.status !== 0) {
    console.error(`\n[review] FAILED — ${name}\n`);
    return false;
  }
  console.log(`[review] OK — ${name}`);
  return true;
}

function main(): void {
  console.log('\n════════ Concierto QA — pre-merge gate ════════\n');

  let ok = true;
  ok = run('TypeScript', 'npx', ['tsc', '--noEmit']) && ok;

  if (process.env.SKIP_BDDGEN === '1') {
    console.log('[review] SKIP — bddgen (SKIP_BDDGEN=1 set)');
  } else {
    ok = run('BDD generation', 'npx', ['bddgen']) && ok;
  }

  console.log(`
──────── Next: architect review (AI) ────────
  Cursor:  @automation-architect-reviewer
  Or:      Attach changed files and ask to "Review as test automation architect"

  Rule file:  .cursor/rules/automation-architect-reviewer.mdc
─────────────────────────────────────────────
`);
  process.exit(ok ? 0 : 1);
}

main();
