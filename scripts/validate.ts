// Fails if a skill's frontmatter is missing or mismatched, or the two manifests disagree.
import { readdirSync, readFileSync } from 'node:fs';

const errors: string[] = [];
for (const dir of readdirSync('skills')) {
  const text = readFileSync(`skills/${dir}/SKILL.md`, 'utf8');
  const fm = text.match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? '';
  const field = (k: string) => fm.match(new RegExp(`^${k}: (.+)$`, 'm'))?.[1];
  if (field('name') !== dir) errors.push(`skills/${dir}: name must be "${dir}"`);
  if (!field('description')) errors.push(`skills/${dir}: description missing`);
}

const plugin = JSON.parse(readFileSync('.claude-plugin/plugin.json', 'utf8'));
const market = JSON.parse(readFileSync('.claude-plugin/marketplace.json', 'utf8'));
if (plugin.version !== market.plugins[0].version) errors.push('plugin.json and marketplace.json versions differ');

if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('ok');
