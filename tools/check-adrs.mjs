import console from 'node:console';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import process from 'node:process';

const FOLDER = resolve(import.meta.dirname, '../docs/adr');

const index = readFileSync(join(FOLDER, 'README.md'), 'utf8');
const missing = readdirSync(FOLDER)
  .filter((file) => /^\d{4}-.+\.md$/.test(file))
  .map((file) => {
    const [heading] = readFileSync(join(FOLDER, file), 'utf8').split('\n');
    return `- [${heading.replace('# ', '')}](${file})`;
  })
  .filter((line) => !index.includes(line));

if (missing.length > 0) {
  console.error(`Add to docs/adr/README.md:\n\n${missing.join('\n')}`);
  process.exit(1);
}
