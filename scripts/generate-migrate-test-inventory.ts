/**
 * Regenerates the auto-generated block inside migrate/MIGRATE_TEST_INVENTORY.md
 * from all SSP *.feature files (features/SSP/).
 *
 * If the inventory file does not exist yet, a scaffold (with the required markers)
 * is created automatically.
 *
 * Run: npx ts-node scripts/generate-migrate-test-inventory.ts
 * Or:  npm run inventory:migrate
 */

import * as fs from 'fs';
import * as path from 'path';

const REPO_ROOT = path.resolve(__dirname, '..');
const INVENTORY_FILE = path.join(REPO_ROOT, 'migrate', 'MIGRATE_TEST_INVENTORY.md');

const MARKER_START = '<!-- migrate-test-inventory:auto:start -->';
const MARKER_END = '<!-- migrate-test-inventory:auto:end -->';

/** Source feature folder and the matching playwright-bdd output path (after `npx bddgen`). */
const FEATURES_SSP = path.join(REPO_ROOT, 'features', 'SSP');
const GEN_MIGRATE = 'migrate/.features-gen/features/SSP';

interface FeatureInfo {
  fileName: string;
  featureTitle: string;
  scenarioCount: number;
  generatedSpec: string;
}

function escapeTableCell(text: string): string {
  return text.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

function readFeatureMeta(absPath: string): { title: string; scenarioCount: number } {
  const raw = fs.readFileSync(absPath, 'utf-8');
  let title = '(no Feature: line found)';
  const titleMatch = raw.match(/^\s*Feature:\s*(.+)$/m);
  if (titleMatch) {
    title = titleMatch[1].trim();
  }
  const scenarioCount = (raw.match(/^\s*Scenario(?: Outline)?:/gm) || []).length;
  return { title, scenarioCount };
}

function collectFeatures(dir: string): FeatureInfo[] {
  if (!fs.existsSync(dir)) {
    return [];
  }
  const out: FeatureInfo[] = [];
  const names = fs.readdirSync(dir).filter((f) => f.endsWith('.feature'));
  for (const name of names.sort()) {
    const abs = path.join(dir, name);
    const { title, scenarioCount } = readFeatureMeta(abs);
    const genPath = `${GEN_MIGRATE}/${name}.spec.js`;
    out.push({
      fileName: name,
      featureTitle: title,
      scenarioCount,
      generatedSpec: genPath,
    });
  }
  return out;
}

function buildTables(): string {
  const ssp = collectFeatures(FEATURES_SSP);
  const generated = new Date().toISOString();

  const tableRow = (f: FeatureInfo) =>
    `| \`${f.fileName}\` | ${escapeTableCell(f.featureTitle)} | ${f.scenarioCount} | \`${f.generatedSpec}\` |`;

  let md = '';
  md += `## Auto-generated feature catalogue\n\n`;
  md += `*Generated: ${generated} — **do not edit this section by hand.** Refresh with \`npm run inventory:migrate\`.*\n\n`;

  if (ssp.length === 0) {
    md += `### SSP — \`features/SSP/\`\n\n*No \`.feature\` files found in this folder.*\n\n`;
    return md;
  }

  md += `### SSP — \`features/SSP/\`\n\n`;
  md += `**\`ENV=ssp\`** · **\`PROJECT=migrate\`**\n\n`;
  md += `Run suite: \`npm run test:migrate:ssp\` or target one generated \`.spec.js\` below.\n\n`;
  md += `| Feature file | \`Feature:\` title (summary) | Scenarios | Generated spec path (after \`npx bddgen\`) |\n`;
  md += `|--------------|---------------------------|-----------|--------------------------------------------|\n`;
  for (const r of ssp) {
    md += tableRow(r) + '\n';
  }
  md += `\n`;

  md += `### Tags\n\n`;
  md += `Scenario tags (e.g. \`@migrate\`, \`@ssp\`) live in each \`.feature\` file — grep features or open the source file for gates.\n`;

  return md;
}

/** Create a scaffold inventory file (with markers) if one does not exist yet. */
function ensureInventoryFile(): void {
  if (fs.existsSync(INVENTORY_FILE)) return;
  fs.mkdirSync(path.dirname(INVENTORY_FILE), { recursive: true });
  const scaffold = `# Migrate — Test Inventory\n\n` +
    `This file catalogues the Migrate BDD feature suite. The section between the markers\n` +
    `below is auto-generated — run \`npm run inventory:migrate\` to refresh it.\n\n` +
    `${MARKER_START}\n\n${MARKER_END}\n`;
  fs.writeFileSync(INVENTORY_FILE, scaffold, 'utf-8');
  console.log(`Created scaffold ${path.relative(REPO_ROOT, INVENTORY_FILE)}`);
}

function main(): void {
  ensureInventoryFile();
  const tables = buildTables();
  let inventory = fs.readFileSync(INVENTORY_FILE, 'utf-8');

  if (!inventory.includes(MARKER_START) || !inventory.includes(MARKER_END)) {
    console.error(
      `Inventory file missing markers:\n  ${MARKER_START}\n  ${MARKER_END}\nRefusing to overwrite unstructured content.`,
    );
    process.exit(1);
  }

  const before = inventory.split(MARKER_START)[0];
  const after = inventory.split(MARKER_END)[1];
  inventory = `${before}${MARKER_START}\n\n${tables}\n${MARKER_END}${after}`;

  fs.writeFileSync(INVENTORY_FILE, inventory, 'utf-8');
  console.log(`Updated ${path.relative(REPO_ROOT, INVENTORY_FILE)}`);
}

main();
